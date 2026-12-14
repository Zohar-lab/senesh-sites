import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { isFirebaseStorageConfigured, storage } from './firebaseApp';

function sanitizeFileSlug(rawIdOrTitle: string): string {
  const ascii = rawIdOrTitle
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  return ascii || 'site-cover';
}

function translateStorageError(err: unknown): Error {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');

  if (code === 'storage/unauthorized' || msg.includes('storage/unauthorized')) {
    return new Error(
      'לדלי האחסון ב-Firebase Storage אין כרגע הרשאות כתיבה/קריאה מתאימות (storage/unauthorized). ניתן להוריד את התמונה כ-PNG או להשתמש בקישור צילום מסך ישיר.'
    );
  }
  if (
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found' ||
    msg.includes('storage/bucket-not-found')
  ) {
    return new Error(
      'שירות Firebase Storage טרם הופעל בפרויקט זה. ניתן להפעיל אותו במסוף Firebase או להוריד את התמונה כ-PNG / להשתמש בצילום מסך ישיר.'
    );
  }
  if (code === 'storage/retry-limit-exceeded') {
    return new Error(
      'חריגת זמן בהעלאה ל-Firebase Storage. בדקו את החיבור לרשת או נסו שוב.'
    );
  }

  return new Error(
    'לא הצלחנו להעלות את התמונה ל-Firebase Storage כרגע. ניתן להוריד את קובץ ה-PNG למחשב או להשתמש בקישור צילום מסך ישיר.'
  );
}

export interface ProcessedUploadImage {
  blob: Blob;
  extension: 'jpg' | 'png';
  contentType: 'image/jpeg' | 'image/png';
}

/**
 * עיבוד תמונה שנבחרה מהמחשב של המנהל: בדיקת פורמט, התאמת גודל מרבי 1280x720
 * ודחיסה איכותית לצורך העלאה מהירה ל-Firebase Storage (ללא שמירת base64 במסד הנתונים).
 */
export async function processComputerImageForUpload(
  file: File
): Promise<ProcessedUploadImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('יש לבחור קובץ תמונה תקין (JPG, PNG, WEBP או GIF).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('התמונה גדולה מדי (מעל 15MB). בחרו תמונה קטנה יותר.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('לא הצלחנו לקרוא את קובץ התמונה שנבחר. נסו קובץ JPG או PNG.'));
      el.src = objectUrl;
    });

    const maxWidth = 1280;
    const maxHeight = 720;
    const srcW = Math.max(1, img.naturalWidth || img.width);
    const srcH = Math.max(1, img.naturalHeight || img.height);
    const ratio = Math.min(1, maxWidth / srcW, maxHeight / srcH);
    const targetW = Math.max(1, Math.round(srcW * ratio));
    const targetH = Math.max(1, Math.round(srcH * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('הדפדפן לא הצליח לעבד את התמונה להעלאה.');
    }

    const keepPng = file.type === 'image/png';
    if (!keepPng) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const contentType: 'image/jpeg' | 'image/png' = keepPng ? 'image/png' : 'image/jpeg';
    const extension: 'jpg' | 'png' = keepPng ? 'png' : 'jpg';

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (!result) {
            reject(new Error('עיבוד התמונה נכשל בדפדפן.'));
            return;
          }
          resolve(result);
        },
        contentType,
        keepPng ? 0.92 : 0.88
      );
    });

    return { blob, extension, contentType };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * העלאת תמונת תצוגה מקדימה או תמונה שהועלתה מהמחשב ל-Firebase Storage והחזרת קישור קבוע בענן
 */
export async function uploadSiteCoverToStorage(
  siteIdOrSlug: string,
  imageBlob: Blob,
  extension: 'png' | 'jpg' = 'png',
  contentType: string = extension === 'jpg' ? 'image/jpeg' : 'image/png'
): Promise<string> {
  if (!isFirebaseStorageConfigured || !storage) {
    throw new Error(
      'דלי האחסון (Firebase Storage) אינו מוגדר בבנייה זו. הפעילו Storage במסוף Firebase או הזינו קישור תמונה ישיר.'
    );
  }

  const safeSlug = sanitizeFileSlug(siteIdOrSlug);
  const objectPath = `site-previews/${safeSlug}-${Date.now()}.${extension}`;
  const storageRef = ref(storage, objectPath);

  const uploadTask = (async () => {
    await uploadBytes(storageRef, imageBlob, {
      contentType,
      cacheControl: 'public,max-age=31536000',
    });
    const downloadUrl = await getDownloadURL(storageRef);
    if (!downloadUrl || downloadUrl.length > 500) {
      throw new Error(
        'קישור התמונה שהתקבל מהענן חורג מהמגבלה המותרת (500 תווים).'
      );
    }
    return downloadUrl;
  })();

  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(
      () =>
        reject(
          new Error(
            'ההעלאה ל-Firebase Storage התארכה מדי (ייתכן שהשירות טרם הופעל בפרויקט). ניתן להזין קישור תמונה ישיר.'
          )
        ),
      15000
    );
  });

  try {
    return await Promise.race([uploadTask, timeoutPromise]);
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('התארכה') || err.message.includes('500 תווים'))
    ) {
      throw err;
    }
    throw translateStorageError(err);
  }
}
