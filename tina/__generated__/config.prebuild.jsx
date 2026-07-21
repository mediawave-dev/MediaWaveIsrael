// tina/config.ts
import { defineConfig } from "tinacms";
var branch = process.env.TINA_BRANCH || process.env.CF_PAGES_BRANCH || // Cloudflare Pages
"main";
var config_default = defineConfig({
  branch,
  clientId: process.env.TINA_CLIENT_ID || null,
  token: process.env.TINA_TOKEN || null,
  build: {
    outputFolder: "admin",
    // ממשק הניהול ייבנה אל public/admin
    publicFolder: "public"
  },
  media: {
    tina: {
      mediaRoot: "images",
      publicFolder: "public"
    }
  },
  schema: {
    collections: [
      {
        name: "hero",
        label: "\u05E2\u05DE\u05D5\u05D3 \u05D4\u05D1\u05D9\u05EA \u2014 \u05D0\u05D6\u05D5\u05E8 \u05E4\u05EA\u05D9\u05D7\u05D4",
        path: "content/hero",
        format: "json",
        ui: {
          // מסמך יחיד — בלי יצירה/מחיקה בטעות
          allowedActions: { create: false, delete: false },
          // מיפוי המסמך לעמוד — זה מה שמפעיל עריכה ויזואלית על האתר עצמו
          router: () => "/"
        },
        fields: [
          {
            type: "string",
            name: "headlineLine1",
            label: "\u05DB\u05D5\u05EA\u05E8\u05EA \u05E8\u05D0\u05E9\u05D9\u05EA \u2014 \u05E9\u05D5\u05E8\u05D4 1",
            description: "\u05D4\u05E9\u05D5\u05E8\u05D4 \u05D4\u05E2\u05DC\u05D9\u05D5\u05E0\u05D4 \u05D1\u05DB\u05D5\u05EA\u05E8\u05EA \u05D4\u05E2\u05E0\u05E7\u05D9\u05EA",
            required: true
          },
          {
            type: "string",
            name: "headlineLine2",
            label: "\u05DB\u05D5\u05EA\u05E8\u05EA \u05E8\u05D0\u05E9\u05D9\u05EA \u2014 \u05E9\u05D5\u05E8\u05D4 2 (\u05E2\u05DD \u05E7\u05D5 \u05EA\u05D7\u05EA\u05D5\u05DF)",
            required: true
          },
          {
            type: "string",
            name: "typewriterPrefix",
            label: "\u05D8\u05E7\u05E1\u05D8 \u05DC\u05E4\u05E0\u05D9 \u05D4\u05DE\u05D9\u05DC\u05D9\u05DD \u05D4\u05DE\u05EA\u05D7\u05DC\u05E4\u05D5\u05EA",
            description: '\u05DC\u05DE\u05E9\u05DC: "\u05D1\u05E0\u05D9\u05D9\u05EA "'
          },
          {
            type: "string",
            name: "typewriterWords",
            label: "\u05D4\u05DE\u05D9\u05DC\u05D9\u05DD \u05D4\u05DE\u05EA\u05D7\u05DC\u05E4\u05D5\u05EA (\u05D0\u05E4\u05E7\u05D8 \u05D4\u05E7\u05DC\u05D3\u05D4)",
            description: "\u05DB\u05DC \u05E9\u05D5\u05E8\u05D4 = \u05DE\u05D9\u05DC\u05D4 \u05E9\u05DE\u05D5\u05E7\u05DC\u05D3\u05EA \u05D5\u05E0\u05DE\u05D7\u05E7\u05EA \u05D1\u05DC\u05D5\u05DC\u05D0\u05D4",
            list: true
          },
          {
            type: "string",
            name: "typewriterSuffix",
            label: "\u05D8\u05E7\u05E1\u05D8 \u05D0\u05D7\u05E8\u05D9 \u05D4\u05DE\u05D9\u05DC\u05D9\u05DD \u05D4\u05DE\u05EA\u05D7\u05DC\u05E4\u05D5\u05EA",
            description: '\u05DC\u05DE\u05E9\u05DC: " \u05DE\u05E7\u05E6\u05D5\u05E2\u05D9\u05D9\u05DD"'
          },
          {
            type: "string",
            name: "subtitleLine1",
            label: "\u05DE\u05E9\u05E4\u05D8 \u05EA\u05D9\u05D0\u05D5\u05E8 \u2014 \u05E9\u05D5\u05E8\u05D4 1",
            ui: { component: "textarea" }
          },
          {
            type: "string",
            name: "subtitleLine2",
            label: "\u05DE\u05E9\u05E4\u05D8 \u05EA\u05D9\u05D0\u05D5\u05E8 \u2014 \u05E9\u05D5\u05E8\u05D4 2",
            ui: { component: "textarea" }
          },
          {
            type: "object",
            name: "primaryCta",
            label: "\u05DB\u05E4\u05EA\u05D5\u05E8 \u05E8\u05D0\u05E9\u05D9 (\u05DB\u05EA\u05D5\u05DD)",
            fields: [
              { type: "string", name: "label", label: "\u05D8\u05E7\u05E1\u05D8 \u05D4\u05DB\u05E4\u05EA\u05D5\u05E8" },
              {
                type: "string",
                name: "href",
                label: "\u05E7\u05D9\u05E9\u05D5\u05E8",
                description: "\u05DC\u05DE\u05E9\u05DC #contact \u05D0\u05D5 \u05DB\u05EA\u05D5\u05D1\u05EA \u05DE\u05DC\u05D0\u05D4"
              }
            ]
          },
          {
            type: "object",
            name: "secondaryCta",
            label: "\u05DB\u05E4\u05EA\u05D5\u05E8 \u05DE\u05E9\u05E0\u05D9 (\u05E9\u05E7\u05D5\u05E3)",
            fields: [
              { type: "string", name: "label", label: "\u05D8\u05E7\u05E1\u05D8 \u05D4\u05DB\u05E4\u05EA\u05D5\u05E8" },
              { type: "string", name: "href", label: "\u05E7\u05D9\u05E9\u05D5\u05E8" }
            ]
          }
        ]
      }
    ]
  }
});
export {
  config_default as default
};
