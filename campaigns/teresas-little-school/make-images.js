// Renders the Teresa's Little School ad images.
// Usage: node make-images.js <output dir> <assets dir containing logo-full.png, fraunces.woff2, fraunces-italic.woff2>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const out = process.argv[2];
const assets = process.argv[3];
const b64 = (f) => fs.readFileSync(path.join(assets, f)).toString('base64');
const LOGO = `data:image/png;base64,${b64('logo-full.png')}`;

// Brand palette taken from teresaslittleschool.com
const C = { cream: '#F1E7D3', creamLight: '#FAF4E8', navy: '#0B1D30', navy8: '#122840', coral: '#F08A6C', coralDeep: '#A9402A', gold: '#F7C948', sky: '#6FB3D8', aqua: '#5FC4BD', white: '#FFFFFF' };

const base = (w, h, bg, body) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'Fraunces';src:url(data:font/woff2;base64,${b64('fraunces.woff2')}) format('woff2');font-weight:100 900;font-style:normal}
@font-face{font-family:'Fraunces';src:url(data:font/woff2;base64,${b64('fraunces-italic.woff2')}) format('woff2');font-weight:100 900;font-style:italic}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${w}px;height:${h}px;background:${bg};font-family:'Inter',sans-serif;color:${C.navy};overflow:hidden}
.wrap{position:relative;width:${w}px;height:${h}px;padding:${Math.round(w * 0.085)}px;display:flex;flex-direction:column}
.tag{align-self:flex-start;background:${C.navy};color:${C.white};font-weight:800;font-size:${Math.round(w * 0.03)}px;letter-spacing:.09em;text-transform:uppercase;padding:.6em 1.1em;border-radius:999px}
.tag.coral{background:${C.coral};color:${C.navy}} .tag.sky{background:${C.sky};color:${C.navy}} .tag.gold{background:${C.gold};color:${C.navy}}
.big{font-family:'Fraunces',Georgia,serif;font-weight:700;line-height:1.06;letter-spacing:-.02em}
.hl{background:linear-gradient(transparent 60%, ${C.gold} 60%);padding:0 .06em}
.coraltxt{color:${C.coralDeep};font-style:italic}
.sub{font-weight:500;line-height:1.32}
.by{font-weight:700;opacity:.72}
.foot{margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between;gap:24px}
.logo{display:block}
.cta{background:${C.coral};color:${C.navy};font-weight:800;font-size:${Math.round(w * 0.036)}px;padding:.75em 1.25em;border-radius:999px;white-space:nowrap}
.blob{position:absolute;border-radius:50%}
.quote{font-family:'Fraunces',serif;font-weight:900;color:${C.coral};font-size:${Math.round(w * 0.22)}px;line-height:.6;height:.42em}
</style></head><body>${body}</body></html>`;

const foot = (o) => `<div class="foot"><img class="logo" src="${LOGO}" style="width:290px"><div style="text-align:right"><div style="font-weight:700;font-size:28px;margin-bottom:16px;opacity:.8">${o.where}</div><div class="cta" style="display:inline-block">${o.cta || 'Book a free tour'}</div></div></div>`;

const LC = 'La Center · (360) 768-7773';
const LV = 'Longview · (360) 605-6396';

// ---------- Feed image ads, 1080 x 1350 ----------
const feed = (o) => base(1080, 1350, C.cream, `
<div class="blob" style="width:440px;height:440px;right:-170px;top:-170px;background:${o.blob || C.gold}"></div>
<div class="blob" style="width:240px;height:240px;left:-120px;top:880px;background:${o.blob2 || C.sky};opacity:.35"></div>
<div class="wrap">
  <div class="tag ${o.tagc || ''}">${o.tag}</div>
  <div style="margin-top:130px">
    ${o.quote ? '<div class="quote">&ldquo;</div>' : ''}
    <div class="big" style="font-size:${o.size || 92}px">${o.head}</div>
    ${o.by ? `<div class="by" style="font-size:34px;margin-top:36px">${o.by}</div>` : ''}
    ${o.sub ? `<div class="sub" style="font-size:40px;margin-top:38px;max-width:880px">${o.sub}</div>` : ''}
  </div>
  ${foot(o)}
</div>`);

const feeds = {
  'feed-01-lacenter-somebody': { tag: 'La Center, WA', where: LC, quote: 1, size: 96,
    head: `I'm not a school for everybody. But I am a school for <span class="hl">somebody.</span>`, by: 'Teresa Tollen, founder and lead educator' },
  'feed-02-longview-might-be-it': { tag: 'Now in Longview', tagc: 'coral', where: LV, blob: C.coral, quote: 1, size: 84,
    head: `If you haven't found the one that works for your child, come talk to us. <span class="hl">We might be it.</span>`, by: 'Teresa Tollen, founder and lead educator' },
  'feed-03-longview-prek': { tag: 'Longview Pre-K · Enrolling now', tagc: 'sky', where: LV, size: 112,
    head: `They don't know they're <span class="hl">learning.</span>`, sub: 'Pre-K built on play and hands-on learning. 9 to 2, five days a week. Tours are always free.' },
  'feed-04-lacenter-own-pace': { tag: 'La Center, WA', where: LC, blob: C.sky, blob2: C.coral, size: 96,
    head: `A second grader at six. Or at nine. <span class="coraltxt">We go at your child's pace.</span>`, sub: 'Small groups, about one adult for every five kids. Family owned since 2015.' },
  'feed-05-longview-tutoring': { tag: 'Longview tutoring · K to 12', tagc: 'coral', where: LV, cta: 'Free consultation', size: 100,
    head: `One student. One teacher. <span class="hl">One full hour.</span>`, sub: 'Private tutoring built around your child alone. Dyslexia and ADHD are our specialty. $50 an hour.' },
  'feed-06-lacenter-wants-to-come': { tag: 'La Center, WA', where: LC, blob: C.coral, size: 84,
    head: `Two months in, a sixth grader was upset she got sick. She didn't want to <span class="hl">miss school.</span>`, sub: 'A school kids actually want to come to.' },
  'feed-07-free-dyslexia-screening': { tag: 'Free · Ages 7 to 17', tagc: 'gold', where: 'La Center and Longview', blob: C.aqua, cta: 'Book a screening', size: 116,
    head: `Free dyslexia <span class="hl">screening.</span>`, sub: 'A 15-minute screening, then a 1-hour consultation. Both always free. No cost, no pressure, just answers.' },
  'feed-08-lacenter-preschool': { tag: 'La Center preschool · Ages 2 to 4', tagc: 'sky', where: LC, size: 96,
    head: `The first classroom your child will ever <span class="hl">love.</span>`, sub: 'Five days a week, 9 to 2. Before and after care from 7 AM to 7 PM. The first visit is always free.' },
};

