export type SiteTag =
  | 'משחקים'
  | 'חדר בריחה'
  | 'חידון וטריוויה'
  | 'סיפור ויצירה'
  | 'מצגת נושא'
  | 'כרזה ומידע'
  | 'מיני-מוזיאון'
  | 'מדעים'
  | 'שפה'
  | 'אנגלית'
  | 'מפתח הלב'
  | 'מתמטיקה ד׳–ו׳'
  | 'חינוך פיננסי'
  | 'חקר ומדע'
  | 'חברה וקהילה'
  | 'מועצת תלמידים'
  | 'מחשבים ורשת';

export type TagFilter = 'הכל' | SiteTag;

export type SiteSortMode = 'tag-order' | 'newest' | 'featured' | 'title-az';

export type PortalPage = 'home' | 'sites' | 'generator' | 'library' | 'play' | 'admin';

export type GradeFilter = 'כל השכבות' | "א'-ב'" | "ג'-ד'" | "ה'-ו'";

export type SiteStatus =
  | 'מאושר'
  | 'ממתין'
  | 'נדחה'
  | 'draft'
  | 'pending'
  | 'needs_revision'
  | 'approved';

export type StudentWorkflowStatus = 'draft' | 'pending' | 'needs_revision' | 'approved';

export interface StudentSiteItem {
  id: string;
  rowNumber?: number;
  title: string;
  creators: string[];
  creatorNote: string;
  grade: string;
  category: string;
  tags: SiteTag[];
  isFeatured: boolean;
  description: string;
  siteUrl: string;
  imageUrl: string;
  status: string;
  teacherNote?: string;
  createdAt?: string;
  ownerUid?: string;
  sourcePromptId?: string;
  isDemo?: boolean;
}

export interface GoogleSiteLinkInfo {
  isValid: boolean;
  isGoogleSites: boolean;
  isEditLink: boolean;
  isOrgScopedUrl: boolean;
  normalizedUrl: string;
  domainLabel: string;
  errorMessage?: string;
  warningMessage?: string;
}

export type ModerationCategory = 'offensive' | 'violence' | 'sexual';

export interface ModerationResult {
  isAllowed: boolean;
  flaggedCategories: ModerationCategory[];
  reasonMessage: string;
}

export interface SiteFeedback {
  id: string;
  siteId: string;
  playerName: string;
  playerGrade?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type EditorRole = 'super_admin' | 'editor';

export interface AuthorizedEditor {
  email: string;
  role: EditorRole;
  addedBy: string;
  addedAt: string;
}

export type GameSimulatorTab = 'menu' | 'tutorial' | 'pause';

export type MagicCreationType =
  | 'game'
  | 'presentation'
  | 'story'
  | 'quiz'
  | 'poster'
  | 'escape-room'
  | 'museum'
  | 'science'
  | 'hebrew'
  | 'english'
  | 'mafteach-halev'
  | 'math-upper'
  | 'financial-edu';

export type PresentationFocus = 'hobby' | 'research';

export type FinancialGradeLevel = "ג'" | "ד'" | "ה'" | "ו'";

export interface GamePromptWizardState {
  creationType?: MagicCreationType;
  presentationFocus?: PresentationFocus;
  financialGrade?: FinancialGradeLevel;
  currentStep: number;
  simulatorTab: GameSimulatorTab;
  gameName: string;
  gameSummary: string;
  isRealWorldBased: 'yes' | 'no';
  realWorldGame: string;
  digitalTwist: string;
  dimension: '2D' | '3D';
  cameraView: 'מבט מלמעלה' | 'מבט מהצד' | 'דרך עיני השחקן';
  winCondition: string;
  conflictObstacle: string;
  loseCondition: string;
  easyLevel: string;
  mediumLevel: string;
  hardLevel: string;
  artStyle: 'מצויר וצבעוני' | 'פיקסל-ארט (רטרו)' | 'חלל וניאון זוהר' | 'עולם הטבע';
  characterAndBg: string;
  controls: string;
  tutorialText: string;
}

export type PromptProductionStatus = 'ממתין' | 'הופק' | 'draft' | 'published';

export interface SavedGamePromptItem {
  id: string;
  ownerUid?: string;
  ownerEmail?: string;
  creationType?: MagicCreationType;
  promptName: string;
  gameName: string;
  creatorFirstName: string;
  className: string;
  promptText: string;
  productionStatus: PromptProductionStatus;
  createdSiteUrl: string;
  isManualEdited?: boolean;
  wizardState?: GamePromptWizardState;
  createdAt: string;
  updatedAt: string;
  storageScope?: 'cloud' | 'local';
}

export interface GeneratedSiteItem {
  id: string;
  title: string;
  creationType: MagicCreationType | string;
  grade: string;
  creatorFirstName: string;
  htmlContent: string;
  promptNotes?: string;
  sourcePromptId: string;
  linkedGameId: string;
  status: SiteStatus;
  teacherNote?: string;
  ownerUid?: string;
  generatedByUid: string;
  generatedByEmail: string;
  createdAt?: string;
  updatedAt?: string;
}

