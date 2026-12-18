import {
  FinancialGradeLevel,
  GamePromptWizardState,
  GameSimulatorTab,
  MagicCreationType,
  PresentationFocus,
  SiteTag,
} from '../types/portal';
import { GeneratorStepStudentHelp, GuideSectionId } from './portalGuide';

export interface CreationStepMeta {
  num: number;
  shortLabel: string;
  title: string;
  subtitle: string;
}

export interface CreationStepFieldsConfig {
  // שלב 1
  nameLabel: string;
  namePlaceholder: string;
  summaryLabel: string;
  summaryPlaceholder: string;
  // שלב 2
  realWorldYesTitle: string;
  realWorldYesHint: string;
  realWorldNoTitle: string;
  realWorldNoHint: string;
  realWorldInputLabel: string;
  realWorldInputPlaceholder: string;
  twistInputLabel: string;
  twistInputPlaceholder: string;
  originalConfirmedText: string;
  // שלב 3
  dim2dTitle: string;
  dim2dDesc: string;
  dim3dTitle: string;
  dim3dDesc: string;
  cameraQuestionLabel: string;
  cameraOptions: Record<GamePromptWizardState['cameraView'], string>;
  // שלב 4
  winLabel: string;
  winPlaceholder: string;
  conflictLabel: string;
  conflictPlaceholder: string;
  loseLabel: string;
  losePlaceholder: string;
  // שלב 5
  easyLabel: string;
  mediumLabel: string;
  hardLabel: string;
  // שלב 6
  artStyleLabel: string;
  characterBgLabel: string;
  characterBgPlaceholder: string;
  // שלב 7
  controlsLabel: string;
  controlsPlaceholder: string;
  tutorialLabel: string;
  tutorialPlaceholder: string;
  autoTutorialBtnLabel: string;
  finishSubmitHint: string;
  finishSubmitBtn: string;
}

export interface CreationTrackConfig {
  id: MagicCreationType;
  title: string;
  shortLabel: string;
  explanation: string;
  sampleIdea: string;
  accentTone:
    | 'lime'
    | 'cyan'
    | 'amber'
    | 'pink'
    | 'violet'
    | 'emerald'
    | 'sky'
    | 'teal'
    | 'indigo'
    | 'blue'
    | 'rose'
    | 'orange';
  defaultSiteTag: SiteTag;
  nounSingular: string;
  nounDefinite: string;
  simulatorTitle: string;
  simulatorTabs: Record<GameSimulatorTab, string>;
  steps: CreationStepMeta[];
  fields: CreationStepFieldsConfig;
  defaults: {
    easyLevel: string;
    mediumLevel: string;
    hardLevel: string;
    controls: string;
    dimension: '2D' | '3D';
    cameraView: GamePromptWizardState['cameraView'];
    artStyle: GamePromptWizardState['artStyle'];
  };
  demoLabel: string;
  demoState: Partial<GamePromptWizardState>;
  stepHelp: Record<number, GeneratorStepStudentHelp>;
}

const STEP_GUIDE_IDS: Record<number, GuideSectionId> = {
  1: 'generator-step-1',
  2: 'generator-step-2',
  3: 'generator-step-3',
  4: 'generator-step-4',
  5: 'generator-step-5',
  6: 'generator-step-6',
  7: 'generator-step-7',
};

