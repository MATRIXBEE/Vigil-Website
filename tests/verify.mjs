import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

// Dependency-free regression checks. These execute the existing source functions;
// browser interaction and visual results are recorded separately in VALIDATION.md.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const official = 'https://summit.wearevigil.global/p/register';
const paid = {
  vip: 'https://summit.wearevigil.global/invitation?code=GC647E',
  vipplus: 'https://summit.wearevigil.global/invitation?code=683CEE',
  corporate: 'https://summit.wearevigil.global/invitation?code=C7GA72'
};
const destinations = { free: official, heartbeat: official, ...paid };
let checks = 0;
function check(name, fn) { fn(); checks++; console.log(`PASS ${name}`); }
function slice(from, to) {
  const a = html.indexOf(from), b = html.indexOf(to, a);
  assert.ok(a >= 0 && b > a, `Source boundaries: ${from}`);
  return html.slice(a, b);
}

check('application JavaScript compiles', () => new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]));
check('Event metadata parses and each offer uses its correct destination', () => {
  const event = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(event.startDate, '2027-03-01T14:00:00Z');
  assert.equal(event.endDate, '2027-03-05T17:00:00Z');
  assert.deepEqual(event.offers.map(o => o.url), [official, paid.vip, paid.vipplus, paid.corporate]);
});
check('free, VIP sales page and other paid pass anchors use their exact destinations', () => {
  const tags = [...html.matchAll(/<a\b[^>]*data-register="([^"]+)"[^>]*>/g)];
  assert.equal(tags.length, 13); // Homepage now has Free and VIP pricing cards only.
  const kinds = new Set();
  tags.forEach(([tag, kind]) => {
    assert.ok(Object.hasOwn(destinations, kind), kind);
    assert.equal(tag.match(/href="([^"]+)"/)[1], destinations[kind]);
    kinds.add(kind);
  });
  assert.deepEqual([...kinds].sort(), ['free', 'heartbeat', 'vip']);
  assert.doesNotMatch(html, /<button\b[^>]*data-register/);
  assert.doesNotMatch(html, /wearevigil\.global\/register\?pass=/);
});
check('Corporate upgrade on VIP page retains invitation and invoice email', () => {
  const page = fs.readFileSync(path.join(root, 'vip/index.html'), 'utf8');
  const card = page.slice(page.indexOf('<p class="label">Corporate</p>'), page.indexOf('</article>', page.indexOf('<p class="label">Corporate</p>')));
  assert.ok(card);
  assert.match(card, /href="https:\/\/summit\.wearevigil\.global\/invitation\?code=C7GA72">Join with your team<\/a>/);
  assert.match(card, /href="mailto:ike@wearevigil\.global\?subject=Corporate%20Pass%20Invoice%20Request%20%E2%80%93%20VIGIL%20Summit%202027">Request an invoice<\/a>/);
});
check('no public review controls or bracketed placeholders remain', () => {
  assert.doesNotMatch(html, /class="(?:flag|ph|preview-tag|review-toggle)"/);
  assert.doesNotMatch(html, /\[XX\]|\[Role, Organisation\]|\[Credentials|Illustrative preview|Prototype:/);
});
check('local static images, favicon and sharing artwork exist', () => {
  const paths = [...html.matchAll(/(?:src|href|content)="(assets\/[^"']+)"/g)].map(m => m[1]);
  paths.forEach(p => assert.ok(fs.existsSync(path.join(root, p)), p));
});
check('every listed speaker has a colour 4:5 portrait file', () => {
  const files = [...slice('  var SPEAKERS = ', '  var rail =').matchAll(/f: '([^']+)'/g)].map(m => m[1]);
  assert.equal(files.length, 13);
  files.forEach(f => assert.ok(fs.existsSync(path.join(root, 'assets/speakers', f + '-portrait.webp')), f));
});
check('homepage hero uses the teaser with both formats and a poster', () => {
  assert.match(html, /<video id="heroTeaser" muted loop playsinline[^>]*poster="\/assets\/hero-teaser-poster\.jpg"/);
  assert.match(html, /<source src="\/assets\/hero-teaser\.webm" type="video\/webm"><source src="\/assets\/hero-teaser\.mp4" type="video\/mp4">/);
  assert.match(html, /id="heroTeaserToggle"[^>]*aria-controls="heroTeaser"/);
  assert.doesNotMatch(html, /heroVisual|hero-visual|src="assets\/images\/vigil-hero-team\.png"/);
  for (const file of ['hero-teaser.webm', 'hero-teaser.mp4', 'hero-teaser-poster.jpg', 'home-hero-video.js'])
    assert.ok(fs.existsSync(path.join(root, 'assets', file)), file);
});
check('static IDs are unique', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]).filter(id => !id.includes("'"));
  assert.equal(new Set(ids).size, ids.length);
});
check('corporate attendee space is intentionally empty and separate from sponsors', () => {
  const company = slice('<div class="partners-row reveal" hidden>', '</section>');
  assert.match(company, /In Good Company/);
  assert.doesNotMatch(company, /<img|marquee/);
  assert.match(html, /\[hidden\]\{display:none!important\}/);
  assert.match(html, /<div class="category-sponsors reveal d1"/);
  assert.match(html, /<div class="pt-logos">/);
});
check('reduced-motion flap override exists', () => {
  assert.match(html, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(html, /\.flap\.go \.f1,\.flap\.go \.f2\{animation:none;visibility:hidden\}/);
});

const START = Date.UTC(2027, 2, 1, 14), DAY = 864e5, SESSION = 108e5;
const tz = vm.createContext({ Intl, Date, START, DAY, SESSION });
vm.runInContext(slice('  var TZNAME =', '  function renderTz()'), tz);
for (const [zone, expected] of [
  ['Europe/London', '2:00–5:00pm GMT'], ['America/New_York', '9:00am–12:00pm EST'],
  ['Asia/Dubai', '6:00–9:00pm Gulf (GST)'], ['Asia/Kolkata', '7:30–10:30pm IST'],
  ['Asia/Riyadh', '5:00–8:00pm KSA'], ['Asia/Qatar', '5:00–8:00pm Qatar'],
  ['Asia/Singapore', '10:00pm–1:00am (ends Tue) SGT'], ['Australia/Sydney', '1:00–4:00am AEDT'],
]) check(`timezone ${zone}`, () => assert.equal(tz.slot(0, zone).time, expected));
check('Sydney session starts on next local date', () => assert.equal(tz.slot(0, 'Australia/Sydney').date, 'Tue 2 March'));

let now = START - 1e3;
const count = vm.createContext({ START, DAY, SESSION, LAST_END: START + 4 * DAY + SESSION,
  Date: { now: () => now }, cd: { d: {}, h: {}, m: {}, s: {} }, live: {}, cdSr: {}, lastSr: '', countdownTimer: null,
  setUnit: (el, str) => { el.value = str; }, clearInterval() {} });
vm.runInContext(slice('  function pad(n)', '  /* One flap'), count);
vm.runInContext(slice('  function tick()', '  var countdownTimer ='), count);
check('countdown immediately before opening is 000:00:00:01', () => {
  count.tick(); assert.equal(Object.values(count.cd).map(e => e.value).join(':'), '000:00:00:01');
});
check('days remain three digits below 100', () => {
  now = START - 9 * DAY; count.tick(); assert.equal(count.cd.d.value, '009');
});
for (const [offset, message] of [[0, 'Live now: Day 1'], [SESSION, 'The Summit is under way: Day 1 done'], [DAY, 'Live now: Day 2'], [4 * DAY + SESSION, 'VIGIL Summit 2027 has ended. Thank you for taking part.']]) {
  check(`countdown boundary ${offset}ms`, () => {
    now = START + offset; count.tick();
    assert.equal(Object.values(count.cd).map(e => e.value).join(':'), '000:00:00:00');
    assert.equal(count.live.textContent, message);
  });
}

let landing;
const flipContext = vm.createContext({ reduced: false, clearTimeout() {}, setTimeout(fn) { landing = fn; return 1; } });
vm.runInContext(slice('  function flip(f, nv)', '  /* Only digits'), flipContext);
const spans = Array.from({ length: 4 }, () => ({ textContent: '8' }));
const flap = { value: '8', querySelectorAll: () => spans, getAttribute() { return this.value; },
  setAttribute(k, v) { this.value = v; }, classList: { add() {}, remove() {} }, offsetWidth: 0 };
check('mechanical flip preserves old bottom while new top is displayed', () => {
  flipContext.flip(flap, '9'); assert.deepEqual(spans.map(s => s.textContent), ['9', '8', '8', '9']);
  landing(); assert.equal(spans[1].textContent, '9');
});
check('reduced-motion digit update has no staged flip', () => {
  flipContext.reduced = true; flipContext.flip(flap, '0'); assert.ok(spans.every(s => s.textContent === '0'));
});

let calendarBlob;
const calendar = vm.createContext({ Date, Blob, TextEncoder, encodeURIComponent, setTimeout() {}, showToast() {},
  URL: { createObjectURL(blob) { calendarBlob = blob; return 'blob:test'; }, revokeObjectURL() {} },
  document: { body: { appendChild() {} }, createElement: () => ({ click() {}, remove() {} }) } });
vm.runInContext(slice('  var TITLE =', "  $('#atcIcs').addEventListener").replace("  $('#atcGoogle').href = gUrl;", ''), calendar);
calendar.downloadIcs();
const ics = await calendarBlob.text(), lines = ics.split('\r\n');
check('ICS has CRLF termination and no physical line over 75 UTF-8 octets', () => {
  assert.ok(ics.endsWith('\r\n')); assert.ok(lines.every(line => Buffer.byteLength(line) <= 75));
});
check('ICS schedules all five daily 14:00–17:00 UTC sessions and a 30-minute alarm', () => {
  assert.match(ics, /DTSTART:20270301T140000Z/); assert.match(ics, /DTEND:20270301T170000Z/);
  assert.match(ics, /RRULE:FREQ=DAILY;COUNT=5/); assert.match(ics, /TRIGGER:-PT30M/);
});
check('ICS folding round-trips Unicode content', () => {
  const original = 'DESCRIPTION:' + 'Safety, evidence and AI — '.repeat(20);
  assert.equal(calendar.foldIcsLine(original).replace(/\r\n /g, ''), original);
});
check('Google Calendar contains the same UTC schedule and recurrence', () => {
  const url = new URL(calendar.gUrl);
  assert.equal(url.origin, 'https://calendar.google.com');
  assert.equal(url.searchParams.get('dates'), '20270301T140000Z/20270301T170000Z');
  assert.equal(url.searchParams.get('recur'), 'RRULE:FREQ=DAILY;COUNT=5');
});
console.log(`\n${checks} source and logic regression checks passed. No dependencies or build step required.`);
