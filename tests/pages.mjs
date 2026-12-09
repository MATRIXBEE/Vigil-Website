import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const routes = ['agenda', 'speakers', 'about', 'partners'];
const pages = Object.fromEntries(routes.map(route => [route, read(`${route}/index.html`)]));
const free = 'https://summit.wearevigil.global/p/register';
const vip = 'https://summit.wearevigil.global/invitation?code=GC647E';
const vipPlus = 'https://summit.wearevigil.global/invitation?code=683CEE';
const corporate = 'https://summit.wearevigil.global/invitation?code=C7GA72';
const vipPage = read('vip/index.html');
let count = 0;
function check(name, fn) { fn(); console.log(`PASS ${name}`); count++; }

check('four static routes have main landmarks, a skip link and distinct page titles', () => {
  for (const [route, html] of Object.entries(pages)) {
    assert.match(html, /<main id="main">/);
    assert.match(html, /href="#main">Skip to content/);
    assert.match(html, new RegExp(`<title>${route[0].toUpperCase() + route.slice(1)} · VIGIL Summit 2027</title>`));
    assert.match(html, new RegExp(`<body data-page="${route}">`));
    assert.equal((html.match(/aria-current="page"/g) || []).length, 2);
  }
});
check('new page navigation and cross-links target real local routes', () => {
  for (const html of Object.values(pages)) {
    for (const route of routes) assert.ok(html.includes(`href="/${route}/"`), route);
    assert.doesNotMatch(html, /data-proto=/);
  }
  const home = read('index.html');
  for (const route of routes) assert.ok(home.includes(`href="/${route}/"`), route);
  assert.match(home, /href="\/about\/#host"/);
});
check('every local image, stylesheet, script and SVG favicon exists', () => {
  for (const [route, html] of Object.entries(pages)) {
    for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g)) {
      assert.ok(fs.existsSync(path.join(root, match[1].slice(1))), `${route}: ${match[1]}`);
    }
  }
});
check('every Get your VIP pass action uses the invitation while VIP menus use the sales route', () => {
  for (const [route, html] of Object.entries(pages)) {
    assert.ok(html.includes(free), route);
    for (const match of html.matchAll(/href="(https:\/\/summit\.wearevigil\.global\/[^\"]+)"/g)) {
      assert.ok([free, vip].includes(match[1]), `${route}: ${match[1]}`);
    }
  }
  const home = read('index.html');
  for (const html of [home, ...Object.values(pages), read('assets/registration-thank-you.js')])
    for (const match of html.matchAll(/<a\b[^>]*>Get your VIP pass<\/a>/g)) assert.ok(match[0].includes(`href="${vip}"`));
  assert.match(read('assets/agenda-page.js'), /day\.vip \? 'https:\/\/summit\.wearevigil\.global\/invitation\?code=GC647E'/);
  assert.doesNotMatch(home + pages.agenda + read('assets/registration-thank-you.js'), /href="\/vip\/">Get your VIP pass/);
});
check('VIP sales route has its own direct checkout actions and working local assets', () => {
  assert.match(vipPage, /<body data-page="vip">/);
  assert.match(vipPage, /<main id="main">/);
  assert.match(vipPage, /href="#main">Skip to content/);
  assert.match(vipPage, /href="\/">Home<\/a>/);
  assert.equal((vipPage.match(/>Get your VIP pass<\/a>/g) || []).length, 4);
  for (const match of vipPage.matchAll(/<a\b[^>]*>Get your VIP pass<\/a>/g)) assert.ok(match[0].includes(`href="${vip}"`));
  assert.ok(vipPage.includes(`href="${vipPlus}">Get VIP+</a>`));
  assert.ok(vipPage.includes(`href="${corporate}">Join with your team</a>`));
  assert.match(vipPage, /href="mailto:ike@wearevigil\.global\?subject=Corporate%20Pass%20Invoice%20Request%20%E2%80%93%20VIGIL%20Summit%202027"/);
  assert.match(vipPage, /href="#vip-incl">See what's included/);
  assert.match(vipPage, /id="vipCountdown"/);
  assert.match(vipPage, /id="timezone"/);
  assert.equal((vipPage.match(/class="vip-portrait"/g) || []).length, 5);
  assert.deepEqual([...vipPage.matchAll(/class="vip-portrait"><img src="([^"]+)"/g)].map(match => match[1]), [
    '/assets/speakers/bulat-almukhametov-portrait.webp',
    '/assets/speakers/claudia-soares-portrait.webp',
    '/assets/speakers/zoe-borde-portrait.webp',
    '/assets/speakers/supriya-naidu-portrait.webp',
    '/assets/speakers/ike-aigbogun-portrait.webp'
  ]);
  assert.match(vipPage, /id="vipFacesPause"[^>]*aria-label="Pause speaker rotation"/);
  assert.match(read('assets/vip-page.js'), /setInterval\(\(\) =>/);
  for (const unit of ['vipDays', 'vipHours', 'vipMins', 'vipSecs']) assert.ok(vipPage.includes(`id="${unit}" data-value=""`));
  assert.match(read('assets/vip-page.js'), /Date\.UTC\(2027, 2, 1, 14, 0, 0\)/);
  assert.match(read('assets/vip-page.js'), /prefers-reduced-motion: reduce/);
  const portraitRule = read('assets/vip.css').match(/\.vip-portrait img\s*\{([^}]*)\}/)?.[1];
  assert.ok(portraitRule);
  assert.match(portraitRule, /aspect-ratio: 4 \/ 5/);
  assert.doesNotMatch(portraitRule, /clip-path/);
  assert.equal((vipPage.match(/class="disclosure"/g) || []).length, 4);
  assert.doesNotMatch(vipPage, /class="(?:devnote|sec-tag|ph)"|\[[^\]]+\]|href="#(?:privacy|terms|conduct)"/);
  for (const match of vipPage.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g))
    assert.ok(fs.existsSync(path.join(root, match[1].slice(1))), match[1]);
});
check('shared VIP Early Bird rule handles both sides of midnight GMT cutoff', () => {
  const script = read('assets/vip-pricing.js');
  const context = { Date: { UTC: Date.UTC, now: () => Date.UTC(2026, 11, 9) },
    document: { querySelectorAll: () => [], querySelector: () => null }, window: {} };
  vm.runInNewContext(script, context);
  const before = context.window.VigilVipPricing.resolve(Date.UTC(2027, 0, 31, 23, 59, 59));
  const after = context.window.VigilVipPricing.resolve(Date.UTC(2027, 1, 1, 0, 0, 0));
  assert.equal(before.price, 147);
  assert.equal(before.earlyBird, true);
  assert.equal(after.price, null);
  assert.equal(after.earlyBird, false);
  assert.match(after.label, /to be confirmed/);
  assert.match(read('index.html'), /Starts at \$147/);
  assert.match(vipPage, /Early Bird pricing ends 31 January 2027/);
  assert.doesNotMatch(read('index.html') + vipPage, /\$197|\$2,197/);
});
check('new speaker profiles use confirmed assignments and no private contact fields', () => {
  const expected = [
    ['ayomide-ojo', 'Ayomide Ojo', 'Day 1', 'Interview with a Director'],
    ['jonathan-wensley', 'Jonathan Wensley', 'Day 4', 'Day 4 panel'],
    ['cori-carroll', 'Cori Carroll, CRSP', 'Day 1', 'HSE practitioner to tech'],
    ['michael-kraemer', 'Michael Kraemer', 'Day 4', 'Tools &amp; Systems']
  ];
  for (const [slug, name, day, session] of expected) {
    const html = read(`speakers/${slug}/index.html`);
    assert.ok(html.includes(`<h1 id="profileTitle">${name}</h1>`));
    assert.ok(html.includes(day));
    assert.ok(html.includes(session));
    assert.doesNotMatch(html, /Email address|WhatsApp Number|Upload your headshot/);
  }
  assert.match(read('speakers/michael-kraemer/index.html'), /Portrait pending/);
});
check('speaker directory has combined day and pillar filters and named profile links', () => {
  assert.match(pages.speakers, /id="speakerDay"/);
  assert.match(pages.speakers, /id="speakerPillar"/);
  assert.deepEqual([...pages.speakers.matchAll(/<option value="(vision|tools|data|ai|roadmap)">/g)].map(match => match[1]),
    ['vision', 'tools', 'data', 'ai', 'roadmap']);
  assert.match(pages.speakers, /id="speakerEmpty"/);
  assert.match(pages.speakers, /class="section band host-feature"/);
  assert.match(pages.speakers, /id="speakerTbaGrid"/);
  assert.match(pages.speakers, /href="\/assets\/speakers\.css"/);
  assert.match(pages.speakers, /<main id="main">\s*<section class="section band host-feature"/);
  assert.match(pages.speakers, /<h1 id="hostTitle">Ike/);
  assert.doesNotMatch(pages.speakers, /<section class="hero"|speakerTeaser|hero-teaser|speakers-hero\.js/);
  const script = read('assets/speakers-page.js');
  assert.deepEqual([...script.matchAll(/\{ name:'([^']+)', file:/g)].map(match => match[1]),
    ['Ike Aigbogun', 'Bulat Almukhametov', 'Sarah Power', 'Funmi Adegbola', 'Isaac Ochulor',
      'Jaina Ko', 'Claudia Soares', 'Subhrajeet Patra', 'Supriya Naidu', 'Zoe Borde', 'Ayomide Ojo', 'Jonathan Wensley', 'Cori Carroll, CRSP']);
  assert.match(script, /const namedSpeakers = speakers\.filter\(speaker => speaker\.profile \|\| speaker\.file\)/);
  assert.match(script, /const unannouncedSpeakers = speakers\.filter\(speaker => !speaker\.profile && !speaker\.file\)/);
  assert.match(script, /grid\.innerHTML = namedSpeakers\.map\(renderCard\)/);
  assert.match(script, /tbaGrid\.innerHTML = unannouncedSpeakers\.map\(renderCard\)/);
  assert.match(script, /named speaker/);
  assert.match(script, /speaker\.sessions\.some\(session =>/);
  assert.match(script, /session\.day === Number\(day\.value\)/);
  assert.match(script, /session\.track === pillar\.value/);
  assert.match(script, /pillar\.value === 'vision' && session\.day === 1/);
  assert.match(script, /pillar\.value === 'roadmap' && session\.day === 5/);
  assert.match(script, /href="\/speakers\/\$\{profile\}\/"/);
  assert.ok(fs.existsSync(path.join(root, 'speakers/ike-aigbogun/index.html')));
  for (const slug of ['ayomide-ojo', 'jonathan-wensley', 'cori-carroll', 'michael-kraemer']) assert.ok(fs.existsSync(path.join(root, `speakers/${slug}/index.html`)));
  const css = read('assets/speakers.css');
  assert.match(css, /clip-path: none/);
  assert.match(css, /body\[data-page="speakers"\]/);
  assert.match(css, /grid-template-columns: 240px minmax\(0, 1fr\)/);
  assert.match(css, /width: 180px;\s*height: 225px/);
});
check('agenda has five days, three track selectors and five parallel rooms', () => {
  const script = read('assets/agenda-page.js');
  for (const name of ['Vision', 'Diagnose', 'Challenge', 'Evidence in Practice', 'Blueprint Day']) assert.ok(script.includes(`name:'${name}'`));
  assert.match(script, /dayNumber >= 2 && dayNumber <= 4/);
  assert.equal((script.match(/type:'Roadmap Lab'/g) || []).length, 3);
  assert.equal((script.match(/type:'Masterclass'/g) || []).length, 2);
  assert.match(script, /VIP only\. All five rooms run at the same time/);
  assert.doesNotMatch(script, /co-facilitator/);
});
check('partners preserve exact categories, logos, 2026 respondent source and official enquiry', () => {
  const html = pages.partners;
  for (const name of ['Media Partner', 'Sponsor Hall', 'On-stage Spotlight', 'Headline Partnership', 'FloCrunch', 'nuTheory', 'CTS Globe']) assert.ok(html.includes(name), name);
  assert.equal((html.match(/<div class="plate" role="listitem"><img src="\/assets\/sponsors\//g) || []).length, 17);
  assert.match(html, /haop-light\.webp/);
  assert.match(html, /Source: VIGIL Checkpoint 2026/);
  assert.match(html, /not confirmed 2027 Summit attendees/);
  assert.match(html, /mailto:ike@wearevigil\.global\?subject=Partnering%20with%20VIGIL/);
  assert.doesNotMatch(html, /<form|download sponsor deck/i);
});
check('about host anchor, approved experience logos and independence copy are present', () => {
  const html = pages.about;
  assert.match(html, /id="host"/);
  for (const logo of ['morrisons', 'cority', 'unilever']) assert.ok(html.includes(`/assets/experience/${logo}.webp`));
  assert.match(html, /Evidence first\./);
  assert.match(html, /research, findings, speaker selection and editorial content remain independent/);
});
check('Ike corrections, partner positioning and cycle order use the confirmed copy', () => {
  const home = read('index.html');
  const about = pages.about;
  const partners = pages.partners;
  assert.match(about, /Join the conversation on <span class="su">1 March<\/span>/);
  assert.match(home, /Meet the forward-thinking organisations committed to advancing digital HSE and investing in the digital capability of their people, by bringing their teams to VIGIL 2027\./);
  for (const html of [home, partners]) {
    assert.match(html, /Help advance the future of/);
    assert.match(html, /VIGIL is built on evidence, independent thinking and meaningful industry dialogue/);
    assert.match(html, /research, findings, speaker selection and editorial content remain independent/);
  }
  const cycle = ['VIGIL Checkpoint', 'VIGIL Summit</h3>', 'VIGIL Labs &amp; Sprint', 'State of Digital HSE Report'];
  const positions = cycle.map(text => about.indexOf(text));
  assert.ok(positions.every((position, index) => position >= 0 && (!index || position > positions[index - 1])));
  for (const paragraph of ['With over 17 years of experience in health and safety',
    'Having worked across both the practitioner and technology sides of HSE',
    'She is a strong advocate for a digitally capable HSE workforce',
    'She founded VIGIL to bring evidence, industry expertise and practical learning together']) assert.ok(about.includes(paragraph));
});
check('Home is first in desktop and mobile menus on every public route', () => {
  for (const html of [read('index.html'), ...Object.values(pages), read('faq/index.html'), read('speakers/ike-aigbogun/index.html')]) {
    assert.match(html, /<ul class="menu">\s*<li><a href="\/">Home<\/a><\/li>/);
    assert.match(html, /<nav class="mobile-menu"[^>]*>\s*<a[^>]*href="\/"[^>]*>Home/);
    assert.match(html, /<li><a href="\/vip\/">VIP<\/a><\/li>\s*<\/ul>\s*<\/nav>/);
    assert.match(html, /<a[^>]*href="\/vip\/"[^>]*>VIP(?: <span class="tri"><\/span>)?<\/a>\s*<a class="btn btn-primary"/);
  }
});
check('Ike profile has real assets, canonical sharing metadata and approved biography', () => {
  const html = read('speakers/ike-aigbogun/index.html');
  const card = fs.readFileSync(path.join(root, 'assets/speaker-cards/ike-aigbogun.png'));
  const preview = fs.readFileSync(path.join(root, 'assets/speaker-cards/ike-aigbogun-og.png'));
  assert.equal(card.toString('ascii', 1, 4), 'PNG');
  assert.equal(card.readUInt32BE(16), 1080);
  assert.equal(card.readUInt32BE(20), 1350);
  assert.equal(preview.toString('ascii', 1, 4), 'PNG');
  assert.equal(preview.readUInt32BE(16), 1200);
  assert.equal(preview.readUInt32BE(20), 630);
  assert.match(html, /rel="canonical" href="https:\/\/vigil-website-beige\.vercel\.app\/speakers\/ike-aigbogun\/"/);
  assert.match(html, /property="og:image" content="https:\/\/vigil-website-beige\.vercel\.app\/assets\/speaker-cards\/ike-aigbogun-og\.png"/);
  assert.match(html, /data-copy-profile="https:\/\/vigil-website-beige\.vercel\.app\/speakers\/ike-aigbogun\/"/);
  assert.match(html, /<button class="btn btn-primary" type="button" disabled[^>]*>Connect on Community<\/button>/);
  assert.doesNotMatch(html, /Download card|download="Ike-Aigbogun-VIGIL-Summit-2027\.png"/);
  assert.match(html, /Digital Skills: Design, Build, Automate, Analyse/);
  assert.match(html, /data-calendar-google/);
  assert.match(html, /data-calendar-ics/);
  for (const paragraph of ['With over 17 years of experience in health and safety',
    'Having worked across both the practitioner and technology sides of HSE',
    'She is a strong advocate for a digitally capable HSE workforce',
    'She founded VIGIL to bring evidence, industry expertise and practical learning together']) assert.ok(html.includes(paragraph));
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g)) assert.ok(fs.existsSync(path.join(root, match[1].slice(1))), match[1]);
});
check('standalone FAQ groups preserve approved facts and working routes', () => {
  const html = read('faq/index.html');
  for (const label of ['Attending the Summit', 'Passes and teams', 'Platform and participation']) assert.ok(html.includes(label));
  assert.match(html, /48-hour access to session recordings/);
  assert.match(html, /Data &amp; Evidence, Digital Tools &amp; Systems, and AI &amp; Automation/);
  assert.match(html, /href="https:\/\/summit\.wearevigil\.global\/p\/register"/);
  assert.match(html, /href="\/partners\/"/);
});
check('thank-you component remains detached from public pages and URL triggers', () => {
  const js = read('assets/registration-thank-you.js');
  for (const html of [read('index.html'), ...Object.values(pages)]) assert.doesNotMatch(html, /registration-thank-you\.js|tests\/fixtures\/thank-you/);
  assert.doesNotMatch(js, /location\.search|URLSearchParams|document\.referrer/);
  assert.match(js, /options\.verified !== true/);
  assert.match(js, /querySelector\('#vigilBadge'\)\.toDataURL\('image\/png'\)/);
});

console.log(`\n${count} new-page source checks passed.`);
