import { defineConfig } from 'tinacms'

// ניסוי TinaCMS — כרגע מחובר רק ה-Hero.
// לעבודה מקומית לא צריך חשבון TinaCloud: פשוט `npm run tina`.
// לפרודקשן ממלאים את משתני הסביבה TINA_CLIENT_ID + TINA_TOKEN.

const branch =
  process.env.TINA_BRANCH ||
  process.env.CF_PAGES_BRANCH || // Cloudflare Pages
  'main'

export default defineConfig({
  branch,
  clientId: process.env.TINA_CLIENT_ID || null,
  token: process.env.TINA_TOKEN || null,

  build: {
    outputFolder: 'admin', // ממשק הניהול ייבנה אל public/admin
    publicFolder: 'public',
  },

  media: {
    tina: {
      mediaRoot: 'images',
      publicFolder: 'public',
    },
  },

  schema: {
    collections: [
      {
        name: 'hero',
        label: 'עמוד הבית — אזור פתיחה',
        path: 'content/hero',
        format: 'json',
        ui: {
          // מסמך יחיד — בלי יצירה/מחיקה בטעות
          allowedActions: { create: false, delete: false },
          // מיפוי המסמך לעמוד — זה מה שמפעיל עריכה ויזואלית על האתר עצמו
          router: () => '/',
        },
        fields: [
          {
            type: 'string',
            name: 'headlineLine1',
            label: 'כותרת ראשית — שורה 1',
            description: 'השורה העליונה בכותרת הענקית',
            required: true,
          },
          {
            type: 'string',
            name: 'headlineLine2',
            label: 'כותרת ראשית — שורה 2 (עם קו תחתון)',
            required: true,
          },
          {
            type: 'string',
            name: 'typewriterPrefix',
            label: 'טקסט לפני המילים המתחלפות',
            description: 'למשל: "בניית "',
          },
          {
            type: 'string',
            name: 'typewriterWords',
            label: 'המילים המתחלפות (אפקט הקלדה)',
            description: 'כל שורה = מילה שמוקלדת ונמחקת בלולאה',
            list: true,
          },
          {
            type: 'string',
            name: 'typewriterSuffix',
            label: 'טקסט אחרי המילים המתחלפות',
            description: 'למשל: " מקצועיים"',
          },
          {
            type: 'string',
            name: 'subtitleLine1',
            label: 'משפט תיאור — שורה 1',
            ui: { component: 'textarea' },
          },
          {
            type: 'string',
            name: 'subtitleLine2',
            label: 'משפט תיאור — שורה 2',
            ui: { component: 'textarea' },
          },
          {
            type: 'object',
            name: 'primaryCta',
            label: 'כפתור ראשי (כתום)',
            fields: [
              { type: 'string', name: 'label', label: 'טקסט הכפתור' },
              {
                type: 'string',
                name: 'href',
                label: 'קישור',
                description: 'למשל #contact או כתובת מלאה',
              },
            ],
          },
          {
            type: 'object',
            name: 'secondaryCta',
            label: 'כפתור משני (שקוף)',
            fields: [
              { type: 'string', name: 'label', label: 'טקסט הכפתור' },
              { type: 'string', name: 'href', label: 'קישור' },
            ],
          },
        ],
      },
    ],
  },
})
