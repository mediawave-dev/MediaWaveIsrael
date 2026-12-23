// the cassette's label, drawn in Chrome: node label.mjs
import { createRequire } from 'module'; import { readFileSync } from 'fs'
const req = createRequire(new URL('../../package.json', import.meta.url))
const f = readFileSync(new URL('../../src/fonts/yarden/Yarden-Regular.woff2', import.meta.url)).toString('base64')
const b = await req('puppeteer').launch({ headless: true }); const p = await b.newPage(); await p.setViewport({ width: 930, height: 1020 })
await p.setContent(`<style>@font-face{font-family:Y;src:url(data:font/woff2;base64,${f})}*{margin:0;box-sizing:border-box}body{width:930px;height:1020px;background:#f1ead9;direction:rtl;font-family:Y;position:relative}
.t{position:absolute;inset:0 0 auto;height:150px;background:#c8452f}.t2{position:absolute;top:150px;height:26px;inset-inline:0;background:#e8a33a}.t3{position:absolute;top:176px;height:26px;inset-inline:0;background:#1f7f78}
i{position:absolute;inset-inline:70px;height:3px;background:#8d8674}
b{position:absolute;inset-inline:0;text-align:center;font-weight:400;color:#1c2c6b;transform:rotate(-3deg)}
s{position:absolute;top:36px;left:60px;font:700 70px Arial;color:#f1ead9;text-decoration:none}</style>
<div class=t></div><div class=t2></div><div class=t3></div><s>E-180</s><i style="top:500px"></i><i style="top:720px"></i><i style="top:930px"></i><b style="top:300px;font-size:190px;line-height:1">יום הולדת</b><b style="top:540px;font-size:170px;line-height:1">שלוש לדנה</b><b style="top:765px;font-size:165px;line-height:1">1992</b>`)
await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: 'label.png' }); b.process()?.kill('SIGKILL'); process.exit(0)
