const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2];

const C = { cream: '#FFF6E9', navy: '#16324F', coral: '#EF6A4C', sun: '#FFC53D', teal: '#1F8A8A', white: '#FFFFFF' };

const base = (w, h, bg, body, extra = '') => `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${w}px;height:${h}px;background:${bg};font-family:'Inter Display','Inter',sans-serif;color:${C.navy};overflow:hidden}
.wrap{position:relative;width:${w}px;height:${h}px;padding:${Math.round(w * 0.085)}px;display:flex;flex-direction:column}
.tag{align-self:flex-start;background:${C.navy};color:${C.white};font-weight:800;font-size:${Math.round(w * 0.031)}px;letter-spacing:.09em;text-transform:uppercase;padding:.6em 1.1em;border-radius:999px}
.tag.coral{background:${C.coral}} .tag.teal{background:${C.teal}}
.big{font-weight:900;line-height:1.04;letter-spacing:-.025em}
.hl{background:linear-gradient(transparent 62%, ${C.sun} 62%);padding:0 .08em}
.coraltxt{color:${C.coral}}
.sub{font-weight:600;line-height:1.3;opacity:.92}
.by{font-weight:700;opacity:.75}
.foot{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:24px}
.brand{font-weight:900;font-size:${Math.round(w * 0.04)}px;line-height:1.1;letter-spacing:-.01em}
.brand small{display:block;font-weight:700;font-size:.62em;letter-spacing:.08em;text-transform:uppercase;opacity:.7;margin-top:.35em}
.cta{background:${C.coral};color:${C.white};font-weight:900;font-size:${Math.round(w * 0.037)}px;padding:.75em 1.25em;border-radius:999px;white-space:nowrap}
.blob{position:absolute;border-radius:50%}
.quote{font-weight:900;color:${C.coral};font-size:${Math.round(w * 0.2)}px;line-height:.6;height:.5em}
${extra}
</style></head><body>${body}</body></html>`;

const foot = (campus, cta = 'Book a free tour') => `<div class="foot"><div class="brand">Teresa's Little School<small>${campus}</small></div><div class="cta">${cta}</div></div>`;

// ---------- Feed image ads, 1080 x 1350 ----------
const feed = (o) => base(1080, 1350, o.bg || C.cream, `
<div class="blob" style="width:440px;height:440px;right:-170px;top:-170px;background:${o.blob || C.sun};opacity:.9"></div>
<div class="blob" style="width:260px;height:260px;left:-110px;bottom:210px;background:${o.blob2 || C.teal};opacity:.16"></div>
<div class="wrap">
  <div class="tag ${o.tagc || ''}">${o.tag}</div>
  <div style="margin-top:${o.quote ? 150 : 150}px">
    ${o.quote ? '<div class="quote">&ldquo;</div>' : ''}
    <div class="big" style="font-size:${o.size || 92}px">${o.head}</div>
    ${o.by ? `<div class="by" style="font-size:36px;margin-top:38px">${o.by}</div>` : ''}
    ${o.sub ? `<div class="sub" style="font-size:42px;margin-top:40px;max-width:860px">${o.sub}</div>` : ''}
  </div>
  ${foot(o.campus, o.cta)}
</div>`);

const feeds = {
  'feed-01-lacenter-somebody': { tag: 'La Center, WA', campus: 'Preschool through high school', quote: 1, size: 96,
    head: `I'm not a school for everybody. But I am a school for <span class="hl">somebody.</span>`, by: 'Teresa, founder and teacher' },
  'feed-02-longview-might-be-it': { tag: 'Longview, WA', tagc: 'coral', campus: 'Longview, WA', blob: C.coral, quote: 1, size: 84,
    head: `If you haven't found the one that works for your child, come talk to us. <span class="hl">We might be it.</span>`, by: 'Teresa, founder and teacher' },
  'feed-03-longview-prek': { tag: 'Longview Pre-K', tagc: 'teal', campus: 'Longview, WA', size: 112,
    head: `They don't know they're <span class="hl">learning.</span>`, sub: 'Preschool and Pre-K built on play and hands-on activities. 9 to 2, five days a week.' },
  'feed-04-lacenter-own-pace': { tag: 'La Center, WA', campus: 'Preschool through high school', blob: C.teal, size: 98,
    head: `A second grader at six. Or at nine. <span class="coraltxt">We go at your child's pace.</span>`, sub: 'Small groups, about one adult for every five kids.' },
  'feed-05-longview-tutoring': { tag: 'Longview tutoring', tagc: 'coral', campus: 'Longview, WA', cta: 'Learn more', size: 104,
    head: `One-on-one. <span class="hl">Same tutor</span> every time.`, sub: 'After-school homework support in any grade and subject. We specialize in dyslexia support.' },
  'feed-06-lacenter-wants-to-come': { tag: 'La Center, WA', campus: 'Preschool through high school', blob: C.coral, size: 88,
    head: `Two months in, a sixth grader was upset she got sick. She didn't want to <span class="hl">miss school.</span>`, sub: 'A school kids actually want to come to.' },
};

