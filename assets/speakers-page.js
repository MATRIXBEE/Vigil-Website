(function () {
  'use strict';
  const grid = document.querySelector('#speakerGrid');
  const tbaGrid = document.querySelector('#speakerTbaGrid');
  if (!grid || !tbaGrid) return;
  const speakers = [
    { name:'Ike Aigbogun', file:'ike-aigbogun', sessions:[{day:1,track:'',label:'Summit host · Days 1–5'},{day:2,track:'',label:'Summit host · Days 1–5'},{day:3,track:'',label:'Summit host · Days 1–5'},{day:4,track:'',label:'Summit host · Days 1–5'},{day:5,track:'',label:'Day 5 · Digital Skills Masterclass'}] },
    { name:'Bulat Almukhametov', file:'bulat-almukhametov', sessions:[{day:3,track:'data',label:'Day 3 · Challenge: Data & Evidence'},{day:5,track:'data',label:'Day 5 · Data & Evidence Roadmap Lab'}] },
    { name:'Sarah Power', file:'sarah-powers', sessions:[{day:2,track:'data',label:'Day 2 · Diagnose: Data & Evidence'}] },
    { name:'Funmi Adegbola', file:'funmi-adegbola', sessions:[{day:3,track:'',label:'Day 3 · Challenge Voices'}] },
    { name:'Isaac Ochulor', file:'isaac-ochulor', sessions:[{day:4,track:'ai',label:'Day 4 · Case study: AI & Automation'}] },
    { name:'Jaina Ko', file:'jaina-ko', sessions:[{day:3,track:'ai',label:'Day 3 · Challenge: AI & Automation'}] },
    { name:'Claudia Soares', file:'claudia-soares', sessions:[{day:3,track:'tools',label:'Day 3 · Challenge: Tools & Systems'},{day:5,track:'ai',label:'Day 5 · AI & Automation Roadmap Lab'}] },
    { name:'Subhrajeet Patra', file:'subhrajeet-patra', sessions:[{day:2,track:'ai',label:'Day 2 · Diagnose: AI & Automation'}] },
    { name:'Supriya Naidu', file:'supriya-naidu', sessions:[{day:5,track:'',label:'Day 5 · Human + AI Masterclass'}] },
    { name:'Zoe Borde', file:'zoe-borde', sessions:[{day:2,track:'tools',label:'Day 2 · Diagnose: Tools & Systems'},{day:5,track:'tools',label:'Day 5 · Tools & Systems Roadmap Lab'}] },
    { name:'Ayomide Ojo', file:'ayomide-ojo', profile:'ayomide-ojo', sessions:[{day:1,track:'vision',label:'Day 1 · Director-level interview'}] },
    { name:'Jonathan Wensley', file:'jonathan-wensley', profile:'jonathan-wensley', sessions:[{day:4,track:'',label:'Day 4 · Panel'}] },
    { name:'Cori Carroll, CRSP', file:'cori-carroll', profile:'cori-carroll', sessions:[{day:1,track:'vision',label:'Day 1 · HSE practitioner to tech'}] },
    { name:'Michael Kraemer', profile:'michael-kraemer', sessions:[{day:4,track:'tools',label:'Day 4 · Tools & Systems'}] },
    { name:'Keynote speaker', sessions:[{day:1,track:'',label:'Day 1 · Keynote'}] },
    { name:'Speaker to be announced', sessions:[] }
  ];
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const namedSpeakers = speakers.filter(speaker => speaker.profile || speaker.file);
  const unannouncedSpeakers = speakers.filter(speaker => !speaker.profile && !speaker.file);
  function renderCard(speaker) {
    const frame = speaker.file
      ? `<div class="vframe"><img src="/assets/speakers/${speaker.file}-portrait.webp" alt="Portrait of ${escape(speaker.name)}" loading="lazy" width="720" height="900"></div>`
      : `<div class="vframe ${speaker.profile ? 'portrait-pending' : 'tba'}"><img src="/assets/branding/vigil-mark.svg" alt="" width="68" height="73"></div>`;
    const labels = [...new Set(speaker.sessions.map(item => item.label))];
    const profile = speaker.profile || (speaker.name === 'Ike Aigbogun' ? 'ike-aigbogun' : '');
    const nameAndPortrait = profile
      ? `<a class="speaker-profile-link" href="/speakers/${profile}/" aria-label="View ${escape(speaker.name)}'s speaker profile">${frame}<h3>${escape(speaker.name)}</h3></a>`
      : `${frame}<h3>${escape(speaker.name)}</h3>`;
    return `<article class="speaker-card">${nameAndPortrait}${labels.length ? labels.map(label => `<p>${escape(label)}</p>`).join('') : '<p>To be announced</p>'}</article>`;
  }
  grid.innerHTML = namedSpeakers.map(renderCard).join('');
  tbaGrid.innerHTML = unannouncedSpeakers.map(renderCard).join('');
  const day = document.querySelector('#speakerDay');
  const pillar = document.querySelector('#speakerPillar');
  const empty = document.querySelector('#speakerEmpty');
  const count = document.querySelector('#speakerCount');
  function applyFilters() {
    let visible = 0;
    grid.querySelectorAll('.speaker-card').forEach((card, index) => {
      const speaker = namedSpeakers[index];
      // Day 1 is Vision and Day 5 is Roadmap in the approved programme.
      // Other pillars use only confirmed session track assignments.
      const match = speaker.sessions.some(session =>
        (day.value === 'all' || session.day === Number(day.value)) &&
        (pillar.value === 'all' ||
          (pillar.value === 'vision' && session.day === 1) ||
          (pillar.value === 'roadmap' && session.day === 5) ||
          session.track === pillar.value));
      card.hidden = !match;
      if (match) visible++;
    });
    empty.hidden = visible !== 0;
    count.textContent = `${visible} named speaker${visible === 1 ? '' : 's'} shown`;
  }
  day.addEventListener('change', applyFilters);
  pillar.addEventListener('change', applyFilters);
  document.querySelector('#speakerReset').addEventListener('click', () => { day.value = 'all'; pillar.value = 'all'; applyFilters(); day.focus(); });
  applyFilters();
})();
