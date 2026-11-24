# סרט הפתיחה: פרומפטים מוכנים להעתקה

הסרט: 4 תמונות מפתח (K1 עד K4), ו-3 מעברים ביניהן (T1 עד T3).
- **T1** רץ לבד בטעינה: המצלמה יורדת אל השולחן.
- **T2** בגלילה: המכסה של המחשב נפתח.
- **T3** בגלילה: המצלמה נכנסת לתוך המסך הכבוי.

אחרי זה אני "מדליק" את המסך בקוד, עם צילום מסך אמיתי של האתר. ה-AI לא מייצר אף טקסט ואף לוגו.

## איפה מייצרים
- **תמונות:** Nano Banana Pro (Gemini 3 Pro Image), באפליקציית Gemini או ב-Google AI Studio.
- **מעברים:** Veo 3.1 Fast, במצב "Frames to video" (פריים ראשון ופריים אחרון), באפליקציית Gemini או ב-Flow. רזולוציה 1080p, בלי סאונד.
  - חלופה אם Veo לא מצליח: Seedance 2.0.
  - **לא להשתמש ב-Runway Gen-4.5 או ב-Kling 2.6.** הם מתעלמים מהפריים האחרון ומחייבים בכל זאת.

## לאן לשמור (בדיוק בשמות האלה)
- תמונות: `design/film/hero/keyframes/`
  - `k1-d.png`, `k2-d.png`, `k3-d.png`, `k4-d.png`: מחשב, יחס 16:9
  - `k1-m.png`, `k2-m.png`, `k3-m.png`, `k4-m.png`: טלפון, יחס 9:16
- סרטונים: `design/film/hero/clips/`
  - `t1-d.mp4`, `t2-d.mp4`, `t3-d.mp4`
  - `t1-m.mp4`, `t2-m.mp4`, `t3-m.mp4`

## סדר העבודה
1. מייצרים את K1-d. מנסים כמה פעמים עד שהיא נקייה, לפי רשימת הבדיקה למטה.
2. מייצרים את K2-d, K3-d ו-K4-d. כל אחת מקבלת את התמונה הקודמת כתמונת ייחוס, כדי שהחפצים, הנייר והאור יישארו זהים.
3. מייצרים את גרסאות הטלפון: כל K-m מקבלת את ה-K-d המקבילה כתמונת ייחוס.
4. מייצרים את המעברים: T1 = K1→K2, T2 = K2→K3, T3 = K3→K4. פעם אחת למחשב ופעם אחת לטלפון.

## רשימת בדיקה לכל תמונה (פוסלים אם אחד מאלה לא מתקיים)
- אין אותיות על המקשים, על הקלטת או בשום מקום אחר. אין לוגו על המכסה.
- האור מגיע מימין והצללים נופלים שמאלה, בכל התמונות.
- הנייר בצבע קרם ולא לבן או צהוב, באותו גוון בכל התמונות.
- אותם חפצים, באותן צורות, בכל התמונות.
- במחשב: החצי הימני של התמונה רגוע, כי שם יושב הטקסט. בטלפון: 40% התחתונים רגועים.

---

## בלוק הסגנון (מדביקים בסוף כל פרומפט של תמונה)
```
Editorial still-life photograph, medium-format camera (Hasselblad X2D, 55mm lens, f/8). The table surface is one large flat sheet of matte cream paper, colour #EDE7DA, filling the frame edge to edge. One light source: soft natural daylight from a large window on the right side of the frame, long soft shadows falling to the left, real contact shadows under every object. Muted, true-to-life colour, very fine film grain, slight natural vignetting. Objects are matte black with subtle real-world wear. Minimal, uncluttered, generous empty space. Real photography, like a Braun or Muji product catalogue.

Avoid: any text, letters, numbers, logos, brand marks or labels anywhere; dark or black background; dramatic or theatrical lighting, spotlights; neon or saturated colours; light trails, sparks, particles, glow, bloom, smoke, haze, lens flares; gradients, glassmorphism, glossy plastic, CGI or 3D-render look; people, hands, faces; any object not listed; dutch angles; stock-photo look.
```