// ---------- Video thumbnails / title cards, 1080 x 1920 ----------
const thumbs = {
  'thumb-01-longview-meet-teresa': { tag: 'Longview, WA', tagc: 'coral', head: `Meet <span class="hl">Teresa.</span>`, sub: `Haven't found the school that fits your child?` },
  'thumb-02-longview-prek': { tag: 'Longview Pre-K', tagc: 'teal', head: `Learning that feels like <span class="hl">play.</span>`, sub: '9 to 2, five days a week' },
  'thumb-03-lacenter-somebody': { tag: 'La Center, WA', head: `A school for <span class="hl">somebody.</span>`, sub: 'Maybe that somebody is your child.' },
  'thumb-04-lacenter-wants-to-come': { tag: 'La Center, WA', head: `Mad she had to <span class="hl">miss school.</span>`, sub: 'A sixth grader, two months in.' },
};

// solid version: full title card
const thumbSolid = (o) => base(1080, 1920, C.cream, `
<div class="blob" style="width:760px;height:760px;right:-260px;top:-240px;background:${C.sun}"></div>
<div class="blob" style="width:420px;height:420px;left:-170px;bottom:330px;background:${C.teal};opacity:.16"></div>
<div class="wrap" style="padding:110px 90px 250px">
  <div class="tag ${o.tagc || ''}" style="font-size:38px">${o.tag}</div>
  <div style="margin-top:auto;margin-bottom:auto">
    <div class="big" style="font-size:150px">${o.head}</div>
    <div class="sub" style="font-size:56px;margin-top:50px">${o.sub}</div>
  </div>
  <div class="brand" style="font-size:52px">Teresa's Little School</div>
</div>`);

// overlay version: transparent, sits on top of a video frame. Text kept inside the Reels/Stories safe zone.
const thumbOverlay = (o) => base(1080, 1920, 'transparent', `
<div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(22,50,79,.78) 0%, rgba(22,50,79,0) 30%, rgba(22,50,79,0) 52%, rgba(22,50,79,.9) 82%)"></div>
<div class="wrap" style="padding:270px 90px 400px;color:#fff">
  <div class="tag ${o.tagc || 'coral'}" style="font-size:38px">${o.tag}</div>
  <div style="margin-top:auto">
    <div class="big" style="font-size:128px;color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.35)">${o.head.replace('class="hl"', 'style="color:#FFC53D"')}</div>
    <div class="sub" style="font-size:50px;margin-top:34px;color:#fff">${o.sub}</div>
  </div>
</div>`);

// ---------- End cards, 1080 x 1920 ----------
const endCard = (campus, line) => base(1080, 1920, C.navy, `
<div class="blob" style="width:820px;height:820px;right:-300px;top:-300px;background:${C.coral};opacity:.95"></div>
<div class="blob" style="width:460px;height:460px;left:-190px;bottom:-120px;background:${C.sun}"></div>
<div class="wrap" style="padding:270px 90px 420px;color:#fff;justify-content:center">
  <div class="brand" style="font-size:64px;color:#fff">Teresa's Little School<small style="font-size:36px;opacity:.85">${campus}</small></div>
  <div class="big" style="font-size:150px;color:#fff;margin-top:80px">Come meet us.</div>
  <div class="sub" style="font-size:54px;margin-top:44px;color:#fff">${line}</div>
  <div class="cta" style="align-self:flex-start;margin-top:90px;font-size:58px;background:${C.sun};color:${C.navy}">Book a free tour</div>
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
  await shot('endcard-longview', endCard('Longview, WA', 'Pre-K and one-on-one tutoring. Ask us anything.'), 1080, 1920);
  await shot('endcard-lacenter', endCard('La Center, WA', 'Preschool through high school. Ask us anything.'), 1080, 1920);
  await b.close();
})();