export const MAGIC_CREATION_TRACKS: CreationTrackConfig[] = [
  {
    id: 'game',
    title: 'משחק אינטראקטיבי',
    shortLabel: 'משחק',
    explanation:
      'בניית משחק דפדפן אמיתי עם דמות ראשית, אתגרים ומכשולים, לבבות חיים, 3 רמות קושי ומסך הדרכה לשחקנים.',
    sampleIdea: 'למשל: תופסת בחלל, מרוץ כוכבים או שף מהיר',
    accentTone: 'lime',
    defaultSiteTag: 'משחקים',
    nounSingular: 'משחק',
    nounDefinite: 'המשחק',
    simulatorTitle: 'תצוגה מקדימה של מסכי המשחק',
    simulatorTabs: { menu: 'תפריט', tutorial: 'הדרכה', pause: 'השהיה' },
    defaults: {
      easyLevel: 'מכשולים איטיים, 5 לבבות חיים',
      mediumLevel: 'מהירות רגילה, 3 לבבות חיים',
      hardLevel: 'מכשולים מהירים ורבים, 2 לבבות חיים',
      controls: 'מקשי החצים לתזוזה ורווח לקפיצה',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      artStyle: 'מצויר וצבעוני',
    },
    steps: [
      { num: 1, shortLabel: 'מהות', title: 'שם המשחק ומהותו', subtitle: 'איך קוראים למשחק שלכם ומה הדמות הראשית עושה בו?' },
      { num: 2, shortLabel: 'השראה', title: 'השראה מהעולם האמיתי', subtitle: 'האם המשחק מבוסס על משחק מוכר מהחצר, הספורט או הקופסה?' },
      { num: 3, shortLabel: 'ממדים', title: 'עולם המשחק: 2D או 3D', subtitle: 'בחרו את הממדים וזווית המצלמה של המשחק' },
      { num: 4, shortLabel: 'אתגר', title: 'הקונפליקט והאתגר', subtitle: 'מה מפריע לשחקן להצליח, ואיך מנצחים או נפסלים?' },
      { num: 5, shortLabel: 'רמות', title: 'רמות מורכבות', subtitle: 'איך המשחק משתנה בין רמה קלה, בינונית וקשה?' },
      { num: 6, shortLabel: 'עיצוב', title: 'גרפיקה ועיצוב', subtitle: 'בחרו את הסגנון החזותי, הצבעים והדמויות' },
      { num: 7, shortLabel: 'שליטה', title: 'הדרכה וכפתורי שליטה', subtitle: 'איך שולטים במשחק ומה יופיע במסך ההדרכה לשחקן?' },
    ],
    fields: {
      nameLabel: 'שם המשחק',
      namePlaceholder: 'למשל: הרפתקאות החתול המעופף',
      summaryLabel: 'מה עושים במשחק? (ב-1–2 משפטים)',
      summaryPlaceholder: 'למשל: השחקן שולט באסטרונאוט שקופץ בין כוכבים, אוסף יהלומים ומתחמק ממטאורים.',
      realWorldYesTitle: 'כן, מבוסס על משחק אמיתי',
      realWorldYesHint: 'למשל: תופסת, מחבואים, כדורגל, דמקה',
      realWorldNoTitle: 'לא, המצאה מקורית שלנו',
      realWorldNoHint: 'עולם וחוקים שהמצאנו מאפס',
      realWorldInputLabel: 'איזה משחק מהעולם האמיתי?',
      realWorldInputPlaceholder: 'למשל: תופסת / מחבואים / כדורגל / קלאס',
      twistInputLabel: 'איזה שדרוג דיגיטלי הוספתם לו?',
      twistInputPlaceholder: 'למשל: כוח-על להיעלמות ל-3 שניות, שערים זזים ובונוסים',
      originalConfirmedText: 'מעולה! המשחק ייבנה כרעיון מקורי ומיוחד שהמצאתם בעצמכם.',
      dim2dTitle: '2D דו-ממד',
      dim2dDesc: 'מסך שטוח וקלאסי (כמו מריו או פק-מן)',
      dim3dTitle: '3D תלת-ממד',
      dim3dDesc: 'עולם עם עומק ומרחב (כמו מיינקראפט או רובלוקס)',
      cameraQuestionLabel: 'מאיזו זווית רואים את המשחק?',
      cameraOptions: {
        'מבט מלמעלה': 'מבט מלמעלה',
        'מבט מהצד': 'מבט מהצד',
        'דרך עיני השחקן': 'דרך עיני השחקן',
      },
      winLabel: 'איך מנצחים במשחק?',
      winPlaceholder: 'למשל: אוספים 15 כוכבים או מגיעים לדגל בסוף השלב',
      conflictLabel: 'מהו הקונפליקט (האויב, המכשול או הזמן)?',
      conflictPlaceholder: 'למשל: רובוטים שרודפים אחרי השחקן, בורות לבה וטיימר של 60 שניות',
      loseLabel: 'מתי נפסלים?',
      losePlaceholder: 'למשל: כשנגמרים כל 3 הלבבות או כשהזמן מגיע לאפס',
      easyLabel: 'רמה קלה',
      mediumLabel: 'רמה בינונית',
      hardLabel: 'רמה קשה',
      artStyleLabel: 'סגנון חזותי',
      characterBgLabel: 'איך נראית הדמות הראשית ומה רואים ברקע?',
      characterBgPlaceholder: 'למשל: הדמות היא רובוט כחול עם גלימה צהובה, והרקע הוא עיר עתידנית בלילה עם כוכבים.',
      controlsLabel: 'מקשי השליטה במשחק',
      controlsPlaceholder: 'למשל: חצים ימינה/שמאלה לתזוזה, רווח לקפיצה',
      tutorialLabel: 'טקסט למסך ההדרכה (Tutorial)',
      tutorialPlaceholder: 'כתבו 2 משפטים קצרים שמסבירים לחבר איך לשחק...',
      autoTutorialBtnLabel: 'נסח לי הדרכה אוטומטית',
      finishSubmitHint: 'סיימתם לבנות והטמעתם ב-Google Sites? הגישו את המשחק לפורטל בית הספר!',
      finishSubmitBtn: 'הגשת משחק לפורטל',
    },
    demoLabel: 'מלא דוגמה: תופסת בחלל',
    demoState: {
      creationType: 'game',
      currentStep: 7,
      gameName: 'תופסת בחלל',
      gameSummary: 'השחקן שולט באסטרונאוט מרחף שצריך לאסוף קריסטלים זוהרים בתחנת החלל ולברוח מחייזרים תופסים.',
      isRealWorldBased: 'yes',
      realWorldGame: 'תופסת',
      digitalTwist: 'ריחוף באפס כבידה, שער טלפורטציה ומגן אנרגיה ל-3 שניות',
      dimension: '2D',
      cameraView: 'מבט מלמעלה',
      winCondition: 'אוספים 20 קריסטלים זוהרים לפני שנגמר הזמן',
      conflictObstacle: 'חייזרים סגולים שרודפים אחרי השחקן ומטאורים מרחפים',
      loseCondition: 'כשהחייזרים תופסים את השחקן 3 פעמים ונגמרים הלבבות',
      easyLevel: '2 חייזרים איטיים, 5 לבבות חיים',
      mediumLevel: '4 חייזרים במהירות רגילה, 3 לבבות חיים',
      hardLevel: '6 חייזרים מהירים ומטאורים זזים, 2 לבבות חיים',
      artStyle: 'חלל וניאון זוהר',
      characterAndBg: 'אסטרונאוט בחליפה ירוקה זוהרת על רקע גלקסיה כהה עם כוכבים וכוכבי לכת צבעוניים.',
      controls: 'מקשי החצים לתזוזה ורווח להפעלת מגן אנרגיה',
      tutorialText: 'הזיזו את האסטרונאוט בעזרת החצים, אספו 20 קריסטלים ולחצו רווח להפעלת מגן כשחייזר מתקרב!',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: 'generator-step-1',
        friendlyTitle: 'שם המשחק ומהותו',
        whyItMatters: 'שם מושך ומשפט ברור עוזרים למחשב להבין בדיוק מה השחקן עושה.',
        whatToWrite: 'כתבו שם למשחק ו-1–2 משפטים על הדמות הראשית והפעולה המרכזית.',
        ageTip: 'כיתות א׳–ג׳: לחצו על דוגמה מוכנה ושנו רק את הדמות!',
        examples: [
          { id: 'g1-space', label: 'הרפתקת כוכבים בחלל', description: 'קפיצות ואסטרונאוט', patch: { gameName: 'מרוץ הכוכבים הזוהרים', gameSummary: 'השחקן שולט באסטרונאוט שקופץ בין כוכבים, אוסף יהלומים זוהרים ומתחמק ממטאורים.' } },
          { id: 'g1-chef', label: 'שף המטבח המהיר', description: 'הכנת פיצות בזמן', patch: { gameName: 'פיצה תוך דקה', gameSummary: 'השחקן הוא שף זריז שתופס תוספות טעימות שנופלות מהשמיים ומרכיב פיצות לפני שהטיימר נגמר.' } },
          { id: 'g1-eco', label: 'שומרי הים הירוק', description: 'צוללת והצלת דגים', patch: { gameName: 'שומרי הים התיכון', gameSummary: 'השחקן שוחה עם צוללת קטנה, מנקה שקיות פלסטיק מהים ומציל דגים וצבים.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: 'generator-step-2',
        friendlyTitle: 'השראה מהעולם האמיתי',
        whyItMatters: 'אפשר להפוך משחק חצר מוכר למשחק מחשב עם כוח-על מפתיע.',
        whatToWrite: 'בחרו אם זה רעיון מקורי או מבוסס על משחק מוכר + טוויסט דיגיטלי.',
        ageTip: 'רעיון מנצח: "תופסת + כוח היעלמות ל-3 שניות".',
        examples: [
          { id: 'g2-tag', label: 'תופסת עם טלפורט', description: 'משחק חצר + כוחות', patch: { isRealWorldBased: 'yes', realWorldGame: 'תופסת צבעים בחצר', digitalTwist: 'לחיצה על רווח מפעילה מהירות כפולה ופורטלים במסך.' } },
          { id: 'g2-orig', label: 'המצאה מקורית מאפס', description: 'ללא משחק קיים', patch: { isRealWorldBased: 'no' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: 'generator-step-3',
        friendlyTitle: 'ממדים ומצלמה',
        whyItMatters: 'זווית המצלמה קובעת איך השחקן זז (קפיצה מהצד או תנועה לכל הכיוונים).',
        whatToWrite: 'בחרו 2D או 3D ואת זווית הצילום המתאימה.',
        ageTip: '2D עובד חלק ומהר כמעט בכל מחשב ובטלפון.',
        examples: [
          { id: 'g3-side', label: 'קפיצות קלאסי (2D מהצד)', description: 'פלטפורמות וריצה', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
          { id: 'g3-top', label: 'מבוך או מרדף (2D מלמעלה)', description: 'תנועה ל-4 כיוונים', patch: { dimension: '2D', cameraView: 'מבט מלמעלה' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: 'generator-step-4',
        friendlyTitle: 'ניצחון, קונפליקט ופסילה',
        whyItMatters: 'חוקים ברורים הופכים משחק להוגן, מותח וכיפי.',
        whatToWrite: 'ציינו מטרת ניצחון מספרית, מכשולים ואויבים, ומתי נפסלים.',
        ageTip: '3 לבבות חיים מאפשרים ללמוד מטעות בלי להתבאס מיד.',
        examples: [
          { id: 'g4-stars', label: 'איסוף כוכבים מול רובוטים', description: '15 כוכבים + 3 לבבות', patch: { winCondition: 'אוספים 15 כוכבים זוהרים לפני שנגמר הזמן', conflictObstacle: 'רובוטים שומרים וטיימר של 60 שניות', loseCondition: 'כשנגמרים כל 3 הלבבות או נגמר הזמן' } },
          { id: 'g4-sea', label: 'מיחזור בים מול שקיות', description: 'משימת טבע עם טיימר', patch: { winCondition: 'ממחזרים 12 בקבוקים ומגיעים אל המפרץ הנקי', conflictObstacle: 'זרמי מים חזקים ומדוזות שצריך לעקוף', loseCondition: 'כשנגמרים 3 לבבות או נגמר הזמן' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: 'generator-step-5',
        friendlyTitle: '3 רמות קושי',
        whyItMatters: 'מאפשר גם לתלמידי א׳ וגם לוותיקים ליהנות מהמשחק.',
        whatToWrite: 'הבדילו בין קל, בינוני וקשה באמצעות מהירות, זמן או לבבות.',
        ageTip: 'שנו לפחות שני דברים בין קל לקשה.',
        examples: [
          { id: 'g5-bal', label: 'דירוג קלאסי מאוזן', description: 'הבדל בקצב ובלבבות', patch: { easyLevel: 'מעט מכשולים, תנועה איטית ו-5 לבבות', mediumLevel: 'מהירות רגילה ו-3 לבבות', hardLevel: 'מכשולים מהירים ורבים, ו-2 לבבות בלבד' } },
          { id: 'g5-timer', label: 'הבדל בזמן ובנקודות יעד', description: 'מותאם א׳–ג׳ מול ה׳–ו׳', patch: { easyLevel: 'יעד של 8 פריטים בלבד, 90 שניות ובונוס נקודות', mediumLevel: 'יעד של 15 פריטים, 60 שניות', hardLevel: 'יעד של 25 פריטים, 45 שניות ומכשולים זזים' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: 'generator-step-6',
        friendlyTitle: 'גרפיקה ועיצוב',
        whyItMatters: 'ניגודיות ברורה בין הדמות לרקע עוזרת לעיניים לראות הכול מיד.',
        whatToWrite: 'בחרו סגנון ציור ותארו את הדמות הראשית והרקע.',
        ageTip: 'דמות בהירה על רקע כהה (או להפך) תמיד בולטת!',
        examples: [
          { id: 'g6-neon', label: 'רובוט בחלל ניאון', description: 'זוהר על רקע כהה', patch: { artStyle: 'חלל וניאון זוהר', characterAndBg: 'רובוט טורקיז עם גלימה צהובה על רקע כוכבים וכוכבי לכת.' } },
          { id: 'g6-nat', label: 'שועל ביער קסום', description: 'סגנון טבע חם', patch: { artStyle: 'עולם הטבע', characterAndBg: 'שועל כתום עם צעיף ירוק ביער שמשי עם עצים ונחל.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: 'generator-step-7',
        friendlyTitle: 'שליטה ומסך הדרכה',
        whyItMatters: 'הסבר של 2 משפטים מאפשר לכל חבר לשחק תוך 5 שניות.',
        whatToWrite: 'פרטו מקשים/מגע וכתבו הוראות פתיחה קצרות.',
        ageTip: 'השתמשו בכפתור "נסח לי הדרכה אוטומטית" כבסיס!',
        examples: [
          { id: 'g7-ctrl', label: 'חצים + רווח + מגע', description: 'עובד במחשב ובטלפון', patch: { controls: 'חצים לתנועה, רווח לקפיצה, וכפתורי מגע במסך לנייד', tutorialText: 'זוזו עם החצים, קפצו מעל המכשולים ואספו נקודות עד הניצחון!' } },
          { id: 'g7-tap', label: 'לחיצה בעכבר ובמגע בלבד', description: 'קל במיוחד לכיתות א׳–ג׳', patch: { controls: 'לחיצה בעכבר או נגיעה באצבע במסך הנייד', tutorialText: 'לחצו על הדמויות והפריטים הטובים כדי לאסוף נקודות והימנעו ממכשולים!' } },
        ],
      },
    },
  },

  {
    id: 'presentation',
    title: 'מצגת נושא — תחביב או חקר',
    shortLabel: 'מצגת נושא',
    explanation:
      'יצירת מצגת אינטראקטיבית או מיני-אתר מרתק להצגת תחביב אהוב או עבודת חקר לימודית, כולל שקופיות, עובדות ושאלת בדיקה.',
    sampleIdea: 'למשל: חקר כוכבי הלכת, עולם הכדורגל, או אומנות האוריגמי',
    accentTone: 'cyan',
    defaultSiteTag: 'מצגת נושא',
    nounSingular: 'מצגת',
    nounDefinite: 'המצגת',
    simulatorTitle: 'תצוגה מקדימה של המצגת האינטראקטיבית',
    simulatorTabs: { menu: 'שער פתיחה', tutorial: 'שקופית תוכן', pause: 'שאלת סיכום' },
    defaults: {
      easyLevel: 'חלק 1 · פתיחה והיכרות: 2 שקופיות עם הסבר פשוט ותמונה מרכזית',
      mediumLevel: 'חלק 2 · לב הנושא: 3 עובדות מרתקות, כרטיסיות לחיצות והסבר מעמיק',
      hardLevel: 'חלק 3 · סיכום ואתגר: סיכום במבט על ושאלת טריוויה אחת לקהל',
      controls: 'כפתורי "הבא" ו"הקודם", מקשי החצים ותפריט שקופיות מהיר',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      artStyle: 'מצויר וצבעוני',
    },
    steps: [
      { num: 1, shortLabel: 'נושא', title: 'נושא המצגת ומיקוד (תחביב או חקר)', subtitle: 'בחרו אם המצגת עוסקת בתחביב אישי או בנושא חקר, וכתבו על מה תדברו' },
      { num: 2, shortLabel: 'פתיח', title: 'מקור ההשראה ושאלת פתיחה', subtitle: 'האם המצגת נבנית בהשראת ניסיון אישי/דוגמה מוכרת, או כנושא חדש לגמרי?' },
      { num: 3, shortLabel: 'מבנה', title: 'תצוגת השקופיות וכיוון הדפדוף', subtitle: 'בחרו איך השקופיות נראות ואיך הקהל מדפדף ביניהן' },
      { num: 4, shortLabel: 'תוכן', title: 'מסרים מרכזיים ואינטראקציה', subtitle: 'מה העיקר שהקהל יגלה, איזו עובדה תפתיע אותו, ומה בודקים בסיום?' },
      { num: 5, shortLabel: 'פרקים', title: 'חלוקת המצגת ל-3 חלקים', subtitle: 'סדרו את השקופיות לפתיחה, מרכז והרחבה/סיכום' },
      { num: 6, shortLabel: 'עיצוב', title: 'סגנון חזותי ואיורים לשקופיות', subtitle: 'בחרו ערכת עיצוב, צבעים ודימויים שילוו את השקופיות' },
      { num: 7, shortLabel: 'ניווט', title: 'כפתורי שליטה והקדמה לצופים', subtitle: 'איך עוברים בין השקופיות ומה יופיע במסך הפתיחה של המצגת?' },
    ],
    fields: {
      nameLabel: 'כותרת המצגת',
      namePlaceholder: 'למשל: המסע למאדים / סודות הגיטרה שלי',
      summaryLabel: 'מה הקהל ילמד או יגלה במצגת? (ב-1–2 משפטים)',
      summaryPlaceholder: 'למשל: מצגת אינטראקטיבית שלוקחת את הצופים ל-5 תחנות מרתקות על כוכב הלכת האדום.',
      realWorldYesTitle: 'בהשראת תחביב אישי / מקור מוכר',
      realWorldYesHint: 'למשל: חוג, ספר, סרטון מדע או ניסוי שעשינו',
      realWorldNoTitle: 'מבנה חקר מקורי שהמצאנו',
      realWorldNoHint: 'רעיון חדש לחלוטין שבנינו מאפס',
      realWorldInputLabel: 'מה מקור ההשראה או התחום האמיתי?',
      realWorldInputPlaceholder: 'למשל: חוג רובוטיקה / ספר על דינוזאורים / אימוני שחייה',
      twistInputLabel: 'מה האינטראקציה המיוחדת שהוספתם למצגת?',
      twistInputPlaceholder: 'למשל: כפתורי "לחצו לגלות עובדה", השוואת תמונות ושאלת סיום',
      originalConfirmedText: 'מצוין! המצגת תיבנה בפורמט אינטראקטיבי מקורי ומותאם בדיוק לנושא שלכם.',
      dim2dTitle: 'שקופיות שטוחות וברורות',
      dim2dDesc: 'עיצוב נקי וקריא בסגנון אתר-מצגת קלאסי',
      dim3dTitle: 'כרטיסי עומק דינמיים',
      dim3dDesc: 'שקופיות עם אפקט התהפכות ותחושת עומק',
      cameraQuestionLabel: 'איך מדפדפים בין חלקי המצגת?',
      cameraOptions: {
        'מבט מלמעלה': 'תפריט נושאים עליון (בחירה חופשית)',
        'מבט מהצד': 'דפדוף מימין לשמאל (שקופית אחר שקופית)',
        'דרך עיני השחקן': 'מסע מודרך שלב אחר שלב',
      },
      winLabel: 'מה המסר או המסקנה המרכזית של המצגת?',
      winPlaceholder: 'למשל: להבין איך שימור יערות עוזר לכדור הארץ, או איך מתחילים ללמוד ציור',
      conflictLabel: 'איזו שאלת חקר, אתגר או מיתוס מפתיע המצגת פותרת?',
      conflictPlaceholder: 'למשל: האם באמת יש מים על מאדים? או למה חושבים שטניס שולחן הוא משחק קל?',
      loseLabel: 'מתי הצופה מתבקש לעצור ולענות או לחשוב?',
      losePlaceholder: 'למשל: בשקופית האחרונה מחכה שאלת טריוויה קצרה עם בדיקה עצמית',
      easyLabel: 'חלק 1 · פתיחה (הבסיס)',
      mediumLabel: 'חלק 2 · גוף המצגת (העמקה ועובדות)',
      hardLabel: 'חלק 3 · סיכום ואתגר לקהל',
      artStyleLabel: 'סגנון העיצוב של המצגת',
      characterBgLabel: 'אילו צבעים, סמלים או איורים מלווים את השקופיות?',
      characterBgPlaceholder: 'למשל: רקע כחול-כהה של שמי לילה, תמונות מאוירות של כוכבים ומסגרות ברורות לקריאה.',
      controlsLabel: 'אמצעי הניווט במצגת',
      controlsPlaceholder: 'למשל: כפתורי הבא/הקודם, קפיצה לפרקים ומד התקדמות עליון',
      tutorialLabel: 'משפט פתיחה חגיגי בדף השער של המצגת',
      tutorialPlaceholder: 'כתבו משפט מזמין שיופיע לפני השקופית הראשונה...',
      autoTutorialBtnLabel: 'נסח לי פתיח אוטומטי למצגת',
      finishSubmitHint: 'סיימתם להפיק את המצגת והטמעתם ב-Google Sites? שתפו אותה בפורטל!',
      finishSubmitBtn: 'הגשת מצגת לפורטל',
    },
    demoLabel: 'מלא דוגמה: חקר כוכבי הלכת',
    demoState: {
      creationType: 'presentation',
      presentationFocus: 'research',
      currentStep: 7,
      gameName: 'השכנים שלנו בחלל — מערכת השמש',
      gameSummary: 'מצגת חקר אינטראקטיבית שלוקחת את התלמידים לסיור בין 8 כוכבי הלכת עם עובדות מפתיעות וחידת סיכום.',
      isRealWorldBased: 'yes',
      realWorldGame: 'שיעור מדעים על מערכת השמש',
      digitalTwist: 'כרטיסיות לחיצות לכל כוכב לכת עם מד טמפרטורה והשוואת גודל לכדור הארץ',
      dimension: '3D',
      cameraView: 'מבט מהצד',
      winCondition: 'הצופים יכירו את הסדר של כוכבי הלכת ומה מייחד כל אחד מהם',
      conflictObstacle: 'למה פלוטו כבר לא נחשב כוכב לכת, ואיזה כוכב חם יותר למרות שאינו הכי קרוב לשמש?',
      loseCondition: 'שאלת בדיקה בסיום המצגת עם הסבר מיידי לתשובה',
      easyLevel: 'שקופיות 1–2: היכרות עם השמש וכוכבי הלכת הפנימיים (חמה, נוגה, ארץ, מאדים)',
      mediumLevel: 'שקופיות 3–4: ענקי הגז והקרח (צדק, שבתאי, אורנוס, נפטון) עם כרטיסי עובדות',
      hardLevel: 'שקופית 5: השוואת שיאים במערכת השמש + שאלת חקר מסכמת לקהל',
      artStyle: 'חלל וניאון זוהר',
      characterAndBg: 'רקע חלל עמוק עם איורי כוכבי לכת צבעוניים ואסטרונאוט קטן שמנחה את הקוראים.',
      controls: 'כפתורי הבא/הקודם, סרגל כוכבים עליון וחיצי מקלדת',
      tutorialText: 'ברוכים הבאים למסע חקר במערכת השמש! לחצו על "התחל מצגת" וגלו סודות מרתקים על השכנים שלנו בחלל.',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: 'generator-step-1',
        friendlyTitle: 'בחירת תחביב או נושא חקר',
        whyItMatters: 'מיקוד ברור הופך מצגת למעניינת ומסודרת במקום עומס של טקסט.',
        whatToWrite: 'בחרו למעלה "נושא חקר" או "תחביב אישי", תנו כותרת מסקרנת וכתבו משפט סיכום.',
        ageTip: 'כותרת טובה נראית כמו שאלה מסקרנת או הזמנה למסע!',
        examples: [
          { id: 'p1-research', label: 'חקר: בעלי חיים באוקיינוס', description: 'מצגת חקר מדעית', patch: { presentationFocus: 'research', gameName: 'מעמקי האוקיינוס המופלאים', gameSummary: 'מצגת חקר אינטראקטיבית על יצורים מפתיעים שחיים בקרקעית הים ואיך הם שורדים בחושך.' } },
          { id: 'p1-hobby', label: 'תחביב: עולם הכדורגל והאימונים', description: 'מצגת תחביב אישי', patch: { presentationFocus: 'hobby', gameName: 'הכול על אהבתי לכדורגל', gameSummary: 'מצגת על איך משחקים כדורגל חכם, חוקים מעניינים וטיפים לאימון מהנה.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: 'generator-step-2',
        friendlyTitle: 'השראה ואינטראקציה במצגת',
        whyItMatters: 'מצגת אינטראקטיבית שונה ממצגת רגילה כי הצופים לוחצים, פותחים כרטיסים ומשתתפים!',
        whatToWrite: 'ספרו מאיפה הגיע הרעיון ואיזה כפתור או פעולה תגרום לקהל להשתתף.',
        ageTip: 'הוסיפו כרטיסיות "לחץ לגלות עוד" כדי לא להעמיס מילים על השקופית.',
        examples: [
          { id: 'p2-cards', label: 'כרטיסי עובדה מתהפכים', description: 'אינטראקציה לחיצה', patch: { isRealWorldBased: 'yes', realWorldGame: 'ספר מדע אהוב', digitalTwist: 'כרטיסים לחיצים שמתהפכים ומגלים עובדת שיא על כל נושא.' } },
          { id: 'p2-orig', label: 'מבנה מקורי מאפס', description: 'בנייה עצמאית', patch: { isRealWorldBased: 'no' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: 'generator-step-3',
        friendlyTitle: 'מבנה השקופיות והניווט',
        whyItMatters: 'סדר נקי עוזר לקהל בכיתה לעקוב אחרי ההסבר בקלות.',
        whatToWrite: 'בחרו סגנון שקופיות שטוח או כרטיסי עומק, ואת דרך המעבר ביניהן.',
        ageTip: 'דפדוף שקופית-אחר-שקופית מעולה להרצאה בכיתה!',
        examples: [
          { id: 'p3-slides', label: 'מצגת שקופיות רצופה', description: 'קדימה ואחורה בצורה נקייה', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
          { id: 'p3-cards', label: 'תפריט נושאים בכרטיסי עומק', description: 'בחירת שקופית מתפריט', patch: { dimension: '3D', cameraView: 'מבט מלמעלה' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: 'generator-step-4',
        friendlyTitle: 'שאלת החקר, מסרים ובדיקה',
        whyItMatters: 'מצגת חזקה עונה על שאלה גדולה ומסיימת עם אתגר קצר לקהל.',
        whatToWrite: 'כתבו מה המסר העיקרי, איזה מיתוס/שאלה בודקים, ואיך הקהל משתתף בסוף.',
        ageTip: 'שאלה אחת מפתיעה בכניסה תופסת את תשומת הלב של כל הכיתה!',
        examples: [
          { id: 'p4-fact', label: 'חקר: שאלה + חידון בסוף', description: 'מבנה חקר מנצח', patch: { winCondition: 'להבין מדוע שמירה על הדבורים קריטית לטבע ולמזון שלנו', conflictObstacle: 'מיתוס: דבורים רק עוקצות — איך באמת הן עוזרות לכל פרח ופרי?', loseCondition: 'בשקופית הסיום מופיעה שאלת אמת/שקר עם הסבר מפתיע' } },
          { id: 'p4-hobby', label: 'תחביב: מיומנות + אתגר', description: 'מתאים לספורט, ציור או מוזיקה', patch: { winCondition: 'לגלות איך כל אחד יכול להתחיל ליהנות מהתחביב בצורה בטוחה וכיפית', conflictObstacle: 'מה הטעות הכי נפוצה שמתחילים עושים, ואיך מתקנים אותה?', loseCondition: 'שאלת "איזה טיפ הכי תזכרו?" או סקר קצר לכיתה' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: 'generator-step-5',
        friendlyTitle: 'חלוקה ל-3 חלקי המצגת',
        whyItMatters: 'כל מצגת טובה בנויה מהתחלה ברורה, לב עמוק וסיכום זכור.',
        whatToWrite: 'תכננו מה יופיע בפתיחה, בגוף המצגת ובסיכום.',
        ageTip: 'שימו רק רעיון מרכזי אחד בכל שקופית כדי שיישאר נקי!',
        examples: [
          { id: 'p5-3parts', label: 'חקר: פתיחה, עובדות, סיכום', description: 'מבנה 5 שקופיות מסודר', patch: { easyLevel: 'שקופיות 1–2: הצגת הנושא ושאלת הפתיחה בצורה פשוטה וברורה', mediumLevel: 'שקופיות 3–4: 3 עובדות מפתיעות או דוגמאות מהשטח', hardLevel: 'שקופית 5: סיכום בנקודות קצרות ושאלת סיכום אינטראקטיבית לכיתה' } },
          { id: 'p5-hobby', label: 'תחביב: היכרות, ציוד, טיפים', description: 'מצוין לתחביב אישי', patch: { easyLevel: 'חלק 1: איך התאהבתי בתחביב ומה הרעיון שלו', mediumLevel: 'חלק 2: הציוד הדרוש ו-3 טריקים מעניינים שלמדתי', hardLevel: 'חלק 3: המלצה לחברים איך להתנסות לראשונה + שאלת סיכום' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: 'generator-step-6',
        friendlyTitle: 'סגנון חזותי וצבעים למצגת',
        whyItMatters: 'עיצוב מתאים לנושא יוצר רושם מקצועי כבר מהרגע הראשון.',
        whatToWrite: 'בחרו ערכת עיצוב ותארו אילו דימויים ואייקונים יתאימו לנושא.',
        ageTip: 'הימנעו מטקסט צפוף — תנו מקום לתרשימים ולאיורים!',
        examples: [
          { id: 'p6-eco', label: 'עיצוב טבע רענן', description: 'מתאים לחקר סביבה ובעלי חיים', patch: { artStyle: 'עולם הטבע', characterAndBg: 'רקע ירוק-בהיר נעים, כרטיסים לבנים נקיים ואיורים של עלים ובעלי חיים.' } },
          { id: 'p6-bright', label: 'צבעוני ומזמין לתחביב', description: 'מתאים לאומנות, ספורט ומוזיקה', patch: { artStyle: 'מצויר וצבעוני', characterAndBg: 'איורים שמחים וכרטיסיות צבעוניות עם סמלים גדולים וברורים לקריאה מרחוק.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: 'generator-step-7',
        friendlyTitle: 'כפתורי ניווט ומשפט פתיחה',
        whyItMatters: 'משפט פתיחה מזמין וניווט ברור מאפשרים לכל צופה ליהנות לבד או מול הכיתה.',
        whatToWrite: 'הגדירו את כפתורי המעבר וכתבו פתיח חם לשקופית השער.',
        ageTip: 'לחצו על "נסח לי פתיח אוטומטי" ותוכלו לערוך בקלות!',
        examples: [
          { id: 'p7-nav', label: 'דפדוף נוח במחשב ובמובייל', description: 'חיצים + תפריט פרקים', patch: { controls: 'כפתורי הבא/הקודם גדולים, חיצי מקלדת ותפריט פרקים מהיר למעלה', tutorialText: 'שלום לכולם! הכנו עבורכם מצגת אינטראקטיבית ומרתקת — לחצו על התחל וטיילו בין השקופיות!' } },
          { id: 'p7-class', label: 'הרצאה מול לוח הכיתה', description: 'מתאים להצגה בכיתה', patch: { controls: 'כפתורי דפדוף גדולים בתחתית השקופית וכרטיסיות לחיצות לעובדות', tutorialText: 'ברוכים הבאים להרצאה שלנו! לחצו על "התחל מצגת" וגלו איתנו עובדות מפתיעות!' } },
        ],
      },
    },
  },

  {
    id: 'story',
    title: 'סיפור אינטראקטיבי עם בחירות (הרפתקה)',
    shortLabel: 'סיפור בחירות',
    explanation:
      'כתיבת ספר עלילה חי שבו הקורא מחליט בכל צומת לאן הדמות הולכת, מגלה סודות ופותח כמה סופים מפתיעים.',
    sampleIdea: 'למשל: מפתח היער האבוד, בלשית בית הספר או מסע בזמן',
    accentTone: 'pink',
    defaultSiteTag: 'סיפור ויצירה',
    nounSingular: 'סיפור אינטראקטיבי',
    nounDefinite: 'הסיפור',
    simulatorTitle: 'תצוגה מקדימה של הסיפור האינטראקטיבי',
    simulatorTabs: { menu: 'כריכה', tutorial: 'סצנת בחירה', pause: 'מפת מסלול' },
    defaults: {
      easyLevel: 'נתיב קצר ובטוח: 4 תחנות סיפור עם בחירות פשוטות וסוף שמח',
      mediumLevel: 'נתיב ההרפתקה: 6 תחנות, 2 צמתי החלטה מרכזיים ורמז נסתר',
      hardLevel: 'נתיב המסתורין: 8 תחנות, 3 סופים שונים וסוד חבוי למי שקורא לעומק',
      controls: 'לחיצה על כפתורי ההחלטה בתחתית כל פרק וכפתור "חזור צעד"',
      dimension: '2D',
      cameraView: 'דרך עיני השחקן',
      artStyle: 'עולם הטבע',
    },
    steps: [
      { num: 1, shortLabel: 'עלילה', title: 'שם הסיפור, הגיבור ונקודת הפתיחה', subtitle: 'מי הגיבור או הגיבורה של הסיפור, ומה קורה ברגע שפותחים את הספר?' },
      { num: 2, shortLabel: 'ז׳אנר', title: 'ז׳אנר והשראה לסיפור', subtitle: 'האם הסיפור מבוסס על סיפור/ספר מוכר או הרפתקה שהמצאתם מאפס?' },
      { num: 3, shortLabel: 'סגנון', title: 'מבנה הספר ונקודת המבט', subtitle: 'בחרו איך הקוראים חווים את הסצנות (ספר מאויר או חוויה בגוף ראשון)' },
      { num: 4, shortLabel: 'דילמה', title: 'הדילמות, הסכנה והסופים', subtitle: 'מה עוצר את הגיבור, איך מנצחים, ואילו תפניות עלולות לקרות?' },
      { num: 5, shortLabel: 'מסלולים', title: '3 מסלולי קריאה וסופים', subtitle: 'תכננו מסלול קצר, מסלול הרפתקה ומסלול סודי/מאתגר' },
      { num: 6, shortLabel: 'איורים', title: 'סגנון האיורים והאווירה', subtitle: 'בחרו איך ייראו האיורים והרקע של כל פרק' },
      { num: 7, shortLabel: 'קריאה', title: 'ניווט והקדמה לקוראים', subtitle: 'איך בוחרים בהמשך העלילה ומה כתוב בכריכת הסיפור?' },
    ],
    fields: {
      nameLabel: 'שם הסיפור',
      namePlaceholder: 'למשל: התעלומה של הדלת הכחולה',
      summaryLabel: 'תקציר הפתיחה והדמות הראשית (1–2 משפטים)',
      summaryPlaceholder: 'למשל: נועה מוצאת מפתח נוצץ בחצר בית הספר שמוביל למסדרון סודי מלא דלתות.',
      realWorldYesTitle: 'השראה מספר, אגדה או אירוע אמיתי',
      realWorldYesHint: 'למשל: ספר מתח, טיול שנתי או סיפור עם טוויסט',
      realWorldNoTitle: 'עולם בדיוני מקורי לגמרי',
      realWorldNoHint: 'עלילה שהמצאנו מהדמיון שלנו',
      realWorldInputLabel: 'מה ההשראה לסיפור?',
      realWorldInputPlaceholder: 'למשל: הארי פוטר / משלי שועלים / סיפור בלשים בכיתה',
      twistInputLabel: 'איך הבחירות של הקורא משנות את הסיפור?',
      twistInputPlaceholder: 'למשל: בכל פרק יש 2 החלטות שמובילות לחדר אחר ולסוף מפתיע שונה',
      originalConfirmedText: 'נהדר! כל צומת בסיפור יאפשר לקוראים לבחור כיוון משלהם.',
      dim2dTitle: 'ספר מאויר קלאסי',
      dim2dDesc: 'איור עשיר בראש העמוד וטקסט קריא ונקי',
      dim3dTitle: 'סיפור קולנועי עם עומק',
      dim3dDesc: 'תפאורת במה אינטראקטיבית המתחלפת עם הבחירות',
      cameraQuestionLabel: 'מאיזו זווית הקורא חווה את הסיפור?',
      cameraOptions: {
        'דרך עיני השחקן': 'גוף ראשון ("אתם נכנסים לחדר...")',
        'מבט מהצד': 'מספר חיצוני שמלווה את הגיבור',
        'מבט מלמעלה': 'מפת מסע עם תחנות בחירה',
      },
      winLabel: 'מהו הסוף המוצלח שרוצים להגיע אליו?',
      winPlaceholder: 'למשל: פותרים את התעלומה, עוזרים לדרקון לחזור הביתה וחוזרים בשלום',
      conflictLabel: 'מהם הצמתים, הדילמות או הסכנות בדרך?',
      conflictPlaceholder: 'למשל: גשר מתנדנד, שומר ששואל חידה ובחירה בין שני שבילים',
      loseLabel: 'מה קורה בבחירה פחות טובה? (תפנית מפתיעה)',
      losePlaceholder: 'למשל: מגיעים למבוי סתום מצחיק ומקבלים אפשרות לחזור צעד אחורה',
      easyLabel: 'מסלול קצר (קריאה קלילה)',
      mediumLabel: 'מסלול הרפתקה (ברירת מחדל)',
      hardLabel: 'מסלול מסתורין מורחב (עם סוף סודי)',
      artStyleLabel: 'סגנון האיור והאווירה',
      characterBgLabel: 'תארו את הדמות הראשית והמקומות בסיפור',
      characterBgPlaceholder: 'למשל: נערה עם פנס ירוק וינשוף על הכתף, בספרייה עתיקה ויער קסום.',
      controlsLabel: 'איך הקורא בוחר ומדפדף?',
      controlsPlaceholder: 'למשל: לחיצה על כרטיסי הבחירה בסוף כל קטע, וכפתור חזרה לפרק הקודם',
      tutorialLabel: 'טקסט לכריכת הפתיחה של הסיפור',
      tutorialPlaceholder: 'כתבו פתיח מסקרן שיופיע לפני הפרק הראשון...',
      autoTutorialBtnLabel: 'נסח לי כריכת פתיחה',
      finishSubmitHint: 'הסיפור מוכן ומפורסם ב-Google Sites? העלו אותו לגלריה שכולם יקראו!',
      finishSubmitBtn: 'הגשת סיפור לפורטל',
    },
    demoLabel: 'מלא דוגמה: סוד הספרייה הכחולה',
    demoState: {
      creationType: 'story',
      currentStep: 7,
      gameName: 'סוד הספרייה הכחולה',
      gameSummary: 'תומר מגלה מדף ספרים נפתח שמוביל לעולם של ספרים חיים, והקוראים בוחרים איזו דלת לפתוח.',
      isRealWorldBased: 'no',
      dimension: '2D',
      cameraView: 'דרך עיני השחקן',
      winCondition: 'מחזירים את דף הזהב האבוד לספר הגדול לפני השקיעה',
      conflictObstacle: 'מדפים משתנים, ינשוף חכם ששואל חידות ושעון חול אוזל',
      loseCondition: 'בחירה שגויה מחזירה את הגיבור לתחילת המסדרון עם רמז חדש',
      easyLevel: '4 פרקים קצרים עם בחירות ברורות והסבר בכל עמוד',
      mediumLevel: '6 פרקים עם 2 סופים אפשריים ורמז אחד נסתר',
      hardLevel: '8 פרקים, 3 סופים שונים וסוד חבוי שפותח את הסוף האמיתי',
      artStyle: 'עולם הטבע',
      characterAndBg: 'ילד עם תיק גב כחול ופנס, בתוך ספרייה עתיקה עם מנורות חמות ועצים שצומחים מהמדפים.',
      controls: 'כפתורי בחירה גדולים בכל פרק וכפתור "חזור להחלטה הקודמת"',
      tutorialText: 'אתם עומדים מול הדלת הכחולה שבסוף הספרייה. כל בחירה שתעשו תשנה את הסיפור — לאן תפנו קודם?',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: 'generator-step-1',
        friendlyTitle: 'הגיבור ונקודת הזינוק',
        whyItMatters: 'פתיחה מסקרנת גורמת לקוראים לרצות מיד ללחוץ על הבחירה הראשונה.',
        whatToWrite: 'תנו שם לסיפור ותארו את הגיבור ואת הרגע שבו מתחילה ההרפתקה.',
        ageTip: 'התחילו משאלה או הפתעה כבר במשפט הראשון!',
        examples: [
          { id: 's1-door', label: 'הדלת הסודית בחצר', description: 'הרפתקה בית-ספרית', patch: { gameName: 'הדלת הסודית בחצר', gameSummary: 'בזמן ההפסקה, מאיה מוצאת לוח אבן נוצץ מתחת לעץ הזית וצריכה להחליט אם לפתוח אותו.' } },
          { id: 's1-time', label: 'שעון המסע בזמן', description: 'הרפתקה היסטורית', patch: { gameName: 'שעון הקסמים של כיתה ה׳', gameSummary: 'שעון ישן מעביר את הגיבור לתקופת הדינוזאורים, והקוראים עוזרים לו למצוא דרך חזרה.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: 'generator-step-2',
        friendlyTitle: 'סגנון הסיפור וכוח הבחירה',
        whyItMatters: 'חשוב להגדיר איך הבחירות של הקורא באמת משנות את מה שקורה.',
        whatToWrite: 'בחרו השראה או עולם מקורי ותארו איך צמתי הבחירה עובדים.',
        ageTip: '2 כפתורי בחירה בכל סצנה הם האיזון המושלם!',
        examples: [
          { id: 's2-orig', label: 'סיפור הרפתקאות מקורי', description: '2 החלטות בכל צומת', patch: { isRealWorldBased: 'no' } },
          { id: 's2-insp', label: 'השראה מאגדה עם טוויסט', description: 'שינוי עלילה מוכרת', patch: { isRealWorldBased: 'yes', realWorldGame: 'אגדות עם ומשלי שועלים', digitalTwist: 'בכל צומת יש בחירה אמיצה או זהירה שמשנה את הסוף ואת החברים שפוגשים.' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: 'generator-step-3',
        friendlyTitle: 'נקודת המבט של הסיפור',
        whyItMatters: 'גוף ראשון ("אתם פותחים...") מכניס את הקורא ממש לתוך הנעליים של הגיבור.',
        whatToWrite: 'בחרו עיצוב ספר ונקודת מבט אהובה.',
        ageTip: 'גוף ראשון הופך כל תלמיד לגיבור הסיפור.',
        examples: [
          { id: 's3-fp', label: 'ספר מאויר בגוף ראשון', description: 'אתם מחליטים!', patch: { dimension: '2D', cameraView: 'דרך עיני השחקן' } },
          { id: 's3-map', label: 'ספר עם מספר ומפת מסע', description: 'ליווי מנקודת מבט חיצונית', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: 'generator-step-4',
        friendlyTitle: 'דילמות וסופים',
        whyItMatters: 'סיפור בחירות מוצלח חייב החלטות קשות אבל הוגנות.',
        whatToWrite: 'כתבו מה המטרה, אילו מכשולים פוגשים ומה קורה כשטועים.',
        ageTip: 'כדאי תמיד לתת כפתור "חזור לבחירה הקודמת" כשמגיעים למבוי סתום.',
        examples: [
          { id: 's4-ex', label: 'דילמות עם חזרה בטוחה', description: 'אף פעם לא נתקעים', patch: { winCondition: 'מוצאים את המפה השלמה וחוזרים למחנה לפני החשיכה', conflictObstacle: 'נהר שוצף, צומת שבילים בלי שלט וינשוף שומר', loseCondition: 'בחירה מוטעית מציגה סצנה מצחיקה ומחזירה לצומת הקודם' } },
          { id: 's4-rid', label: 'צמתי חברות ושיתוף פעולה', description: 'דילמות חברתיות בכיתה', patch: { winCondition: 'עוזרים לכל הדמויות ביער ומגלים את תיבת האוצר המשותפת', conflictObstacle: 'דילמה אם לעצור לעזור לחבר או למהר קדימה', loseCondition: 'מגיעים לסוף מפתיע עם אפשרות לבדוק גם את הבחירה השנייה' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: 'generator-step-5',
        friendlyTitle: 'אורך המסלולים והסופים',
        whyItMatters: 'חלק מהקוראים אוהבים סיפור מהיר וחלק מחפשים את כל הסופים הסודיים.',
        whatToWrite: 'הגדירו מסלול קצר, מסלול רגיל ומסלול מסתורין.',
        ageTip: 'הבטיחו לפחות 2 סופים שונים לגמרי!',
        examples: [
          { id: 's5-ex', label: '3 סופים ומפת מסלול', description: 'קצר, בינוני ומלא', patch: { easyLevel: '4 פרקים מהירים עד לסוף השמח', mediumLevel: '6 פרקים עם 2 סופים לבחירה', hardLevel: '8 פרקים כולל סוף סודי נסתר' } },
          { id: 's5-young', label: 'מותאם לכיתות א׳–ד׳', description: 'משפטים קצרים ונעימים', patch: { easyLevel: 'סיפור קצר של 3 פרקים עם כפתורי בחירה גדולים', mediumLevel: '5 פרקים עם איסוף פריט אחד בדרך', hardLevel: '7 פרקים עם שני סופים חבויים' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: 'generator-step-6',
        friendlyTitle: 'איורים ואווירה',
        whyItMatters: 'תיאור האווירה והדמות עוזר ליצור איורי רקע יפים לכל פרק.',
        whatToWrite: 'בחרו סגנון ותארו את הגיבור ואת סביבת הסיפור.',
        ageTip: 'דמיינו איך עטיפת הספר תיראה בחנות ספרים!',
        examples: [
          { id: 's6-ex', label: 'יער קסום ומסתורי', description: 'גווני טבע וחום', patch: { artStyle: 'עולם הטבע', characterAndBg: 'גיבורה עם שכמייה צהובה ופנס קסם ביער עתיק עם שבילים מוארים.' } },
          { id: 's6-space', label: 'הרפתקה צבעונית בחלל', description: 'כוכבים וחללית', patch: { artStyle: 'חלל וניאון זוהר', characterAndBg: 'אסטרונאוטית צעירה עם חתול רובוטי בתוך תחנת חלל צבעונית.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: 'generator-step-7',
        friendlyTitle: 'ניווט וכריכת הפתיחה',
        whyItMatters: 'טקסט כריכה קצר מכניס את הקורא לאווירה עוד לפני המילה הראשונה.',
        whatToWrite: 'ציינו איך מדפדפים וכתבו 2 משפטים מסקרנים לכריכה.',
        ageTip: 'סיימו בשאלה פתוחה כמו "האם תיכנסו?"',
        examples: [
          { id: 's7-ex', label: 'כפתורי בחירה + חזרה', description: 'נוח במחשב ובנייד', patch: { controls: 'לחיצה על כרטיסי בחירה גדולים וכפתור התחלה מחדש', tutorialText: 'סיפור שבו אתם כותבים את ההמשך! קראו כל פרק ובחרו באומץ את הצעד הבא.' } },
          { id: 's7-replay', label: 'מעודד קריאה חוזרת לסופים', description: 'גילוי כל הסופים', patch: { controls: 'כפתורי החלטה ברורים וכפתור "חזור צעד" לבדיקת סוף אחר', tutorialText: 'מוכנים להרפתקה? בכל צומת תבחרו כיוון — וכשמסיימים אפשר לחזור ולגלות סוף חדש!' } },
        ],
      },
    },
  },

  {
    id: 'quiz',
    title: 'חידון או טריוויה חכמה לכיתה',
    shortLabel: 'חידון טריוויה',
    explanation:
      'בניית חידון אינטראקטיבי עם שאלות רב-ברירה, רמזים, הסבר חינוכי אחרי כל תשובה, צבירת נקודות ורמות קושי.',
    sampleIdea: 'למשל: טריוויה במדעים, חידון ישראל או חידון הארי פוטר',
    accentTone: 'amber',
    defaultSiteTag: 'חידון וטריוויה',
    nounSingular: 'חידון',
    nounDefinite: 'החידון',
    simulatorTitle: 'תצוגה מקדימה של לוח החידון',
    simulatorTabs: { menu: 'פתיח חידון', tutorial: 'כרטיס שאלה', pause: 'מסך תוצאה' },
    defaults: {
      easyLevel: 'חימום (קל): 5 שאלות בסיסיות ללא טיימר מלחיץ, 2 גלגלי רמז',
      mediumLevel: 'אתגר כיתתי (בינוני): 8 שאלות עם טיימר של 20 שניות ורמז אחד',
      hardLevel: 'אלופי השכבה (קשה): 10 שאלות מתקילות, בונוס רצף (Streak) ו-12 שניות לשאלה',
      controls: 'לחיצה על כפתורי התשובות (1–4) או הקשה על המספרים במקלדת',
      dimension: '2D',
      cameraView: 'מבט מלמעלה',
      artStyle: 'מצויר וצבעוני',
    },
    steps: [
      { num: 1, shortLabel: 'נושא', title: 'שם החידון והנושא המרכזי', subtitle: 'על מה שואלים בחידון ומה השחקנים לומדים ממנו?' },
      { num: 2, shortLabel: 'פורמט', title: 'סגנון השעשועון וגלגלי הצלה', subtitle: 'האם החידון בנוי בסגנון שעשועון מוכר ואילו רמזים מיוחדים יש בו?' },
      { num: 3, shortLabel: 'לוח', title: 'מבנה לוח השאלה והבמה', subtitle: 'בחרו איך נראה לוח השאלות והאפשרויות על המסך' },
      { num: 4, shortLabel: 'חוקים', title: 'מטרות, שאלות מאתגרות וניקוד', subtitle: 'מתי זוכים בגביע, מה מבלבל בשאלות ואיך מגיבים לטעות?' },
      { num: 5, shortLabel: 'רמות', title: '3 רמות קושי לשאלות', subtitle: 'התאימו רמת חימום, רמה כיתתית ורמת אלופים' },
      { num: 6, shortLabel: 'תפאורה', title: 'עיצוב אולפן החידון והדמויות', subtitle: 'בחרו את הסגנון הוויזואלי של הבמה והגביעים' },
      { num: 7, shortLabel: 'מענה', title: 'כפתורי תשובה והסבר למשתתפים', subtitle: 'איך עונים בחידון ומה מופיע במסך ההסבר לפני השאלה הראשונה?' },
    ],
    fields: {
      nameLabel: 'שם החידון',
      namePlaceholder: 'למשל: טריוויית המוח — כמה אתם מכירים את ישראל?',
      summaryLabel: 'מה הנושא של החידון ומי יכול להשתתף? (1–2 משפטים)',
      summaryPlaceholder: 'למשל: חידון של 10 שאלות מפתיעות על בעלי חיים בטבע, עם הסבר קצר ומחכים אחרי כל שאלה.',
      realWorldYesTitle: 'בהשראת שעשועון / משחק טריוויה מוכר',
      realWorldYesHint: 'למשל: מי רוצה להיות מיליונר, קהוט, מונית הכסף',
      realWorldNoTitle: 'חידון מקורי בעיצוב שלנו',
      realWorldNoHint: 'חוקים ובונוסים שהמצאנו לבד',
      realWorldInputLabel: 'איזה שעשועון נתן לכם השראה?',
      realWorldInputPlaceholder: 'למשל: קהוט כיתתי / מי רוצה להיות מיליונר / המרדף',
      twistInputLabel: 'אילו כוחות או גלגלי הצלה הוספתם?',
      twistInputPlaceholder: 'למשל: 50-50 שמוריד 2 תשובות שגויות, נקודות כפולות והסבר מיידי',
      originalConfirmedText: 'מעולה! החידון יכלול לוח שאלות נקי, משוב חכם והסברים אחרי כל תשובה.',
      dim2dTitle: 'לוח שאלות שטוח וחד',
      dim2dDesc: 'ברור לקריאה מהלוח הכיתתי ומכל טלפון',
      dim3dTitle: 'במת שעשועון עם אפקטים',
      dim3dDesc: 'כרטיסי שאלות מוארים ואפקט זרקורים',
      cameraQuestionLabel: 'איך מסודרות השאלות והתשובות?',
      cameraOptions: {
        'מבט מלמעלה': 'רשת 4 כפתורים צבעוניים (א/ב/ג/ד)',
        'מבט מהצד': 'שאלה מול מנחה מאויר בצד המסך',
        'דרך עיני השחקן': 'מסלול שלבים מדרגה-אחר-מדרגה',
      },
      winLabel: 'איך זוכים בגביע או מסיימים בהצלחה?',
      winPlaceholder: 'למשל: צוברים מעל 800 נקודות או עונים נכון על 8 מתוך 10 שאלות',
      conflictLabel: 'מה האתגר בחידון (זמן, תשובות מבלבלות, בונוס רצף)?',
      conflictPlaceholder: 'למשל: טיימר של 15 שניות לשאלה ותשובות דומות שדורשות חשיבה',
      loseLabel: 'מה קורה כשטועים בשאלה?',
      losePlaceholder: 'למשל: לא מקבלים נקודות אבל רואים מיד הסבר של שורה אחת למה התשובה הנכונה נכונה',
      easyLabel: 'רמת חימום (קל)',
      mediumLabel: 'רמה כיתתית (בינוני)',
      hardLabel: 'רמת אלופים (קשה)',
      artStyleLabel: 'סגנון העיצוב של החידון',
      characterBgLabel: 'איך נראית הבמה ואיזו דמות מנחה את החידון?',
      characterBgPlaceholder: 'למשל: ינשוף עם משקפיים שמנחה את החידון באולפן צבעוני עם אורות ניאון ומד ניקוד.',
      controlsLabel: 'איך עונים על השאלות?',
      controlsPlaceholder: 'למשל: לחיצה על כרטיס התשובה (עכבר או מגע) וגם מקשי 1–4 במקלדת',
      tutorialLabel: 'הוראות קצרות למתחרים במסך הפתיחה',
      tutorialPlaceholder: 'כתבו 2 משפטים שמסבירים על הניקוד, הזמן וגלגלי ההצלה...',
      autoTutorialBtnLabel: 'נסח לי הוראות חידון',
      finishSubmitHint: 'החידון מוכן לכיתה? הטמיעו ב-Google Sites והגישו לפורטל!',
      finishSubmitBtn: 'הגשת חידון לפורטל',
    },
    demoLabel: 'מלא דוגמה: טריוויית המדע הגדולה',
    demoState: {
      creationType: 'quiz',
      currentStep: 7,
      gameName: 'טריוויית המדע והטבע',
      gameSummary: 'חידון כיתתי מרתק עם 10 שאלות מפתיעות על בעלי חיים, גוף האדם וכוכבים — כולל הסבר קצר אחרי כל תשובה.',
      isRealWorldBased: 'yes',
      realWorldGame: 'שעשועון טריוויה כיתתי',
      digitalTwist: 'גלגל הצלה 50-50, כפול ניקוד על רצף של 3 תשובות, והסבר לימודי אחרי כל שאלה',
      dimension: '2D',
      cameraView: 'מבט מלמעלה',
      winCondition: 'לענות נכון על לפחות 7 מתוך 10 שאלות ולקבל תעודת מדען מצטיין',
      conflictObstacle: 'טיימר של 20 שניות לשאלה ותשובות מפתיעות שדורשות מחשבה',
      loseCondition: 'בטעות מופיעה תשובה נכונה בצבע ירוק עם הסבר קצר שלומדים ממנו להמשך',
      easyLevel: 'שאלות היכרות בלי טיימר מלחיץ ו-2 גלגלי הצלה',
      mediumLevel: '8 שאלות, 20 שניות לשאלה וגלגל הצלה אחד',
      hardLevel: '10 שאלות מאתגרות, 12 שניות לשאלה וניקוד כפול לרצף',
      artStyle: 'מצויר וצבעוני',
      characterAndBg: 'אולפן טריוויה שמח עם כרוז רובוט חמוד, קונפטי בהצלחות ולוח ניקוד ברור.',
      controls: 'לחיצה על התשובות במחשב/נייד או מקשים 1–4',
      tutorialText: 'מוכנים לאתגר? בחרו רמת קושי, ענו לפני שנגמר השעון והשתמשו ברמז 50-50 כשמתלבטים!',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: 'generator-step-1',
        friendlyTitle: 'שם החידון והנושא',
        whyItMatters: 'נושא מוגדר מייצר שאלות איכותיות, מדויקות ולא סתם כלליות.',
        whatToWrite: 'רשמו שם מגניב ואת הנושא המדויק של השאלות.',
        ageTip: 'כדאי לציין גם לאיזו כיתה מתאים החידון!',
        examples: [
          { id: 'q1-anim', label: 'חידון שיאי בעלי החיים', description: 'מדעים וטבע', patch: { gameName: 'אלופי ממלכת החיות', gameSummary: 'חידון מפתיע על מהירויות, חושים ושיטות הישרדות של בעלי חיים בעולם.' } },
          { id: 'q1-math', label: 'אתגר החשבון המהיר', description: 'חיבור, כפל וחידות', patch: { gameName: 'מועדון המספרים', gameSummary: 'חידון תרגילי חשיבה, חידות לוח הכפל ושעון מהיר לכיתות ג׳–ה׳.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: 'generator-step-2',
        friendlyTitle: 'סגנון וגלגלי הצלה',
        whyItMatters: 'גלגל הצלה והסבר קצר הופכים חידון מחוויה מלחיצה ללמידה כיפית.',
        whatToWrite: 'בחרו השראה או רעיון מקורי, והוסיפו לפחות גלגל הצלה אחד (כמו 50-50 או רמז).',
        ageTip: 'הכי חשוב: אחרי כל שאלה מופיע משפט הסבר קצר!',
        examples: [
          { id: 'q2-5050', label: 'עם רמז 50-50 ובונוס רצף', description: 'הוגן ומרגש', patch: { isRealWorldBased: 'yes', realWorldGame: 'קהוט ושעשועון טריוויה', digitalTwist: 'רמז 50-50 שמוחק 2 תשובות שגויות, בונוס רצף והסבר אחרי כל שאלה.' } },
          { id: 'q2-orig', label: 'חידון מקורי בלי שעון מלחיץ', description: 'מותאם ללמידה רגועה', patch: { isRealWorldBased: 'no' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: 'generator-step-3',
        friendlyTitle: 'לוח השאלות',
        whyItMatters: 'סידור של 4 כפתורים ברורים עובד מצוין גם בסמארטפון וגם על לוח הכיתה.',
        whatToWrite: 'בחרו תצוגה וצורת סידור של הכפתורים.',
        ageTip: 'רשת 4 כפתורים צבעוניים היא הנוחה ביותר.',
        examples: [
          { id: 'q3-grid', label: 'לוח 4 כפתורים נקי', description: 'קריא בכל מסך', patch: { dimension: '2D', cameraView: 'מבט מלמעלה' } },
          { id: 'q3-host', label: 'במת אולפן עם מנחה בצד', description: 'אווירת שעשועון', patch: { dimension: '3D', cameraView: 'מבט מהצד' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: 'generator-step-4',
        friendlyTitle: 'ניקוד ומשוב על טעויות',
        whyItMatters: 'טעות בחידון חינוכי היא רגע של גילוי — לא פסילה!',
        whatToWrite: 'הגדירו יעד הצלחה, זמן/קושי, ומה לומדים כשטועים.',
        ageTip: 'הראו בסוף תעודה או דירוג נחמד במקום "הפסדת".',
        examples: [
          { id: 'q4-ex', label: 'משוב מלמד בלי תסכול', description: 'הסבר בכל תשובה', patch: { winCondition: 'מסיימים את 10 השאלות ומקבלים מדליה לפי הניקוד', conflictObstacle: 'טיימר של 20 שניות ותשובות מסיחות חכמות', loseCondition: 'כשטועים מוצגת התשובה הנכונה עם הסבר קצר וממשיכים לשאלה הבאה' } },
          { id: 'q4-cert', label: 'ציוני אבני דרך ותעודה', description: 'תגמול על למידה', patch: { winCondition: 'צוברים מעל 700 נקודות וזוכים בתעודת מומחה לכיתה', conflictObstacle: 'שאלות בונוס כפולות ורמז מוגבל אחד', loseCondition: 'רואים משפט חיזוק והסבר קצר שלומדים ממנו' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: 'generator-step-5',
        friendlyTitle: '3 רמות של שאלות',
        whyItMatters: 'מאפשר להשתמש בחידון גם לחימום וגם לאלופי השכבה.',
        whatToWrite: 'הגדירו הבדל במספר השאלות, זמן החשיבה והקושי.',
        ageTip: 'בקל מומלץ לבטל את הלחץ של השעון!',
        examples: [
          { id: 'q5-ex', label: 'חימום, כיתתי ואלופים', description: 'התאמה לכל הכיתות', patch: { easyLevel: '5 שאלות קלות בלי שעון עצר', mediumLevel: '8 שאלות, 20 שניות לשאלה', hardLevel: '10 שאלות מאתגרות, 12 שניות לשאלה' } },
          { id: 'q5-grades', label: 'מכיתות א׳–ג׳ עד ה׳–ו׳', description: 'הדרגה ברמת השפה והקושי', patch: { easyLevel: '5 שאלות קצרות וברורות עם 2 רמזים', mediumLevel: '8 שאלות ידע כללי ורמז 50-50 אחד', hardLevel: '10 שאלות עומק עם בונוס רצף של 3 תשובות' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: 'generator-step-6',
        friendlyTitle: 'אולפן ומנחה',
        whyItMatters: 'מנחה חמוד ואולפן צבעוני עושים חשק לענות על עוד שאלה.',
        whatToWrite: 'בחרו סגנון ותארו את המנחה ולוח השאלה.',
        ageTip: 'שלבו צבעים רגועים ללוח השאלה כדי שהאותיות יהיו קלות לקריאה.',
        examples: [
          { id: 'q6-ex', label: 'אולפן חכם עם ינשוף מנחה', description: 'קריא ושמח', patch: { artStyle: 'מצויר וצבעוני', characterAndBg: 'ינשוף חכם עם כובע אקדמי על רקע אולפן כחול כהה עם כוכבים וניקוד זהוב.' } },
          { id: 'q6-space', label: 'רובוט טריוויה בגלקסיה', description: 'אולפן ניאון', patch: { artStyle: 'חלל וניאון זוהר', characterAndBg: 'רובוט ידידותי בחללית מוארת עם כפתורי תשובה זוהרים וברורים.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: 'generator-step-7',
        friendlyTitle: 'שליטה והוראות למשחק',
        whyItMatters: 'מסביר תוך רגע את החוקים לפני שהשעון מתחיל לרוץ.',
        whatToWrite: 'ציינו איך בוחרים תשובה וכתבו הזמנה לחידון.',
        ageTip: 'אפשרו גם לחיצה בעכבר/אצבע וגם מקשי 1–4!',
        examples: [
          { id: 'q7-ex', label: 'מגע + מקלדת והסבר קצר', description: 'מוכן לכיתה', patch: { controls: 'לחיצה על כפתורי א/ב/ג/ד במסך או מקשי 1–4', tutorialText: 'ענו כמה שיותר מהר, אספו נקודות והשתמשו ברמז 50-50 כשצריך!' } },
          { id: 'q7-tap', label: 'לחיצה קלה במובייל ובטאבלט', description: 'לכיתות א׳–ד׳', patch: { controls: 'לחיצה ישירה על התשובה הנכונה בעכבר או באצבע', tutorialText: 'בחרו רמה, קראו כל שאלה בנחת ולחצו על התשובה שלדעתכם נכונה!' } },
        ],
      },
    },
  },

  {
    id: 'poster',
    title: 'כרזה אינטראקטיבית / אינפוגרפיקה לחקר נושא',
    shortLabel: 'כרזה ואינפוגרפיקה',
    explanation:
      'יצירת לוח מידע חזותי ולחיץ לחקר נושא (מדעי, היסטורי או חברתי) שבו לחיצה על אזורים שונים פותחת הסברים, נתונים והשוואות.',
    sampleIdea: 'למשל: אנטומיה של צמח, מערכת המים בישראל או זכויות הילד',
    accentTone: 'emerald',
    defaultSiteTag: 'כרזה ומידע',
    nounSingular: 'כרזה אינטראקטיבית',
    nounDefinite: 'הכרזה',
    simulatorTitle: 'תצוגה מקדימה של הכרזה האינטראקטיבית',
    simulatorTabs: { menu: 'שער הכרזה', tutorial: 'מוקדי מידע', pause: 'מפת נתונים' },
    defaults: {
      easyLevel: 'שכבה 1 · מבט מהיר: 4 מוקדים גדולים עם הסבר של משפט אחד לכל מוקד',
      mediumLevel: 'שכבה 2 · נתונים והשוואה: מספרים מעניינים, תרשים עמודות פשוט ועובדות שיא',
      hardLevel: 'שכבה 3 · חקר מתקדם: קשרי סיבה ותוצאה + שאלת חשיבה אחת למבקרים',
      controls: 'לחיצה על נקודות המידע הזוהרות בכרזה וכפתורי סינון נושאים למעלה',
      dimension: '2D',
      cameraView: 'מבט מלמעלה',
      artStyle: 'עולם הטבע',
    },
    steps: [
      { num: 1, shortLabel: 'נושא', title: 'כותרת הכרזה והמסר המרכזי', subtitle: 'מה הנושא שהכרזה מציגה במבט ראשון, ומה לומדים ממנה?' },
      { num: 2, shortLabel: 'מקור', title: 'השראה וסוג הנתונים בכרזה', subtitle: 'האם הכרזה מבוססת על מחקר/מפה מוכרת או רעיון עיצובי מקורי?' },
      { num: 3, shortLabel: 'פריסה', title: 'פריסת לוח האינפוגרפיקה', subtitle: 'בחרו איך הלוח מסודר ואיך חושפים בו מוקדי מידע' },
      { num: 4, shortLabel: 'מוקדים', title: 'מוקדים לחיצים, עובדה מפתיעה ואתגר', subtitle: 'מה נפתח בלחיצה על הכרזה, איזו שאלה היא בודקת ואיך בודקים הבנה?' },
      { num: 5, shortLabel: 'שכבות', title: '3 שכבות גילוי בכרזה', subtitle: 'הגדירו מבט מהיר, נתונים מעמיקים ואתגר חשיבה' },
      { num: 6, shortLabel: 'עיצוב', title: 'השפה הגרפית ואיור המרכז', subtitle: 'בחרו סגנון איור וצבעים שיהפכו את הכרזה למגנט לעיניים' },
      { num: 7, shortLabel: 'סיור', title: 'הנחיות סיור בכרזה וכפתורים', subtitle: 'איך מסיירים בכרזה ומה כתוב בתיבת הפתיחה?' },
    ],
    fields: {
      nameLabel: 'כותרת הכרזה / האינפוגרפיקה',
      namePlaceholder: 'למשל: סודות מחזור המים בטבע',
      summaryLabel: 'מה הכרזה מסבירה ב-1–2 משפטים?',
      summaryPlaceholder: 'למשל: לוח מאויר ולחיץ שמראה איך המים עוברים מהים לעננים, לגשם ולנחלים.',
      realWorldYesTitle: 'בהשראת מפה, תרשים או לוח קיים',
      realWorldYesHint: 'למשל: ספר מדע, מפת ארץ ישראל או פוסטר כיתתי',
      realWorldNoTitle: 'מבנה אינפוגרפיקה מקורי',
      realWorldNoHint: 'עיצוב עצמאי מהיסוד',
      realWorldInputLabel: 'איזה תרשים או נושא לימודי שימש השראה?',
      realWorldInputPlaceholder: 'למשל: תרשים של צמח / מפת הגליל / לוח חגים',
      twistInputLabel: 'מה קורה כשלוחצים על מוקדים בכרזה?',
      twistInputPlaceholder: 'למשל: כל נקודה נפתחת עם כרטיס הסבר, מד גובה ואנימציה קצרה',
      originalConfirmedText: 'מעולה! הכרזה תיבנה כלוח מידע אינטראקטיבי בהיר ונוח ללחיצה.',
      dim2dTitle: 'לוח אינפוגרפיקה שטוח',
      dim2dDesc: 'הצגה ברורה כמו פוסטר דיגיטלי חכם',
      dim3dTitle: 'לוח שכבות עם עומק',
      dim3dDesc: 'חלונות מידע צפים מעל התרשים הראשי',
      cameraQuestionLabel: 'איך הלוח בנוי על המסך?',
      cameraOptions: {
        'מבט מלמעלה': 'תמונה מרכזית אחת עם נקודות לחיצות מסביב',
        'מבט מהצד': 'ציר התפתחות או ציר זמן מימין לשמאל',
        'דרך עיני השחקן': 'מסלול שלבים ממוספר 1 ← 2 ← 3',
      },
      winLabel: 'מה הצופה אמור להבין עד שיסיים לעבור על הכרזה?',
      winPlaceholder: 'למשל: את 4 השלבים של מחזור המים ולמה חשוב לחסוך במים',
      conflictLabel: 'איזו שאלה מפתיעה או נתון מסקרן עומדים במרכז?',
      conflictPlaceholder: 'למשל: האם ידעתם שאותן טיפות מים קיימות בכדור הארץ מיליוני שנים?',
      loseLabel: 'איזה אתגר בדיקה קצר משולב בכרזה?',
      losePlaceholder: 'למשל: מיני-משחק התאמה של שם לחלק המתאים בתרשים',
      easyLabel: 'שכבה 1 · מבט מהיר (כותרת ומשפט)',
      mediumLabel: 'שכבה 2 · נתונים ועובדות מפתיעות',
      hardLabel: 'שכבה 3 · העמקה וקשרי סיבה-תוצאה',
      artStyleLabel: 'הסגנון הגרפי של הכרזה',
      characterBgLabel: 'מהו האיור המרכזי של הכרזה ומה הרקע?',
      characterBgPlaceholder: 'למשל: איור צבעוני של הר, נהר ועננים בשמיים, עם סמלים זוהרים בכל תחנה.',
      controlsLabel: 'איך מסיירים בכרזה?',
      controlsPlaceholder: 'למשל: לחיצה על נקודות המידע הממוספרות וכפתור "הצג הכול"',
      tutorialLabel: 'טקסט קצר בתיבת ההסבר למעלה',
      tutorialPlaceholder: 'כתבו משפט אחד שמזמין ללחוץ על נקודות המידע...',
      autoTutorialBtnLabel: 'נסח לי הדרכת סיור',
      finishSubmitHint: 'סיימתם להפיק את הכרזה והטמעתם ב-Google Sites? שתפו עם כל בית הספר!',
      finishSubmitBtn: 'הגשת כרזה לפורטל',
    },
    demoLabel: 'מלא דוגמה: איך צומח עץ?',
    demoState: {
      creationType: 'poster',
      currentStep: 7,
      gameName: 'מפת הגוף של העץ — מהשורש ועד הצמרת',
      gameSummary: 'כרזה אינטראקטיבית שלוחצים בה על כל חלק של העץ כדי לגלות מה תפקידו בטבע.',
      isRealWorldBased: 'yes',
      realWorldGame: 'תרשים חלקי הצמח במדעים',
      digitalTwist: 'אנימציה של מעבר מים מהשורשים לעלים בלחיצה על כל תחנה',
      dimension: '2D',
      cameraView: 'מבט מלמעלה',
      winCondition: 'להכיר את 5 החלקים המרכזיים של העץ והקשר ביניהם',
      conflictObstacle: 'איך עצים מעלים מים לגובה של בניין בן 10 קומות בלי משאבה?',
      loseCondition: 'משימת התאמה קצרה: התאם כל תפקיד לחלק המתאים בעץ',
      easyLevel: '5 כרטיסי הסבר קצרים לשורשים, גזע, ענפים, עלים ופרחים',
      mediumLevel: 'נתונים מפתיעים על כמות החמצן שעץ אחד מייצר בשנה',
      hardLevel: 'הסבר פוטוסינתזה פשוט + שאלת מחשבה לחקר המשך',
      artStyle: 'עולם הטבע',
      characterAndBg: 'עץ אלון גדול ויפה במרכז הכרזה על רקע גבעה ירוקה ושמיים בהירים עם כפתורי מידע צבעוניים.',
      controls: 'לחיצה על הסמלים שעל העץ וכפתור "בדוק את עצמך"',
      tutorialText: 'לחצו על כל נקודה זוהרת על העץ כדי לגלות איך הוא שותה, נושם ומייצר לנו חמצן!',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: 'generator-step-1',
        friendlyTitle: 'כותרת ומסר הכרזה',
        whyItMatters: 'באינפוגרפיקה טובה רואים מיד על מה מדובר עוד לפני שקוראים.',
        whatToWrite: 'בחרו כותרת מדויקת ותקציר של משפט-שניים.',
        ageTip: 'כרזה עונה הכי טוב על "איך זה עובד?" או "5 דברים על...".',
        examples: [
          { id: 'po1-water', label: 'מחזור המים בטבע', description: 'מדעי כדור הארץ', patch: { gameName: 'מסע טיפת המים — מחזור המים', gameSummary: 'כרזה לחיצה שמדגימה התאדות, עיבוי, גשם וזרימה לנחלים בצורה חזותית.' } },
          { id: 'po1-rights', label: 'זכויות הילד בבית הספר', description: 'חברה וקהילה', patch: { gameName: 'הכרזה שלנו — זכויות וחובות בכיתה', gameSummary: 'אינפוגרפיקה שמציגה 5 ערכים מרכזיים בכיתה עם דוגמאות מהיומיום.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: 'generator-step-2',
        friendlyTitle: 'מה לחיץ בכרזה?',
        whyItMatters: 'במקום לדחוס הכול בבת אחת, ההסברים קופצים רק כשלוחצים עליהם!',
        whatToWrite: 'תארו את ההשראה ואיזו פעולה תתרחש בלחיצה.',
        ageTip: '4–6 נקודות לחיצות זה המספר הכי נוח לעיניים.',
        examples: [
          { id: 'po2-pop', label: 'נקודות חמות עם כרטיס קופץ', description: 'נקי ומסודר', patch: { isRealWorldBased: 'no' } },
          { id: 'po2-map', label: 'תרשים מדעי + השוואת נתונים', description: 'מבוסס חומר לימוד', patch: { isRealWorldBased: 'yes', realWorldGame: 'תרשים מספרי המדעים', digitalTwist: 'לחיצה על כל מוקד פותחת כרטיס "הידעת?" ותנועה עדינה של התהליך.' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: 'generator-step-3',
        friendlyTitle: 'מבנה הלוח',
        whyItMatters: 'פריסה נכונה מתאימה לסוג המידע: ציר זמן להיסטוריה, תמונה מרכזית למדעים.',
        whatToWrite: 'בחרו בין תמונה מרכזית, ציר זמן או שלבים ממוספרים.',
        ageTip: 'ליומן היסטורי בחרו "ציר התפתחות"; לגוף האדם/טבע בחרו "תמונה מרכזית".',
        examples: [
          { id: 'po3-center', label: 'איור מרכזי + נקודות מסביב', description: 'קלאסי למדעים', patch: { dimension: '2D', cameraView: 'מבט מלמעלה' } },
          { id: 'po3-timeline', label: 'ציר התפתחות מימין לשמאל', description: 'מצוין לתהליכים והיסטוריה', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: 'generator-step-4',
        friendlyTitle: 'שאלה מפתיעה ובדיקה',
        whyItMatters: 'נתון מפתיע הופך כרזה מלוח מידע רגיל לפריט שכולם זוכרים.',
        whatToWrite: 'ציינו מה מבינים, איזו עובדה מפתיעה בולטת, ואיך בודקים בסיום.',
        ageTip: 'הוסיפו "הידעת?" אחד בולט!',
        examples: [
          { id: 'po4-ex', label: 'עובדת שיא + התאמה קצרה', description: 'זכור ופעיל', patch: { winCondition: 'להבין את כל שלבי התהליך לפי הסדר', conflictObstacle: 'שאלת הידעת: מה קורה כשחלק אחד בשרשרת חסר?', loseCondition: 'משחקון קצר בסוף של התאמת תוויות לחלקים' } },
          { id: 'po4-compare', label: 'השוואת נתונים + אמת/שקר', description: 'מעודד חשיבה ביקורתית', patch: { winCondition: 'להכיר 4 נתונים מרכזיים ולדעת להסביר אותם במילים שלנו', conflictObstacle: 'איזה נתון מפתיע שובר את מה שרובנו חשבנו?', loseCondition: 'כרטיסיית אמת/שקר בסיום הכרזה' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: 'generator-step-5',
        friendlyTitle: '3 שכבות גילוי',
        whyItMatters: 'עוזר גם לקורא שרוצה מבט מהיר וגם למי שרוצה לחקור לעומק.',
        whatToWrite: 'פרטו מה מופיע במבט מהיר, בנתונים ובהעמקה.',
        ageTip: 'במבט מהיר כתבו רק 4–5 מילים בכותרת.',
        examples: [
          { id: 'po5-ex', label: '3 שכבות מסודרות (מדע)', description: 'מבט מהיר עד חקר', patch: { easyLevel: '5 כותרות צבעוניות עם תמונה', mediumLevel: 'נתונים והשוואה ברורה במספרים', hardLevel: 'שאלת סיבה-תוצאה לחקר עצמאי' } },
          { id: 'po5-soc', label: 'שכבות לנושא חברתי/היסטורי', description: 'מושגים, דוגמאות ודיון', patch: { easyLevel: 'מושגי יסוד ברורים בשפה נגישה', mediumLevel: 'דוגמאות אמיתיות מבית הספר והארץ', hardLevel: 'דילמה קצרה לדיון בכיתה' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: 'generator-step-6',
        friendlyTitle: 'איור וצבעוניות',
        whyItMatters: 'איור מרכזי גדול וברור מחזיק את כל הכרזה.',
        whatToWrite: 'בחרו סגנון ותארו את הציור המרכזי שבכרזה.',
        ageTip: 'שימו רקע בהיר או נקי מאחורי הטקסטים הקופצים!',
        examples: [
          { id: 'po6-ex', label: 'איור טבע נקי ובהיר', description: 'נעים לקריאה', patch: { artStyle: 'עולם הטבע', characterAndBg: 'תרשים צבעוני גדול במרכז על רקע קרם בהיר עם אייקונים ממוספרים.' } },
          { id: 'po6-pop', label: 'פוסטר כיתתי צבעוני', description: 'אייקונים בולטים', patch: { artStyle: 'מצויר וצבעוני', characterAndBg: 'לוח אינפוגרפיקה עם תגי צבע מובחנים, חיצים ברורים וכרטיסים פתוחים.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: 'generator-step-7',
        friendlyTitle: 'הדרכת סיור קצרה',
        whyItMatters: 'מכוונת את הקורא מה ללחוץ בשנייה הראשונה.',
        whatToWrite: 'כתבו משפט קצר המזמין ללחוץ על הנקודות בכרזה.',
        ageTip: 'לחיצה על "נסח לי הדרכת סיור" תיצור טיוטה מוכנה!',
        examples: [
          { id: 'po7-ex', label: 'לחיצה על הנקודות הזוהרות', description: 'פשוט לכל גיל', patch: { controls: 'לחיצה על הנקודות הממוספרות וכפתור השוואה', tutorialText: 'לחצו על כל נקודה בכרזה כדי לפתוח עובדות מפתיעות, ובסוף נסו את שאלת האתגר!' } },
          { id: 'po7-order', label: 'סיור ממוספר לפי סדר 1–5', description: 'מעולה לציר התפתחות', patch: { controls: 'לחיצה לפי מספרים 1 עד 5 או סינון נושאים למעלה', tutorialText: 'עקבו אחרי המספרים מ-1 ועד הסוף כדי לגלות את הסיפור המלא של התהליך!' } },
        ],
      },
    },
  },

  {
    id: 'escape-room',
    title: 'חדר בריחה דיגיטלי וחידות לשכבה',
    shortLabel: 'חדר בריחה',
    explanation:
      'הרפתקת מנעולים, קודים סודיים ורמזים חבויים בחדרים שונים שבה הקבוצה פותרת חידות ופורצת החוצה בזמן.',
    sampleIdea: 'למשל: מפתח המעבדה הנעולה, סוד הכיתה או משימת סייבר',
    accentTone: 'violet',
    defaultSiteTag: 'חדר בריחה',
    nounSingular: 'חדר בריחה',
    nounDefinite: 'חדר הבריחה',
    simulatorTitle: 'תצוגה מקדימה של חדר הבריחה',
    simulatorTabs: { menu: 'סיפור החדר', tutorial: 'חידה ומנעול', pause: 'רמז וספירה' },
    defaults: {
      easyLevel: 'חימום: 3 מנעולים פשוטים עם רמז פתוח ובלי הגבלת זמן מלחיצה',
      mediumLevel: 'קלאסי: 4 חדרים, שילוב חידות מילים ומספרים ו-2 כפתורי רמז',
      hardLevel: 'אלופים: 5 מנעולים מוצפנים, טיימר סופר לאחור והטעיות חכמות',
      controls: 'לחיצה לבדיקת חפצים בחדר והקלדת קודים במנעולים הדיגיטליים',
      dimension: '2D',
      cameraView: 'דרך עיני השחקן',
      artStyle: 'חלל וניאון זוהר',
    },
    steps: [
      { num: 1, shortLabel: 'עלילה', title: 'שם חדר הבריחה והסיפור הפותח', subtitle: 'איפה ננעלנו ומה חייבים לפצח כדי לצאת?' },
      { num: 2, shortLabel: 'תמה', title: 'השראה וטכנולוגיית החדר', subtitle: 'האם החדר מבוסס על מקום מוכר או עולם מסתורי מקורי?' },
      { num: 3, shortLabel: 'חדרים', title: 'מבנה החדרים ונקודת החקירה', subtitle: 'איך מסיירים בחדר ומוצאים חפצים מוסתרים?' },
      { num: 4, shortLabel: 'מנעולים', title: 'המנעולים, החידות והטיימר', subtitle: 'איך משתחררים, אילו חידות עוצרות אותנו ומתי הזמן אוזל?' },
      { num: 5, shortLabel: 'רמות', title: '3 רמות קושי של חידות ורמזים', subtitle: 'התאמה לכיתות הצעירות, לשכבה ולאלופי חידות' },
      { num: 6, shortLabel: 'תפאורה', title: 'עיצוב החדר והחפצים הסודיים', subtitle: 'מה רואים בחדר ואילו רמזים חזותיים מוחבאים בו?' },
      { num: 7, shortLabel: 'הדרכה', title: 'פקדי חיפוש ותדריך כניסה', subtitle: 'איך לוחצים על חפצים ובודקים קוד, ומה כתוב בתדריך הפתיחה?' },
    ],
    fields: {
      nameLabel: 'שם חדר הבריחה',
      namePlaceholder: 'למשל: המעבדה הסגורה של פרופסור לייט',
      summaryLabel: 'סיפור המסגרת: איפה נתקענו ומה המשימה? (1–2 משפטים)',
      summaryPlaceholder: 'למשל: דלת המעבדה ננעלה מבפנים ויש לפצח 4 קודים סודיים בעזרת החפצים שעל השולחן כדי לפתוח אותה.',
      realWorldYesTitle: 'בהשראת מקום אמיתי / חדר בריחה מוכר',
      realWorldYesHint: 'למשל: ספריית בית הספר, מוזיאון, חללית',
      realWorldNoTitle: 'עולם חידות מקורי מאפס',
      realWorldNoHint: 'סיפור ומנעולים שהמצאנו לבד',
      realWorldInputLabel: 'איזה מקום או נושא לימודי נתן השראה?',
      realWorldInputPlaceholder: 'למשל: מעבדת המדעים / מוזיאון עתיקות / חדר מחשבים',
      twistInputLabel: 'איזה פטנט דיגיטלי הפך את החידות למיוחדות?',
      twistInputPlaceholder: 'למשל: מנעול צבעים, פנס שמגלה כתב סתר ופיצוח צופן א-ב',
      originalConfirmedText: 'מגניב! נבנה רצף מנעולים סודי שהשחקנים מפצחים צעד אחר צעד.',
      dim2dTitle: 'חדר מאויר אינטראקטיבי (2D)',
      dim2dDesc: 'סורקים את הקירות והשולחן בלחיצה ברורה',
      dim3dTitle: 'חדר עומק מסתורי (3D)',
      dim3dDesc: 'תחושה של תנועה בין אזורים וחדרים',
      cameraQuestionLabel: 'איך מסיירים בין החידות?',
      cameraOptions: {
        'דרך עיני השחקן': 'מבט ישיר אל תוך החדר והחפצים',
        'מבט מהצד': 'מעבר בין 4 קירות החדר ימינה/שמאלה',
        'מבט מלמעלה': 'מפה של חדרי המבנה מלמעלה',
      },
      winLabel: 'איך משלימים את הבריחה ומנצחים?',
      winPlaceholder: 'למשל: פותחים את כל 4 המנעולים ומשיגים את מפתח היציאה הזהוב',
      conflictLabel: 'אילו מנעולים, הטעיות או צפנים מחכים בדרך?',
      conflictPlaceholder: 'למשל: מנעול 4 ספרות, פאזל צורות, חידת חשבון ומנעול מילה סודית',
      loseLabel: 'מה קורה כשנגמר הזמן או טועים בקוד?',
      losePlaceholder: 'למשל: מופיע רמז אוטומטי שמונע להיתקע, או ספירה מחדש אם השעון מגיע ל-0',
      easyLabel: 'מצב חימום (קל · יותר רמזים)',
      mediumLabel: 'מצב כיתתי (בינוני · מאוזן)',
      hardLabel: 'מצב אלופים (קשה · מוגבל בזמן)',
      artStyleLabel: 'סגנון התפאורה והאווירה',
      characterBgLabel: 'תארו את מראה החדר ואת החפצים שיש בו',
      characterBgPlaceholder: 'למשל: מעבדה כהה עם מבחנות זוהרות, לוח מחיק עם כתב סתר, כספת מתכת ושעון דיגיטלי.',
      controlsLabel: 'איך מפעילים חפצים ומנעולים?',
      controlsPlaceholder: 'למשל: לחיצה לאיסוף חפץ, גרירה או הקלדת קוד במנעול וכפתור "קבל רמז"',
      tutorialLabel: 'תדריך הפתיחה לצוות הפורצים',
      tutorialPlaceholder: 'כתבו 2 משפטים שמסבירים איך מחפשים רמזים ומקישים קודים...',
      autoTutorialBtnLabel: 'נסח לי תדריך כניסה',
      finishSubmitHint: 'חדר הבריחה מוכן לבדיקה על ידי החברים? הגישו לפורטל!',
      finishSubmitBtn: 'הגשת חדר בריחה לפורטל',
    },
    demoLabel: 'מלא דוגמה: הצופן של תחנת הירח',
    demoState: {
      creationType: 'escape-room',
      currentStep: 7,
      gameName: 'הצופן של תחנת הירח',
      gameSummary: 'דלת יציאת החירום של תחנת הירח ננעלה! סרקו את החדר, פצחו 4 חידות ותפתחו את השער בזמן.',
      isRealWorldBased: 'yes',
      realWorldGame: 'חדר בריחה כיתתי',
      digitalTwist: 'פנס אולטרה-סגול שמאיר קוד סודי על הקיר וכפתור רמז חכם',
      dimension: '2D',
      cameraView: 'דרך עיני השחקן',
      winCondition: 'פותחים את 4 המנעולים (צבעים, ספרות, מילה, כוכבים) ומפעילים את כפתור היציאה',
      conflictObstacle: '4 מנעולים שונים, שעון עצר של 10 דקות וחפצים מטעים על השולחן',
      loseCondition: 'כשמכניסים קוד שגוי יש המתנה קצרה ואפשר לבקש רמז חופשי',
      easyLevel: '3 מנעולים פשוטים ורמז זמין בכל רגע ללא שעון מלחיץ',
      mediumLevel: '4 מנעולים מגוונים ו-10 דקות עם 3 רמזים',
      hardLevel: '5 מנעולים מוצפנים ו-6 דקות בלבד עם רמז אחד',
      artStyle: 'חלל וניאון זוהר',
      characterAndBg: 'חדר בקרה עתידני עם מסכים כחולים זוהרים, ארגז כלים נעול וחלון אל הירח.',
      controls: 'לחיצה על חפצים בחדר כדי לבדוק או לאסוף, והקלדת קוד בכפתורי המנעול',
      tutorialText: 'הסתכלו היטב על המסכים, הלוח והשולחן — כל פרט יכול להסתיר חלק מהקוד. בהצלחה ביציאה!',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: 'generator-step-1',
        friendlyTitle: 'עלילת חדר הבריחה',
        whyItMatters: 'סיפור פתיחה קצר נותן מיד תחושת מתח ומטרה ברורה.',
        whatToWrite: 'תנו שם לחדר וספרו איפה נמצאים ומה צריך לפתוח.',
        ageTip: '3–4 מנעולים זה האורך המושלם לחדר בריחה בכיתה!',
        examples: [
          { id: 'e1-lib', label: 'תעלומת המוזיאון הנעול', description: 'היסטוריה ומסתורין', patch: { gameName: 'השעה הסגורה במוזיאון', gameSummary: 'שערי המוזיאון נסגרו בערב ועליכם למצוא 4 רמזים בין הפסלים כדי לפתוח את דלת היציאה.' } },
          { id: 'e1-cyber', label: 'משימת סייבר ובטיחות ברשת', description: 'מחשבים וחשיבה', patch: { gameName: 'לשחרר את מחשב הכיתה', gameSummary: 'המחשב המרכזי ננעל בסיסמה סודית! פצחו 4 אתגרי רשת בטוחה כדי לשחרר את הקוד.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: 'generator-step-2',
        friendlyTitle: 'השראה וטוויסט טכנולוגי',
        whyItMatters: 'כלים כמו פנס סודי או מנעול צבעים הופכים חדר בריחה דיגיטלי למיוחד.',
        whatToWrite: 'בחרו תמה והציעו טוויסט דיגיטלי מפתיע.',
        ageTip: 'אפשר לחבר חידות מחשבון, אנגלית או מדעים!',
        examples: [
          { id: 'e2-uv', label: 'פנס כתב סתר + מנעולים', description: 'קסם דיגיטלי', patch: { isRealWorldBased: 'yes', realWorldGame: 'חדר בריחה כיתתי', digitalTwist: 'פנס שמגלה רמזים מוסתרים על הקיר ותיבת רמזים אוטומטית.' } },
          { id: 'e2-orig', label: 'מבוך מנעולים מקורי מאפס', description: 'המצאה עצמאית', patch: { isRealWorldBased: 'no' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: 'generator-step-3',
        friendlyTitle: 'תצוגת החדר והקירות',
        whyItMatters: 'קובע איך מנווטים בין האזורים לחיפוש רמזים.',
        whatToWrite: 'בחרו מבט ישיר לחדר או מעבר בין קירות.',
        ageTip: 'מעבר בין 3–4 אזורים נותן הרגשה של חדר אמיתי.',
        examples: [
          { id: 'e3-view', label: 'מבט ישיר לתוך החדר', description: 'ברור וקל לסריקה', patch: { dimension: '2D', cameraView: 'דרך עיני השחקן' } },
          { id: 'e3-walls', label: 'מעבר בין 4 קירות החדר', description: 'חיפוש סביב החדר', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: 'generator-step-4',
        friendlyTitle: 'סוגי מנעולים והוגנות',
        whyItMatters: 'מגוון מנעולים (מספרים, מילה, צבעים) שומר על עניין גבוה.',
        whatToWrite: 'כתבו מה פותח את החדר, איזה חידות מחכות, ואיך הרמז עוזר אם נתקעים.',
        ageTip: 'כפתור "רמז" מונע תסכול ועוזר לכל אחד להצליח!',
        examples: [
          { id: 'e4-locks', label: '4 מנעולים מגוונים + רמז', description: 'איזון מצוין', patch: { winCondition: 'פתיחת כל 4 המנעולים והקשת קוד היציאה', conflictObstacle: 'מנעול מספרים, צופן סמלים, פאזל צבעים ומנעול מילה', loseCondition: 'בקוד שגוי אין פסילה אלא רמז עזר קטן' } },
          { id: 'e4-math', label: 'צופן חשבון ואנגלית', description: 'חידות לימודיות', patch: { winCondition: 'אוספים את 3 המפתחות משלוש חידות שונות ופותחים את הדלת', conflictObstacle: 'חידת תרגיל חשבון, כתב סתר באנגלית וסדר כרונולוגי', loseCondition: 'אחרי 2 ניסיונות שגויים מופיע רמז שמכוון אל החפץ הנכון' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: 'generator-step-5',
        friendlyTitle: 'רמות קושי ורמזים',
        whyItMatters: 'מתאים את החדר גם לאחים קטנים וגם למפצחי חידות מנוסים.',
        whatToWrite: 'קבעו כמות רמזים וזמן לכל רמה.',
        ageTip: 'בקל כדאי לתת רמזים פתוחים ללא הגבלת זמן.',
        examples: [
          { id: 'e5-ex', label: 'רמזים לפי רמה', description: 'קל עד אלופים', patch: { easyLevel: '3 מנעולים ורמזים ללא הגבלה', mediumLevel: '4 מנעולים, 10 דקות ו-3 רמזים', hardLevel: '5 מנעולים ו-6 דקות בלבד' } },
          { id: 'e5-class', label: 'מצב תרגול מול מירוץ כיתה', description: 'בלי לחץ או מול שעון', patch: { easyLevel: 'שעון סופר קדימה בלי לחץ ועם הסבר בכל שלב', mediumLevel: '12 דקות לשכבה ורמז אחד לכל מנעול', hardLevel: '8 דקות בלבד עם חידה נוספת מוצפנת' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: 'generator-step-6',
        friendlyTitle: 'תפאורה וחפצים בחדר',
        whyItMatters: 'בחדר בריחה טוב, התפאורה עצמה מחזיקה את הרמזים.',
        whatToWrite: 'בחרו סגנון ותארו לפחות 3 חפצים בולטים בחדר.',
        ageTip: 'למשל: פתקית על השולחן, שעון קיר ומגירה נעולה.',
        examples: [
          { id: 'e6-ex', label: 'מעבדת חלל זוהרת', description: 'סגנון ניאון מרתק', patch: { artStyle: 'חלל וניאון זוהר', characterAndBg: 'תחנת חלל כהה עם כספת זוהרת, לוח כוכבים ופאנל בקרה עם אורות צבעוניים.' } },
          { id: 'e6-lib', label: 'חדר מסתורין חם (ספרייה)', description: 'שעון, ספר ופתק סודי', patch: { artStyle: 'מצויר וצבעוני', characterAndBg: 'חדר עץ עתיק עם ארון ספרים, תמונה על הקיר, תיבה נעולה ושעון קיר.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: 'generator-step-7',
        friendlyTitle: 'תדריך הפתיחה',
        whyItMatters: 'מלמד תוך רגע איך לאסוף חפצים ולנסות קודים.',
        whatToWrite: 'ציינו איך לוחצים וכתבו תדריך של 2 משפטים.',
        ageTip: 'השתמשו בכפתור הניסוח האוטומטי!',
        examples: [
          { id: 'e7-ex', label: 'חיפוש חפצים והקשת קוד', description: 'הוראות ברורות', patch: { controls: 'לחיצה לבדיקת חפצים בחדר והקלדת קוד במנעול', tutorialText: 'חפשו רמזים נסתרים בכל פינה, חברו אותם יחד והקישו את הקוד הנכון כדי להיחלץ!' } },
          { id: 'e7-team', label: 'תדריך עבודת צוות וכפתור רמז', description: 'מתאים לזוגות בכיתה', patch: { controls: 'נגיעה או לחיצה על פריטים, גרירת רמזים ושימוש בכפתור "קבל רמז"', tutorialText: 'עבדו יחד כצוות: בדקו כל חפץ בחדר, רשמו את המספרים שתגלו ושחררו את המנעולים!' } },
        ],
      },
    },
  },

  {
    id: 'museum',
    title: 'אתר מיני-מוזיאון או יומן מסע אישי',
    shortLabel: 'מיני-מוזיאון',
    explanation:
      'הקמת תערוכה וירטואלית של מוצגים, פסלים או תגליות — או יומן מסע מתועד עם תחנות על ציר זמן וסיפורי אוצרות.',
    sampleIdea: 'למשל: מוזיאון ההמצאות הישראליות, יומן מסע של גיבור או תערוכת המשפחה',
    accentTone: 'sky',
    defaultSiteTag: 'מיני-מוזיאון',
    nounSingular: 'מיני-מוזיאון',
    nounDefinite: 'המוזיאון',
    simulatorTitle: 'תצוגה מקדימה של אולמות המוזיאון',
    simulatorTabs: { menu: 'שער התערוכה', tutorial: 'מוצג נבחר', pause: 'ציר הזמן' },
    defaults: {
      easyLevel: 'אולם 1 · מוצגי הפתיחה: כרטיס תמונה, שם המוצג ותיאור קצר ונגיש',
      mediumLevel: 'אולם 2 · לב התערוכה: 4–6 מוצגים עם סיפור מאחורי הקלעים ועובדת מפתח',
      hardLevel: 'אולם 3 · ציר הזמן והאוצר: השוואת תקופות + פינת "שאלה למבקרים"',
      controls: 'כניסה לאולמות התערוכה מתפריט הכניסה ודפדוף בין המוצגים',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      artStyle: 'מצויר וצבעוני',
    },
    steps: [
      { num: 1, shortLabel: 'תערוכה', title: 'שם המוזיאון / יומן המסע והתמה', subtitle: 'מה מוצג בתערוכה שלכם או איזה מסע היומן מתעד?' },
      { num: 2, shortLabel: 'אוצרות', title: 'השראה ופריטים מיוחדים', subtitle: 'האם התערוכה מבוססת על מוזיאון/טיול אמיתי או תערוכה דמיונית?' },
      { num: 3, shortLabel: 'אולמות', title: 'תצוגת האולמות או ציר הזמן', subtitle: 'בחרו איך המבקרים מטיילים בין המוצגים או תחנות המסע' },
      { num: 4, shortLabel: 'מוצגים', title: 'המוצגים המרכזיים והסיפור שבהם', subtitle: 'מה המבקר חווה, מה השאלה המסקרנת ומה מחכה בספר המבקרים?' },
      { num: 5, shortLabel: 'מסלול', title: '3 אולמות / פרקי מסע', subtitle: 'סדרו את התערוכה מהכניסה ועד תחנת הסיכום' },
      { num: 6, shortLabel: 'אווירה', title: 'עיצוב הגלריה וכרטיסי המוצגים', subtitle: 'בחרו סגנון עיצוב ואיך נראית המסגרת של כל מוצג' },
      { num: 7, shortLabel: 'סיור', title: 'הנחיות סיור וקבלת פנים למבקרים', subtitle: 'איך מנווטים בתערוכה ומה המדריך אומר בשער הכניסה?' },
    ],
    fields: {
      nameLabel: 'שם המוזיאון או יומן המסע',
      namePlaceholder: 'למשל: מוזיאון ההמצאות ששינו את העולם',
      summaryLabel: 'מה רואים כשנכנסים לתערוכה או ליומן? (1–2 משפטים)',
      summaryPlaceholder: 'למשל: גלריה וירטואלית עם 6 מוצגים מרתקים מהיסטוריית הטכנולוגיה — מהגלגל ועד הטיל לחלל.',
      realWorldYesTitle: 'מבוסס על מוזיאון, מסע או היסטוריה אמיתית',
      realWorldYesHint: 'למשל: מוזיאון המדע, טיול בארץ, שורשים משפחתיים',
      realWorldNoTitle: 'מוזיאון דמיוני שהמצאנו בעצמנו',
      realWorldNoHint: 'אוצרות של דברים מהדמיון או מהעתיד',
      realWorldInputLabel: 'איזה מוזיאון, נושא או מסע נתנו השראה?',
      realWorldInputPlaceholder: 'למשל: מוזיאון המדעטק / יומן טיול בצפון / המצאות חשובות',
      twistInputLabel: 'איזו תכונה אינטראקטיבית יש במוצגים?',
      twistInputPlaceholder: 'למשל: לחיצה על "סובב מוצג" או "האזן לסיפור האוצר" וכרטיסי עובדות',
      originalConfirmedText: 'נהדר! ניצור חוויית מוזיאון וירטואלי מסודרת ונעימה לסיור.',
      dim2dTitle: 'גלריית אולמות נקייה',
      dim2dDesc: 'מסגרות תמונה מסודרות וכרטיס מידע מתחת לכל מוצג',
      dim3dTitle: 'אולם תלת-ממדי חווייתי',
      dim3dDesc: 'כרטיסי תצוגה עם עומק ואווירת גלריה',
      cameraQuestionLabel: 'איך מטיילים במוזיאון / ביומן?',
      cameraOptions: {
        'מבט מלמעלה': 'מפת אולמות לבחירה חופשית',
        'מבט מהצד': 'סיור לאורך קיר התערוכה / ציר הזמן',
        'דרך עיני השחקן': 'תחנה אחר תחנה בליווי מדריך',
      },
      winLabel: 'מה החוויה המרכזית שהמבקרים לוקחים איתם הביתה?',
      winPlaceholder: 'למשל: להבין איך כל המצאה ישנה הובילה לעולם המודרני של היום',
      conflictLabel: 'איזה חוט מקשר או חידה היסטורית מחברים בין המוצגים?',
      conflictPlaceholder: 'למשל: איזה מוצג הומצא דווקא בטעות — ונשאר עד היום?',
      loseLabel: 'מה מחכה למבקרים בסוף הסיור?',
      losePlaceholder: 'למשל: הצבעה ל"מוצג האהוב עליי" או שאלת אמת/שקר לסיכום',
      easyLabel: 'אולם / פרק 1 · פתיחה והתחלה',
      mediumLabel: 'אולם / פרק 2 · המוצגים העיקריים',
      hardLabel: 'אולם / פרק 3 · עתיד, ציר זמן וסיכום',
      artStyleLabel: 'סגנון האוצרות והגלריה',
      characterBgLabel: 'איך נראית התערוכה ומי מדריך את המבקרים?',
      characterBgPlaceholder: 'למשל: אולם מואר עם מסגרות עץ חמות, לוחיות הסבר זהובות ומדריך מצויר חביב בכניסה.',
      controlsLabel: 'כפתורי הסיור במוזיאון',
      controlsPlaceholder: 'למשל: לחיצה על מוצג להגדלה, סינון לפי תקופות וכפתורי הקודם/הבא',
      tutorialLabel: 'ברכת הכניסה של המדריך בשער המוזיאון',
      tutorialPlaceholder: 'כתבו 2 משפטים שמקבלים את המבקרים לתערוכה...',
      autoTutorialBtnLabel: 'נסח לי ברכת כניסה',
      finishSubmitHint: 'המיני-מוזיאון מוכן ומעוצב? שתפו את התערוכה בפורטל חנה סנש!',
      finishSubmitBtn: 'הגשת תערוכה לפורטל',
    },
    demoLabel: 'מלא דוגמה: מוזיאון ההמצאות הגדולות',
    demoState: {
      creationType: 'museum',
      currentStep: 7,
      gameName: 'מוזיאון ההמצאות ששינו את החיים',
      gameSummary: 'תערוכה וירטואלית של 6 המצאות מרתקות — מהדפוס והנורה ועד האינטרנט — על ציר זמן אינטראקטיבי.',
      isRealWorldBased: 'yes',
      realWorldGame: 'מוזיאון המדע והטכנולוגיה',
      digitalTwist: 'לחיצה על כל מוצג מגלה "לפני ואחרי ההמצאה" וכפתור הצבעה למוצג המנצח',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      winCondition: 'לסייר בכל 3 האולמות ולבחור את ההמצאה החשובה ביותר לדעתכם',
      conflictObstacle: 'האם ידעתם שחלק מההמצאות המפורסמות בעולם נוצרו דווקא במקרה?',
      loseCondition: 'בתחנת היציאה מחכה משאל קהל קטן על המוצג הכי מפתיע',
      easyLevel: 'אולם 1 (העבר הרחוק): הגלגל והדפוס — הסבר קצר והשוואה לחיי היומיום',
      mediumLevel: 'אולם 2 (עידן החשמל): הנורה, הטלפון והמצלמה הראשונה עם תמונות וכרטיסים',
      hardLevel: 'אולם 3 (המאה ה-21): המחשב, הטלפון החכם ופינת "מה תמציאו בעתיד?"',
      artStyle: 'מצויר וצבעוני',
      characterAndBg: 'אולמות תצוגה בהירים עם תאורה נעימה על כל מוצג, ציר זמן תחתון ואוצרת מצוירת חביבה.',
      controls: 'לחיצה על כל מוצג לפתיחת לוחית המידע וניווט לפי תקופות',
      tutorialText: 'ברוכים הבאים למוזיאון ההמצאות! טיילו בין האולמות, לחצו על המוצגים וגלו איך דמיון הפך למציאות.',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: 'generator-step-1',
        friendlyTitle: 'שם התערוכה או יומן המסע',
        whyItMatters: 'אוצר טוב בוחר נושא ברור שמחבר את כל המוצגים יחד.',
        whatToWrite: 'בחרו שם לתערוכה ותארו אילו מוצגים או פרקים יוצגו בה.',
        ageTip: 'אפשר גם יומן מסע של גיבור, תיעוד טיול משפחתי או תערוכת תחביב!',
        examples: [
          { id: 'm1-inv', label: 'מוזיאון ההמצאות הגדולות', description: 'תערוכת מדע וטכנולוגיה', patch: { gameName: 'מוזיאון ההמצאות הגדולות', gameSummary: 'תערוכה אינטראקטיבית של 6 המצאות מופלאות על ציר זמן מהעבר ועד היום.' } },
          { id: 'm1-travel', label: 'יומן מסע בשבילי ישראל', description: 'גיאוגרפיה וחוויות', patch: { gameName: 'יומן המסע שלי בארץ ישראל', gameSummary: 'תיעוד של 5 תחנות מיוחדות מהחרמון ועד אילת עם עובדות, תמונות וסיפורים.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: 'generator-step-2',
        friendlyTitle: 'תפקיד האוצרות והאינטראקציה',
        whyItMatters: 'לוחיות המידע הלחיצות הופכות צפייה רגילה לחקר סקרני.',
        whatToWrite: 'בחרו אם זה מבוסס על מציאות או דמיון, ותארו מה נפתח במוצגים.',
        ageTip: 'לוחית "הסיפור שמאחורי המוצג" היא תוספת נהדרת!',
        examples: [
          { id: 'm2-ex', label: 'השוואת עבר מול היום', description: 'לפני ואחרי בלחיצה', patch: { isRealWorldBased: 'yes', realWorldGame: 'ביקור במוזיאון אמיתי', digitalTwist: 'לחיצה על כל מוצג חושפת "איך זה נראה אז מול היום" וכרטיס מידע קולי/כתוב.' } },
          { id: 'm2-orig', label: 'תערוכה מקורית של תגליות', description: 'אוצרות עצמאית', patch: { isRealWorldBased: 'no' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: 'generator-step-3',
        friendlyTitle: 'מפת האולמות וציר הזמן',
        whyItMatters: 'קובע איך המבקרים מרגישים כשהם מדפדפים בין המוצגים.',
        whatToWrite: 'בחרו סגנון גלריה ואת כיוון הסיור.',
        ageTip: 'ציר זמן מימין לשמאל מושלם ליומן מסע והיסטוריה!',
        examples: [
          { id: 'm3-ex', label: 'סיור לאורך ציר הזמן', description: 'ברור ומסודר', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
          { id: 'm3-map', label: 'מפת אולמות לבחירה חופשית', description: 'מתאים למיני-מוזיאון', patch: { dimension: '2D', cameraView: 'מבט מלמעלה' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: 'generator-step-4',
        friendlyTitle: 'חוט מקשר ופינת מבקרים',
        whyItMatters: 'משתף את הקהל בסוף התערוכה ולא רק משאיר אותו פסיבי.',
        whatToWrite: 'ציינו מה המסר, מה מסקרן בתערוכה ומה עושים בסוף הסיור.',
        ageTip: 'הוספת הצבעה למוצג האהוב אהובה מאוד על ילדים!',
        examples: [
          { id: 'm4-ex', label: 'הצבעה למוצג האהוב בסוף', description: 'סיום שיתופי בכיתה', patch: { winCondition: 'לסייר בכל התחנות ולהכיר סיפור מאחורי כל מוצג', conflictObstacle: 'איך המוצג הכי קטן שינה את החיים של מיליוני אנשים?', loseCondition: 'פינת משאל מבקרים: בחירת המוצג הכי מפתיע' } },
          { id: 'm4-quiz', label: 'ספר מבקרים וחידת אוצר', description: 'מסכם את היומן', patch: { winCondition: 'לגלות את כל התחנות ולפתור את חידת האוצר שבסוף הסיור', conflictObstacle: 'מה המכנה המשותף הסודי בין כל המוצגים בתערוכה?', loseCondition: 'טריוויה קצרה של 3 שאלות על המוצגים שהופיעו בגלריה' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: 'generator-step-5',
        friendlyTitle: '3 אולמות או פרקי מסע',
        whyItMatters: 'מחלק את המוזיאון לנושאים מסודרים בלי עומס על העמוד.',
        whatToWrite: 'תארו את שלושת האולמות של התערוכה.',
        ageTip: 'שימו 2–3 מוצגים בכל אולם.',
        examples: [
          { id: 'm5-ex', label: 'עבר, הווה ועתיד', description: 'חלוקה קלאסית ל-3 אולמות', patch: { easyLevel: 'אולם 1 · העבר: המוצגים הראשונים והתחלה', mediumLevel: 'אולם 2 · לב התערוכה: תגליות מפתיעות', hardLevel: 'אולם 3 · העתיד: רעיונות חדשניים ופינת מבקרים' } },
          { id: 'm5-trip', label: '3 פרקים ליומן מסע', description: 'יציאה, שיא וחזרה', patch: { easyLevel: 'תחנת הפתיחה: הכנות למסע והמקום הראשון', mediumLevel: 'תחנות האמצע: גילויים מרגשים, נופים וחוויות', hardLevel: 'סיום המסע: תובנה אישית ותמונה למזכרת' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: 'generator-step-6',
        friendlyTitle: 'עיצוב הגלריה',
        whyItMatters: 'תאורה נעימה ומסגרות מסודרות יוצרות תחושת מוזיאון אמיתי.',
        whatToWrite: 'בחרו סגנון ותארו את האווירה והמדריך.',
        ageTip: 'רקע חם ונקי מדגיש כל תמונה ומוצג!',
        examples: [
          { id: 'm6-ex', label: 'גלריה מוארת ומזמינה', description: 'אסתטי וברור', patch: { artStyle: 'מצויר וצבעוני', characterAndBg: 'גלריה מוארת עם מסגרות עץ וקיר תכלת רך, ומדריך מצויר בכניסה.' } },
          { id: 'm6-nat', label: 'מוזיאון טבע ושטח', description: 'מתאים ליומן מסע', patch: { artStyle: 'עולם הטבע', characterAndBg: 'מפת מסע מאוירת עם סיכות עץ, עלים, מצלמה ישנה וכרטיסי תחנות.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: 'generator-step-7',
        friendlyTitle: 'ברכת הכניסה והסיור',
        whyItMatters: 'מדריך נחמד בכניסה מכניס כל מבקר לאווירה.',
        whatToWrite: 'פרטו איך עוברים בין המוצגים וכתבו ברכת פתיחה קצרה.',
        ageTip: 'לחצו על הכפתור כדי לנסח ברכת פתיחה מיד!',
        examples: [
          { id: 'm7-ex', label: 'שער כניסה ודפדוף חופשי', description: 'ידידותי לכל מבקר', patch: { controls: 'לחיצה על כל מוצג להגדלה, מעבר אולמות למעלה וחצים', tutorialText: 'ברוכים הבאים לתערוכה שלנו! לחצו על המוצגים כדי לקרוא את הסיפור שמאחורי כל פריט.' } },
          { id: 'm7-guide', label: 'מסלול תחנות 1 ← 2 ← 3', description: 'מושלם ליומן מסע', patch: { controls: 'כפתורי "תחנה הבאה" ו"חזרה למפה" + לחיצה על הפריטים', tutorialText: 'הצטרפו למסע המתועד שלנו! טיילו בין התחנות וקראו את היומן שחיברנו בכל מקום.' } },
        ],
      },
    },
  },
  {
    id: 'science',
    title: 'ניסוי וחקר מדעים',
    shortLabel: 'מדעים',
    explanation:
      'בניית מעבדה וירטואלית, תצפית בטבע או סימולציית ניסוי עם שינוי משתנים (חום, אור, מים), שאלת חקר והסבר מדעי.',
    sampleIdea: 'למשל: מעבדת מצבי צבירה, מערכת השמש או ניסוי נביטת זרעים',
    accentTone: 'teal',
    defaultSiteTag: 'מדעים',
    nounSingular: 'מעבדת מדעים',
    nounDefinite: 'המעבדה',
    simulatorTitle: 'תצוגה מקדימה של פעילות המדעים',
    simulatorTabs: { menu: 'שער ניסוי', tutorial: 'המעבדה', pause: 'מסקנה' },
    defaults: {
      easyLevel: 'שלב 1 · תצפית: הכרת המושגים וכלי המעבדה בצורה ברורה',
      mediumLevel: 'שלב 2 · ניסוי: שינוי גורם אחד (כמו חום, מים או אור) וצפייה בתוצאה',
      hardLevel: 'שלב 3 · מסקנה ואתגר: ניסוח השערה ושאלת מדען צעיר בסיום',
      controls: 'גרירה ולחיצה על כלי המעבדה + פס שינוי טמפרטורה או כמות',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      artStyle: 'עולם הטבע',
    },
    steps: [
      { num: 1, shortLabel: 'נושא חקר', title: 'שם המעבדה ונושא המדעים', subtitle: 'איזו תופעה בטבע או במדעים בודקים בתוצר שלכם?' },
      { num: 2, shortLabel: 'השראה', title: 'ניסוי אמיתי ושדרוג מעבדה', subtitle: 'האם זה מבוסס על ניסוי בכיתה ומה האפקט הדיגיטלי?' },
      { num: 3, shortLabel: 'מבנה', title: 'תצוגת המעבדה או התצפית', subtitle: 'שולחן ניסויים דו-ממדי ברור או סביבת חקר תלת-ממדית?' },
      { num: 4, shortLabel: 'השערה', title: 'שאלת החקר, המשתנה והבדיקה', subtitle: 'מה רוצים לגלות בניסוי, מה משנים ואיך בודקים שהבנו?' },
      { num: 5, shortLabel: '3 שלבים', title: 'שלבי הניסוי וההעמקה', subtitle: 'מתצפית ראשונה, לניסוי פעיל ועד הסבר מדעי' },
      { num: 6, shortLabel: 'כלים', title: 'סגנון חזותי וכלי מעבדה', subtitle: 'אילו חומרים, צמחים, כוכבים או כלי מדידה רואים?' },
      { num: 7, shortLabel: 'הפעלה', title: 'כפתורי הניסוי ופתיח לחוקרים', subtitle: 'איך התלמידים מפעילים את הניסוי ומה שואלים בפתיחה?' },
    ],
    fields: {
      nameLabel: 'שם פעילות המדעים',
      namePlaceholder: 'למשל: מעבדת מצבי הצבירה של המים',
      summaryLabel: 'מה חוקרים או מגלים בפעילות? (ב-1–2 משפטים)',
      summaryPlaceholder: 'למשל: התלמידים מחממים ומקררים מים במעבדה כדי לראות איך קרח הופך לנוזל ולאדים.',
      realWorldYesTitle: 'כן, מבוסס על ניסוי או תופעה מוכרת',
      realWorldYesHint: 'למשל: הרתחת מים, נביטת שעועית, מגנטים, מעגל חשמלי',
      realWorldNoTitle: 'לא, סימולציית חקר מקורית',
      realWorldNoHint: 'מסע דמיוני אל תוך תא, חלל או מעבדה עתידית',
      realWorldInputLabel: 'איזה ניסוי או תופעה מהעולם האמיתי?',
      realWorldInputPlaceholder: 'למשל: הנבטת זרע בכוס עם צמר גפן / תופעת הגשם',
      twistInputLabel: 'איזה כלי מעבדה דיגיטלי תוסיפו?',
      twistInputPlaceholder: 'למשל: זכוכית מגדלת לחלקיקים, מד מעלות זז ומצלמת האצה בזמן',
      originalConfirmedText: 'מצוין! נבנה מעבדת מדעים מקורית ואינטראקטיבית לחקירה בכיתה.',
      dim2dTitle: '2D שולחן מעבדה ברור',
      dim2dDesc: 'תרשים וניסוי נקי ונוח לצפייה מכל מחשב ומקרן',
      dim3dTitle: '3D מרחב חקר ומדע',
      dim3dDesc: 'מודל עם תחושת עומק (כמו גלובוס, הר געש או מערכת השמש)',
      cameraQuestionLabel: 'איך מוצגת המעבדה על המסך?',
      cameraOptions: {
        'מבט מלמעלה': 'מבט על על שולחן הניסוי',
        'מבט מהצד': 'מבט חתך מהצד על התופעה',
        'דרך עיני השחקן': 'מבט חוקר מבעד לעדשה',
      },
      winLabel: 'מה התלמיד מגלה ומבין בסוף הניסוי?',
      winPlaceholder: 'למשל: להבין איך חום וקור משנים את מצב הצבירה של המים',
      conflictLabel: 'מהי שאלת החקר או המשתנה המרכזי שמשנים?',
      conflictPlaceholder: 'למשל: מה קורה למולקולות כשמעלים את הטמפרטורה ל-100 מעלות?',
      loseLabel: 'מה רואים כשטועים בהשערה או בניסוי?',
      losePlaceholder: 'למשל: מופיע הסבר מדעי קצר ואפשרות לשנות שוב את המשתנה ולנסות מחדש',
      easyLabel: 'שלב 1 (תצפית והיכרות)',
      mediumLabel: 'שלב 2 (ניסוי ושינוי משתנים)',
      hardLabel: 'שלב 3 (מסקנה ושאלת אתגר)',
      artStyleLabel: 'אווירה ועיצוב המעבדה',
      characterBgLabel: 'מה רואים על שולחן המעבדה ומי הדמות המנחה?',
      characterBgPlaceholder: 'למשל: שולחן עבודה נקי עם מבחנות, מד טמפרטורה וינשופית המדענית עם משקפי מגן.',
      controlsLabel: 'איך מבצעים את הניסוי?',
      controlsPlaceholder: 'למשל: פס גרירה לשינוי טמפרטורה, כפתורי הוספת מים ואיפוס ניסוי',
      tutorialLabel: 'ברכת פתיחה ושאלת השערה לחוקר',
      tutorialPlaceholder: 'למשל: ברוכים הבאים למעבדה! בחרו מה יקרה לדעתכם לפני שמתחילים לחמם.',
      autoTutorialBtnLabel: 'נסח לי פתיח למעבדה',
      finishSubmitHint: 'הפעילות המדעית מוכנה ומוטמעת ב-Google Sites? שתפו אותה בפורטל!',
      finishSubmitBtn: 'הגשת פעילות מדעים לפורטל',
    },
    demoLabel: 'מלא דוגמה: מעבדת מצבי הצבירה',
    demoState: {
      creationType: 'science',
      currentStep: 7,
      gameName: 'מעבדת מצבי הצבירה',
      gameSummary: 'מעבדה אינטראקטיבית שבה תלמידי היסודי משנים את הטמפרטורה ורואים מים הופכים מקרח לנוזל ולאדים.',
      isRealWorldBased: 'yes',
      realWorldGame: 'חימום וקירור קרח בכלי מעבדה',
      digitalTwist: 'זכוכית מגדלת שמראה את תנועת המולקולות בזמן אמת ומד מעלות לחיץ',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      winCondition: 'להצליח להעביר מים בין מוצק, נוזל וגז ולענות נכון על מסקנת הניסוי',
      conflictObstacle: 'האם חימום מחזק או מחליש את הקשר בין חלקיקי המים?',
      loseCondition: 'אם בוחרים השערה לא נכונה, המדענית נותנת רמז חזותי ומזמינה לבדוק שוב במעבדה',
      easyLevel: 'שלב 1 · תצפית: היכרות עם 3 מצבי הצבירה בעזרת כרטיסים מאוירים',
      mediumLevel: 'שלב 2 · ניסוי: גרירת מד הטמפרטורה ממינוס 10 ועד 110 מעלות',
      hardLevel: 'שלב 3 · אתגר: זיהוי תופעות מחיי היומיום (טל, עיבוי ואידוי)',
      artStyle: 'עולם הטבע',
      characterAndBg: 'מעבדת מדע נקייה בצבעי תכלת וירוק, כלי זכוכית שקוף במרכז ומדענית חביבה שמסבירה.',
      controls: 'מד גרירה לטמפרטורה, כפתור זכוכית מגדלת וכפתור איפוס',
      tutorialText: 'שערו מה יקרה לקרח כשנעלה את החום, גררו את מד הטמפרטורה וצפו בחלקיקים!',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: STEP_GUIDE_IDS[1],
        friendlyTitle: 'שאלת הפתיחה והנושא המדעי',
        whyItMatters: 'נושא מדויק עוזר לבנות ניסוי ברור שמתאים בדיוק לשיעור מדעים.',
        whatToWrite: 'בחרו שם סקרני לניסוי וכתבו מה בודקים או חוקרים בו.',
        ageTip: 'לכיתות א׳–ג׳ מתאימים צמחים, עונות ומים; לד׳–ו׳ מתאימים חלל, חשמל ומצבי צבירה.',
        examples: [
          { id: 'sc1-water', label: 'מעבדת מצבי הצבירה', description: 'מוצק, נוזל וגז', patch: { gameName: 'מעבדת מצבי הצבירה', gameSummary: 'משנים טמפרטורה במעבדה ורואים איך מים הופכים מקרח לנוזל ולאדים.' } },
          { id: 'sc1-plant', label: 'מה הצמח צריך כדי לגדול?', description: 'ניסוי אור ומים', patch: { gameName: 'סוד הצמיחה של הזרע', gameSummary: 'בודקים איך אור השמש וכמות המים משפיעים על נביטת צמח במשך שבוע.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: STEP_GUIDE_IDS[2],
        friendlyTitle: 'חיבור בין ניסוי אמיתי לכלי דיגיטלי',
        whyItMatters: 'במחשב אפשר להאיץ זמן, להגדיל חלקיקים ולבדוק בבטחה כל רעיון.',
        whatToWrite: 'בחרו ניסוי מהעולם האמיתי והוסיפו כלי מדידה או המחשה דיגיטלית.',
        ageTip: 'רעיונות מעולים: מד מעלות, זכוכית מגדלת, צילום בהילוך מהיר.',
        examples: [
          { id: 'sc2-lens', label: 'זכוכית מגדלת חכמה', description: 'רואים מה קורה בפנים', patch: { isRealWorldBased: 'yes', realWorldGame: 'הרתחה והקפאה של מים', digitalTwist: 'זכוכית מגדלת שמראה תנועה של חלקיקים קטנים ומד חום לחיץ' } },
          { id: 'sc2-time', label: 'כפתור האצת זמן לצמח', description: 'רואים צמיחה תוך שניות', patch: { isRealWorldBased: 'yes', realWorldGame: 'הנבטת זרע בעציץ', digitalTwist: 'שעון זמן שמקדם יום אחרי יום עם אפשרות להוסיף שמש או צל' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: STEP_GUIDE_IDS[3],
        friendlyTitle: 'מבנה תצוגת המעבדה',
        whyItMatters: 'צפייה ברורה מאפשרת לראות מיד מה משתנה בזמן הניסוי.',
        whatToWrite: 'בחרו 2D לשולחן ניסוי חד וברור או 3D למודלים בחלל.',
        ageTip: 'לרוב ניסויי הכיתה כדאי לבחור 2D עם מבט מהצד.',
        examples: [
          { id: 'sc3-2d', label: 'שולחן ניסויים נקי (2D)', description: 'ברור על כל מסך', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
          { id: 'sc3-3d', label: 'מודל מערכת השמש (3D)', description: 'מצוין לאסטרונומיה', patch: { dimension: '3D', cameraView: 'דרך עיני השחקן' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: STEP_GUIDE_IDS[4],
        friendlyTitle: 'שאלת חקר, משתנה ומשוב',
        whyItMatters: 'מדענים תמיד מתחילים בשאלה ברורה ולומדים גם מהשערות מפתיעות.',
        whatToWrite: 'נסחו מה מבינים בסוף, מה שאלת החקר ומה קורה אם טועים.',
        ageTip: 'כתבו בשאלת החקר שאלה שמתחילה ב"מה קורה כאשר...".',
        examples: [
          { id: 'sc4-temp', label: 'ניסוי טמפרטורה והשערה', description: 'היסק מדעי מסודר', patch: { winCondition: 'להוכיח בניסוי מה גורם למעבר בין מצבי צבירה', conflictObstacle: 'מה קורה לכלי המים כשאנחנו מורידים את החום מתחת לאפס?', loseCondition: 'המדענית מסבירה בעדינות מה נמדד ומציעה לבדוק ניסוי נוסף' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: STEP_GUIDE_IDS[5],
        friendlyTitle: 'מדרג של 3 תחנות חקר',
        whyItMatters: 'תצפית -> ניסוי -> מסקנה הם שלושת שלבי החשיבה המדעית.',
        whatToWrite: 'תארו מה עושים בתחנת ההיכרות, בתחנת הניסוי ובאתגר הסיכום.',
        ageTip: 'אפשר להשאיר את ההצעה הבסיסית או לדייק אותה לנושא שלכם.',
        examples: [
          { id: 'sc5-ex', label: 'תצפית, ניסוי ומסקנה', description: 'שיטת החקר המלאה', patch: { easyLevel: 'שלב 1 · תצפית: הכרת החומרים וכלי המדידה', mediumLevel: 'שלב 2 · ניסוי: שינוי גורם אחד ומעקב אחרי השינוי', hardLevel: 'שלב 3 · מסקנה: הסבר התופעה ושאלת אתגר לכיתה' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: STEP_GUIDE_IDS[6],
        friendlyTitle: 'איור מדעי ודמות מנחה',
        whyItMatters: 'כלים מסודרים וצבעים נעימים עוזרים להתמקד בתוצאות הניסוי.',
        whatToWrite: 'בחרו אווירה ותארו את כלי המעבדה והמדען/ית שמלווים.',
        ageTip: 'שמרו על רקע שקט כדי שמספרי המדידה יבלטו בקלות.',
        examples: [
          { id: 'sc6-lab', label: 'מעבדת חקר מוארת', description: 'תכלת, ירוק וכלי זכוכית', patch: { artStyle: 'עולם הטבע', characterAndBg: 'שולחן מעבדה מסודר בצבעי תכלת וירוק עם מד טמפרטורה ברור ומדען צעיר שמסביר.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: STEP_GUIDE_IDS[7],
        friendlyTitle: 'כפתורי המעבדה ושאלת הפתיחה',
        whyItMatters: 'מזמין כל חבר בכיתה לשער השערה לפני הלחיצה הראשונה.',
        whatToWrite: 'ציינו אילו כפתורים קיימים בניסוי וכתבו הנחיה קצרה להתחלה.',
        ageTip: 'הוסיפו כפתור "איפוס ניסוי" כדי שכולם יוכלו לנסות שוב.',
        examples: [
          { id: 'sc7-ex', label: 'פקדי ניסוי ואיפוס', description: 'פשוט לכל תלמיד', patch: { controls: 'גרירה על מד הטמפרטורה, לחיצה על זכוכית המגדלת וכפתור איפוס', tutorialText: 'כתבו השערה מה יקרה בניסוי, שנו את המדדים על השולחן וגלו אם צדקתם!' } },
        ],
      },
    },
  },
  {
    id: 'hebrew',
    title: 'משחק ויצירה בשפה (עברית)',
    shortLabel: 'שפה',
    explanation:
      'בניית פעילות מהנה לשיעור עברית ושפה: בלשות שורשים ומשפחות מילים, פתגמים, חריזה, ניקוד או הבנת הנקרא.',
    sampleIdea: 'למשל: בלשי השורשים, מרוץ הפתגמים או סדנת החרוזים',
    accentTone: 'indigo',
    defaultSiteTag: 'שפה',
    nounSingular: 'פעילות שפה',
    nounDefinite: 'פעילות השפה',
    simulatorTitle: 'תצוגה מקדימה של פעילות השפה',
    simulatorTabs: { menu: 'שער', tutorial: 'תרגול', pause: 'מחסן מילים' },
    defaults: {
      easyLevel: 'שלב 1 · בסיס: מילים מוכרות וקצרות עם ניקוד מלא ודוגמה',
      mediumLevel: 'שלב 2 · הרחבה: הרכבת משפטים, שורשים או פתגמים בהקשר',
      hardLevel: 'שלב 3 · יצירה: חידת שפה מאתגרת וכתיבת משפט מקורי',
      controls: 'לחיצה על כרטיסיות מילים, בחירת תשובה והשלמת משפטים',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      artStyle: 'מצויר וצבעוני',
    },
    steps: [
      { num: 1, shortLabel: 'נושא שפה', title: 'שם הפעילות ונושא השפה', subtitle: 'במה עוסקת הפעילות — שורשים, פתגמים, חרוזים או קריאה?' },
      { num: 2, shortLabel: 'השראה', title: 'השראה מספר או ממשחק מילים', subtitle: 'האם מבוסס על משחק מילים מוכר ומה הגימיק הדיגיטלי?' },
      { num: 3, shortLabel: 'פריסה', title: 'מבנה דף השפה והקריאה', subtitle: 'כרטיסיות מילים נקיות או ספרייה מאוירת מימין לשמאל?' },
      { num: 4, shortLabel: 'מיומנות', title: 'מטרת השפה, האתגר והבדיקה', subtitle: 'מה מצליחים לבנות או לזהות, ומה עוזר כשמתלבטים?' },
      { num: 5, shortLabel: 'רמות', title: '3 דרגות קושי בשפה', subtitle: 'ממילים קלות, למשפטים ועד כתיבה או פתגמים' },
      { num: 6, shortLabel: 'עיצוב', title: 'דמות מלווה ועיצוב מילים', subtitle: 'מי הבלש או הסופר שמלווה ואיך הדף מעוצב?' },
      { num: 7, shortLabel: 'פתיח', title: 'אופן הפעולה והזמנה לקוראים', subtitle: 'איך מסמנים תשובות ומה כותבים בכניסה?' },
    ],
    fields: {
      nameLabel: 'שם פעילות השפה',
      namePlaceholder: 'למשל: בלשי השורשים ומשפחות המילים',
      summaryLabel: 'מה עושים ומתרגלים בפעילות השפה? (ב-1–2 משפטים)',
      summaryPlaceholder: 'למשל: התלמידים עוזרים לשועל הבלש למצוא אילו מילים שייכות לאותו שורש ולהרכיב מהן משפטים.',
      realWorldYesTitle: 'כן, מבוסס על משחק שפה מוכר',
      realWorldYesHint: 'למשל: ארץ עיר, חרוז תפוז, דומינו מילים או תפזורת',
      realWorldNoTitle: 'לא, פעילות שפה מקורית',
      realWorldNoHint: 'אתגר שפה או כתיבה שהמצאנו בעצמנו',
      realWorldInputLabel: 'איזה משחק מילים או פעילות כיתתית?',
      realWorldInputPlaceholder: 'למשל: ארץ עיר / חרוז תפוז / התאמת פתגמים',
      twistInputLabel: 'איזה שדרוג אינטראקטיבי תוסיפו?',
      twistInputPlaceholder: 'למשל: צבע מודגש לאותיות השורש, כרטיסי רמז ומשוב קופץ',
      originalConfirmedText: 'נהדר! נבנה פעילות שפה מקורית עם תצוגה עברית ברורה ונוחה לקריאה.',
      dim2dTitle: '2D כרטיסיות שפה ברורות',
      dim2dDesc: 'מילים גדולות ומרווחות לקריאה קלה מימין לשמאל',
      dim3dTitle: '3D ספריית הרפתקאות מילים',
      dim3dDesc: 'ספרייה או לוח מדפים מאויר עם מדפי מילים בעומק',
      cameraQuestionLabel: 'איך מסודרות המילים על המסך?',
      cameraOptions: {
        'מבט מלמעלה': 'שולחן כרטיסיות ומשחק מילים',
        'מבט מהצד': 'מחברת סיפור ומשפטים פתוחה',
        'דרך עיני השחקן': 'מסך אתגר ישיר מול הבלש',
      },
      winLabel: 'מה משיגים כדי להצליח במשימה בשפה?',
      winPlaceholder: 'למשל: למיין נכון 10 מילים לפי שורש ולהשלים 3 משפטים חכמים',
      conflictLabel: 'מהו האתגר הלשוני או המכשול המבלבל?',
      conflictPlaceholder: 'למשל: מילים שנשמעות דומה אבל שייכות לשורש או משמעות אחרת',
      loseLabel: 'איך עוזרים לתלמיד כשמתבלבלים?',
      losePlaceholder: 'למשל: אותיות השורש נצבעות בזהב או נפתח רמז עם משפט דוגמה',
      easyLabel: 'רמה 1 (מילים פשוטות וניקוד)',
      mediumLabel: 'רמה 2 (משפטים וזוגות מילים)',
      hardLabel: 'רמה 3 (פתגמים ואתגר כתיבה)',
      artStyleLabel: 'סגנון העיצוב והאיור',
      characterBgLabel: 'איך נראה הדף ומי הדמות שמנחה את הקריאה?',
      characterBgPlaceholder: 'למשל: ספרייה חמימה בצבעי כחול וזהב עם שועל חכם עם משקפי קריאה.',
      controlsLabel: 'איך בוחרים וכותבים בפעילות?',
      controlsPlaceholder: 'למשל: לחיצה על כרטיסיות מילים, גרירה למגירת השורש והקלדת משפט',
      tutorialLabel: 'הוראת פתיחה חביבה לכיתה',
      tutorialPlaceholder: 'למשל: הצטרפו לבלש המילים! בחרו בכל שלב את המילים שמתאימות למשפחה.',
      autoTutorialBtnLabel: 'נסח לי פתיח לפעילות שפה',
      finishSubmitHint: 'פעילות השפה מוכנה ב-Google Sites? בואו נשתף אותה עם בית הספר!',
      finishSubmitBtn: 'הגשת פעילות שפה לפורטל',
    },
    demoLabel: 'מלא דוגמה: בלשי השורשים',
    demoState: {
      creationType: 'hebrew',
      currentStep: 7,
      gameName: 'בלשי השורשים',
      gameSummary: 'משחק בלשות בעברית שבו אוספים מילים מאותה משפחה, מזהים את שלוש אותיות השורש ובונים משפטים.',
      isRealWorldBased: 'yes',
      realWorldGame: 'דומינו משפחות מילים בכיתה',
      digitalTwist: 'זכוכית מגדלת שצובעת את אותיות השורש בצהוב זוהר וכפתור רמז',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      winCondition: 'למצוא 4 משפחות שורשים מלאות ולפתוח את תעודת הבלש המצטיין',
      conflictObstacle: 'מילים דומות בצליל שמנסות לבלבל (כמו ק.ר.א מול כ.ר.ע)',
      loseCondition: 'בטעות מתקבל רמז עם שלוש אותיות השורש והסבר קצר של הבלש',
      easyLevel: 'שלב 1 · חימום: זיהוי שורש של מילים יומיומיות (כ.ת.ב, ל.מ.ד, ש.מ.ר)',
      mediumLevel: 'שלב 2 · משפטים: השלמת המילה החסרה ממשפחת השורש בתוך סיפור',
      hardLevel: 'שלב 3 · אלופי השפה: חיבור משפט משעשע עם 3 מילים מאותו שורש',
      artStyle: 'מצויר וצבעוני',
      characterAndBg: 'מחברת פתוחה עם דפים בהירים, מסגרות כחולות ובלש שועל עם זכוכית מגדלת.',
      controls: 'לחיצה על כרטיסיות מילים, בחירת תשובה והקלדת משפט בסוף',
      tutorialText: 'שימו את כובע הבלשים! חפשו את אותיות השורש המסתתרות בכל מילה וצברו תגי הצטיינות.',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: STEP_GUIDE_IDS[1],
        friendlyTitle: 'מה לומדים ויוצרים בשפה?',
        whyItMatters: 'מיקוד בנושא אחד (חריזה, שורשים, פתגמים או הבנה) עושה את הפעילות כיפית וברורה.',
        whatToWrite: 'תנו שם מזמין וכתבו במשפט אחד במה עוסקים התלמידים.',
        ageTip: 'לא׳–ג׳ מתאימים חרוזים, אותיות וניקוד; לד׳–ו׳ מתאימים שורשים, פתגמים וכתיבת סיפור.',
        examples: [
          { id: 'hb1-root', label: 'בלשי השורשים', description: 'משפחות מילים ואותיות שורש', patch: { gameName: 'בלשי השורשים', gameSummary: 'מגלים את שלוש אותיות השורש המשותפות לכל משפחת מילים ובונים משפטים.' } },
          { id: 'hb1-idiom', label: 'מרוץ הפתגמים', description: 'פירוש פתגמים בחיי היומיום', patch: { gameName: 'מרוץ הפתגמים', gameSummary: 'קוראים סיטואציה מצחיקה מהכיתה ומתאימים לה את הפתגם הכי נכון בעברית.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: STEP_GUIDE_IDS[2],
        friendlyTitle: 'טוויסט דיגיטלי לתרגול מילים',
        whyItMatters: 'משוב מידי והדגשת אותיות עוזרים לקרוא ולא להיתקע.',
        whatToWrite: 'בחרו משחק מילים מוכר או המצאה חדשה, והוסיפו יכולת דיגיטלית.',
        ageTip: 'הדגשת אותיות השורש בצבע או כפתור רמז עם דוגמה תמיד עוזרים מאוד!',
        examples: [
          { id: 'hb2-ex', label: 'צביעת אותיות שורש', description: 'רמז חזותי חכם', patch: { isRealWorldBased: 'yes', realWorldGame: 'דומינו משפחות מילים', digitalTwist: 'לחיצה על רמז צובעת את אותיות השורש בצהוב זוהר' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: STEP_GUIDE_IDS[3],
        friendlyTitle: 'סדר נקי וקריא בעברית',
        whyItMatters: 'קריאה בעברית חייבת מרווח גדול, פונט נקי ויישור מימין לשמאל.',
        whatToWrite: 'בחרו 2D לקריאה ברורה או 3D לספרייה מאוירת.',
        ageTip: 'בפעילויות שפה עדיף 2D כדי שכל מילה תיראה חדה וברורה.',
        examples: [
          { id: 'hb3-2d', label: 'כרטיסיות שפה נקיות (2D)', description: 'נוח לקריאה בכל גיל', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: STEP_GUIDE_IDS[4],
        friendlyTitle: 'אתגר לשוני ותמיכה בטעות',
        whyItMatters: 'במילים דומות לומדים להבחין בדקויות — בלי פחד מטעות.',
        whatToWrite: 'ציינו מה יעד ההצלחה, מה עלול לבלבל ואיזה רמז מופיע בטעות.',
        ageTip: 'תמיד תנו דוגמה קצרה של משפט אחרי תשובה שגויה.',
        examples: [
          { id: 'hb4-ex', label: 'מילים מבלבלות עם הסבר', description: 'לומדים מהטעות', patch: { winCondition: 'למיין נכון 10 מילים ולהרכיב 3 משפטים ברורים', conflictObstacle: 'מילים דומות בצליל אבל עם משמעות או שורש שונה', loseCondition: 'הבלש מראה משפט דוגמה שעוזר להבין ולבחור שוב' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: STEP_GUIDE_IDS[5],
        friendlyTitle: 'מדורג ממילה למשפט ולפתגם',
        whyItMatters: 'עלייה הדרגתית מחזקת ביטחון בקריאה ובכתיבה.',
        whatToWrite: 'חלקו לרמה קלה (מילים), בינונית (משפטים) וקשה (יצירה/פתגמים).',
        ageTip: 'שלבו במשימה השלישית גם אפשרות לכתוב משפט משל התלמיד!',
        examples: [
          { id: 'hb5-ex', label: 'מילה -> משפט -> יצירה', description: 'מדרג מצוין לשפה', patch: { easyLevel: 'רמה 1: זיהוי מילים קצרות וברורות', mediumLevel: 'רמה 2: השלמת מילה נכונה בתוך משפט', hardLevel: 'רמה 3: פתגמים וכתיבת משפט מקורי קצר' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: STEP_GUIDE_IDS[6],
        friendlyTitle: 'אווירת ספר ודמות מנחה',
        whyItMatters: 'מלווה ידידותי הופך תרגול שפה לחוויה של משחק הרפתקה.',
        whatToWrite: 'בחרו סגנון ותארו את הרקע ואת הדמות שמנחה את הקורא.',
        ageTip: 'שמרו על צבע רקע בהיר או נקי מאחורי הטקסט לקריאות מושלמת.',
        examples: [
          { id: 'hb6-ex', label: 'שועל בלש בספרייה', description: 'מזמין ובהיר', patch: { artStyle: 'מצויר וצבעוני', characterAndBg: 'דפי מחברת בהירים ומסודרים עם ספרייה חמה ושועל חכם עם משקפי קריאה.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: STEP_GUIDE_IDS[7],
        friendlyTitle: 'כפתורי קריאה ופתיח מזמין',
        whyItMatters: 'מבהיר מיד איך עונים (לחיצה, גרירה או הקלדה).',
        whatToWrite: 'פרטו את השליטה וכתבו משפט פתיחה מזמין לתלמידים.',
        ageTip: 'השתמשו בכפתור הניסוח האוטומטי לבניית הוראה חמה.',
        examples: [
          { id: 'hb7-ex', label: 'כרטיסיות לחיצות + רמז', description: 'קל לכל תלמיד', patch: { controls: 'לחיצה על כרטיסיות המילים, כפתור רמז ותיבת משפט קצרה', tutorialText: 'מוכנים להרפתקה בעברית? לחצו על המילים המתאימות, היעזרו ברמז וצברו נקודות שפה!' } },
        ],
      },
    },
  },
  {
    id: 'english',
    title: 'תרגול ומשחק באנגלית (English)',
    shortLabel: 'אנגלית',
    explanation:
      'בניית משחק או אתר חווייתי לשיעור אנגלית: אוצר מילים עם תמונות, התאמת מילים, בניית משפטים ושיחות קצרות באנגלית עם רמזים בעברית.',
    sampleIdea: 'למשל: חנות המילים בלונדון, משחק חיות באנגלית או שיחת היכרות',
    accentTone: 'blue',
    defaultSiteTag: 'אנגלית',
    nounSingular: 'פעילות באנגלית',
    nounDefinite: 'הפעילות באנגלית',
    simulatorTitle: 'תצוגה מקדימה של פעילות האנגלית',
    simulatorTabs: { menu: 'Start', tutorial: 'תרגול מילים', pause: 'מילון עזר' },
    defaults: {
      easyLevel: 'Level 1 · Warm-up: התאמת מילים בודדות לתמונות (Animals / Colors / Food)',
      mediumLevel: 'Level 2 · Sentences: השלמת מילה חסרה במשפט קצר באנגלית',
      hardLevel: 'Level 3 · Challenge: דיאלוג קצר או תרגול זריז עם רמז בעברית',
      controls: 'לחיצה על כרטיסי מילים באנגלית + כפתור רמז בעברית (Hint)',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      artStyle: 'מצויר וצבעוני',
    },
    steps: [
      { num: 1, shortLabel: 'נושא', title: 'שם המשחק ומה מתרגלים באנגלית', subtitle: 'אילו מילים, אותיות או משפטים באנגלית לומדים כאן?' },
      { num: 2, shortLabel: 'השראה', title: 'סיטואציה מהעולם והרמז הדיגיטלי', subtitle: 'חנות, מסעדה, משחק זיכרון — ואיך המחשב עוזר בעברית?' },
      { num: 3, shortLabel: 'תצוגה', title: 'מבנה המסך וכיוון הקריאה (LTR/RTL)', subtitle: 'כרטיסים ברורים עם אנגלית משמאל לימין והסבר בעברית' },
      { num: 4, shortLabel: 'אתגר', title: 'מטרת הלמידה, הקושי והמשוב', subtitle: 'כמה מילים או שיחות משלימים ומה עוזר כשמתבלבלים?' },
      { num: 5, shortLabel: '3 רמות', title: '3 דרגות קושי באנגלית', subtitle: 'ממילים פשוטות, למשפטים ועד שיחה קצרה' },
      { num: 6, shortLabel: 'עיצוב', title: 'סצנה, דמות דוברת אנגלית ורקע', subtitle: 'רחוב בלונדון, גן חיות או כיתה — ומי מדבר עם התלמיד?' },
      { num: 7, shortLabel: 'שליטה', title: 'כפתורי בחירה, Hint ופתיח', subtitle: 'איך בוחרים תשובה ומה מופיע במסך Start?' },
    ],
    fields: {
      nameLabel: 'שם המשחק (באנגלית / עברית)',
      namePlaceholder: 'למשל: English Food Market — חנות המילים',
      summaryLabel: 'מה עושים ומתרגלים בפעילות האנגלית? (ב-1–2 משפטים)',
      summaryPlaceholder: 'למשל: התלמידים עובדים בדוכן גלידה וירטואלי, מבינים הזמנות באנגלית ובוחרים את התמונה והמילה הנכונה.',
      realWorldYesTitle: 'כן, מסיטואציה אמיתית או משחק מוכר',
      realWorldYesHint: 'למשל: קניות בחנות, היכרות עם חבר, משחק זיכרון או בינגו מילים',
      realWorldNoTitle: 'לא, עולם משחק מקורי באנגלית',
      realWorldNoHint: 'הרפתקה דמיונית שבה אוספים מילים באנגלית',
      realWorldInputLabel: 'איזה מצב יומיומי או משחק?',
      realWorldInputPlaceholder: 'למשל: דוכן אוכל, גן חיות, או משחק זיכרון של חיות',
      twistInputLabel: 'איזה כלי עזר דיגיטלי באנגלית תוסיפו?',
      twistInputPlaceholder: 'למשל: כפתור Hint בעברית, הצגת משמעות עם אייקון ודגל ניקוד',
      originalConfirmedText: 'Great! ניצור משחק אנגלית מקורי שמשלב מילים ברורות ועזרה ידידותית בעברית.',
      dim2dTitle: '2D כרטיסי מילים ומשפטים',
      dim2dDesc: 'תצוגה חדה לאותיות אנגלית (LTR) לצד הסברים בעברית',
      dim3dTitle: '3D רחוב או עיר תלת-ממדית',
      dim3dDesc: 'טיול בין חנויות ותחנות שיחה באנגלית',
      cameraQuestionLabel: 'איך בנוי מסך המשחק?',
      cameraOptions: {
        'מבט מלמעלה': 'מפת תחנות או לוח התאמה',
        'מבט מהצד': 'דוכן / חנות עם דמות ואוצר מילים',
        'דרך עיני השחקן': 'שיחה ישירה פנים-אל-פנים עם הדמות',
      },
      winLabel: 'מה היעד כדי להצליח במשחק האנגלית?',
      winPlaceholder: 'למשל: להשלים 8 הזמנות באנגלית ולפתוח את מילון הכוכבים',
      conflictLabel: 'מה האתגר באנגלית (מילים דומות, איות או השלמת משפט)?',
      conflictPlaceholder: 'למשל: להבדיל בין מילים דומות ולהרכיב משפט בסדר הנכון באנגלית',
      loseLabel: 'איזה משוב תומך מופיע בטעות?',
      losePlaceholder: 'למשל: תרגום קצר לעברית עם דוגמה מצוירת כדי לנסות שוב בכיף',
      easyLabel: 'Level 1 (מילים בסיסיות ותמונות)',
      mediumLabel: 'Level 2 (השלמת משפטים קצרים)',
      hardLabel: 'Level 3 (דיאלוג ואתגר אנגלית)',
      artStyleLabel: 'סגנון חזותי',
      characterBgLabel: 'איך נראית הזירה ומי הדמות שדוברת אנגלית?',
      characterBgPlaceholder: 'למשל: רחוב שמח עם דוכן צבעוני ורובוט בריטי ידידותי שמבקש מילים באנגלית.',
      controlsLabel: 'אמצעי שליטה וכפתורי עזר',
      controlsPlaceholder: 'למשל: לחיצה על כרטיסיות אנגלית, כפתור Hint לתרגום לעברית וכפתור Next',
      tutorialLabel: 'הודעת פתיחה (באנגלית קלה + עברית)',
      tutorialPlaceholder: 'למשל: Welcome! בחרו את המילה הנכונה באנגלית והשתמשו בכפתור Hint אם צריך עזרה.',
      autoTutorialBtnLabel: 'נסח לי פתיח באנגלית + עברית',
      finishSubmitHint: 'משחק האנגלית מוכן ב-Google Sites? הגישו אותו לגלריית בית הספר!',
      finishSubmitBtn: 'הגשת פעילות אנגלית לפורטל',
    },
    demoLabel: 'מלא דוגמה: דוכן המילים English Market',
    demoState: {
      creationType: 'english',
      currentStep: 7,
      gameName: 'English Food Market',
      gameSummary: 'משחק חנות צבעוני שבו לקוחות מזמינים באנגלית פשוטה והתלמידים בוחרים את המאכל והמשפט המתאים.',
      isRealWorldBased: 'yes',
      realWorldGame: 'קנייה ושיחה בדוכן אוכל',
      digitalTwist: 'כפתור Hint שמציג אייקון ופירוש קצר בעברית + מד כוכבים',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      winCondition: 'למלא 10 הזמנות נכונות באנגלית ולזכות בתג השף הבינלאומי',
      conflictObstacle: 'להבין את הבקשה באנגלית ולבחור את המילה הנכונה בלי להתבלבל במילים דומות',
      loseCondition: 'הלקוח מחייך ומראה כרטיס עזר קטן בעברית כדי שאפשר יהיה לנסות מיד שוב',
      easyLevel: 'Level 1: מילים בודדות עם תמונות (Apple, Milk, Bread, Water)',
      mediumLevel: 'Level 2: צירופים ומשפטים קצרים (I want a red apple, please)',
      hardLevel: 'Level 3: שיחה מלאה עם שני פריטים והשלמת איות חסרה',
      artStyle: 'מצויר וצבעוני',
      characterAndBg: 'דוכן שוק שטוף שמש עם דגלונים ודמות חמודה של שף שפונה בשאלות באנגלית ברורה.',
      controls: 'לחיצה על כרטיסיות אנגלית וכפתור Hint לעזרה בעברית',
      tutorialText: 'Welcome to the Market! קראו מה הלקוח מבקש באנגלית, בחרו את הכרטיס המתאים ולחצו Hint בכל התלבטות.',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: STEP_GUIDE_IDS[1],
        friendlyTitle: 'נושא אוצר המילים באנגלית',
        whyItMatters: 'אוצר מילים ממוקד בנושא אחד (אוכל, חיות, בית ספר) קל וכיפי לזכור.',
        whatToWrite: 'בחרו שם לפעילות וכתבו מה מתרגלים (מילים, משפטים או דיאלוג).',
        ageTip: 'ציינו אם התלמידים בכיתות ג׳–ד׳ (מילים) או ה׳–ו׳ (משפטים ושיחה).',
        examples: [
          { id: 'en1-food', label: 'English Food Market', description: 'אוכל ומשפטים קצרים', patch: { gameName: 'English Food Market', gameSummary: 'משחק חנות שבו קוראים בקשות באנגלית ובוחרים את המאכל והמילה הנכונה.' } },
          { id: 'en1-zoo', label: 'Safari Animals Match', description: 'התאמת חיות ותיאורים', patch: { gameName: 'Safari Animals Match', gameSummary: 'פוגשים חיות בספארי ומתאימים להן שמות, צבעים ופעלים באנגלית.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: STEP_GUIDE_IDS[2],
        friendlyTitle: 'השראה ועזרה ידידותית בעברית',
        whyItMatters: 'כפתור Hint בעברית מוריד לחץ ומעודד את כולם להצליח באנגלית.',
        whatToWrite: 'תארו את הסיטואציה היומיומית והוסיפו כלי עזר דיגיטלי חכם.',
        ageTip: 'הציעו מילון קטן בלחיצה או תמונת רמז לכל מילה!',
        examples: [
          { id: 'en2-hint', label: 'כפתור Hint + איור', description: 'עזרה עדינה בעברית', patch: { isRealWorldBased: 'yes', realWorldGame: 'שיחה בחנות או בדוכן', digitalTwist: 'כפתור Hint שחושף תמונה ופירוש בעברית כשלוחצים עליו' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: STEP_GUIDE_IDS[3],
        friendlyTitle: 'סדר נקי לאנגלית (LTR) ועברית (RTL)',
        whyItMatters: 'משפטים באנגלית נקראים משמאל לימין וההסברים בעברית מימין לשמאל.',
        whatToWrite: 'בחרו את צורת המסך והדגישו כרטיסים נפרדים וברורים.',
        ageTip: 'ב-2D הכרטיסיות באנגלית גדולות וקריאות מאוד.',
        examples: [
          { id: 'en3-2d', label: 'דוכן אנגלית נקי (2D)', description: 'אידיאלי לתרגול מילים', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: STEP_GUIDE_IDS[4],
        friendlyTitle: 'מטרה, אתגר איות ומשוב',
        whyItMatters: 'משוב עדין עם דוגמה מביא ללמידת מילים חדשות בקצב נעים.',
        whatToWrite: 'כתבו מה יעד ההצלחה, מה המשימה המבלבלת ואיך מתקנים בעדינות.',
        ageTip: 'טוב לשלב מילים שדומות באיות כדי לחדד תשומת לב.',
        examples: [
          { id: 'en4-ex', label: 'משוב עידוד ותיקון רך', description: 'ממשיכים בביטחון', patch: { winCondition: 'להשלים 8 משימות אנגלית ולצבור מדליית כוכבים', conflictObstacle: 'הבחנה בין מילים קרובות והשלמת מילה חסרה במשפט', loseCondition: 'מופיע הפירוש בעברית והזדמנות לבחור שוב בלי איבוד ניקוד' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: STEP_GUIDE_IDS[5],
        friendlyTitle: 'שלוש רמות באנגלית',
        whyItMatters: 'מאפשר גם למתחילים וגם למתקדמים בכיתה ליהנות מהאתגר.',
        whatToWrite: 'רמה 1 מילים עם תמונות, רמה 2 משפטים, רמה 3 דיאלוג/איות.',
        ageTip: 'שמרו מילים פשוטות ברמה 1 כדי שכולם יצליחו מיד בהתחלה.',
        examples: [
          { id: 'en5-ex', label: 'מילה -> משפט -> שיחה', description: 'מדורג ובטוח', patch: { easyLevel: 'Level 1: מילים בודדות עם תמונות (5–6 מילים)', mediumLevel: 'Level 2: השלמת משפטים קצרים באנגלית', hardLevel: 'Level 3: שיחה מלאה והשלמת אות חסרה' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: STEP_GUIDE_IDS[6],
        friendlyTitle: 'סביבה דוברת אנגלית',
        whyItMatters: 'סצנה מוכרת (מסעדה, שוק, טיסה) נותנת הקשר אמיתי לשפה.',
        whatToWrite: 'תארו את הדמות ואת המקום שבו מדברים אנגלית.',
        ageTip: 'בועות דיבור גדולות ונקיות עוזרות לקרוא את האנגלית בקלות.',
        examples: [
          { id: 'en6-ex', label: 'שוק ססגוני ודמות מלווה', description: 'בועות דיבור ברורות', patch: { artStyle: 'מצויר וצבעוני', characterAndBg: 'שוק קיץ צבעוני עם בועות דיבור גדולות באנגלית ושף שמח שמבקש פריטים.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: STEP_GUIDE_IDS[7],
        friendlyTitle: 'מקשים ופתיח דו-לשוני',
        whyItMatters: 'שילוב אנגלית פשוטה ועברית בהוראה עוזר לכל אחד להתחיל מיד.',
        whatToWrite: 'הגדירו כפתורי בחירה + כפתור Hint וכתבו ברכת Start.',
        ageTip: 'לחצו על הכפתור האוטומטי לניסוח פתיח מוכן!',
        examples: [
          { id: 'en7-ex', label: 'פתיח דו-לשוני + Hint', description: 'ברור לכולם', patch: { controls: 'לחיצה על כרטיסיות באנגלית, כפתור Hint לתרגום וכפתור Next', tutorialText: 'Welcome! קראו את הבקשה באנגלית, בחרו את המילה הנכונה ולחצו Hint בכל פעם שתרצו רמז.' } },
        ],
      },
    },
  },
  {
    id: 'mafteach-halev',
    title: 'פעילות מפתח הלב וערכים',
    shortLabel: 'מפתח הלב',
    explanation:
      'בניית פעילות רגשית-חברתית לשיעור מפתח הלב: דילמות אמיתיות מהכיתה וההפסקה, חברות, אמפתיה, הקשבה, שיתוף וכבוד הדדי.',
    sampleIdea: 'למשל: מה הייתם עושים בהפסקה? מד הרגשות או שבוע הנתינה',
    accentTone: 'rose',
    defaultSiteTag: 'מפתח הלב',
    nounSingular: 'פעילות מפתח הלב',
    nounDefinite: 'הפעילות בשיעור מפתח הלב',
    simulatorTitle: 'תצוגה מקדימה של פעילות מפתח הלב',
    simulatorTabs: { menu: 'ערך השיעור', tutorial: 'דילמה בכיתה', pause: 'בחירה ותובנה' },
    defaults: {
      easyLevel: 'סצנה 1 · יומיום: סיטואציה פשוטה של שיתוף ועזרה לחבר חדש',
      mediumLevel: 'סצנה 2 · התלבטות: דילמה חברתית בהפסקה עם 3 תגובות אפשריות',
      hardLevel: 'סצנה 3 · אומץ חברתי: שמירה על כבוד ואמפתיה גם בקבוצה או ברשת',
      controls: 'בחירת תגובה מתוך כרטיסיות רגשות והתנהגות + כפתור מד הלב',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      artStyle: 'מצויר וצבעוני',
    },
    steps: [
      { num: 1, shortLabel: 'הערך', title: 'שם הפעילות וערך מפתח הלב', subtitle: 'באיזה ערך מתמקדים — חברות, מעורבות, הקשבה, כבוד או סובלנות?' },
      { num: 2, shortLabel: 'השראה', title: 'מקרה אמיתי והכלי החברתי', subtitle: 'האם מבוסס על מצב אמיתי בהפסקה או בכיתה ומה הכלי האינטראקטיבי?' },
      { num: 3, shortLabel: 'מעגל שיח', title: 'מבנה המסך ואווירת השיח', subtitle: 'כרטיסיות בחירה רגועות או סיור בתוך סיטואציית כיתה?' },
      { num: 4, shortLabel: 'דילמה', title: 'המסר החברתי, הדילמה והתובנות', subtitle: 'מה רוצים לחזק בלב, מה ההתלבטות ואיך לומדים מכל בחירה?' },
      { num: 5, shortLabel: '3 מצבים', title: '3 מצבים לדיון ולבחירה', subtitle: 'משיתוף יומיומי, לדילמה בין חברים ועד בחירה אמיצה' },
      { num: 6, shortLabel: 'אווירה', title: 'עיצוב רגוע, סביבה ודמויות', subtitle: 'חצר, כיתה או מעגל שיח חם — ומי הדמויות שמרגישות?' },
      { num: 7, shortLabel: 'פתיח', title: 'ניווט רגוע ופתיח מכבד לכיתה', subtitle: 'איך התלמידים בוחרים ומשתפים ומה ברכת הפתיחה?' },
    ],
    fields: {
      nameLabel: 'שם פעילות מפתח הלב',
      namePlaceholder: 'למשל: הלב של ההפסקה — בוחרים באמפתיה',
      summaryLabel: 'באיזה ערך עוסקת הפעילות ומה עושים בה? (ב-1–2 משפטים)',
      summaryPlaceholder: 'למשל: פוגשים סיטואציות אמיתיות מחצר בית הספר, מזהים איך כל ילד מרגיש ובוחרים תגובה שמקרבת ומכבדת.',
      realWorldYesTitle: 'כן, מתוך מקרה אמיתי בכיתה או בהפסקה',
      realWorldYesHint: 'למשל: ילד יושב בצד בהפסקה, אי-הבנה בקבוצה, תור למשחק',
      realWorldNoTitle: 'לא, סיפור דמיוני על ערכים',
      realWorldNoHint: 'מסע קסום בעיר הרגשות והחברות',
      realWorldInputLabel: 'איזו סיטואציה חברתית מהחיים?',
      realWorldInputPlaceholder: 'למשל: מישהו נשאר בלי קבוצה למשחק / הודעה מעליבה בקבוצה',
      twistInputLabel: 'איזה כלי אינטראקטיבי תעניקו לתלמידים?',
      twistInputPlaceholder: 'למשל: "מד רגשות" שמתמלא בלבבות, בועת מחשבה נסתרת וכרטיס שיח',
      originalConfirmedText: 'בחירה מרגשת! נבנה פעילות ערכית ומחברת שמתאימה לשיח פתוח בכיתה.',
      dim2dTitle: '2D כרטיסי דילמה ומד רגשות',
      dim2dDesc: 'מסך רגוע, קריא ומזמין לשיח אישי או כיתתי על הלוח',
      dim3dTitle: '3D מרחב כיתה או חצר בית הספר',
      dim3dDesc: 'סצנות עם תחושת מקום של חצר המשחקים והכיתה',
      cameraQuestionLabel: 'מאיזו נקודת מבט חווים את הסיטואציה?',
      cameraOptions: {
        'מבט מלמעלה': 'מפת חצר ומעגל חברים',
        'מבט מהצד': 'סצנה עם דמויות ובועות רגש',
        'דרך עיני השחקן': 'אני חלק מהשיחה ובוחר תגובה',
      },
      winLabel: 'מה הערך או התובנה החשובה שלוקחים מהפעילות?',
      winPlaceholder: 'למשל: להבין שלמילים ולבחירות שלנו יש כוח לשמח, לשלב ולתת תחושת שייכות',
      conflictLabel: 'מהי הדילמה החברתית המרכזית שמעוררת מחשבה?',
      conflictPlaceholder: 'למשל: החברים רוצים להתחיל לשחק מיד, אבל ילדה חדשה בכיתה עומדת לבד בצד',
      loseLabel: 'איך מגיבים לבחירה פחות מועילה (ללא שיפוטיות)?',
      losePlaceholder: 'למשל: רואים דרך "בועת המחשבה" איך החבר הרגיש ובוחרים הזדמנות חדשה לתגובה מקרבת',
      easyLabel: 'מצב 1 (סיטואציה יומיומית קלה)',
      mediumLabel: 'מצב 2 (דילמה חברתית בין חברים)',
      hardLabel: 'מצב 3 (אומץ חברתי ומעורבות)',
      artStyleLabel: 'סגנון ואווירה נעימה',
      characterBgLabel: 'איך נראית הסביבה ומי הדמויות בסצנות?',
      characterBgPlaceholder: 'למשל: חצר ירוקה עם עצים וספסל חברות, ושני תלמידים מאוירים עם הבעות פנים ברורות.',
      controlsLabel: 'איך בוחרים ומשתפים בפעילות?',
      controlsPlaceholder: 'למשל: לחיצה על תגובה מהלב, פתיחת בועת רגש וכפתור לדיון כיתתי',
      tutorialLabel: 'הודעת פתיחה חמה ומכבדת',
      tutorialPlaceholder: 'למשל: כאן אין "טעויות מביכות" — בודקים איך מרגישים בלב ובוחרים להיות חברים טובים.',
      autoTutorialBtnLabel: 'נסח לי פתיח למפתח הלב',
      finishSubmitHint: 'הפעילות לשיעור מפתח הלב מוכנה ב-Google Sites? הגישו אותה לפורטל!',
      finishSubmitBtn: 'הגשת פעילות מפתח הלב לפורטל',
    },
    demoLabel: 'מלא דוגמה: הלב של ההפסקה (מעורבות וחברות)',
    demoState: {
      creationType: 'mafteach-halev',
      currentStep: 7,
      gameName: 'הלב של ההפסקה',
      gameSummary: 'פעילות דילמות לשיעור מפתח הלב שבודקת איך אנחנו מרגישים בהפסקה ואיך אפשר לשלב חברים בעדינות.',
      isRealWorldBased: 'yes',
      realWorldGame: 'מצב שבו ילד עומד בצד בזמן משחק חצר',
      digitalTwist: 'כפתור "ראיית לב" שחושף מה כל דמות מרגישה לפני ואחרי התגובה שלנו',
      dimension: '2D',
      cameraView: 'דרך עיני השחקן',
      winCondition: 'להראות הקשבה ואמפתיה ב-3 מצבים ולגלות שגם צעד קטן משנה למישהו את היום',
      conflictObstacle: 'המשחק כבר התחיל וכולם ממהרים — האם נעצור לרגע להזמין מישהו שיושב בצד?',
      loseCondition: 'כשבוחרים תגובה מתעלמת, בועת הלב מראה בעדינות מה החבר מרגיש ומזמינה לחשוב יחד על תגובה טובה יותר',
      easyLevel: 'מצב 1 · בוקר בכיתה: לעזור לחבר שנפלו לו המחברות והקלמר',
      mediumLevel: 'מצב 2 · בהפסקה: להזמין תלמיד שיושב לבד להצטרף למשחק',
      hardLevel: 'מצב 3 · בקבוצת הכיתה: לעצור צחוק על חבר ולהגיב בכבוד',
      artStyle: 'מצויר וצבעוני',
      characterAndBg: 'חצר בית ספר חמימה עם ספסל כחול ועצים ירוקים, ודמויות מאוירות עם הבעות לב ברורות.',
      controls: 'בחירת כרטיס תגובה, כפתור "מה הלב מרגיש" ומעבר לסצנה הבאה',
      tutorialText: 'ברוכים הבאים ל"הלב של ההפסקה"! קראו כל סיפור, הציצו בבועת הרגש ובחרו תגובה שמקרבת ומכבדת.',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: STEP_GUIDE_IDS[1],
        friendlyTitle: 'בחירת ערך מפתח הלב',
        whyItMatters: 'ערך ברור (חברות, כבוד, הכרת תודה, מעורבות) הופך את השיעור למשמעותי.',
        whatToWrite: 'כתבו שם חם וציינו איזה ערך של מפתח הלב בודקים בפעילות.',
        ageTip: 'אפשר לבחור מתוך ערכי מפתח הלב: שייכות, נתינה, סובלנות, הקשבה או אחריות.',
        examples: [
          { id: 'mh1-yard', label: 'הלב של ההפסקה', description: 'שילוב וחברות בחצר', patch: { gameName: 'הלב של ההפסקה', gameSummary: 'פוגשים סיטואציות מחצר בית הספר ובודקים איך בחירה מכבדת עוזרת לכולם להרגיש שייכים.' } },
          { id: 'mh1-thanks', label: 'גלגל הכרת התודה', description: 'פרגון ונתינה בכיתה', patch: { gameName: 'גלגל הכרת התודה', gameSummary: 'פעילות כיתתית לגילוי מחוות טובות קטנות שאפשר לעשות למען חברים ומשפחה.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: STEP_GUIDE_IDS[2],
        friendlyTitle: 'מקרה יומיומי ו"מד רגשות"',
        whyItMatters: 'לדמיין איך הצד השני מרגיש בונה אמפתיה אמיתית.',
        whatToWrite: 'בחרו סיטואציה מחיי התלמידים והוסיפו כלי דיגיטלי כמו בועת רגש.',
        ageTip: 'בועת מחשבה נסתרת ("מה הלב אומר?") עובדת נהדר בכיתה!',
        examples: [
          { id: 'mh2-ex', label: 'בועת "מה הלב מרגיש?"', description: 'מפתחת אמפתיה', patch: { isRealWorldBased: 'yes', realWorldGame: 'התלבטות בהפסקה או בעבודה בקבוצה', digitalTwist: 'כפתור "מה הלב מרגיש" שמראה מחשבות ורגשות של הדמויות' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: STEP_GUIDE_IDS[3],
        friendlyTitle: 'נקודת מבט של שייכות',
        whyItMatters: 'חוויית "דרך עיני התלמיד" עוזרת להרגיש ממש בתוך הסיטואציה.',
        whatToWrite: 'בחרו תצוגה נקייה ונקודת מבט קרובה ללב.',
        ageTip: 'בכיתה מומלץ 2D ברור שאפשר להקרין על הלוח ולדון בו יחד.',
        examples: [
          { id: 'mh3-ex', label: 'מבט בגוף ראשון (2D)', description: 'שיח פתוח ומכבד', patch: { dimension: '2D', cameraView: 'דרך עיני השחקן' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: STEP_GUIDE_IDS[4],
        friendlyTitle: 'דילמה שאין בה תשובה "טכנית"',
        whyItMatters: 'דילמה טובה מעודדת דיון, הקשבה ושיתוף חוויות.',
        whatToWrite: 'תארו את התובנה, את ההתלבטות ואת תגובת ההכלה והתיקון.',
        ageTip: 'לעולם לא פוסלים ילד על בחירה — מזמינים לחשוב איך אפשר לשפר!',
        examples: [
          { id: 'mh4-ex', label: 'דילמה עם בועת רגש', description: 'שיח מכבד ללא שיפוט', patch: { winCondition: 'להבין איך הקשבה ומילה טובה יוצרות תחושה של בית בכיתה', conflictObstacle: 'ממהרים לשחק אבל שמים לב שחבר נשאר לבד או נפגע', loseCondition: 'רואים איך הדמות הרגישה ומקבלים הזדמנות לבחור תגובה חברית יותר' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: STEP_GUIDE_IDS[5],
        friendlyTitle: 'שלושה מצבים מהחיים',
        whyItMatters: 'הדרגה ממצב פשוט ועד דילמה קבוצתית מכינה את הילדים למציאות.',
        whatToWrite: 'הגדירו 3 סצנות: יומיום, חברות בהפסקה ואומץ בקבוצה.',
        ageTip: 'אפשר לכתוב שמות בדויים בלבד בסיפורים.',
        examples: [
          { id: 'mh5-ex', label: '3 סצנות של חברות', description: 'כיתה, הפסקה וקבוצה', patch: { easyLevel: 'מצב 1: עזרה קטנה לחבר בכיתה', mediumLevel: 'מצב 2: שילוב חבר שלא היה לו עם מי לשחק', hardLevel: 'מצב 3: התנהגות מכבדת כשכולם צוחקים בקבוצה' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: STEP_GUIDE_IDS[6],
        friendlyTitle: 'צבעים מרגיעים והבעות ברורות',
        whyItMatters: 'הבעות פנים ברורות מלמדות לזהות רגשות גם בלי הרבה מילים.',
        whatToWrite: 'תארו מקום מוכר ונעים והבעות פנים חמות של הדמויות.',
        ageTip: 'רקע בהיר ונעים תורם לתחושת ביטחון ושיח פתוח.',
        examples: [
          { id: 'mh6-ex', label: 'חצר חמימה וספסל חברות', description: 'נעים ומזמין', patch: { artStyle: 'מצויר וצבעוני', characterAndBg: 'חצר עם עצים, ספסל חברות כחול ושתי דמויות עם הבעות פנים ברורות.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: STEP_GUIDE_IDS[7],
        friendlyTitle: 'שליטה נוחה וברכת פתיחה מהלב',
        whyItMatters: 'מזמין את הכיתה לשתף מחשבות אמיתיות באווירה בטוחה.',
        whatToWrite: 'ציינו איך בוחרים תשובות וכתבו מסר קצר ומחזק בפתיחה.',
        ageTip: 'הוסיפו כפתור "נקודה לדיון בכיתה" למורה!',
        examples: [
          { id: 'mh7-ex', label: 'פתיח חם לשיעור', description: 'מוכן להפעלה בכיתה', patch: { controls: 'לחיצה על כרטיס תגובה, כפתור רגש וכפתור דיון בכיתה', tutorialText: 'שמחים שבאתם! כאן חושבים יחד מהלב, בודקים רגשות ובוחרים מעשים שעושים טוב לכולנו.' } },
        ],
      },
    },
  },
  {
    id: 'math-upper',
    title: 'אתגר מתמטיקה ד׳–ו׳',
    shortLabel: 'מתמטיקה ד׳–ו׳',
    explanation:
      'בניית משחק או אתגר בחשבון והנדסה לכיתות ד׳–ו׳: שברים, אחוזים, מספרים עשרוניים, שטח והיקף ובעיות מילוליות עם שלבי פתרון.',
    sampleIdea: 'למשל: פיצריית השברים, מבצע האחוזים בקניון או מהנדסי השטחים',
    accentTone: 'orange',
    defaultSiteTag: 'מתמטיקה ד׳–ו׳',
    nounSingular: 'אתגר מתמטיקה',
    nounDefinite: 'אתגר המתמטיקה',
    simulatorTitle: 'תצוגה מקדימה של אתגר המתמטיקה ד׳–ו׳',
    simulatorTabs: { menu: 'שער', tutorial: 'תרגיל חי', pause: 'לוח עזר' },
    defaults: {
      easyLevel: 'רמת ד׳ (חימום): תרגילים ישירים עם המחשה חזותית (חצי, רבע, היקף מלבן)',
      mediumLevel: 'רמת ה׳ (יישום): בעיות מילוליות מחיי היומיום (שברים ומספרים עשרוניים)',
      hardLevel: 'רמת ו׳ (אתגר): שאלות רב-שלביות (אחוזים, שטחים מורכבים והנחה בקנייה)',
      controls: 'לחיצה על תשובה / הקלדת מספר + כפתור "לוח טיוטה ורמז שלבי"',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      artStyle: 'מצויר וצבעוני',
    },
    steps: [
      { num: 1, shortLabel: 'הנושא', title: 'שם האתגר ונושא המתמטיקה', subtitle: 'מה מתרגלים — שברים, אחוזים, עשרוניים, גיאומטריה או בעיות מילוליות?' },
      { num: 2, shortLabel: 'מהחיים', title: 'שימוש במתמטיקה בחיים וכלי העזר', subtitle: 'פיצרייה, חנות הנחות או בניית גינה — ואיזה כלי ויזואלי עוזר לפתור?' },
      { num: 3, shortLabel: 'הלוח', title: 'פריסת התרגיל והמחשת הצורה', subtitle: 'לוח משבצות 2D ברור או מעבדת גופים תלת-ממדית?' },
      { num: 4, shortLabel: 'פתרון', title: 'יעד האתגר, המוקש ורמז השלבים', subtitle: 'איך מנצחים, מה הטעות הנפוצה ואיך מראים את דרך הפתרון?' },
      { num: 5, shortLabel: 'ד׳–ו׳', title: '3 רמות מדורגות לכיתות ד׳, ה׳ ו-ו׳', subtitle: 'מתרגיל בסיסי עם ציור, לבעיה מילולית ועד אתגר רב-שלבי' },
      { num: 6, shortLabel: 'עיצוב', title: 'סגנון הלוח והאביזרים המתמטיים', subtitle: 'סרגל, חתיכות פיצה, מחירי מבצע ודמות מדריך חשבון' },
      { num: 7, shortLabel: 'שליטה', title: 'איך עונים ופתיח לפותרים', subtitle: 'מקשי מספרים / גרירת שברים והזמנה ברורה למשימה' },
    ],
    fields: {
      nameLabel: 'שם אתגר המתמטיקה',
      namePlaceholder: 'למשל: פיצריית השברים הגדולה',
      summaryLabel: 'איזה נושא מתמטי מתרגלים ואיך המשחק עובד? (ב-1–2 משפטים)',
      summaryPlaceholder: 'למשל: התלמידים מנהלים פיצרייה וצריכים להכין הזמנות של שברים (חצי, שלושת רבעי, חיבור שברים) ללקוחות.',
      realWorldYesTitle: 'כן, מתמטיקה מתוך מצב אמיתי בחיים',
      realWorldYesHint: 'למשל: פיצרייה (שברים), מבצע בקניון (אחוזים), גדר לחצר (היקף ושטח)',
      realWorldNoTitle: 'לא, עולם חידות מתמטי מקורי',
      realWorldNoHint: 'מגדל חידות מספרים, כספות חשבון וצורות',
      realWorldInputLabel: 'איזו סיטואציה מתמטית מהחיים?',
      realWorldInputPlaceholder: 'למשל: פיצרייה / חנות הנחות באחוזים / תכנון חדר משבצות',
      twistInputLabel: 'איזה כלי עזר אינטראקטיבי תוסיפו?',
      twistInputPlaceholder: 'למשל: מחלק פיצה בלחיצה, דף טיוטה בצד ו"הראה שלב ראשון בפתרון"',
      originalConfirmedText: 'מעולה! נבנה אתגר מתמטי מקורי לד׳–ו׳ עם המחשה חזותית ותרגול מדורג.',
      dim2dTitle: '2D לוח משבצות ושרטוט מדויק',
      dim2dDesc: 'מספרים, שברים וצורות חדות במיוחד לקריאה ולחישוב',
      dim3dTitle: '3D גופים, נפחים וקוביות',
      dim3dDesc: 'תצוגה מעולה לנפח, פאות, תיבות והנדסה במרחב',
      cameraQuestionLabel: 'איך התרגילים והשרטוטים מופיעים על המסך?',
      cameraOptions: {
        'מבט מלמעלה': 'לוח משבצות ושרטוט גיאומטרי מלמעלה',
        'מבט מהצד': 'דלפק הזמנות / לוח בעיות מילוליות מסודר',
        'דרך עיני השחקן': 'פתרון אישי מול טופס הזמנה וטיוטה',
      },
      winLabel: 'מה היעד כדי להשלים את אתגר המתמטיקה?',
      winPlaceholder: 'למשל: לפתור 10 משימות שברים ואחוזים ולפתוח את תעודת מהנדס המתמטיקה',
      conflictLabel: 'מהו האתגר המתמטי או המלכודת הנפוצה בתרגיל?',
      conflictPlaceholder: 'למשל: לזכור להגיע למכנה משותף לפני חיבור שברים או להבדיל בין שטח להיקף',
      loseLabel: 'איך מסבירים את הדרך אם מתקבלת תשובה שגויה?',
      losePlaceholder: 'למשל: מציגים פירוק של הפתרון צעד-אחר-צעד (למשל הרחבת שבר) בלי לפסול מיד',
      easyLabel: 'רמת ד׳ (חימום והמחשה)',
      mediumLabel: 'רמת ה׳ (שברים, עשרוניים ובעיה מילולית)',
      hardLabel: 'רמת ו׳ (אחוזים, שטח מורכב ואתגר רב-שלבי)',
      artStyleLabel: 'עיצוב לוח העבודה',
      characterBgLabel: 'מה מופיע בלוח העבודה ואיזה אביזרים רואים?',
      characterBgPlaceholder: 'למשל: מטבח פיצרייה נקי עם עיגולי פיצה מחולקים למשולשים, לוח משבצות ושף מתמטיקאי.',
      controlsLabel: 'איך מכניסים תשובות ומשתמשים בטיוטה?',
      controlsPlaceholder: 'למשל: לחיצה על חלקי צורה, הקלדת מונה ומכנה וכפתור דף טיוטה',
      tutorialLabel: 'הנחיה קצרה ומעודדת לפני שמתחילים לחשב',
      tutorialPlaceholder: 'למשל: אל תמהרו! בדקו בלוח ההמחשה, השתמשו בדף הטיוטה אם צריך ותגלו שהכול הגיוני.',
      autoTutorialBtnLabel: 'נסח לי פתיח למתמטיקה',
      finishSubmitHint: 'המשחק או האתגר במתמטיקה מוכנים ב-Google Sites? שתפו אותם בפורטל!',
      finishSubmitBtn: 'הגשת אתגר מתמטיקה לפורטל',
    },
    demoLabel: 'מלא דוגמה: פיצריית השברים והאחוזים',
    demoState: {
      creationType: 'math-upper',
      currentStep: 7,
      gameName: 'פיצריית השברים והאחוזים',
      gameSummary: 'אתגר מתמטיקה לד׳–ו׳ שבו מנהלים פיצרייה: מחלקים שברים, מחברים מגשים ומחשבים הנחות באחוזים.',
      isRealWorldBased: 'yes',
      realWorldGame: 'הכנת פיצות וחישוב חשבון עם הנחה בקופה',
      digitalTwist: 'מחלק פיצה ויזואלי לחיץ + דף טיוטה בצד וכפתור "רמז שלב ראשון"',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      winCondition: 'להשלים 8 הזמנות מדויקות בכל הרמות ולזכות בגביע מאסטר השברים',
      conflictObstacle: 'להשוות ולחבר שברים עם מכנים שונים (כמו חצי + שליש) ולחשב 25% הנחה נכון',
      loseCondition: 'כשטועים נפתח הסבר ברור בשני שלבים (הרחבה למכנה משותף) ואפשר לתקן את ההזמנה',
      easyLevel: 'רמת ד׳: זיהוי והרכבת שברים פשוטים ודומים בעזרת משולשי הפיצה',
      mediumLevel: 'רמת ה׳: חיבור וחיסור שברים עם מכנים שונים ובעיות מילוליות קצרות',
      hardLevel: 'רמת ו׳: חישוב אחוזי הנחה (10%, 25%, 50%) ובעיית קנייה דו-שלבית',
      artStyle: 'מצויר וצבעוני',
      characterAndBg: 'דלפק פיצרייה בהיר ומסודר עם תבנית עגולה המחולקת לחלקים, מד מחשבון ושפית מחייכת.',
      controls: 'בחירת פרוסות בלחיצה, הקלדת מספרים וכפתור לוח טיוטה',
      tutorialText: 'מוכנים למשמרת? בדקו כל הזמנה בנחת, היעזרו בהמחשת השברים או בלוח הטיוטה ופתרו צעד אחרי צעד!',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: STEP_GUIDE_IDS[1],
        friendlyTitle: 'בחירת הנושא לכיתות ד׳–ו׳',
        whyItMatters: 'נושא אחד ממוקד (שברים, אחוזים או הנדסה) מאפשר לתלמידים להשתפר באמת.',
        whatToWrite: 'תנו שם כיפי וכתבו איזה נושא מתמטי מתרגלים בו.',
        ageTip: 'לד׳ מתאים שברים והיקף; לה׳ עשרוניים ושטח; לו׳ אחוזים ויחס.',
        examples: [
          { id: 'mu1-pizza', label: 'פיצריית השברים והאחוזים', description: 'שברים ואחוזי הנחה', patch: { gameName: 'פיצריית השברים והאחוזים', gameSummary: 'מנהלים פיצרייה ומחשבים חלקי שברים, הרחבות והנחות באחוזים.' } },
          { id: 'mu1-geo', label: 'מהנדסי השטחים', description: 'שטח והיקף על משבצות', patch: { gameName: 'מהנדסי השטחים', gameSummary: 'מתכננים פארק וגינות לפי דרישות מדויקות של היקף ושטח מלבנים ומצולעים.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: STEP_GUIDE_IDS[2],
        friendlyTitle: 'המחשה חכמה במקום רק ספרות',
        whyItMatters: 'כשהתלמיד רואה מול העיניים את הצורה או המבצע, קל להבין למה הפתרון עובד.',
        whatToWrite: 'בחרו סיטואציה מחיי היומיום והוסיפו כלי המחשה או טיוטה.',
        ageTip: 'דף טיוטה בצד וכפתור "רמז לשלב ראשון" עוזרים מאוד!',
        examples: [
          { id: 'mu2-ex', label: 'מחלק שברים + דף טיוטה', description: 'עוזר להבין בעיניים', patch: { isRealWorldBased: 'yes', realWorldGame: 'הכנת מגשי פיצה וחישוב מחיר בהנחה', digitalTwist: 'מחלק פיצה בלחיצה, לוח טיוטה לכתיבה בצד ורמז שלב ראשון' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: STEP_GUIDE_IDS[3],
        friendlyTitle: 'לוח מדויק לשברים וצורות',
        whyItMatters: 'שרטוטים ברורים מונעים בלבול בקריאת שברים, זוויות ומידות.',
        whatToWrite: 'בחרו 2D למשבצות ושברים, או 3D לתיבות, גופים ונפחים.',
        ageTip: 'נושא שטחים ושברים נראה מצוין ב-2D.',
        examples: [
          { id: 'mu3-2d', label: 'לוח משבצות ושרטוט (2D)', description: 'מדויק לחשבון והנדסה', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
          { id: 'mu3-3d', label: 'מעבדת גופים ונפחים (3D)', description: 'מצוין לכיתה ו׳', patch: { dimension: '3D', cameraView: 'מבט מלמעלה' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: STEP_GUIDE_IDS[4],
        friendlyTitle: 'המוקש הנפוץ ופירוק לשלבים',
        whyItMatters: 'להסביר את הדרך כשטועים חשוב פי עשרה מלכתוב סתם "טעות".',
        whatToWrite: 'ציינו מה היעד, מה הטעות הנפוצה ואיך מראים את דרך הפתרון.',
        ageTip: 'כתבו בדיוק איפה תלמידים מתבלבלים (למשל: מחברים מכנים בטעות).',
        examples: [
          { id: 'mu4-ex', label: 'הסבר דרך צעד-אחר-צעד', description: 'משוב מלמד', patch: { winCondition: 'להגיע לפתרון מדויק ב-8 משימות ברצף', conflictObstacle: 'זכירה להרחיב למכנה משותף או להבחין בין היקף לשטח', loseCondition: 'נפתח הסבר קצר בשני צעדים איך להגיע לתשובה הנכונה וממשיכים לנסות' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: STEP_GUIDE_IDS[5],
        friendlyTitle: 'מדרג אמיתי לכיתות ד׳, ה׳ ו-ו׳',
        whyItMatters: 'כל תלמיד מתחיל ברמה שנוחה לו ומתקדם לבעיות מילוליות מורכבות.',
        whatToWrite: 'תארו שלב ד׳ (בסיס), שלב ה׳ (מילולי/שברים) ושלב ו׳ (אחוזים/רב-שלבי).',
        ageTip: 'הוסיפו בשלב הגבוה בעיה אחת מהחיים שיש בה שני חישובים!',
        examples: [
          { id: 'mu5-ex', label: 'מדרג ד׳ -> ה׳ -> ו׳', description: 'מהיר ומוכן', patch: { easyLevel: 'רמת ד׳: שברים בסיסיים / היקף מלבן עם המחשה', mediumLevel: 'רמת ה׳: חיבור שברים שונים ובעיה מילולית', hardLevel: 'רמת ו׳: חישוב אחוזים ובעיה דו-שלבית' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: STEP_GUIDE_IDS[6],
        friendlyTitle: 'עיצוב נקי לקריאת מספרים',
        whyItMatters: 'במתמטיקה חשוב שהמספרים והשרטוטים יהיו גדולים בלי עומס בעיניים.',
        whatToWrite: 'בחרו סגנון נקי ותארו את האביזרים המתמטיים על המסך.',
        ageTip: 'רקע בהיר עם קווי משבצות עדינים עוזר להתרכז!',
        examples: [
          { id: 'mu6-ex', label: 'משבצות ברורות ושפית חשבון', description: 'מסודר וקריא', patch: { artStyle: 'מצויר וצבעוני', characterAndBg: 'לוח נקי עם משבצות עדינות, איורי פיצות מחולקות למשולשים ומדריכה מעודדת.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: STEP_GUIDE_IDS[7],
        friendlyTitle: 'דרכי מענה ועידוד לפני התחלה',
        whyItMatters: 'הודעה מרגיעה ומעודדת עוזרת לגשת לחשבון בביטחון ובכיף.',
        whatToWrite: 'פרטו איך מקלידים/גוררים והזמינו את הפותרים לעבוד בנחת.',
        ageTip: 'הזכירו בהודעה שאפשר להשתמש בטיוטה ובמחשבון עזר רק כשרשום.',
        examples: [
          { id: 'mu7-ex', label: 'הזמנה רגועה + לוח טיוטה', description: 'מחזק ביטחון במתמטיקה', patch: { controls: 'בחירת תשובה, הקלדת מספר וכפתור לוח טיוטה', tutorialText: 'קחו נשימה ובדקו בנחת! אפשר לצייר בדף הטיוטה, להיעזר ברמז ולהתקדם שלב אחרי שלב.' } },
        ],
      },
    },
  },
  {
    id: 'financial-edu',
    title: 'חינוך פיננסי (ג׳–ו׳)',
    shortLabel: 'חינוך פיננסי',
    explanation:
      'בניית פעילות אינטראקטיבית בחינוך פיננסי המותאמת במיוחד לשכבה שתבחרו (ג׳, ד׳, ה׳ או ו׳): מהכרת הכסף וצורך מול רצון ועד צרכנות נבונה, תקציב, קנייה בטוחה ופרלמנט תקציב.',
    sampleIdea: 'למשל: מילון הכסף (ג׳), ילקוט בתקציב (ד׳), תקציב חופשה ובלת״ם (ה׳), קנייה בטוחה ותקציב מדינה (ו׳)',
    accentTone: 'emerald',
    defaultSiteTag: 'חינוך פיננסי',
    nounSingular: 'פעילות חינוך פיננסי',
    nounDefinite: 'פעילות החינוך הפיננסי',
    simulatorTitle: 'תצוגה מקדימה · חינוך פיננסי מותאם שכבה',
    simulatorTabs: { menu: 'שער', tutorial: 'משימה חיה', pause: 'תוצר ותובנה' },
    defaults: {
      easyLevel: 'שלב 1 (הכרות): מיון אמצעי תשלום — ממטבעות עתיקים ועד שטרות ומטבעות בישראל',
      mediumLevel: 'שלב 2 (קבלת החלטה): אי בודד — הבחנה והנמקה בין "צורך" חיוני ל"רצון"',
      hardLevel: 'שלב 3 (קופה ועודף): חישוב מחיר סל קניות, בחירת שטרות והחזרת עודף מדויק',
      controls: 'לחיצה לבחירת מטבעות/פריטים, מיון לכרטיסיות ותיבת נימוק קצר',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      artStyle: 'מצויר וצבעוני',
    },
    steps: [
      { num: 1, shortLabel: 'כיתה ונושא', title: 'בחירת כיתה (ג׳–ו׳), שם ונושא פיננסי', subtitle: 'בחרו את שכבת הגיל — התכנים, החישובים והדוגמאות יתאימו את עצמם לרמת הכיתה!' },
      { num: 2, shortLabel: 'מהחיים', title: 'הקשר יומיומי וכלים אינטראקטיביים', subtitle: 'חנות כיתתית, תכנון חופשה או פרלמנט — ואיזה מחשבון/מד עוזר לחשוב?' },
      { num: 3, shortLabel: 'הממשק', title: 'פריסת הלוח הפיננסי על המסך', subtitle: 'דלפק קופה וארנק 2D ברור או סיור 3D בשוק ובתחנות?' },
      { num: 4, shortLabel: 'הדילמה', title: 'יעד כלכלי, פיתוי צרכני ומשוב מלמד', subtitle: 'מה נחשב הצלחה מאוזנת, מה הפיתוי/המלכודת ומה לומדים מטעות?' },
      { num: 5, shortLabel: 'תחנות', title: '3 שלבי התקדמות מותאמים לשכבה', subtitle: 'מהמושגים הראשונים ועד קבלת ההחלטות והתוצר המסכם' },
      { num: 6, shortLabel: 'עיצוב', title: 'אווירה, אביזרי כסף ודמות מנחה', subtitle: 'שטרות ומטבעות, טבלת תקציב, פרסומת לדוגמה ורקע מזמין' },
      { num: 7, shortLabel: 'הפעלה', title: 'אופן ההשתתפות ופתיח מותאם לכיתה', subtitle: 'איך מנווטים בפעילות ומה ההנחיה המזמינה לפני שמתחילים?' },
    ],
    fields: {
      nameLabel: 'שם הפעילות בחינוך פיננסי',
      namePlaceholder: 'למשל: חכמים בכסף · מסע הצרכנות של כיתה ד׳',
      summaryLabel: 'איזה נושא מהסילבוס לומדים ואיך התלמידים פועלים בפעילות? (1–2 משפטים)',
      summaryPlaceholder: 'למשל: התלמידים מתנסים בקבלת החלטות כלכליות מותאמות לכיתה שלהם — השוואה, חישוב והנמקה.',
      realWorldYesTitle: 'כן, מתוך סיטואציה אמיתית בחיי התלמידים',
      realWorldYesHint: 'למשל: קניית ילקוט, פרסומת מפתה, ניהול חופשה משפחתית או חנות ברשת',
      realWorldNoTitle: 'לא, עולם דמיוני או תערוכה אינטראקטיבית מקורית',
      realWorldNoHint: 'למשל: אי אבוד, מוזיאון הכסף בזמן או פרלמנט תקציב כיתתי',
      realWorldInputLabel: 'מהי הסיטואציה או התערוכה מהעולם האמיתי?',
      realWorldInputPlaceholder: 'למשל: הכנת ילקוט לתחילת שנה / תכנון חופשה עם בלת״ם / מרכז מבקרים',
      twistInputLabel: 'איזה כלי עזר חכם המחשב ייתן לתלמיד?',
      twistInputPlaceholder: 'למשל: מד תקציב חי, כפתור "זכוכית מגדלת לאותיות הקטנות" או מחשבון עלות ליחידה',
      originalConfirmedText: 'בחירה נהדרת! נבנה סביבת חינוך פיננסי מקורית ומדורגת המותאמת לרמת הכיתה שבחרתם.',
      dim2dTitle: '2D לוח תקציב, חנות ונתונים נקי',
      dim2dDesc: 'מספרים, מחירים, תוויות ואחוזים חדים ונוחים במיוחד לקריאה',
      dim3dTitle: '3D יריד, מוזיאון ותחנות במרחב',
      dim3dDesc: 'תחושה של סיור בתערוכת מטבעות, בנק או שוק תחנות',
      cameraQuestionLabel: 'איך מציגים את הזירה הפיננסית על המסך?',
      cameraOptions: {
        'מבט מלמעלה': 'שולחן עבודה / מפת תחנות ושוק מלמעלה',
        'מבט מהצד': 'דלפק קופה / טבלת תקציב וכרטיסי דילמה',
        'דרך עיני השחקן': 'מול ארנק דיגיטלי / עגלת קניות אינטראקטיבית',
      },
      winLabel: 'מהי מטרת ההצלחה הכלכלית והערכית בפעילות?',
      winPlaceholder: 'למשל: לסיים את המשימה בתקציב מאוזן (בפלוס) ולהצליח לנמק כל בחירה',
      conflictLabel: 'מה הדילמה, הפיתוי או הטעות הצרכנית שצריך לפצח?',
      conflictPlaceholder: 'למשל: הבחנה בין צורך לרצון, פיתוי מבצע עם אותיות קטנות או הוצאה לא צפויה',
      loseLabel: 'איך הפעילות מגיבה כשחורגים מהתקציב או טועים בחישוב?',
      losePlaceholder: 'למשל: מציגה טיפ כלכלי והסבר צעד-אחר-צעד ומאפשרת לתקן החלטה בלי לפסול',
      easyLabel: 'שלב 1 בפעילות (יסודות והיכרות)',
      mediumLabel: 'שלב 2 בפעילות (חישוב והשוואה)',
      hardLabel: 'שלב 3 בפעילות (דילמה מורכבת ותוצר מסכם)',
      artStyleLabel: 'אווירה ועיצוב חזותי',
      characterBgLabel: 'איך נראים המסך, אביזרי הכסף והדמות המלווה?',
      characterBgPlaceholder: 'למשל: דלפק צרכנות בהיר ומזמין עם מטבעות ושטרות מאוירים, מד תקציב צבעוני ומנחה מעודד.',
      controlsLabel: 'איך בוחרים, מחשבים ומנמקים?',
      controlsPlaceholder: 'למשל: לחיצה על מטבעות/מוצרים, הזזת סליידר תקציב ובחירת נימוק',
      tutorialLabel: 'ברכת פתיחה קצרה שמכוונת את התלמידים לרמת הכיתה',
      tutorialPlaceholder: 'למשל: עצרו רגע לחשוב — בדקו מחיר, השוו בין האפשרויות והקשיבו לטיפים לאורך הדרך!',
      autoTutorialBtnLabel: 'נסח לי פתיח לחינוך פיננסי',
      finishSubmitHint: 'פעילות החינוך הפיננסי מוכנה ב-Google Sites או בפורטל? הגישו אותה לגלריה!',
      finishSubmitBtn: 'הגשת פעילות חינוך פיננסי לפורטל',
    },
    demoLabel: 'מלא דוגמה מלאה לשכבה שנבחרה',
    demoState: {
      creationType: 'financial-edu',
      financialGrade: "ג'",
      currentStep: 7,
      gameName: 'חכמים בכסף · תערוכת המטבעות והאי הבודד',
      gameSummary: 'פעילות לכיתה ג׳ על התפתחות הכסף ממטבעות קדומים ועד היום, הקשר בין עבודה להכנסה ובחירה חכמה בין צורך לרצון.',
      isRealWorldBased: 'yes',
      realWorldGame: 'קנייה יומיומית במכולת ומיון ציוד לאי בודד',
      digitalTwist: 'ציר זמן לחיץ ממטבע חשמונאי לשטר חדש + קופת עודף שמראה בדיוק כמה חסר או נשאר',
      dimension: '2D',
      cameraView: 'מבט מהצד',
      winCondition: 'למיין נכון צרכים מול רצונות, לחשב עודף מדויק ולהשלים את מילון הכסף הכיתתי',
      conflictObstacle: 'להבחין מתי מוצר הוא צורך אמיתי ומתי הוא רצון, ולמצוא הרכבים שונים של שטרות ומטבעות לאותו מחיר',
      loseCondition: 'כשטועים בעודף או במיון, מופיע רמז מאויר עם פירוק למטבעות 1, 2, 5, 10 ש״ח ומתקנים בשמחה',
      easyLevel: 'שלב 1 (הכרות): מסע בזמן עם אמצעי תשלום — סחר חליפין, מטבע חשמונאי, שטרות ומטבעות כיום',
      mediumLevel: 'שלב 2 (מיון והנמקה): אורזים מזוודה לאי בודד ומפרידים בין צרכים חיוניים לרצונות',
      hardLevel: 'שלב 3 (קופה ועודף): מרכיבים סל קניות מצרכי המשפחה, בוחרים שטר מתאים ומחשבים עודף',
      artStyle: 'מצויר וצבעוני',
      characterAndBg: 'שולחן תערוכה בהיר ומאויר עם מטבעות ושטרות צבעוניים, תמונות עבודה בקהילה ודמות ינשוף פיננסי חברותי.',
      controls: 'גרירה או לחיצה על מטבעות וכרטיסי פריטים + כפתור "בדוק עודף"',
      tutorialText: 'ברוכים הבאים לכיתה ג׳ בעולם הכסף! גלו מאיפה מגיע כסף, הפרידו בין צורך לרצון וחשבו עודף כמו מומחים.',
    },
    stepHelp: {
      1: {
        stepNum: 1,
        guideSectionId: STEP_GUIDE_IDS[1],
        friendlyTitle: 'בחירת כיתה (ג׳–ו׳) והמיקוד הכלכלי',
        whyItMatters: 'בכל שכבה לומדים מושגים ומתמטיקה ברמה שונה — מהיכרות עם כסף בג׳ ועד תקציב המדינה וקנייה בטוחה בו׳.',
        whatToWrite: 'בחרו למעלה את הכיתה המתאימה (ג׳ / ד׳ / ה׳ / ו׳), ואז תנו שם ונושא לפעילות.',
        ageTip: 'לחיצה על כיתה משנה אוטומטית את ההצעות, רמות החשיבה והדוגמאות לשכבה שבחרתם!',
        examples: [
          { id: 'fe1-g', label: 'כיתה ג׳ · מילון הכסף ואי בודד', description: 'מטבעות, עבודה וצורך מול רצון', patch: { financialGrade: "ג'", gameName: 'חכמים בכסף · מסע אמצעי התשלום', gameSummary: 'מגלים איך התפתח הכסף ממטבעות קדומים ועד שטרות, ממיינים צורך מול רצון ומחשבים עודף.' } },
          { id: 'fe1-d', label: 'כיתה ד׳ · קניית ילקוט מאוזנת', description: 'השוואת מחירים, הנחות וחיסכון', patch: { financialGrade: "ד'", gameName: 'האתגר: מכינים ילקוט בתקציב חכם', gameSummary: 'משווים מחירים ועלות ליחידה לציוד בית ספר, מחשבים הנחות פשוטות ושומרים על יעד חיסכון.' } },
        ],
      },
      2: {
        stepNum: 2,
        guideSectionId: STEP_GUIDE_IDS[2],
        friendlyTitle: 'חיבור בין כסף מהחיים לכלים דיגיטליים',
        whyItMatters: 'כשהתלמידים רואים איך החלטה כלכלית עובדת בסימולטור, החישוב והערך מובנים מיד.',
        whatToWrite: 'בחרו סיטואציה מחיי התלמידים ואיזה כלי עזר חכם המחשב מציג.',
        ageTip: 'הוסיפו מד תקציב צבעוני, מחשבון עלות ליחידה או "זכוכית מגדלת לאותיות הקטנות".',
        examples: [
          { id: 'fe2-ex', label: 'מד תקציב חי + השוואה', description: 'מראה מיד יתרה וכדאיות', patch: { isRealWorldBased: 'yes', realWorldGame: 'בחירת מוצרים בתקציב מוגבל מול מבצעים מפתים', digitalTwist: 'מד פלוס/מינוס צבעוני בזמן אמת וכפתור בדיקת "אותיות קטנות"' } },
        ],
      },
      3: {
        stepNum: 3,
        guideSectionId: STEP_GUIDE_IDS[3],
        friendlyTitle: 'פריסה ברורה למספרים, מחירים ונתונים',
        whyItMatters: 'בחישובים פיננסיים חשוב שהמחירים, המטבעות והטבלאות יהיו נקיים וקריאים.',
        whatToWrite: 'בחרו 2D ללוח נתונים ודלפק נקי, או 3D לסיור בתערוכה ובחנות.',
        ageTip: 'לרב הפעילויות עם חישוב מחירים ותקציב הכי נוח 2D.',
        examples: [
          { id: 'fe3-2d', label: 'לוח חנות ותקציב (2D)', description: 'קריא וחד לחישובים', patch: { dimension: '2D', cameraView: 'מבט מהצד' } },
          { id: 'fe3-3d', label: 'תערוכת מטבעות ושוק (3D)', description: 'מצוין למוזיאון כסף בג׳', patch: { dimension: '3D', cameraView: 'דרך עיני השחקן' } },
        ],
      },
      4: {
        stepNum: 4,
        guideSectionId: STEP_GUIDE_IDS[4],
        friendlyTitle: 'הדילמה הכלכלית והמשוב המלמד',
        whyItMatters: 'חינוך פיננסי טוב לא פוסל בכעס — הוא מסביר מה השתנה ביתרה ואיך אפשר לשפר.',
        whatToWrite: 'הגדירו יעד מאוזן, דילמה או פיתוי צרכני, ואיך הפעילות עוזרת לתקן.',
        ageTip: 'כתבו במפורש איזה הרגל נבון רוצים לחזק: דחיית סיפוקים, בדיקת משלוח או זיהוי הטיה.',
        examples: [
          { id: 'fe4-ex', label: 'לסיים בפלוס עם נימוק', description: 'מאזן חשיבה וערכים', patch: { winCondition: 'לסיים עם תקציב מאוזן ובחירה מנומקת לכל סעיף', conflictObstacle: 'פיתוי של מבצע נוצץ, אותיות קטנות או הוצאה מפתיעה (בלת״ם)', loseCondition: 'בחריגה מופיע הסבר עדין עם השוואת מספרים ואפשרות לבדוק חלופה משתלמת יותר' } },
        ],
      },
      5: {
        stepNum: 5,
        guideSectionId: STEP_GUIDE_IDS[5],
        friendlyTitle: '3 תחנות מדורגות לפי רמת השכבה',
        whyItMatters: 'חלוקה ל-3 שלבים בונה ביטחון: מהיכרות המושג, דרך חישוב מעשי ועד תוצר מסכם.',
        whatToWrite: 'כתבו מה עושים בפתיחה, מה מחשבים באמצע ומה התוצר המסכם בסוף.',
        ageTip: 'שלבו בשלב 3 את התוצר המסכם של השכבה (מילון, תכנון ילקוט, חופשה עם בלת״ם או פרלמנט).',
        examples: [
          { id: 'fe5-ex', label: 'מדרג 3 תחנות מלא', description: 'היכרות -> חישוב -> תוצר', patch: { easyLevel: 'תחנה 1: היכרות עם מושגי היסוד ואמצעי התשלום של השכבה', mediumLevel: 'תחנה 2: תרגול השוואה, חישוב והבחנה בהטיות ובהוצאות', hardLevel: 'תחנה 3: משימה מסכמת — קבלת החלטות בתקציב נתון והצגת הנימוק' } },
        ],
      },
      6: {
        stepNum: 6,
        guideSectionId: STEP_GUIDE_IDS[6],
        friendlyTitle: 'שפת עיצוב בהירה ואביזרים פיננסיים',
        whyItMatters: 'מטבעות ברורים, גרף תקציב פשוט ודמות מלווה חיובית הופכים כסף לנושא נגיש ומהנה.',
        whatToWrite: 'בחרו סגנון עיצוב ותארו את המוצרים, המטבעות והדמות המנחה.',
        ageTip: 'השתמשו בצבעי ניגוד ברורים: ירוק ליתרה בפלוס, ענבר לאזהרת תקציב.',
        examples: [
          { id: 'fe6-ex', label: 'דלפק בהיר ומנחה פיננסי', description: 'נקי ומזמין לכיתה', patch: { artStyle: 'מצויר וצבעוני', characterAndBg: 'סביבה בהירה עם אייקוני מטבעות, טבלת תקציב נקייה ומדריכה כלכלית חברותית.' } },
        ],
      },
      7: {
        stepNum: 7,
        guideSectionId: STEP_GUIDE_IDS[7],
        friendlyTitle: 'הנחיה מזמינה ושמירה על פרטיות',
        whyItMatters: 'מחשבה פיננסית דורשת נחת ובדיקה — וחשוב להזכיר לא להכניס פרטים אמיתיים.',
        whatToWrite: 'הסבירו איך לוחצים/מחשבים והזמינו את התלמידים לחשוב כמו צרכנים חכמים.',
        ageTip: 'בכיתה ו׳ הזכירו שבפעילות משתמשים רק בנתונים מדומים (בלי סיסמאות אמיתיות).',
        examples: [
          { id: 'fe7-ex', label: 'פתיח מזמין + בקרים ברורים', description: 'מוכן לתלמידים', patch: { controls: 'לחיצה לבחירת פריטים, כפתורי השוואה ומחשבון עזר מובנה', tutorialText: 'עצרו לרגע, בדקו את המספרים ואת האותיות הקטנות — כאן לומדים להחליט בחוכמה עם כל תקציב!' } },
        ],
      },
    },
  },
];

export interface FinancialGradeCurriculumAnchor {
  id: string;
  label: string;
  subLabel: string;
  patch: Partial<GamePromptWizardState>;
}

export interface FinancialGradeProfile {
  grade: FinancialGradeLevel;
  label: string;
  shortLabel: string;
  themeTitle: string;
  developmentalFocus: string;
  mathSkills: string;
  finalDeliverable: string;
  extraPromptRule: string;
  curriculumAnchors: FinancialGradeCurriculumAnchor[];
  defaults: {
    gameName: string;
    gameSummary: string;
    realWorldGame: string;
    digitalTwist: string;
    winCondition: string;
    conflictObstacle: string;
    loseCondition: string;
    easyLevel: string;
    mediumLevel: string;
    hardLevel: string;
    characterAndBg: string;
    controls: string;
    tutorialText: string;
  };
  simulatorSample: {
    topicBadge: string;
    promptTitle: string;
    statLeft: string;
    statRight: string;
    optionA: string;
    optionB: string;
    insightLine: string;
  };
  stepHelpTips: Record<number, string>;
  stepHelpExamples: Record<number, GeneratorStepStudentHelp['examples']>;
}

export const FINANCIAL_GRADE_LEVELS: readonly FinancialGradeLevel[] = [
  "ג'",
  "ד'",
  "ה'",
  "ו'",
] as const;

export function normalizeFinancialGradeLevel(raw?: string): FinancialGradeLevel {
  const cleaned = (raw || '').trim().replace(/׳/g, "'");
  if (cleaned === "ד'" || cleaned === "ה'" || cleaned === "ו'") {
    return cleaned;
  }
  return "ג'";
}

export const FINANCIAL_GRADE_PROFILES: Record<FinancialGradeLevel, FinancialGradeProfile> = {
  "ג'": {
    grade: "ג'",
    label: 'כיתה ג׳',
    shortLabel: 'ג׳',
    themeTitle: 'עולם הכסף, עבודה ובחירה ראשונית',
    developmentalFocus:
      'מעבר מתפיסה של "כסף קסום" להבנה שמשאבים נוצרים מעבודה ושאפשר להבחין בין רצון לצורך.',
    mathSkills: 'מנייה, שטרות ומטבעות, מחיר ועודף, מיון והנמקה',
    finalDeliverable: '"מילון הכסף שלי" או תערוכת אמצעי תשלום כיתתית',
    extraPromptRule:
      'שלב המחשה של שטרות ומטבעות בישראל (1, 2, 5, 10, 20, 50 ש״ח), לוח מיון "צורך מול רצון" (אי בודד) ומסלול אמצעי תשלום היסטוריים (מטבע חשמונאי עד ימינו), ללא קישורים חיצוניים הדורשים הזדהות.',
    curriculumAnchors: [
      {
        id: 'fg-g-coins',
        label: 'מטבעות ושטרות בזמן',
        subLabel: 'חשמונאים עד ימינו + קופה ועודף',
        patch: {
          gameName: 'מוזיאון הכסף של כיתה ג׳',
          gameSummary: 'יוצאים למסע בזמן ממטבעות החשמונאים ועד שטרות ישראל החדשים, ומתרגלים הרכבת סכומים והחזרת עודף.',
          realWorldGame: 'תערוכת מטבעות ושטרות וקופה במכולת',
          digitalTwist: 'ציר זמן לחיץ של אמצעי תשלום + מגש מטבעות לחישוב עודף בזמן אמת',
        },
      },
      {
        id: 'fg-g-work',
        label: 'אמא ואבא בעבודה',
        subLabel: 'מקצועות, תרומה והכנסה',
        patch: {
          gameName: 'איך כסף נולד? יום בעבודה ובקהילה',
          gameSummary: 'פוגשים מקצועות שונים בקהילה, מגלים איך עבודה יוצרת הכנסה ומחלקים הכנסה לצורכי הבית.',
          realWorldGame: 'מקצועות בקהילה וניהול קופה משפחתית בסיסית',
          digitalTwist: 'דמויות מספרות על מקצוען ומד קופה שממחיש איך הכנסה הופכת למוצרים חיוניים',
        },
      },
      {
        id: 'fg-g-island',
        label: 'מה לוקחים לאי בודד?',
        subLabel: 'צורך מול רצון + נימוק',
        patch: {
          gameName: 'האתגר באי הבודד · צורך מול רצון',
          gameSummary: 'אורזים מקום מוגבל לאי בודד: ממיינים פריטים לצורך חיוני מול רצון ומנמקים כל בחירה.',
          realWorldGame: 'אריזת תיק חירום וקנייה ראשונה',
          digitalTwist: 'כרטיסי מיון גרור-ושחרר + קופסת נימוק קצר ומילון הכסף שלי בסיום',
        },
      },
    ],
    defaults: {
      gameName: 'חכמים בכסף · תערוכת המטבעות והאי הבודד',
      gameSummary:
        'פעילות לכיתה ג׳ על התפתחות הכסף ממטבעות קדומים ועד היום, הקשר בין עבודה להכנסה ובחירה חכמה בין צורך לרצון.',
      realWorldGame: 'קנייה יומיומית במכולת ומיון ציוד לאי בודד',
      digitalTwist:
        'ציר זמן לחיץ ממטבע חשמונאי לשטר חדש + קופת עודף שמראה בדיוק כמה חסר או נשאר',
      winCondition:
        'למיין נכון צרכים מול רצונות, לחשב עודף מדויק ולהשלים את מילון הכסף הכיתתי',
      conflictObstacle:
        'להבחין מתי מוצר הוא צורך אמיתי ומתי הוא רצון, ולמצוא הרכבים שונים של שטרות ומטבעות לאותו מחיר',
      loseCondition:
        'כשטועים בעודף או במיון, מופיע רמז מאויר עם פירוק למטבעות 1, 2, 5, 10 ש״ח ומתקנים בשמחה',
      easyLevel:
        'שלב 1 (הכרות): מסע בזמן עם אמצעי תשלום — סחר חליפין, מטבע חשמונאי, שטרות ומטבעות כיום',
      mediumLevel:
        'שלב 2 (מיון והנמקה): אורזים מזוודה לאי בודד ומפרידים בין צרכים חיוניים לרצונות',
      hardLevel:
        'שלב 3 (קופה ועודף + מילון): מרכיבים סל קניות מצרכי הבית, בוחרים שטר מתאים, מחשבים עודף ומסכמים ב"מילון הכסף שלי"',
      characterAndBg:
        'שולחן תערוכה בהיר ומאויר עם מטבעות ושטרות צבעוניים, תמונות עבודה בקהילה ודמות ינשוף פיננסי חברותי.',
      controls: 'גרירה או לחיצה על מטבעות וכרטיסי פריטים + כפתור "בדוק עודף"',
      tutorialText:
        'ברוכים הבאים לכיתה ג׳ בעולם הכסף! גלו מאיפה מגיע כסף, הפרידו בין צורך לרצון וחשבו עודף כמו מומחים.',
    },
    simulatorSample: {
      topicBadge: 'כיתה ג׳ · צורך מול רצון ועודף',
      promptTitle: 'קופת האי הבודד (20 ₪)',
      statLeft: 'צורך: מים 6 ₪',
      statRight: 'עודף: 14 ₪',
      optionA: 'לחם ומים (צורך)',
      optionB: 'משחק לוח (רצון)',
      insightLine: 'תוצר מסכם: מילון הכסף שלי',
    },
    stepHelpTips: {
      1: 'בכיתה ג׳ שומרים על מושגים מוחשיים וקרובים לילד: כסף שעובדים עבורו, שטרות ומטבעות, עודף וצורך מול רצון.',
      4: 'בקשו מהתלמידים לנמק במשפט קצר למה פריט הוא "צורך" ולא "רצון", ובדקו חישוב עודף פשוט.',
      5: 'שלבו בתחנה 3 הפקה של "מילון הכסף שלי" או תערוכת אמצעי תשלום.',
    },
    stepHelpExamples: {
      1: [
        { id: 'fg-g-1a', label: 'מוזיאון הכסף (חשמונאים -> ימינו)', description: 'התפתחות הכסף ועודף', patch: { gameName: 'מוזיאון הכסף של כיתה ג׳', gameSummary: 'חוקרים אמצעי תשלום ממטבעות קדומים ועד שטרות חדשים ומתרגלים מחיר ועודף.' } },
        { id: 'fg-g-1b', label: 'מה לוקחים לאי בודד?', description: 'צורך מול רצון והנמקה', patch: { gameName: 'המזוודה לאי הבודד', gameSummary: 'ממיינים פריטים לצורך חיוני מול רצון, מנמקים בחירה ובונים את מילון הכסף.' } },
      ],
      5: [
        { id: 'fg-g-5a', label: 'מדרג ג׳ (כסף -> אי בודד -> עודף)', description: 'תואם סילבוס כיתה ג׳', patch: { easyLevel: 'שלב 1: אמצעי תשלום לאורך הזמן ועבודה בקהילה', mediumLevel: 'שלב 2: מיון צורך מול רצון והנמקה באי הבודד', hardLevel: 'שלב 3: קנייה במטבעות ושטרות, חישוב עודף ומילון הכסף' } },
      ],
    },
  },
  "ד'": {
    grade: "ד'",
    label: 'כיתה ד׳',
    shortLabel: 'ד׳',
    themeTitle: 'צרכנות נבונה, חשבון וחיסכון ראשוני',
    developmentalFocus:
      'חיבור בין מיומנויות חשבון בסיסיות לבין קבלת החלטות צרכניות נבונות וחיסכון מכוון מטרה.',
    mathSkills: 'השוואת מחירים, עלות ליחידה, הנחות פשוטות, תקציב קבוע',
    finalDeliverable: 'תכנון "קניית ילקוט מאוזנת" במסגרת תקציב נתון והצגת נימוקים',
    extraPromptRule:
      'שלב השוואת מחירים בין שתי חלופות (כולל חישוב מחיר ליחידה והנחות של 10%/20%/חצי מחיר), הכרות עם "כוכבים בארנק" (חלופות למזומן) ומד יעד חיסכון שבועי.',
    curriculumAnchors: [
      {
        id: 'fg-d-bag',
        label: 'איך מכינים ילקוט?',
        subLabel: 'תכנון בתקציב קבוע + הנמקה',
        patch: {
          gameName: 'האתגר: מכינים ילקוט בתקציב חכם',
          gameSummary: 'משווים מחירים לילקוט, מחברות וכלי כתיבה בתקציב קבוע של 180 ש״ח, בודקים עלות ליחידה ומנמקים.',
          realWorldGame: 'קניית ציוד לבית הספר בתחילת שנה',
          digitalTwist: 'מד תקציב חי + מחשבון עלות ליחידה לכל מארז מחברות או עפרונות',
        },
      },
      {
        id: 'fg-d-stars',
        label: 'כוכבים בארנק',
        subLabel: 'חלופות לתשלום במזומן',
        patch: {
          gameName: 'כוכבים בארנק · איך משלמים חכם?',
          gameSummary: 'לומדים להשוות בין תשלום במזומן, שובר וכרטיס נטען ומבינים שכל תשלום יורד מאותו תקציב.',
          realWorldGame: 'תשלום בחנות במזומן מול אמצעי תשלום מתקדם',
          digitalTwist: 'סימולטור ארנק שמראה שהיתרה יורדת גם כשמשלמים בכרטיס או בארנק דיגיטלי',
        },
      },
      {
        id: 'fg-d-save',
        label: 'יעד חיסכון והנחות',
        subLabel: 'דחיית סיפוקים + עלות ליחידה',
        patch: {
          gameName: 'משימת החיסכון · לקנות או לחכות?',
          gameSummary: 'קובעים יעד חיסכון קצר-טווח, מחשבים הנחות פשוטות ועלות ליחידה ומנצחים בדחיית סיפוקים.',
          realWorldGame: 'קנייה של פיתויים קטנים מול חיסכון ליעד גדול',
          digitalTwist: 'מד התקדמות שבועי לקופת החיסכון + השוואה מה משתלם יותר ליחידה',
        },
      },
    ],
    defaults: {
      gameName: 'האתגר: קניית ילקוט מאוזנת וחיסכון חכם',
      gameSummary:
        'פעילות לכיתה ד׳: השוואת מחירים, חישוב עלות ליחידה והנחות פשוטות, הכרות עם אמצעי תשלום ("כוכבים בארנק") ועמידה בתקציב קבוע.',
      realWorldGame: 'תכנון קניית ילקוט וציוד לימודי לחזרה לבית הספר',
      digitalTwist:
        'סל קניות אינטראקטיבי עם תקציב קבוע (180 ₪), מד השוואת מחיר ליחידה ומעקב חיסכון שבועי',
      winCondition:
        'להשלים את רשימת הילקוט בתוך התקציב, למצוא את העלות המשתלמת ליחידה ולהשאיר יתרה ליעד החיסכון',
      conflictObstacle:
        'להבדיל בין מארז זול במבט ראשון לבין מחיר ליחידה משתלם באמת, ולא להתפתות למוצר יקר שעובר את התקציב',
      loseCondition:
        'כשחוצים את התקציב, המערכת מסמנת איזה פריט גרם לחריגה ומציגה חישוב "עלות ליחידה" כדי להחליף בחוכמה',
      easyLevel:
        'שלב 1 ("כוכבים בארנק"): התאמת אמצעי תשלום מושכל ובדיקת תמורה למחיר',
      mediumLevel:
        'שלב 2 (צרכנות וחשבון): השוואת מחירים, עלות ליחידה במארזים וחישוב הנחות פשוטות',
      hardLevel:
        'שלב 3 (הילקוט והחיסכון): בניית סל ילקוט מאוזן בתקציב נתון + עמידה ביעד חיסכון שבועי ונימוק',
      characterAndBg:
        'חנות ציוד לימודי בהירה עם מחברות, ילקוטים, תגי הנחה גדולים ודף עזר לחישוב מחיר ליחידה.',
      controls: 'בחירת פריטים להשוואה, הקלדת עלות ליחידה והוספה לילקוט',
      tutorialText:
        'ברוכים הבאים לכיתה ד׳! בדקו כמה עולה כל מחברת ליחידה, אל תסתנוורו מהנחה — ובנו ילקוט מאוזן בתקציב!',
    },
    simulatorSample: {
      topicBadge: 'כיתה ד׳ · השוואה ותקציב',
      promptTitle: 'ילקוט מאוזן · תקציב 180 ₪',
      statLeft: 'נותר בארנק: 45 ₪',
      statRight: 'יעד חיסכון: 80%',
      optionA: '5 מחברות ב-20 ₪ (4 ₪ ליח׳)',
      optionB: '3 מחברות ב-15 ₪ (5 ₪ ליח׳)',
      insightLine: 'תוצר מסכם: תכנון ילקוט מאוזנת',
    },
    stepHelpTips: {
      1: 'בכיתה ד׳ מחברים בין חשבון (עלות ליחידה, הנחות פשוטות, תקציב קבוע) לצרכנות נבונה ודחיית סיפוקים.',
      4: 'כדאי להכניס התלבטות אמיתית: מארז זול עם פחות יחידות מול מארז שיוצא זול יותר ליחידה.',
      5: 'שלבו בתחנה 3 תכנון "קניית ילקוט מאוזנת" עם נימוק ושמירה על יעד החיסכון.',
    },
    stepHelpExamples: {
      1: [
        { id: 'fg-d-1a', label: 'תכנון קניית ילקוט מאוזנת', description: 'תקציב קבוע ועלות ליחידה', patch: { gameName: 'מומחי הילקוט המאוזן', gameSummary: 'משווים מחירים, מחשבים עלות ליחידה והנחות פשוטות ומרכיבים ילקוט מלא בתקציב נתון.' } },
        { id: 'fg-d-1b', label: 'כוכבים בארנק ויעד חיסכון', description: 'אמצעי תשלום ודחיית סיפוקים', patch: { gameName: 'כוכבים בארנק · חוסכים למטרה', gameSummary: 'מגלים מהן חלופות המזומן, עוקבים אחר יעד חיסכון שבועי ומתאמנים בדחיית סיפוקים.' } },
      ],
      5: [
        { id: 'fg-d-5a', label: 'מדרג ד׳ (תשלום -> השוואה -> ילקוט)', description: 'תואם סילבוס כיתה ד׳', patch: { easyLevel: 'שלב 1: אמצעי תשלום חכמים ("כוכבים בארנק")', mediumLevel: 'שלב 2: השוואת מחירים, עלות ליחידה והנחות פשוטות', hardLevel: 'שלב 3: תכנון ילקוט בתקציב קבוע + יעד חיסכון שבועי' } },
      ],
    },
  },
  "ה'": {
    grade: "ה'",
    label: 'כיתה ה׳',
    shortLabel: 'ה׳',
    themeTitle: 'תקציב, הגינות צרכנית והתנהגות כלכלית',
    developmentalFocus:
      'פיתוח חשיבה ביקורתית מול פרסומות, הבנת מאזן הכנסות־הוצאות והיכרות עם מוסדות פיננסיים.',
    mathSkills: 'אחוזים בסיסיים, ממוצעים, ייצוג נתונים, ניהול בלת״מים',
    finalDeliverable: 'סימולציית תקציב משפחתי או חופשה עם תגובה לבלת״ם',
    extraPromptRule:
      'שלב ניתוח פרסומת וזיהוי אותיות קטנות/הטיה צרכנית ("שחק אותה צרכן"), חישובי אחוזים/ממוצעים של הגינות צרכנית, טבלת פלוס/מינוס עם אירוע בלת״ם מפתיע ומושגי בנק אינטואיטיביים (חשבון, ריבית ועמלה).',
    curriculumAnchors: [
      {
        id: 'fg-h-vacation',
        label: 'עוברים את החופשה בפלוס',
        subLabel: 'תקציב + אירוע בלת״ם',
        patch: {
          gameName: 'עוברים את החופשה בפלוס!',
          gameSummary: 'מתכננים חופשה או תקציב משפחתי עם הכנסות והוצאות, שומרים רזרבה ומתמודדים עם אירוע בלת״ם.',
          realWorldGame: 'תכנון חופשה משפחתית עם תקלה מפתיעה בדרך',
          digitalTwist: 'מד מאזן פלוס/מינוס חי, גרף חלוקת הוצאות וקלף "בלת״ם מפתיע" לניהול סיכון',
        },
      },
      {
        id: 'fg-h-consumer',
        label: 'שחק אותה צרכן',
        subLabel: 'פרסומות, הטיות ואותיות קטנות',
        patch: {
          gameName: 'שחק אותה צרכן · בלשי הפרסומות',
          gameSummary: 'מגלים מלכודות שיווק, מבצעים "מפתים" ואותיות קטנות, ומחשבים באחוזים וממוצעים מה הוגן באמת.',
          realWorldGame: 'קריאת שלטי מבצע מפתים ופרסומות לצעירים',
          digitalTwist: 'כפתור "זכוכית מגדלת לאותיות הקטנות" + מחשבון אחוזים לבדיקת ההנחה האמיתית',
        },
      },
      {
        id: 'fg-h-bank',
        label: 'הבנק ומספרים הוגנים',
        subLabel: 'חשבון, ריבית, עמלה ואחוזים',
        patch: {
          gameName: 'סודות הבנק וחשבון להגינות',
          gameSummary: 'מכירים את מערכת הבנקאות (חשבון, ריבית ועמלה) ומחשבים ממוצעים וייצוג נתונים להחלטות הוגנות.',
          realWorldGame: 'ביקור בחשבון הבנק והשוואת דמי ניהול וריבית',
          digitalTwist: 'לוח הדמיית חשבון שמראה איך ריבית או עמלה משפיעות באחוזים לאורך זמן',
        },
      },
    ],
    defaults: {
      gameName: 'עוברים את החופשה בפלוס · צרכנות ותקציב',
      gameSummary:
        'פעילות לכיתה ה׳: ביקורת פרסומות ואותיות קטנות ("שחק אותה צרכן"), חישובי אחוזים וממוצעים, מושגי בנק בסיסיים וניהול תקציב עם בלת״ם.',
      realWorldGame: 'בניית תקציב חופשה משפחתית תוך סינון מבצעים מפתים',
      digitalTwist:
        'זכוכית מגדלת לחשיפת אותיות קטנות + סימולטור תקציב עם מאזן פלוס/מינוס והתראה על בלת״ם',
      winCondition:
        'לסיים את החופשה או החודש במאזן פלוס, לא ליפול למלכודות פרסום ולכסות את אירוע הבלת״ם מרזרבת החיסכון',
      conflictObstacle:
        'פרסומות מטעות, מבצעים עם אותיות קטנות, ואירוע בלתי צפוי (בלת״ם) שמאיים להכניס את התקציב למינוס',
      loseCondition:
        'כניסה למינוס או נפילה בפח פרסום פותחת הסבר על ריבית/עמלה ואחוזי מבצע, ומאפשרת לאזן מחדש סעיף אחר',
      easyLevel:
        'שלב 1 (בלשי פרסומות): זיהוי הטיות, מבצעים מפתים ואותיות קטנות בעזרת אחוזים בסיסיים',
      mediumLevel:
        'שלב 2 (חשבון ובנקאות): השוואת ממוצעים ונתונים והיכרות אינטואיטיבית עם חשבון בנק, ריבית ועמלה',
      hardLevel:
        'שלב 3 (סימולציית החופשה): ניהול תקציב חופשה עם סעיפי הוצאות ואירוע בלת״ם תוך שמירה על פלוס',
      characterAndBg:
        'לוח תכנון חופשה מודרני עם גרף הוצאות צבעוני, מד פלוס/מינוס, כרטיסיות מבצע ודמות מלווה ביקורתית ומעודדת.',
      controls: 'הפעלת זכוכית מגדלת בפרסומת, שינוי תקציב בסליידרים ותגובה לבלת״ם',
      tutorialText:
        'ברוכים הבאים לכיתה ה׳! חשפו את האותיות הקטנות, שמרו כסף בצד לבלת״ם וודאו שאתם מסיימים בפלוס!',
    },
    simulatorSample: {
      topicBadge: 'כיתה ה׳ · תקציב, בלת״ם ובנק',
      promptTitle: 'מאזן חופשה · רזרבה לבלת״ם',
      statLeft: 'יתרה: +240 ₪',
      statRight: 'הנחה: 15%',
      optionA: 'שמור 150 ₪ לבלת״ם',
      optionB: 'בדוק אותיות קטנות',
      insightLine: 'תוצר מסכם: סימולציית חופשה בפלוס',
    },
    stepHelpTips: {
      1: 'בכיתה ה׳ הדגש הוא על חשיבה ביקורתית מול פרסומות, אחוזים וממוצעים, פלוס/מינוס ואירועי בלת״ם.',
      4: 'כדאי להכניס קלף "בלת״ם" מפתיע באמצע הסימולציה כדי לבדוק אם השארנו רזרבה.',
      5: 'שלבו בתחנה 3 סימולציית תקציב חופשה או משפחה שמסתיימת בפלוס למרות הבלת״ם.',
    },
    stepHelpExamples: {
      1: [
        { id: 'fg-h-1a', label: 'עוברים את החופשה בפלוס', description: 'תקציב, רזרבה ובלת״ם', patch: { gameName: 'עוברים את החופשה בפלוס', gameSummary: 'מתכננים תקציב חופשה מאוזן, שומרים בצד לבלת״ם ומבדילים בין פלוס למינוס.' } },
        { id: 'fg-h-1b', label: 'שחק אותה צרכן והבנק', description: 'אותיות קטנות, אחוזים וריבית', patch: { gameName: 'שחק אותה צרכן · סודות ההגינות', gameSummary: 'חושפים פרסומות מטעות ואותיות קטנות, מחשבים אחוזים ומבינים ריבית ועמלה בבנק.' } },
      ],
      5: [
        { id: 'fg-h-5a', label: 'מדרג ה׳ (פרסומת -> בנק -> בלת״ם)', description: 'תואם סילבוס כיתה ה׳', patch: { easyLevel: 'שלב 1: זיהוי הטיות ואותיות קטנות בפרסומות ("שחק אותה צרכן")', mediumLevel: 'שלב 2: חישוב אחוזים וממוצעים + היכרות עם בנק, ריבית ועמלה', hardLevel: 'שלב 3: סימולציית תקציב חופשה בפלוס עם אירוע בלת״ם' } },
      ],
    },
  },
  "ו'": {
    grade: "ו'",
    label: 'כיתה ו׳',
    shortLabel: 'ו׳',
    themeTitle: 'אזרחות כלכלית, דיגיטל ותכנון עתידי',
    developmentalFocus:
      'ראייה מערכתית רחבה — מהבית והסביבה הדיגיטלית אל הכלכלה הציבורית והאחריות האזרחית.',
    mathSkills: 'חלוקת תקציב יחסית, עלות כוללת (משלוח/החזרות), ניהול סיכונים',
    finalDeliverable: '"פרלמנט התקציב הכיתתי" — חלוקת תקציב לפרויקטים קהילתיים והצגת תמחור',
    extraPromptRule:
      'שלב בדיקת קנייה בטוחה באינטרנט (סימני אבטחה, פרטיות, עלות כוללת עם משלוח והחזרות), הדמיית תקציב המדינה או פרלמנט כיתתי (חלוקת אחוזים בין חינוך, בריאות, ביטחון, רווחה וסביבה) ושיקול צריכה בת־קיימא ("עלות אמיתית", יד שנייה ושיתוף). הדגש בטיחות ופרטיות ללא הזנת פרטים אמיתיים.',
    curriculumAnchors: [
      {
        id: 'fg-v-parliament',
        label: 'פרלמנט התקציב הכיתתי',
        subLabel: 'מסים, עדיפויות וחלוקה יחסית',
        patch: {
          gameName: 'פרלמנט התקציב הכיתתי והמדינה',
          gameSummary: 'נבחרי הפרלמנט מחלקים תקציב יחסי בין חינוך, בריאות, ביטחון, רווחה וקיימות ומציגים תמחור מנומק.',
          realWorldGame: 'תקציב המדינה וסדרי עדיפויות קהילתיים בבית הספר',
          digitalTwist: 'סליידרים יחסיים באחוזים שמעדכנים גרף תקציב חי ומד שביעות רצון קהילתית',
        },
      },
      {
        id: 'fg-v-safe',
        label: 'קנייה בטוחה באינטרנט',
        subLabel: 'פרטיות, הונאות ועלות כוללת',
        patch: {
          gameName: 'בלשי הקנייה הבטוחה ברשת',
          gameSummary: 'משווים מוכרים באינטרנט, מזהים אתרים חשודים ושומרים על פרטיות, ומחשבים עלות כוללת עם דמי משלוח והחזרה.',
          realWorldGame: 'השוואת הזמנות מחנויות אונליין שונות',
          digitalTwist: 'סורק בטיחות אתר (https, ביקורות, פרטיות) + מחשבון עלות כוללת כולל משלוח',
        },
      },
      {
        id: 'fg-v-sustain',
        label: 'צריכה בת־קיימא ועתיד',
        subLabel: '"עלות אמיתית", יד שנייה וסיכונים',
        patch: {
          gameName: 'המחיר האמיתי · כלכלה מקיימת',
          gameSummary: 'בודקים מהי ה"עלות האמיתית" של מוצרים לסביבה ולחברה, משווים יד שנייה ושיתוף ומתכננים חיסכון לטווח בינוני.',
          realWorldGame: 'בחירה בין מוצר חדש מהיר למוצר יד שנייה או תיקון ושיתוף',
          digitalTwist: 'מד טביעת רגל סביבתית + טבלת ניהול סיכונים וחיסכון לטווח בינוני',
        },
      },
    ],
    defaults: {
      gameName: 'פרלמנט התקציב וקנייה בטוחה ברשת',
      gameSummary:
        'פעילות לכיתה ו׳: קנייה בטוחה באינטרנט ועלות כוללת, צריכה בת־קיימא ("עלות אמיתית"), תקציב המדינה ופרויקט פרלמנט התקציב הכיתתי.',
      realWorldGame: 'הזמנה מחנות מקוונת וישיבת פרלמנט לתקצוב פרויקטים בקהילה',
      digitalTwist:
        'מחשבון עלות כוללת (מחיר + משלוח + קיימות) + לוח חלוקת תקציב יחסית באחוזים לפרלמנט הכיתתי',
      winCondition:
        'לזהות קנייה בטוחה ומשתלמת בעלות כוללת אמיתית, ולאזן את תקציב הפרלמנט ב-100% עם הצעת תמחור מנומקת',
      conflictObstacle:
        'אתר מתחזה או דמי משלוח והחזרה נסתרים, והמתח בהחלטה איך לחלק משאב מוגבל בין בריאות, חינוך, ביטחון ורווחה',
      loseCondition:
        'בבחירה לא בטוחה או בחריגה מ-100% התקציב מופיעה התראה מסבירה על הסיכון או סדר העדיפויות ומכוונים מחדש',
      easyLevel:
        'שלב 1 (דיגיטל בטוח): בדיקת פרטיות, הונאות, השוואת מוכרים וחישוב עלות כוללת (כולל משלוח והחזרות)',
      mediumLevel:
        'שלב 2 (עלות אמיתית וקיימות): בחירה בין חדש, יד שנייה ושיתוף + תכנית חיסכון וניהול סיכונים',
      hardLevel:
        'שלב 3 (פרלמנט התקציב): חלוקת תקציב יחסית ממסים בין חינוך, בריאות, ביטחון ורווחה והגנה על הצעת התמחור',
      characterAndBg:
        'אולם פרלמנט כיתתי וממשק חנות מקוונת נקיים, גרף עמודות/עוגה לחלוקת תקציב ומד בטיחות סייבר.',
      controls: 'בדיקת סימני אבטחה, סליידרי אחוזי תקציב ולוח הצגת תמחור',
      tutorialText:
        'ברוכים הבאים לכיתה ו׳ — אזרחים כלכליים! השוו עלות כוללת, שמרו על פרטיות ברשת וחלקו את תקציב הפרלמנט באחריות.',
    },
    simulatorSample: {
      topicBadge: 'כיתה ו׳ · דיגיטל ופרלמנט תקציב',
      promptTitle: 'חלוקת תקציב · 100% מאוזן',
      statLeft: 'חינוך ובריאות: 55%',
      statRight: 'עלות+משלוח: 94 ₪',
      optionA: 'בדוק מוכר ודמי משלוח',
      optionB: 'הצבע בפרלמנט הכיתתי',
      insightLine: 'תוצר מסכם: פרלמנט תקציב ותמחור',
    },
    stepHelpTips: {
      1: 'בכיתה ו׳ עוברים לראייה מערכתית: בטיחות ועלות כוללת ברשת, קיימות, מסים ותקציב ציבורי.',
      4: 'כדאי לכלול מתח אמיתי: מחיר זול שמוסיף משלוח יקר/סיכון פרטיות, או העלאת סעיף אחד על חשבון אחר בפרלמנט.',
      5: 'שלבו בתחנה 3 את "פרלמנט התקציב הכיתתי" שבו התלמיד מציג תמחור ומגן על ההחלטה.',
    },
    stepHelpExamples: {
      1: [
        { id: 'fg-v-1a', label: 'פרלמנט התקציב הכיתתי', description: 'מסים וסדרי עדיפויות', patch: { gameName: 'פרלמנט התקציב הכיתתי', gameSummary: 'חברי הפרלמנט מחלקים תקציב יחסי בין חינוך, בריאות, ביטחון, רווחה ופרויקט קהילתי ומציגים תמחור.' } },
        { id: 'fg-v-1b', label: 'קנייה בטוחה וקיימות ברשת', description: 'הונאות, משלוח ויד שנייה', patch: { gameName: 'צרכנות בטוחה ומקיימת ברשת', gameSummary: 'מזהים הונאות רשת, מחשבים עלות כוללת עם משלוח ובוחנים צריכה בת־קיימא ויד שנייה.' } },
      ],
      5: [
        { id: 'fg-v-5a', label: 'מדרג ו׳ (רשת בטוחה -> קיימות -> פרלמנט)', description: 'תואם סילבוס כיתה ו׳', patch: { easyLevel: 'שלב 1: קנייה בטוחה ברשת (פרטיות, הונאות, משלוח והחזרות)', mediumLevel: 'שלב 2: צריכה בת־קיימא, "עלות אמיתית", יד שנייה וניהול סיכונים', hardLevel: 'שלב 3: פרלמנט התקציב — חלוקה יחסית (חינוך/בריאות/ביטחון/רווחה) ותמחור' } },
      ],
    },
  },
};

export function getFinancialGradeProfile(
  grade?: FinancialGradeLevel | string
): FinancialGradeProfile {
  return FINANCIAL_GRADE_PROFILES[normalizeFinancialGradeLevel(grade)];
}

function matchesAnyGradePresetValue(
  currentValue: string,
  picker: (p: FinancialGradeProfile) => string,
  trackDefault?: string
): boolean {
  const trimmed = (currentValue || '').trim();
  if (!trimmed) return true;
  if (trackDefault && trimmed === trackDefault.trim()) return true;
  return FINANCIAL_GRADE_LEVELS.some((g) => picker(FINANCIAL_GRADE_PROFILES[g]).trim() === trimmed);
}

export function applyFinancialGradeToWizardState(
  prev: GamePromptWizardState,
  nextGrade: FinancialGradeLevel
): GamePromptWizardState {
  const normalizedNext = normalizeFinancialGradeLevel(nextGrade);
  const nextProfile = FINANCIAL_GRADE_PROFILES[normalizedNext];
  const track = MAGIC_CREATION_TRACK_MAP['financial-edu'];

  const pickUpdated = (
    currentValue: string,
    picker: (p: FinancialGradeProfile) => string,
    trackDefault?: string
  ): string => {
    return matchesAnyGradePresetValue(currentValue, picker, trackDefault)
      ? picker(nextProfile)
      : currentValue;
  };

  return {
    ...prev,
    creationType: 'financial-edu',
    financialGrade: normalizedNext,
    gameName: pickUpdated(prev.gameName, (p) => p.defaults.gameName),
    gameSummary: pickUpdated(prev.gameSummary, (p) => p.defaults.gameSummary),
    realWorldGame: pickUpdated(prev.realWorldGame, (p) => p.defaults.realWorldGame),
    digitalTwist: pickUpdated(prev.digitalTwist, (p) => p.defaults.digitalTwist),
    winCondition: pickUpdated(prev.winCondition, (p) => p.defaults.winCondition),
    conflictObstacle: pickUpdated(prev.conflictObstacle, (p) => p.defaults.conflictObstacle),
    loseCondition: pickUpdated(prev.loseCondition, (p) => p.defaults.loseCondition),
    easyLevel: pickUpdated(prev.easyLevel, (p) => p.defaults.easyLevel, track?.defaults.easyLevel),
    mediumLevel: pickUpdated(prev.mediumLevel, (p) => p.defaults.mediumLevel, track?.defaults.mediumLevel),
    hardLevel: pickUpdated(prev.hardLevel, (p) => p.defaults.hardLevel, track?.defaults.hardLevel),
    characterAndBg: pickUpdated(prev.characterAndBg, (p) => p.defaults.characterAndBg),
    controls: pickUpdated(prev.controls, (p) => p.defaults.controls, track?.defaults.controls),
    tutorialText: pickUpdated(prev.tutorialText, (p) => p.defaults.tutorialText),
  };
}

export const MAGIC_CREATION_TRACK_MAP: Record<MagicCreationType, CreationTrackConfig> =
  MAGIC_CREATION_TRACKS.reduce(
    (acc, track) => {
      acc[track.id] = track;
      return acc;
    },
    {} as Record<MagicCreationType, CreationTrackConfig>
  );

export function getCreationTrackConfig(type?: MagicCreationType): CreationTrackConfig {
  if (type && MAGIC_CREATION_TRACK_MAP[type]) {
    return MAGIC_CREATION_TRACK_MAP[type];
  }
  return MAGIC_CREATION_TRACK_MAP.game;
}

export function createDefaultWizardState(
  creationType: MagicCreationType = 'game',
  presentationFocus: PresentationFocus = 'research',
  financialGrade: FinancialGradeLevel = "ג'"
): GamePromptWizardState {
  const track = getCreationTrackConfig(creationType);
  const resolvedFinancialGrade = normalizeFinancialGradeLevel(financialGrade);
  const financialProfile =
    track.id === 'financial-edu' ? FINANCIAL_GRADE_PROFILES[resolvedFinancialGrade] : null;

  return {
    creationType: track.id,
    presentationFocus: track.id === 'presentation' ? presentationFocus : undefined,
    financialGrade: track.id === 'financial-edu' ? resolvedFinancialGrade : undefined,
    currentStep: 1,
    simulatorTab: 'menu',
    gameName: '',
    gameSummary: '',
    isRealWorldBased: 'no',
    realWorldGame: '',
    digitalTwist: '',
    dimension: track.defaults.dimension,
    cameraView: track.defaults.cameraView,
    winCondition: '',
    conflictObstacle: '',
    loseCondition: '',
    easyLevel: financialProfile ? financialProfile.defaults.easyLevel : track.defaults.easyLevel,
    mediumLevel: financialProfile ? financialProfile.defaults.mediumLevel : track.defaults.mediumLevel,
    hardLevel: financialProfile ? financialProfile.defaults.hardLevel : track.defaults.hardLevel,
    artStyle: track.defaults.artStyle,
    characterAndBg: '',
    controls: financialProfile ? financialProfile.defaults.controls : track.defaults.controls,
    tutorialText: '',
  };
}

export function buildFinalPromptText(state: GamePromptWizardState): string {
  const type = state.creationType || 'game';
  const track = getCreationTrackConfig(type);
  const name = state.gameName.trim() || `[שם ${track.nounDefinite}]`;
  const summary = state.gameSummary.trim() || '[תיאור התוצר]';
  const win = state.winCondition.trim() || '[היעד המרכזי]';
  const conflict = state.conflictObstacle.trim() || '[אתגר / שאלת מפתח]';
  const lose = state.loseCondition.trim() || '[בדיקה / תפנית]';
  const visuals = state.characterAndBg.trim() || '[תיאור עיצוב, דמויות ורקע]';
  const controls = state.controls.trim() || track.defaults.controls;
  const tutorial =
    state.tutorialText.trim() ||
    `ברוכים הבאים אל "${name}"! השתמשו ב-${controls} כדי להתחיל.`;

  if (type === 'game') {
    const realWorld =
      state.isRealWorldBased === 'yes'
        ? `מבוסס על המשחק "${state.realWorldGame.trim() || 'משחק מוכר'}" עם שדרוג דיגיטלי: ${
            state.digitalTwist.trim() || 'כוחות מיוחדים ואתגרים'
          }`
        : 'רעיון מקורי לחלוטין';

    return `צור משחק דפדפן אינטראקטיבי, צבעוני ועובד המותאם לילדים בשם "${name}".

1. מהות המשחק וההשראה:
- מהות המשחק: ${summary}
- בסיס בעולם האמיתי: ${realWorld}

2. גרפיקה וסביבת המשחק:
- ממדים וזווית ראייה: המשחק בנוי ב-${state.dimension} מזווית מבט ${state.cameraView}.
- סגנון גרפי: ${state.artStyle}. עיצוב דמויות ורקע: ${visuals}. הוסף אנימציות חלקות ומשוב ויזואלי ברור בעת איסוף נקודות או פגיעה.

3. הקונפליקט וחוקי המשחק:
- מטרת השחקן וניצחון: ${win}
- הקונפליקט המרכזי: ${conflict}
- תנאי פסילה: ${lose}

4. רמות מורכבות:
- צור 3 רמות קושי לבחירה:
  * קל: ${state.easyLevel}
  * בינוני: ${state.mediumLevel}
  * קשה: ${state.hardLevel}

5. ממשק, הדרכה וכפתורי שליטה (חובה לממש במלואם):
- תפריט פתיחה מסודר: מסך פתיחה מעוצב עם שם המשחק "${name}", כפתור "התחל משחק", כפתור "איך משחקים?" ובורר לבחירת "רמת קושי".
- מסך הדרכה (Tutorial): מסך ברור עם הסבר על המקשים (${controls}) וטקסט ההסבר: "${tutorial}", כולל כפתור "הבנתי, בואו נשחק!".
- השהיה (Pause): כפתור השהיה בפינת המסך (וגם במקש Esc או P) שעוצר את המשחק ומציג תפריט עם "המשך משחק", "התחלה מחדש" ו"תפריט ראשי".
- התחלה מחדש (Restart): כפתור בולט להתחלה מחדש גם בתפריט ההשהיה וגם במסך הסיום שמאפס מיד את המשחק.
- תצוגה עילית (HUD): הצג בזמן אמת ניקוד, לבבות חיים ורמת קושי.`;
  }

  const focusLabel =
    type === 'presentation'
      ? state.presentationFocus === 'hobby'
        ? 'תחביב אישי'
        : 'נושא חקר לימודי'
      : '';

  const financialProfile =
    type === 'financial-edu' ? getFinancialGradeProfile(state.financialGrade) : null;

  const inspirationLine =
    state.isRealWorldBased === 'yes'
      ? `בהשראת "${state.realWorldGame.trim() || 'מקור מוכר'}" עם תוספת אינטראקטיבית: ${
          state.digitalTwist.trim() || 'רכיבים לחיצים ופעילים'
        }`
      : 'מבנה מקורי שנבנה מאפס';

  const typeIntroMap: Record<Exclude<MagicCreationType, 'game'>, string> = {
    presentation: `צור מצגת נושא אינטראקטיבית ומרשימה בעברית (${focusLabel}) המותאמת לתלמידי בית ספר יסודי בשם "${name}".`,
    story: `צור ספר עלילה וסיפור אינטראקטיבי עם בחירות והרפתקאות המותאם לילדים בשם "${name}".`,
    quiz: `צור חידון טריוויה אינטראקטיבי, צבעוני וחכם המותאם לתלמידי יסודי בשם "${name}".`,
    poster: `צור כרזה אינטראקטיבית ולוח אינפוגרפיקה לחיץ לחקר נושא בשם "${name}".`,
    'escape-room': `צור חדר בריחה דיגיטלי מלא חידות ומנעולים אינטראקטיביים המותאם לילדים בשם "${name}".`,
    museum: `צור אתר מיני-מוזיאון וירטואלי / יומן מסע אינטראקטיבי מעוצב לילדים בשם "${name}".`,
    science: `צור פעילות מדעים ומעבדת חקר וירטואלית אינטראקטיבית המותאמת לתלמידי יסודי בשם "${name}".`,
    hebrew: `צור פעילות או משחק חינוכי לשיעור שפה (עברית) המותאם לתלמידי יסודי בשם "${name}".`,
    english: `צור משחק ופעילות לימודית לשיעור אנגלית (English) המותאמת לתלמידי יסודי עם רמזי תמיכה בעברית בשם "${name}".`,
    'mafteach-halev': `צור פעילות חברתית-ערכית רגישה ומחברת לשיעור מפתח הלב לתלמידי יסודי בשם "${name}".`,
    'math-upper': `צור אתגר ומשחק מתמטיקה אינטראקטיבי המותאם לכיתות ד׳–ו׳ עם המחשות והסברי דרך בשם "${name}".`,
    'financial-edu': `צור פעילות חינוך פיננסי אינטראקטיבית מותאמת לרמת ${
      financialProfile?.label || 'כיתה ג׳'
    } (${financialProfile?.themeTitle || 'עולם הכסף'}) בשם "${name}".`,
  };

  const layoutDesc = `${track.fields.cameraOptions[state.cameraView]} (${
    state.dimension === '3D' ? track.fields.dim3dTitle : track.fields.dim2dTitle
  })`;

  const extraInstructionsMap: Record<Exclude<MagicCreationType, 'game'>, string> = {
    presentation: `- ממשק מצגת מלא: שקופית שער פתיחה עם "${name}", כפתורי "הבא" ו"הקודם", פס התקדמות עליון, כרטיסיות מידע לחיצות ושאלת בדיקה עצמית בשקופית הסיום.`,
    story: `- ממשק סיפור אינטראקטיבי: כריכת פתיחה מזמינה, סצנות מאוירות עם 2–3 כפתורי החלטה ברורים בכל צומת, כפתור "חזור צעד אחורה", מד מסע ואפשרות להתחיל מסלול מחדש כדי לגלות סופים נוספים.`,
    quiz: `- ממשק חידון מלא: מסך פתיחה עם בורר רמות קושי, כרטיסי שאלות רב-ברירה עם 4 אפשרויות ברורות, גלגל הצלה (50-50 / רמז), הסבר חינוכי קצר אחרי כל תשובה ומסך סיכום ניקוד עם אפשרות למשחק חוזר.`,
    poster: `- ממשק כרזה חכם: לוח מרכזי עשיר באיור ונקודות מידע זוהרות הנפתחות בחלוניות הסבר נקיות, סינון שכבות מידע וכפתור "בדוק את עצמך" מסכם בתחתית.`,
    'escape-room': `- ממשק חדר בריחה: סיפור כניסה, זירת חדר עם חפצים לחיצים, פאנל מנעולים אינטראקטיביים (קוד מספרים, מילה או סמלים), כפתור רמז הוגן ושעון עצר אופציונלי.`,
    museum: `- ממשק מיני-מוזיאון: שער כניסה לתערוכה, ניווט בין אולמות / תחנות על ציר זמן, הגדלת מוצגים בלחיצה עם לוחית אוצר ופינת הצבעה למוצג האהוב בסיום.`,
    science: `- ממשק מעבדת מדעים: שלב השערה לפני הניסוי, בקרי שינוי משתנים (טמפרטורה, אור, כמות מים וכו'), תצוגת תוצאה ויזואלית ברורה, כפתור "איפוס ניסוי" ומסך מסקנה מדעית בסיום.`,
    hebrew: `- ממשק פעילות שפה בעברית: כרטיסיות טקסט ומילים גדולות ומרווחות (RTL), הדגשת אותיות או רכיבי שפה ברמז, משוב מעודד עם דוגמה למשפט וכפתורי התקדמות ברורים.`,
    english: `- ממשק תרגול באנגלית: תצוגת מילים ומשפטים באנגלית ביישור תקין משמאל לימין (LTR) לצד הנחיות ומשוב בעברית (RTL), איורים תואמים למילים וכפתור "Hint / רמז בעברית" זמין בכל שלב.`,
    'mafteach-halev': `- ממשק שיעור מפתח הלב: הצגת דילמה חברתית ברורה, בועת "מה הדמות מרגישה בלב?", אפשרויות תגובה מכבדות ללא שיפוטיות פוגענית וכפתור עצירה לדיון כיתתי פתוח.`,
    'math-upper': `- ממשק מתמטיקה ד׳–ו׳: המחשה חזותית לשברים/צורות/אחוזים, כפתור "דף טיוטה בצד" או פירוק שלבים, הצגת דרך הפתרון בעדינות בטעות וכפתור בחירה בין רמות ד׳, ה׳ ו-ו׳.`,
    'financial-edu': `- ממשק חינוך פיננסי מותאם ל${financialProfile?.label || 'כיתה ג׳'}: ${
      financialProfile?.extraPromptRule || ''
    } הצג מספרים, מחירים ואחוזים בצורה ברורה ונקייה עם משוב מלמד ולא שיפוטי ומסך סיכום בסיום: ${
      financialProfile?.finalDeliverable || 'תובנה פיננסית מסכמת'
    }.`,
  };

  const gradeFocusLines = financialProfile
    ? `\n- שכבת גיל מותאמת: ${financialProfile.label} (${financialProfile.themeTitle})\n- מיומנויות חשבון וחשיבה לשכבה: ${financialProfile.mathSkills}\n- תוצר מסכם מומלץ: ${financialProfile.finalDeliverable}`
    : '';

  return `${typeIntroMap[type]}
- סוג היצירה במחולל קסם: ${track.title}${focusLabel ? ` (${focusLabel})` : ''}${gradeFocusLines}

1. מהות היצירה והרעיון המרכזי:
- תיאור היצירה: ${summary}
- השראה ומבנה: ${inspirationLine}

2. תצוגה, עיצוב ומבנה המסך:
- פריסת תצוגה (${state.dimension} · ${state.cameraView}): ${layoutDesc}.
- סגנון חזותי: ${state.artStyle}. עיצוב, דמויות ורקע: ${visuals}. שמור על טיפוגרפיה קריאה בעברית (RTL), ניגודיות גבוהה והתאמה מלאה למחשב ולטלפון נייד.

3. לב התוכן, האתגר והחוקים:
- המטרה והמסר המרכזי: ${win}
- האתגר / השאלה המרכזית: ${conflict}
- תנאי בדיקה / מעבר שלב: ${lose}

4. חלקי היצירה ודרגות העמקה:
- שלב / רמה 1 (פתיחה / קל): ${state.easyLevel}
- שלב / רמה 2 (אמצע / בינוני): ${state.mediumLevel}
- שלב / רמה 3 (העמקה / קשה): ${state.hardLevel}

5. ממשק, ניווט והדרכה לקהל (חובה לממש במלואם):
- אמצעי ניווט ושליטה: ${controls}
- הודעת פתיחה והדרכה לקהל: "${tutorial}"
${extraInstructionsMap[type]}
- הקפד על בטיחות ופרטיות תלמידים (ללא שמות משפחה או איסוף פרטים אישיים) ועל כפתור ברור של חזרה להתחלה בכל שלב.`;
}

function cleanPlaceholder(value: string): string {
  const trimmed = value.trim();
  if (/^\[.+\]$/.test(trimmed)) return '';
  return trimmed;
}

function detectFinancialGradeFromText(text: string): FinancialGradeLevel {
  if (/כיתה ו[׳']|רמת ו[׳']/.test(text)) return "ו'";
  if (/כיתה ה[׳']|רמת ה[׳']/.test(text)) return "ה'";
  if (/כיתה ד[׳']|רמת ד[׳']/.test(text)) return "ד'";
  if (/כיתה ג[׳']|רמת ג[׳']/.test(text)) return "ג'";
  return "ג'";
}

export function detectCreationTypeFromText(
  rawText: string,
  explicitType?: MagicCreationType
): {
  creationType: MagicCreationType;
  presentationFocus?: PresentationFocus;
  financialGrade?: FinancialGradeLevel;
} {
  const text = rawText || '';
  if (explicitType && MAGIC_CREATION_TRACK_MAP[explicitType]) {
    return {
      creationType: explicitType,
      presentationFocus:
        explicitType === 'presentation'
          ? text.includes('תחביב אישי')
            ? 'hobby'
            : 'research'
          : undefined,
      financialGrade:
        explicitType === 'financial-edu' ? detectFinancialGradeFromText(text) : undefined,
    };
  }

  if (text.includes('מצגת נושא אינטראקטיבית')) {
    return {
      creationType: 'presentation',
      presentationFocus: text.includes('תחביב אישי') ? 'hobby' : 'research',
    };
  }
  if (text.includes('סיפור אינטראקטיבי עם בחירות')) return { creationType: 'story' };
  if (text.includes('חידון טריוויה אינטראקטיבי')) return { creationType: 'quiz' };
  if (text.includes('כרזה אינטראקטיבית ולוח אינפוגרפיקה')) return { creationType: 'poster' };
  if (text.includes('חדר בריחה דיגיטלי')) return { creationType: 'escape-room' };
  if (text.includes('מיני-מוזיאון וירטואלי')) return { creationType: 'museum' };
  if (text.includes('מעבדת חקר וירטואלית')) return { creationType: 'science' };
  if (text.includes('לשיעור שפה (עברית)')) return { creationType: 'hebrew' };
  if (text.includes('לשיעור אנגלית (English)')) return { creationType: 'english' };
  if (text.includes('לשיעור מפתח הלב')) return { creationType: 'mafteach-halev' };
  if (text.includes('מתמטיקה אינטראקטיבי המותאם לכיתות ד׳–ו׳')) return { creationType: 'math-upper' };
  if (text.includes('פעילות חינוך פיננסי אינטראקטיבית') || text.includes('חינוך פיננסי (ג׳–ו׳)')) {
    return {
      creationType: 'financial-edu',
      financialGrade: detectFinancialGradeFromText(text),
    };
  }

  return { creationType: 'game' };
}

export function parsePromptTextIntoWizardState(
  rawText: string,
  fallbackName?: string,
  explicitType?: MagicCreationType
): { wizardState: GamePromptWizardState; matchedSections: number } {
  const detected = detectCreationTypeFromText(rawText, explicitType);
  const base = createDefaultWizardState(
    detected.creationType,
    detected.presentationFocus,
    detected.financialGrade
  );
  const text = (rawText || '').replace(/\r\n/g, '\n').trim();
  let matchedSections = 0;

  if (!text) {
    if (fallbackName?.trim()) {
      base.gameName = fallbackName.trim();
    }
    return { wizardState: base, matchedSections: 0 };
  }

  const titleMatch =
    text.match(/בשם\s*"([^"]+)"/) ||
    text.match(/משחק\s+בשם\s*([^\n."]+)/) ||
    text.match(/שם המשחק\s*:\s*([^\n]+)/);
  if (titleMatch?.[1]) {
    const clean = cleanPlaceholder(titleMatch[1]);
    if (clean) {
      base.gameName = clean;
      matchedSections++;
    }
  } else if (fallbackName?.trim()) {
    base.gameName = fallbackName.trim();
  }

  const summaryMatch = text.match(/(?:מהות המשחק|תיאור היצירה)\s*:\s*([^\n]+)/);
  if (summaryMatch?.[1]) {
    const clean = cleanPlaceholder(summaryMatch[1]);
    if (clean) {
      base.gameSummary = clean;
      matchedSections++;
    }
  }

  const realWorldLineMatch = text.match(/(?:בסיס בעולם האמיתי|השראה ומבנה)\s*:\s*([^\n]+)/);
  if (realWorldLineMatch?.[1]) {
    const line = realWorldLineMatch[1].trim();
    matchedSections++;
    if (line.includes('מקורי') || line.includes('מאפס')) {
      base.isRealWorldBased = 'no';
    } else {
      const rwMatch =
        line.match(/מבוסס על המשחק\s*"([^"]*)"\s*עם שדרוג דיגיטלי\s*:\s*(.+)$/) ||
        line.match(/בהשראת\s*"([^"]*)"\s*עם תוספת אינטראקטיבית\s*:\s*(.+)$/);
      if (rwMatch) {
        base.isRealWorldBased = 'yes';
        base.realWorldGame = cleanPlaceholder(rwMatch[1] || '');
        base.digitalTwist = cleanPlaceholder(rwMatch[2] || '');
      } else {
        base.isRealWorldBased = 'yes';
        base.realWorldGame = line;
      }
    }
  }

  const dimMatch = text.match(/\b(2D|3D)\b/i);
  if (dimMatch?.[1]) {
    base.dimension = dimMatch[1].toUpperCase() === '3D' ? '3D' : '2D';
    matchedSections++;
  }
  const cameraViews: GamePromptWizardState['cameraView'][] = [
    'מבט מלמעלה',
    'מבט מהצד',
    'דרך עיני השחקן',
  ];
  for (const cam of cameraViews) {
    if (text.includes(cam)) {
      base.cameraView = cam;
      break;
    }
  }

  const winMatch = text.match(
    /(?:מטרת השחקן וניצחון|המטרה והמסר המרכזי|איך מנצחים|ניצחון)\s*:\s*([^\n]+)/
  );
  if (winMatch?.[1]) {
    const clean = cleanPlaceholder(winMatch[1]);
    if (clean) {
      base.winCondition = clean;
      matchedSections++;
    }
  }

  const conflictMatch = text.match(
    /(?:הקונפליקט המרכזי|האתגר \/ השאלה המרכזית|קונפליקט|מכשולים)\s*:\s*([^\n]+)/
  );
  if (conflictMatch?.[1]) {
    const clean = cleanPlaceholder(conflictMatch[1]);
    if (clean) {
      base.conflictObstacle = clean;
      matchedSections++;
    }
  }

  const loseMatch = text.match(
    /(?:תנאי פסילה|תנאי בדיקה \/ מעבר שלב|מתי נפסלים|פסילה)\s*:\s*([^\n]+)/
  );
  if (loseMatch?.[1]) {
    const clean = cleanPlaceholder(loseMatch[1]);
    if (clean) {
      base.loseCondition = clean;
      matchedSections++;
    }
  }

  const easyMatch = text.match(/(?:(?:\*\s*)?קל|שלב \/ רמה 1[^:]*)\s*:\s*([^\n]+)/);
  if (easyMatch?.[1]) {
    base.easyLevel = easyMatch[1].trim();
    matchedSections++;
  }
  const medMatch = text.match(/(?:(?:\*\s*)?בינוני|שלב \/ רמה 2[^:]*)\s*:\s*([^\n]+)/);
  if (medMatch?.[1]) {
    base.mediumLevel = medMatch[1].trim();
  }
  const hardMatch = text.match(/(?:(?:\*\s*)?קשה|שלב \/ רמה 3[^:]*)\s*:\s*([^\n]+)/);
  if (hardMatch?.[1]) {
    base.hardLevel = hardMatch[1].trim();
  }

  const artStyles: GamePromptWizardState['artStyle'][] = [
    'מצויר וצבעוני',
    'פיקסל-ארט (רטרו)',
    'חלל וניאון זוהר',
    'עולם הטבע',
  ];
  for (const style of artStyles) {
    if (text.includes(style) || (style.includes('פיקסל') && text.includes('פיקסל'))) {
      base.artStyle = style;
      break;
    }
  }

  const visualsMatch = text.match(
    /(?:עיצוב דמויות ורקע|עיצוב, דמויות ורקע)\s*:\s*(.+?)(?:\.\s*(?:הוסף אנימציות|שמור על טיפוגרפיה)|\n|$)/
  );
  if (visualsMatch?.[1]) {
    const clean = cleanPlaceholder(visualsMatch[1]);
    if (clean) {
      base.characterAndBg = clean;
      matchedSections++;
    }
  }

  const tutorialBlockMatch = text.match(
    /הסבר על המקשים\s*\(([^)]+)\)\s*וטקסט ההסבר\s*:\s*"([^"]*)"/
  );
  if (tutorialBlockMatch) {
    if (tutorialBlockMatch[1]?.trim()) {
      base.controls = tutorialBlockMatch[1].trim();
    }
    if (tutorialBlockMatch[2]?.trim()) {
      base.tutorialText = tutorialBlockMatch[2].trim();
    }
    matchedSections++;
  } else {
    const controlsMatch = text.match(/(?:אמצעי ניווט ושליטה|מקשי שליטה|מקשים|שליטה)\s*:\s*([^\n]+)/);
    if (controlsMatch?.[1]) {
      base.controls = controlsMatch[1].trim();
    }
    const tutMatch = text.match(/(?:הודעת פתיחה והדרכה לקהל|טקסט הדרכה|הדרכה)\s*:\s*"?([^"\n]+)"?/);
    if (tutMatch?.[1]) {
      base.tutorialText = tutMatch[1].trim();
    }
  }

  if (!base.gameName) {
    const firstLine = text.split('\n')[0]?.replace(/^["#\s*-]+|["\s.]+$/g, '') || '';
    base.gameName = firstLine.slice(0, 60) || fallbackName?.trim() || 'יצירה מיובאת';
  }
  if (!base.gameSummary) {
    base.gameSummary = text.slice(0, 550);
  }

  return { wizardState: base, matchedSections };
}

export function getGuideGroupStepMeta(stepNum: number): GuideSectionId {
  return STEP_GUIDE_IDS[stepNum] || 'generator-step-1';
}

export type PromptStepReadinessStatus = 'strong' | 'good' | 'improve';

export interface PromptWizardStepAssessment {
  stepNum: number;
  shortLabel: string;
  stepTitle: string;
  status: PromptStepReadinessStatus;
  statusLabel: string;
  feedback: string;
}

export interface PromptWizardImprovementTip {
  stepNum: number;
  stepTitle: string;
  message: string;
}

export type PromptWizardReadinessTier = 'starting' | 'growing' | 'ready' | 'champion';

export interface PromptWizardSummaryReport {
  trackTitle: string;
  tier: PromptWizardReadinessTier;
  tierTitle: string;
  encouragingHeadline: string;
  encouragingMessage: string;
  strengths: string[];
  suggestions: PromptWizardImprovementTip[];
  stepAssessments: PromptWizardStepAssessment[];
  completedCount: number;
  detailedCount: number;
  generatedAtIso: string;
}

export function evaluatePromptWizardSummary(
  state: GamePromptWizardState,
  options?: { isManualEdited?: boolean; manualPromptText?: string }
): PromptWizardSummaryReport {
  const track = getCreationTrackConfig(state.creationType);
  const name = state.gameName.trim();
  const summary = state.gameSummary.trim();
  const realWorldGame = state.realWorldGame.trim();
  const digitalTwist = state.digitalTwist.trim();
  const win = state.winCondition.trim();
  const conflict = state.conflictObstacle.trim();
  const lose = state.loseCondition.trim();
  const easy = state.easyLevel.trim();
  const medium = state.mediumLevel.trim();
  const hard = state.hardLevel.trim();
  const visuals = state.characterAndBg.trim();
  const controls = state.controls.trim();
  const tutorial = state.tutorialText.trim();

  const strengths: string[] = [];
  const suggestions: PromptWizardImprovementTip[] = [];
  const stepAssessments: PromptWizardStepAssessment[] = [];

  // שלב 1: שם ומהות
  const hasGoodName = name.length >= 2;
  const hasRichSummary = summary.length >= 22;
  const hasAnySummary = summary.length >= 5;
  if (hasGoodName && hasRichSummary) {
    stepAssessments.push({
      stepNum: 1,
      shortLabel: track.steps[0].shortLabel,
      stepTitle: track.steps[0].title,
      status: 'strong',
      statusLabel: 'מענה מפורט וברור',
      feedback: `נתתם שם מצוין ("${name}") ותיאור ברור שנותן כיוון אמיתי ליצירה.`,
    });
    strengths.push(`שם היצירה ("${name}") והתיאור שלה ברורים ומסקרנים מאוד.`);
  } else if (hasGoodName || hasAnySummary) {
    stepAssessments.push({
      stepNum: 1,
      shortLabel: track.steps[0].shortLabel,
      stepTitle: track.steps[0].title,
      status: 'good',
      statusLabel: 'התחלה טובה · אפשר להרחיב',
      feedback: !hasGoodName
        ? 'הסברתם יפה מה עושים — כדאי להוסיף גם שם קליט וכיפי ליצירה.'
        : 'השם נהדר! כדאי להוסיף עוד משפט קצר שמתאר מה התלמידים עושים או מגלים כאן.',
    });
    if (hasGoodName) {
      strengths.push(`בחרתם שם קליט וברור: "${name}".`);
    }
    suggestions.push({
      stepNum: 1,
      stepTitle: track.steps[0].title,
      message: !hasGoodName
        ? 'הוסיפו שם קליט ליצירה כדי שהפרומפט ייפתח בכותרת חזקה.'
        : 'הרחיבו בעוד כמה מילים מה הקהל עושה מהרגע שנכנסים ליצירה.',
    });
  } else {
    stepAssessments.push({
      stepNum: 1,
      shortLabel: track.steps[0].shortLabel,
      stepTitle: track.steps[0].title,
      status: 'improve',
      statusLabel: 'כדאי להשלים',
      feedback: 'שלב 1 עדיין פתוח — כתבו שם קצר ומשפט אחד על הרעיון המרכזי שלכם.',
    });
    suggestions.push({
      stepNum: 1,
      stepTitle: track.steps[0].title,
      message: 'כדאי לתת ליצירה שם ומשפט הסבר קצר — אפשר גם לבחור מדוגמאות העזרה בלחיצה.',
    });
  }

  // שלב 2: השראה וטוויסט
  if (state.isRealWorldBased === 'no') {
    stepAssessments.push({
      stepNum: 2,
      shortLabel: track.steps[1].shortLabel,
      stepTitle: track.steps[1].title,
      status: 'strong',
      statusLabel: 'בחירה מקורית',
      feedback: 'בחרתם לבנות רעיון מקורי משלכם מאפס — יצירתיות נהדרת!',
    });
    strengths.push('בחרתם כיוון מקורי משלכם לשלב ההשראה.');
  } else if (realWorldGame.length >= 2 && digitalTwist.length >= 10) {
    stepAssessments.push({
      stepNum: 2,
      shortLabel: track.steps[1].shortLabel,
      stepTitle: track.steps[1].title,
      status: 'strong',
      statusLabel: 'חיבור יצירתי מלא',
      feedback: `חיברתם יפה בין "${realWorldGame}" לבין שדרוג דיגיטלי מעניין.`,
    });
    strengths.push(`החיבור בין "${realWorldGame}" לטוויסט הדיגיטלי מוסיף ייחודיות לפרומפט.`);
  } else {
    stepAssessments.push({
      stepNum: 2,
      shortLabel: track.steps[1].shortLabel,
      stepTitle: track.steps[1].title,
      status: 'good',
      statusLabel: 'כדאי לחדד קצת',
      feedback:
        realWorldGame.length < 2
          ? 'סימנתם השראה מהעולם האמיתי — הוסיפו איזה מקור או משחק זה.'
          : 'כתבתם מקור טוב! הוסיפו עוד רעיון קטן שמראה איזה קסם דיגיטלי המחשב מוסיף.',
    });
    suggestions.push({
      stepNum: 2,
      stepTitle: track.steps[1].title,
      message:
        realWorldGame.length < 2
          ? 'כתבו מאיזה משחק או מקור בעולם האמיתי לקחתם השראה (או בחרו רעיון מקורי).'
          : 'פרטו במשפט קצר איזה כוח-על, כפתור חכם או אפקט מיוחד המחשב מוסיף לרעיון.',
    });
  }

  // שלב 3: תצוגה וממדים
  const camText = track.fields.cameraOptions[state.cameraView] || state.cameraView;
  stepAssessments.push({
    stepNum: 3,
    shortLabel: track.steps[2].shortLabel,
    stepTitle: track.steps[2].title,
    status: 'strong',
    statusLabel: 'נבחר ומוגדר',
    feedback: `בחרתם תצוגת ${state.dimension} (${camText}) שמתאימה מאוד למבנה ${track.nounDefinite}.`,
  });

  // שלב 4: לב התוכן, האתגר ובדיקה
  const step4Pieces = [
    { filled: win.length >= 6, detailed: win.length >= 16, label: track.fields.winLabel },
    { filled: conflict.length >= 6, detailed: conflict.length >= 16, label: track.fields.conflictLabel },
    { filled: lose.length >= 6, detailed: lose.length >= 16, label: track.fields.loseLabel },
  ];
  const step4FilledCount = step4Pieces.filter((p) => p.filled).length;
  const step4DetailedCount = step4Pieces.filter((p) => p.detailed).length;
  if (step4FilledCount === 3 && step4DetailedCount >= 2) {
    stepAssessments.push({
      stepNum: 4,
      shortLabel: track.steps[3].shortLabel,
      stepTitle: track.steps[3].title,
      status: 'strong',
      statusLabel: 'חוקים ומהות מלאים',
      feedback: 'הגדרתם בבהירות גם את היעד, גם את האתגר וגם מה קורה כשטועים או בודקים.',
    });
    strengths.push('בשלב 4 הגדרתם יעד, אתגר ותגובה לטעות בצורה מדויקת ומעמיקה.');
  } else if (step4FilledCount >= 1) {
    const missingLabel = step4Pieces.find((p) => !p.filled)?.label;
    stepAssessments.push({
      stepNum: 4,
      shortLabel: track.steps[3].shortLabel,
      stepTitle: track.steps[3].title,
      status: 'good',
      statusLabel: `${step4FilledCount} מתוך 3 חלקים מולאו`,
      feedback: missingLabel
        ? `הכיוון נהדר! כדאי להשלים גם את השדה "${missingLabel}" כדי שהכללים יהיו שלמים.`
        : 'מילאתם את שלושת החלקים — אפשר להוסיף עוד פרט קטן שידגיש את האתגר.',
    });
    if (missingLabel) {
      suggestions.push({
        stepNum: 4,
        stepTitle: track.steps[3].title,
        message: `כדאי להשלים גם: "${missingLabel}" כדי שהמחשב יידע בדיוק איך להגיב.`,
      });
    }
  } else {
    stepAssessments.push({
      stepNum: 4,
      shortLabel: track.steps[3].shortLabel,
      stepTitle: track.steps[3].title,
      status: 'improve',
      statusLabel: 'כדאי להשלים',
      feedback: 'זה הלב של היצירה! הוסיפו מה המטרה המרכזית ואיזה אתגר מחכה בה.',
    });
    suggestions.push({
      stepNum: 4,
      stepTitle: track.steps[3].title,
      message: 'כתבו בשלב 4 מה המטרה, מה האתגר המרכזי ואיך מגיבים כשטועים.',
    });
  }

  // שלב 5: רמות / שלבים
  const levelsCustomized =
    easy !== track.defaults.easyLevel ||
    medium !== track.defaults.mediumLevel ||
    hard !== track.defaults.hardLevel;
  const allLevelsFilled = easy.length >= 6 && medium.length >= 6 && hard.length >= 6;
  if (allLevelsFilled && levelsCustomized) {
    stepAssessments.push({
      stepNum: 5,
      shortLabel: track.steps[4].shortLabel,
      stepTitle: track.steps[4].title,
      status: 'strong',
      statusLabel: 'מותאם אישית לרעיון',
      feedback: 'התאמתם בעצמכם את שלוש הרמות/חלקים בדיוק לנושא היצירה שלכם — כל הכבוד!',
    });
    strengths.push('בניתם 3 רמות או חלקים מותאמים אישית ליצירה שלכם.');
  } else if (allLevelsFilled) {
    stepAssessments.push({
      stepNum: 5,
      shortLabel: track.steps[4].shortLabel,
      stepTitle: track.steps[4].title,
      status: 'good',
      statusLabel: 'מוכן מברירת מחדל',
      feedback: 'שלוש הדוגמאות המוכנות מסודרות היטב — ואם בא לכם, אפשר להכניס אליהן פרטים מהנושא שלכם.',
    });
  } else {
    stepAssessments.push({
      stepNum: 5,
      shortLabel: track.steps[4].shortLabel,
      stepTitle: track.steps[4].title,
      status: 'improve',
      statusLabel: 'חסר תיאור רמה',
      feedback: 'אחד מתיאורי הרמות נמחק או קצר מדי — השלימו את שלוש הרמות למדרג ברור.',
    });
    suggestions.push({
      stepNum: 5,
      stepTitle: track.steps[4].title,
      message: 'מלאו את שלוש הדרגות בשלב 5 כדי שהיצירה תתקדם מהקל אל המאתגר.',
    });
  }

  // שלב 6: עיצוב, רקע ודמויות
  if (visuals.length >= 20) {
    stepAssessments.push({
      stepNum: 6,
      shortLabel: track.steps[5].shortLabel,
      stepTitle: track.steps[5].title,
      status: 'strong',
      statusLabel: 'תיאור חזותי עשיר',
      feedback: `בחרתם סגנון "${state.artStyle}" ותיארתם בצורה חיה וברורה איך המסך והדמויות נראים.`,
    });
    strengths.push('תיאור העיצוב, הצבעים והדמויות בשלב 6 מאוד ציורי וברור.');
  } else if (visuals.length >= 6) {
    stepAssessments.push({
      stepNum: 6,
      shortLabel: track.steps[5].shortLabel,
      stepTitle: track.steps[5].title,
      status: 'good',
      statusLabel: 'תיאור טוב · אפשר להוסיף פרט',
      feedback: 'תיארתם את הכיוון הכללי! תוספת של צבע, רקע או פרט על הדמות תעזור לעצב אפילו יפה יותר.',
    });
    suggestions.push({
      stepNum: 6,
      stepTitle: track.steps[5].title,
      message: 'הוסיפו עוד פרט קטן על הרקע או הדמות המנחה (צבעים, לבוש או אווירה).',
    });
  } else {
    stepAssessments.push({
      stepNum: 6,
      shortLabel: track.steps[5].shortLabel,
      stepTitle: track.steps[5].title,
      status: 'improve',
      statusLabel: 'כדאי לתאר את העיצוב',
      feedback: 'ספרו בכמה מילים מה רואים ברקע ומי הדמות שמובילה את היצירה.',
    });
    suggestions.push({
      stepNum: 6,
      stepTitle: track.steps[5].title,
      message: 'תארו בשלב 6 איך נראים הרקע והדמות כדי שהתוצר יצא צבעוני ומדויק.',
    });
  }

  // שלב 7: שליטה ופתיח
  const hasControls = controls.length >= 4;
  const hasGoodTutorial = tutorial.length >= 16;
  const hasAnyTutorial = tutorial.length >= 5;
  if (hasControls && hasGoodTutorial) {
    stepAssessments.push({
      stepNum: 7,
      shortLabel: track.steps[6].shortLabel,
      stepTitle: track.steps[6].title,
      status: 'strong',
      statusLabel: 'הדרכה מוכנה וברורה',
      feedback: 'כתבתם פתיח מזמין והגדרתם בדיוק איך הקהל או השחקן מפעילים את היצירה.',
    });
    strengths.push('הכנתם הוראות שליטה ופתיחה שמזמינות כל חבר להצטרף מיד.');
  } else if (hasControls || hasAnyTutorial) {
    stepAssessments.push({
      stepNum: 7,
      shortLabel: track.steps[6].shortLabel,
      stepTitle: track.steps[6].title,
      status: 'good',
      statusLabel: 'מומלץ להוסיף פתיח',
      feedback: 'כפתורי השליטה מוגדרים! לחיצה על "נסח לי אוטומטית" או כתיבת 2 משפטים בפתיח ישלימו את השלב.',
    });
    suggestions.push({
      stepNum: 7,
      stepTitle: track.steps[6].title,
      message: 'כתבו משפט פתיחה מזמין לקהל (או לחצו על כפתור הניסוח האוטומטי בשלב 7).',
    });
  } else {
    stepAssessments.push({
      stepNum: 7,
      shortLabel: track.steps[6].shortLabel,
      stepTitle: track.steps[6].title,
      status: 'improve',
      statusLabel: 'כדאי להשלים',
      feedback: 'הוסיפו איך שולטים ביצירה ומה הקורא או השחקן רואים בפתיחה.',
    });
    suggestions.push({
      stepNum: 7,
      stepTitle: track.steps[6].title,
      message: 'הגדירו בשלב 7 את אמצעי השליטה ואת ברכת הפתיחה.',
    });
  }

  if (options?.isManualEdited && (options.manualPromptText || '').trim().length > 40) {
    strengths.push('שייפתם ודייקתם את טקסט הפרומפט גם בעריכה הידנית — חשיבה של יוצרים אמיתיים.');
  }

  const strongCount = stepAssessments.filter((s) => s.status === 'strong').length;
  const goodOrStrongCount = stepAssessments.filter((s) => s.status !== 'improve').length;
  const needImproveCount = stepAssessments.filter((s) => s.status === 'improve').length;

  let tier: PromptWizardReadinessTier;
  let tierTitle: string;
  let encouragingHeadline: string;
  let encouragingMessage: string;

  if (strongCount >= 6 && needImproveCount === 0) {
    tier = 'champion';
    tierTitle = 'תכנון מעולה ומפורט!';
    encouragingHeadline = 'כל הכבוד! הפרומפט שלכם בנוי ברמה גבוהה ומוכן להפקה';
    encouragingMessage =
      'חשבתם על כל הפרטים — מהרעיון הראשי והאתגר ועד העיצוב וההסבר לחברים. אפשר לשמור בספרייה או להעתיק ולהתחיל ליצור!';
  } else if (strongCount >= 4 && needImproveCount <= 1) {
    tier = 'ready';
    tierTitle = 'בסיס חזק ומוכן ליצירה';
    encouragingHeadline = 'יופי של עבודה! הפרומפט ברור, מסודר ומעניין';
    encouragingMessage =
      suggestions.length > 0
        ? 'עשיתם עבודה נהדרת ברוב השלבים. אם תרצו לחזק אותו עוד יותר, הציצו בטיפ הקטן למטה — או שמרו כבר עכשיו!'
        : 'כל המרכיבים החשובים נמצאים בפרומפט שלכם ומוכנים לשיעור.';
  } else if (goodOrStrongCount >= 4) {
    tier = 'growing';
    tierTitle = 'התחלה מצוינת בדרך לתוצר נהדר';
    encouragingHeadline = 'אתם בכיוון מעולה — הוסיפו עוד כמה פרטים והפרומפט יבריק!';
    encouragingMessage =
      'כבר יש לכם שלד ברור ויפה. תוספת של משפט או שניים בשלבים המסומנים למטה תעזור למחשב להבין בדיוק מה דמיינתם.';
  } else {
    tier = 'starting';
    tierTitle = 'צעד ראשון נהדר!';
    encouragingHeadline = 'כל רעיון גדול מתחיל מצעד ראשון';
    encouragingMessage =
      'עברו בעזרת הכפתורים למטה על השלבים שעדיין מחכים למילוי — תמיד אפשר להיעזר גם בדוגמאות המוכנות של "עזרה ודוגמאות"!';
  }

  if (strengths.length === 0) {
    strengths.push(`בחרתם את המסלול המתאים לרעיון שלכם (${track.title}) והתחלתם לתכנן.`);
  }

  return {
    trackTitle: track.title,
    tier,
    tierTitle,
    encouragingHeadline,
    encouragingMessage,
    strengths,
    suggestions,
    stepAssessments,
    completedCount: goodOrStrongCount,
    detailedCount: strongCount,
    generatedAtIso: new Date().toISOString(),
  };
}