// ---------- Video thumbnails / title cards, 1080 x 1920 ----------
const thumbs = {
  'thumb-01-longview-meet-teresa': { tag: 'Now in Longview', tagc: 'coral', head: `Meet <span class="hl">Teresa.</span>`, sub: `Haven't found the school that fits your child?` },
  'thumb-02-longview-prek': { tag: 'Longview Pre-K', tagc: 'sky', head: `Learning that feels like <span class="hl">play.</span>`, sub: '9 to 2, five days a week' },
  'thumb-03-lacenter-somebody': { tag: 'La Center, WA', head: `A school for <span class="hl">somebody.</span>`, sub: 'Maybe that somebody is your child.' },
  'thumb-04-lacenter-wants-to-come': { tag: 'La Center, WA', head: `Mad she had to <span class="hl">miss school.</span>`, sub: 'A sixth grader, two months in.' },
};

const thumbSolid = (o) => base(1080, 1920, C.cream, `
<div class="blob" style="width:700px;height:700px;right:-250px;top:-250px;background:${C.gold}"></div>
<div class="blob" style="width:380px;height:380px;left:-190px;top:1180px;background:${C.sky};opacity:.35"></div>
<div class="wrap" style="padding:110px 90px 240px">
  <div class="tag ${o.tagc || ''}" style="font-size:38px">${o.tag}</div>
  <div style="margin-top:auto;margin-bottom:auto">
    <div class="big" style="font-size:150px">${o.head}</div>
    <div class="sub" style="font-size:56px;margin-top:50px">${o.sub}</div>
  </div>
  <img class="logo" src="${LOGO}" style="width:420px">
</div>`);

// Transparent overlay to sit on top of a video frame. Text stays inside the Reels/Stories safe zone.
const thumbOverlay = (o) => base(1080, 1920, 'transparent', `
<div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(11,29,48,.8) 0%, rgba(11,29,48,0) 30%, rgba(11,29,48,0) 52%, rgba(11,29,48,.92) 82%)"></div>
<div class="wrap" style="padding:270px 90px 400px;color:#fff">
  <div class="tag ${o.tagc || 'coral'}" style="font-size:38px">${o.tag}</div>
  <div style="margin-top:auto">
    <div class="big" style="font-size:128px;color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.35)">${o.head.replace('class="hl"', `style="color:${C.gold}"`)}</div>
    <div class="sub" style="font-size:50px;margin-top:34px;color:#fff">${o.sub}</div>
  </div>
</div>`);

// ---------- End cards, 1080 x 1920 ----------
const endCard = (o) => base(1080, 1920, C.navy, `
<div class="blob" style="width:760px;height:760px;right:-300px;top:-320px;background:${C.coral}"></div>
<div class="blob" style="width:440px;height:440px;left:-190px;bottom:-140px;background:${C.gold}"></div>
<div class="wrap" style="padding:300px 90px 420px;color:#fff;justify-content:center">
  <img class="logo" src="${LOGO}" style="width:520px;filter:brightness(0) invert(1)">
  <div class="big" style="font-size:150px;color:#fff;margin-top:70px">Come meet us.</div>
  <div class="sub" style="font-size:52px;margin-top:40px;color:#fff">${o.line}</div>
  <div class="cta" style="align-self:flex-start;margin-top:70px;font-size:58px;background:${C.gold}">Book a free tour</div>
  <div style="font-weight:700;font-size:44px;margin-top:60px;line-height:1.4">${o.addr}<br>${o.phone}</div>
</div>`);

(async () => {
  const b = await chromium.launch();
  const shot = async (name, html, w, h, transparent = false) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.setContent(html, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(out, name + '.png'), omitBackground: transparent });
    await p.close();
  };
  for (const [k, v] of Object.entries(feeds)) await shot(k, feed(v), 1080, 1350);
  for (const [k, v] of Object.entries(thumbs)) {
    await shot(k, thumbSolid(v), 1080, 1920);
    await shot(k + '-overlay', thumbOverlay(v), 1080, 1920, true);
  }
  await shot('endcard-longview', endCard({ line: 'Pre-K and one-on-one tutoring. Tours are always free.', addr: '1554 Broadway, Longview', phone: '(360) 605-6396' }), 1080, 1920);
  await shot('endcard-lacenter', endCard({ line: 'Preschool through high school. Tours are always free.', addr: '419 E Cedar Ave, Suite B-206, La Center', phone: '(360) 768-7773' }), 1080, 1920);
  await b.close();
})();