## K1-d: השולחן מלמעלה (16:9)
```
Shot from directly above, the camera looking straight down. On the cream paper: a closed matte black laptop with a plain lid; a black VHS cassette with a blank white label; a black magnifying loupe; a black smartphone lying face down; two loose white A4 sheets slightly overlapping. Group all objects in the left half of the frame; keep the right half as calm, empty paper. 16:9 frame.
[בלוק הסגנון]
```

## K2-d: המצלמה ירדה אל המחשב (16:9) · תמונת ייחוס: K1-d
```
Use reference image 1 for every object, the paper, the light direction and the colour. Same scene; change only the camera: it is lower, about 60 cm above the table, tilted 30 degrees from vertical, framing the closed laptop so it fills about 60% of the frame, slightly left of centre. The other objects are only partly visible at the frame edges. Keep the right third calm. 16:9 frame.
[בלוק הסגנון]
```

## K3-d: המכסה פתוח, המסך כבוי (16:9) · תמונת ייחוס: K2-d
```
Use reference image 1 for every object, the paper, the light and the camera position; the camera does not move. Change only one thing: the laptop lid is now open at about 110 degrees. The screen is off: an even, matte, dark grey surface with no content and no reflections. The keyboard keys are plain, with no printed letters or symbols. 16:9 frame.
[בלוק הסגנון]
```

## K4-d: המסך ממלא את הפריים (16:9) · תמונת ייחוס: K3-d
```
Use reference image 1 for the laptop, the paper and the light. The camera has moved in close and faces the open screen straight on, level with it: the dark, switched-off screen fills about 90% of the frame, only thin black bezel edges and a sliver of cream paper visible around it. No reflections, no content on the screen. 16:9 frame.
[בלוק הסגנון]
```

## גרסאות הטלפון (9:16) · תמונת ייחוס: ה-K-d המקבילה
מדביקים אחד מאלה, ואחריו את בלוק הסגנון:
- **K1-m, K2-m, K3-m:**
```
Use reference image 1 for every object, the paper, the light and the camera angle. Recompose the same scene as a vertical 9:16 frame: the objects in the upper 60%, the lower 40% calm, empty cream paper.
```
- **K4-m:**
```
Use reference image 1. Recompose as a vertical 9:16 frame, facing the dark switched-off screen straight on; the screen fills the width of the frame, centred, with cream paper above and below.
```

---

## המעברים (Veo 3.1 Fast, ‏Frames to video, ‏1080p, ‏6 שניות, בלי סאונד)
בלוק "אסור" לסרטונים (מדביקים בסוף כל פרומפט של מעבר):
```
Avoid: morphing, melting or changing objects; new objects appearing; any text, letters or logos appearing; hands or people; changes in light or colour; flicker; glow, particles, smoke, lens flares; camera shake; speed ramps; cuts.
```

**T1 (K1 → K2):**
```
One slow, smooth motion-control camera move: the camera lowers from directly overhead and tilts toward the closed laptop, easing in and out. Nothing in the scene moves or changes; only the camera moves. Constant soft daylight from the right. Photoreal, steady.
```
**T2 (K2 → K3):**
```
The camera is locked off and does not move. The laptop lid opens slowly and smoothly by itself to about 110 degrees. The screen stays off and dark the whole time. Nothing else moves or changes. Constant soft daylight. Photoreal.
```
**T3 (K3 → K4):**
```
One slow, steady dolly-in straight toward the dark, switched-off laptop screen until it fills the frame, easing out at the end. Nothing moves except the camera. Constant soft daylight. Photoreal.
```

## אחרי שהקבצים בתיקיות
לכתוב לי "הקבצים שם". אני מריץ:
```
node scripts/film-frames.mjs --name hero --d design/film/hero/clips/t1-d.mp4,design/film/hero/clips/t2-d.mp4,design/film/hero/clips/t3-d.mp4 --m design/film/hero/clips/t1-m.mp4,design/film/hero/clips/t2-m.mp4,design/film/hero/clips/t3-m.mp4
```
ואז מוסיף את "הדלקת המסך" עם צילום מסך אמיתי של האתר.
