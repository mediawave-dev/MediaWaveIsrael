// The page that answers "how much does a landing page cost" (/landing-page-cost/, D305).
// Every fact about our own price is the one the site already states: the landing page slip (services.ts), the home
// FAQ (faqs.ts: faq-price, faq-9, faq-host, faq-own) and the Terms (3.2, 3.4, 4.x, 5.1, 7.1, 7.2). When one of them
// changes, change it here too. The market range is what published Hebrew price lists said in December 2026.
// No colon in the copy (Nati's rule), and no competitor's name.

export interface CostAsk {
  /** the question in the two weights of every heading: "light|heavy" */
  q: string
  a: string[]
}

/** One question to hold any quote against, and our own answer to it. */
export interface CostCheck {
  q: string
  a: string
}

export const LANDING_COST = {
  path: '/landing-page-cost',
  name: 'כמה עולה דף נחיתה',
  crumb: 'כמה זה עולה',
  metaTitle: 'כמה עולה דף נחיתה? מחיר ומה כלול',
  metaDescription:
    'דף נחיתה אצלנו מתחיל ב-1,999 ₪ כולל מע״מ. מה המחירים בשוק, מה מעלה את המחיר, ושמונה שאלות לשאול לפני שסוגרים עם מי שבונה לכם את הדף.',
  h1: 'כמה עולה |דף\u00A0נחיתה?',
  lede: 'אצלנו דף נחיתה מתחיל ב-1,999 ₪. המחיר כולל מע״מ, כתיבת הטקסט יחד איתכם, ושנה ראשונה של אחסון ודומיין.',
  waText: 'היי, אשמח להצעת מחיר לדף נחיתה לעסק שלי.',
  /** the lowest price, for the structured data */
  from: 1999,
  asks: [
    {
      q: 'מה המחירים |בשוק?',
      a: [
        'ברוב המחירונים שמצאנו ברשת בדצמבר 2026, דף נחיתה עולה בין 500 ל-4,000 ₪. בסוכנויות גדולות המחיר יכול להיות גבוה יותר.',
        'במחיר הנמוך מקבלים בדרך כלל תבנית מוכנה, שמחליפים בה את הטקסט ואת התמונות. ככל שהמחיר עולה, נכנסים אליו גם עיצוב אישי, כתיבה ומדידה.',
      ],
    },
    {
      q: 'מה מעלה |את המחיר?',
      a: [
        'אורך הדף, וכמה אנימציות ותוכן מיוחד יש בו. דף רגיל מוכן תוך 5 עד 7 ימי עבודה. דף עם אנימציות מיוחדות לוקח עד שבועיים.',
        'התקציב למודעות הוא לא חלק ממחיר הדף. אותו משלמים בנפרד.',
      ],
    },
  ] satisfies CostAsk[],
  checks: {
    h2: 'מה לשאול |לפני שסוגרים?',
    lede: 'שתי הצעות באותו מחיר יכולות לכלול דברים שונים לגמרי. את השאלות האלה כדאי לשאול כל מי שנותן לכם הצעה. אלה התשובות שלנו.',
    items: [
      { q: 'המחיר כולל מע״מ?', a: 'כן.' },
      { q: 'מי כותב את הטקסט?', a: 'כותבים אותו יחד איתכם, וזה כלול במחיר.' },
      { q: 'רואים את העיצוב לפני שבונים?', a: 'כן. מקבלים עיצוב מלא לאישור.' },
      { q: 'כמה סבבי תיקונים יש?', a: 'עד שניים. עבודה מעבר להצעה מתומחרת לפי שעה, 200 עד 300 ₪.' },
      { q: 'האחסון והדומיין כלולים?', a: 'השנה הראשונה כלולה. מהשנה השנייה האחסון עולה 500 עד 800 ₪ לשנה.' },
      { q: 'איך יודעים שהדף מביא פניות?', a: 'מודדים כמה פניות הגיעו מכל מודעה.' },
      { q: 'של מי הדף בסוף?', a: 'שלכם. אחרי תשלום מלא הוא עובר אליכם, עם העיצוב והקוד.' },
      { q: 'איך משלמים?', a: 'חצי כשמתחילים, ואת השאר לפני שהדף עולה לאוויר.' },
    ] satisfies CostCheck[],
    cta: 'בקשו הצעת מחיר',
    more: 'מה יהיה בדף שלכם',
  },
  contact: 'רוצים |מחיר לדף שלכם?',
}
