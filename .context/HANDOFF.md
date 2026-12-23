# HANDOFF: the statement site (look `sun`), state on 24.12.2026: D306 goes to production from `feature/scroll-craft`, at his word

Older state (D237 to D304) is in `.context/handoff-archive/HANDOFF-until-D304.md`. Every ruling is in `DECISIONS.rtl.md`. The next number is **D307** (D305 is on the unmerged cost branch `feature/landing-page-cost`).

## Goal
Upgrade Nati's own site together with him. This round (his words are in D306): enquiries to Gmail, the price contradiction, all the design fixes, the logo that turns with the scroll as on hakosem1.co.il, "the horizon" as the opener, the services that move right to left with the scroll, and his own font (Otiyot Shir, Hebrew and English) everywhere but the round sticker.

## In progress
- He asked on 24.12.2026 to put all the English in Otiyot Shir, run the last checks and put everything on the live site. The way: push the branch, check its Cloudflare preview, tag the live commit as the rollback point (`prod-before-scroll-craft`), merge to `main` through a pull request, check the live site.
- Waiting for him: his yes to switch the mail on in Cloudflare. Until then the form opens WhatsApp, as before.

## Where things are
- Opener: `src/sun/opener/` (`score.ts` pure timing, `shader.ts` the sea, `stage.ts` the painted disc and sentence, `opener.ts` the life around them). Dev hook `__mwOpener`. `?intro=1` replays it, `?why=1` says what it did.
- Rolling logo: `src/sun/roll.ts`, wired in `Shell.tsx`.
- Dark stage: `Kinds.tsx`, `kinds.css`. Small services: `Also.tsx`, `also.css`, and `ride.ts` (the held stage: the scroll moves the sea and the services on it; the plain row is the still form, chosen by the stylesheet through `html.rides`). Scroll progress per item: `useParts`/`runParts` in `stage.ts` writes `--p`, and the CSS fallback 1 is the finished state. Frame sheets on a canvas: `filmstrip.ts`. Pictures: `public/offer/`.
- How the pictures were made: `design/offer-tape/` (Blender tape, label, kitchen capture, packing). The four opener drafts he chose from: `design/opener-drafts/`.
- Mail: `workers/mail`, `functions/api/lead.ts` (service binding `MAIL` first, REST token second), steps in `docs/SETUP-MEASUREMENT-AND-FORM.rtl.md`.
- Tests: `tests/*.test.mjs`, run by `npm test` and before every build (`prebuild`).
- Type: `src/sun/fonts.css` tells the whole system. Otiyot Shir Regular and Bold in `public/fonts/otiyot-shir/`, a Hebrew file and a Latin file each, cut from the TTFs in `C:\Users\User\OneDrive\Fonts\עברית\Otiyot Shir`. He drew the font himself. `node design/audit/sun/qa/fonts-check.mjs <base>` says which font draws each letter.
- Ride check: `node design/audit/sun/qa/ride-check.mjs <base> phone|keyboard|panel|still|words390|words320|words1440`, one process per part.
- Dev server: `.claude/launch.json`, config `sun`, port 5188.

## Known issues
- `opener/sound.mjs`, `analyse.py` and `capture.mjs` in the QA folder need the removed `wav` hook and do not run as they are.
- The rest of the checks are listed with their results at the end of D306.
- The opener drafts (`design/opener-drafts/`, 21 MB of film) stay on his computer and are not in git: the repository is public.
- Do not add a wrangler file to the Pages project: it would override the dashboard's settings.

## Next steps
1. His answer on the mail. Then: turn on Email Routing for mediawave.co.il, add `mediawaveisrael@gmail.com` as a destination (he clicks the verification mail), deploy `workers/mail`, bind it as `MAIL` on the Pages project, redeploy, send one real test enquiry.
2. His notes on the live page.
3. A real iPhone and a real Android: the opener, the rolling logo, the services' ride, the sound by ear.
