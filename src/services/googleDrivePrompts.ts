export interface SavedDrivePromptFile {
  id: string;
  name: string;
  webViewLink?: string;
}

export class DriveAuthExpiredError extends Error {
  constructor(message = 'תוקף החיבור ל-Google Drive פג. יש לאשר גישה מחדש.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

function sanitizeDriveFileTitle(rawTitle: string): string {
  const cleaned = rawTitle
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || 'פרומפט מחולל קסם').slice(0, 80);
}

/**
 * שומר קובץ טקסט (.txt) של הפרומפט ישירות ב-Google Drive של התלמיד באמצעות היקף drive.file
 */
export async function savePromptFileToGoogleDrive(params: {
  accessToken: string;
  promptTitle: string;
  promptText: string;
  trackLabel?: string;
}): Promise<SavedDrivePromptFile> {
  const { accessToken, promptTitle, promptText, trackLabel } = params;
  const cleanTitle = sanitizeDriveFileTitle(promptTitle);
  const fullFileName = `${cleanTitle} - פרומפט מחולל קסם.txt`;

  const metadata = {
    name: fullFileName,
    mimeType: 'text/plain',
    description: trackLabel
      ? `פרומפט מפורטל חנה סנש (${trackLabel})`
      : 'פרומפט מפורטל חנה סנש — מחולל קסם',
  };

  const boundary = `senesh_prompt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    'Content-Type: text/plain; charset=UTF-8\r\n\r\n' +
    `${promptText}\r\n` +
    `--${boundary}--`;

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  if (response.status === 401 || response.status === 403) {
    throw new DriveAuthExpiredError(
      'הגישה ל-Google Drive לא אושרה או שפג תוקפה. אשרו מחדש את החיבור לחשבון הארגוני.'
    );
  }

  if (!response.ok) {
    let detail = '';
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      detail = errJson?.error?.message || '';
    } catch {
      // ignore non-json body
    }
    throw new Error(
      detail
        ? `שמירת הקובץ ב-Google Drive נכשלה: ${detail}`
        : `שמירת הקובץ ב-Google Drive נכשלה (שגיאה ${response.status}).`
    );
  }

  const data = (await response.json()) as {
    id?: string;
    name?: string;
    webViewLink?: string;
  };

  if (!data.id) {
    throw new Error('הקובץ נוצר אך לא התקבל מזהה קובץ מ-Google Drive.');
  }

  return {
    id: data.id,
    name: data.name || fullFileName,
    webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`,
  };
}
