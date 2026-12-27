{
/* ---------- what the mock-up knows ---------- */
const $ = id => document.getElementById(id);
const icon = n => `<svg class="i" viewBox="0 0 256 256" aria-hidden="true">${ICONS[n]}</svg>`;
const WORLDS = { vice: ['Vice Nights', 'vice'], sky: ['Skyline', 'skyline'], fl: ['First Light', 'first-light'] };
const INKS = { vice: '42,17,69', sky: '15,31,63', fl: '19,36,40' };
const GAME = 'Harbour Lights', BOOK = 'The Blue Door';

// The things the watch can start. crop: left, top and width of the part of the picture (390 wide) that the watch shows.
const ITEMS = [
  { k: 'game',  n: 'Game',         i: 'game-controller', s: 'game',     go: 'Start' },
  { k: 'read',  n: 'Read',         i: 'book-open',       s: 'read',     go: 'Start' },
  { k: 'film',  n: 'Film',         i: 'film-slate',      s: 'cinema_2', go: 'Start' },
  { k: 'keep',  n: 'Keep this',    i: 'heart-fill',      s: 'date',     go: 'Keep' },
  { k: 'say',   n: 'Say it',       i: 'microphone',      s: 'steps',    go: 'Speak' },
  { k: 'day',   n: 'My day',       i: 'calendar-check',  s: 'plan',     go: 'Open' },
  { k: 'five',  n: 'Five minutes', i: 'timer',           s: 'work',     go: 'Start' },
  { k: 'walk',  n: 'Walk',         i: 'sneaker-move',    s: 'steps',    go: 'Start' },
  { k: 'move',  n: 'Push-ups',     i: 'barbell',         s: 'pushups',  go: 'Start' },
  { k: 'night', n: 'Good night',   i: 'moon',            s: 'sleep',    go: 'Close day' },
];
const N = ITEMS.length, STEP = 360 / N;
// His day, as the phone hands it over: tasks, and what stands in his calendars.
const LIST = [
  { t: 'Client call',          cal: true, say: 'Calendar, 14:30',  task: 'Get ready for the call' },
  { t: 'Reply to the printer', say: 'Task, 10 min', min: 10 },
  { t: 'Send the cut list',    cal: true, say: 'Calendar, 17:00',  task: 'Send the cut list' },
  { t: 'Order the present',    say: 'Task, 5 min', min: 5 },
  { t: 'Water the plants',     say: 'Task, 5 min', min: 5 },
];
const SLOTS = [['Now', '20 min, before the call'], ['Today, 15:15', 'You’re free till 16:00'], ['Today, 16:30', 'You’re free till 17:00'], ['Tomorrow, 11:00', 'The morning is open']];
/** Pictures by day: dark words on a light veil. */
const LIGHT = new Set(['work', 'date', 'plan', 'coffee']);
const RUN_ICON = { work: 'laptop' };
const at = k => ITEMS.findIndex(x => x.k === k);
const CROP = { game: [22, -8, 350], read: [38, -10, 330], cinema_2: [20, 0, 350], steps: [20, 0, 360], sleep: [0, 30, 390], pushups: [8, 30, 372], work: [30, -4, 340], home: [30, -60, 360], rest: [16, -40, 360], date: [50, -50, 340], plan: [72, -52, 310], coffee: [50, -50, 330] };

const MOMENTS = {
  day: { label: 'My day', isNew: true, i: 'calendar-check', t: 14 * 60 + 5, scene: 'plan', guess: 'day', want: 'day',
    narr: '14:05. Your client call is at 14:30. There’s time for one small thing.',
    idle: ['Tuesday', 'Client call, 14:30', '25 minutes till then'] },
  five: { label: 'Five minutes', isNew: true, i: 'timer', t: 16 * 60 + 20, scene: 'coffee', guess: 'five', want: 'five',
    narr: '16:20. The annual report is waiting, and you’re out for a coffee again.',
    idle: ['Coffee first', 'Annual report', 'Still on for today'] },
  keep: { label: 'With Ar', isNew: true, i: 'heart-fill', t: 17 * 60 + 45, scene: 'date', guess: 'keep', want: 'keep',
    narr: '17:45. Out with Ar, phone in your pocket. This moment is worth keeping.',
    idle: ['Day out', 'Dinner at 20:00', 'The rest can wait'] },
  game: { label: 'Gaming', i: 'game-controller', t: 21 * 60 + 10, scene: 'home', guess: 'game', want: 'game',
    narr: '21:10. You’re on the sofa, controller in hand. Your phone is in the kitchen.',
    idle: ['A free evening', 'Read 10 pages', 'Next, whenever you like'] },
  film: { label: 'Cinema', i: 'film-slate', t: 19 * 60 + 5, scene: 'cinema_2', start: 'ask', want: 'film',
    narr: '19:05. The lights go down. The film is in your plans, so the watch asks first.',
    idle: ['Cinema, 19:00', 'You’re both here', 'Row F, seats 7 and 8'] },
  read: { label: 'Reading', i: 'book-open', t: 22 * 60 + 40, scene: 'home', guess: 'game', want: 'read',
    narr: '22:40. Time for your book. The watch thinks you want to play, so you turn.',
    idle: ['Two habits left', 'Read 10 pages', 'Push-ups are done'] },
  came: { label: 'Interrupted', i: 'hand-palm', t: 11 * 60 + 52, scene: 'work', start: 'run', kind: 'work', want: 'came',
    narr: '11:52. You’re deep in the report. A colleague walks up to your desk.',
    idle: ['The report', 'Back to it soon', 'Held for you'] },
  say: { label: 'A thought', i: 'microphone', t: 18 * 60 + 20, scene: 'steps', guess: 'say', want: 'say',
    narr: '18:20. You’re out with the dog, and you suddenly remember the plumber.',
    idle: ['Out for steps', '1,400 steps to go', 'Dinner is at 20:30'] },
  move: { label: 'Push-ups', i: 'barbell', t: 19 * 60 + 40, scene: 'home', guess: 'move', want: 'move',
    narr: '19:40. The mat is on the floor. Push-ups first, then the plank.',
    idle: ['Two habits left', 'Push-ups and plank', 'Four minutes for both'] },
  night: { label: 'Bedtime', i: 'moon', t: 24 * 60 + 52, scene: 'rest', guess: 'night', want: 'night',
    narr: '00:52. You’re in bed, lights off. No bright phone in your face, please.',
    idle: ['That was the day', 'Close the day', 'One question, then good night'] },
};
const WHEN = ['In 5 min', 'In 15 min', 'In 30 min', 'In 1 hour', 'After lunch', 'Before I stop', 'Tomorrow, 10:00'];
const DAYS = ['Today', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Someday'];

/* ---------- state ---------- */
let world = 'vice', S = {}, turnBy = 0, timers = [];
const later = (ms, f) => timers.push(setTimeout(f, ms));
const hm = m => { m = Math.round(m) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const dur = m => { m = Math.max(0, Math.round(m)); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
const words = m => { m = Math.max(1, Math.round(m)); const h = Math.floor(m / 60), r = m % 60; return [h && h + ' h', r && r + ' min'].filter(Boolean).join(' '); };

function pick(m) {
  timers.forEach(clearTimeout); timers = [];
  const M = MOMENTS[m];
  S = { m, scr: M.start || 'face', now: M.t, sel: at(M.guess || 'game'), rot: at(M.guess || 'game'), log: [], run: null };
  if (M.kind) S.run = { k: M.kind, name: 'The report', from: M.t - 16, left: 24, total: 40 };
  draw();
  if (S.scr === 'ask') later(700, buzz);
}
function buzz() {
  const w = $('watch'); w.classList.remove('buzz'); void w.offsetWidth; w.classList.add('buzz');
  try { navigator.vibrate?.([70, 60, 70]); } catch {}
}
const log = (i, t) => S.log.push([i, t]);
function show(scr, more = {}) { Object.assign(S, more, { scr }); draw(); }

/* ---------- buttons on the watch ---------- */
let lastPress = 0;
function pressTop() {
  if (S.scr === 'sleep') return pick(S.m);
  if (S.scr !== 'face') { lastPress = 0; S.once = false; return show('face'); }
  if (performance.now() - lastPress < 900) { lastPress = 0; S.once = false; return show(S.run ? 'run' : 'menu'); }
  lastPress = performance.now(); S.once = true; hint();
  later(950, () => { if (S.once) { S.once = false; hint(); } });
}
const pressBack = () => { if (!['face', 'sleep'].includes(S.scr)) show('face'); };

function turn(d) {
  turnBy += d; $('bezel').style.rotate = turnBy * 15 + 'deg'; $('bezel').setAttribute('aria-valuenow', turnBy);
  try { navigator.vibrate?.(8); } catch {}
  const lim = (v, a, b) => Math.min(b, Math.max(a, v));
  if (S.scr === 'menu') { S.rot += d; S.sel = ((S.rot % N) + N) % N; return drawMenu(); }
  if (S.scr === 'day') S.val = lim(S.val + d, 0, LIST.length - 1);
  else if (S.scr === 'run' && ['game', 'read'].includes(S.run.k)) {
    const first = Math.ceil((S.now + 10) / 15) * 15, was = S.run.limit;
    const v = was ? was + d * 15 : d > 0 ? first : 0; S.run.limit = v < first ? 0 : v;
  }
  else if (S.scr === 'pages') S.val = lim(S.val + d, 84, 312);
  else if (S.scr === 'count') S.val = lim(S.val + d, 0, 60);
  else if (S.scr === 'rate') S.val = lim(S.val + d, 0, 5);
  else if (S.scr === 'when') S.val = lim(S.val + d, 0, SLOTS.length - 1);
  else if (S.scr === 'came') S.val = lim(S.val + d, 0, WHEN.length - 1);
  else if (S.scr === 'sayok') S.val = lim(S.val + d, 0, DAYS.length - 1);
  else if (S.scr === 'ended') S.val = lim(S.val + d * 5, S.run.from + 5, S.now);
  else return;
  S.turned = true; draw();
}

const ACT = {
  go() {
    const k = ITEMS[S.sel].k; S.turned = false;
    if (k === 'say') return listen();
    if (k === 'night') return show('night', { heart: false });
    if (k === 'move') return show('count', { val: 0 });
    if (k === 'day') return show('day', { val: 1 });
    if (k === 'keep') { S.kept = hm(S.now); log('heart-fill', `${S.kept}, with Ar. It comes back in your yearly wrap`); return show('kept'); }
    if (k === 'five') { S.run = { k, name: 'Annual report', from: S.now, left: 5, total: 5 }; return show('run'); }
    S.run = { k, from: S.now }; show('run');
  },
  begin() { const x = LIST[S.val]; log('play', `${x.t}, started`); S.run = { k: 'work', name: x.t, from: S.now, left: x.min, total: x.min }; show('run'); },
  tick() { const x = LIST[S.val]; log('check', `${x.t}, done`); show('done', { big: 'Done', sub: x.t, pic: 'plan' }); },
  plus() { S.pick = LIST[S.val]; show('when', { val: 0, turned: false }); },
  whenok() {
    const [when] = SLOTS[S.val], t = S.pick.task; log('calendar-check', `New task: ${t}. Your calendar stays as it is`);
    if (S.val) return show('done', { big: 'Got it', sub: `${t}. ${when}`, pic: 'plan' });
    S.run = { k: 'work', name: t, from: S.now, left: 20, total: 20 }; show('run');
  },
  carry() { log('timer', 'Five minutes on the annual report'); S.run = { k: 'work', name: 'Annual report', from: S.now, left: 20, total: 20 }; show('run'); },
  enough() { log('timer', 'Five minutes on the annual report. That counts'); S.run = null; show('done', { big: '5 min', sub: 'That counts', pic: 'work' }); },
  words() { listen('kept'); },
  yes() { S.run = { k: 'film', from: S.now }; show('run'); },
  no() { show('face'); },
  open() { show('run'); },
  pause() { S.run.paused = !S.run.paused; draw(); },
  stop() {
    const r = S.run, n = S.now - r.from; S.turned = false;
    if (r.k === 'five') return ACT.enough();
    if (r.k === 'read') return show('pages', { val: 84, mins: n });
    if (r.k === 'film') return show('rate', { val: 0, mins: n });
    finish(n);
  },
  more() { S.run.limit = S.now + 15; show('run'); },
  still() { show('run'); },
  notstill() { show('ended', { val: Math.min(S.now, S.run.from + 95), turned: false }); },
  endedok() { S.now = S.val; const k = S.run.k; if (k === 'read') return show('pages', { val: 84, mins: S.val - S.run.from, turned: false }); finish(S.val - S.run.from); },
  pagesok() {
    const p = S.val - 84; log('book-open', `${p} ${p === 1 ? 'page' : 'pages'} of ${BOOK}, now on ${S.val}`);
    if (p >= 10) log('check', 'Reading is ticked for today');
    S.run = null; show('done', { big: `${p} pages`, sub: p >= 10 ? 'Reading, done' : 'Every page counts', pic: 'read' });
  },
  rateok() {
    log('film-slate', `Cinema, ${words(S.mins)}`); if (S.val) log('heart-fill', `${S.val} of 5 hearts, kept for your year`); log('bell-slash', 'Reminders are back on');
    S.run = null; show('done', { big: 'Saved', sub: `Film, ${words(S.mins)}`, pic: 'cinema_2' });
  },
  hand() { show('came', { val: 2, turned: false }); },
  cameok() {
    const w = WHEN[S.val]; S.held = w; S.run.paused = true; log('hand-palm', `${S.run.name} is held. Back: ${w.toLowerCase()}`); show('held');
    later(3200, () => { S.now += [5, 15, 30, 60, 100, 380, 1328][S.val]; show('back'); buzz(); });
  },
  backok() { log('play', `Back in: ${S.run.name}`); Object.assign(S.run, { from: S.now, paused: false }); S.held = 0; show('run'); },
  backlater() { log('clock', 'Asks again in 15 minutes'); show('held', { held: 'In 15 min' }); later(3200, () => { S.now += 15; show('back'); buzz(); }); },
  workdone() { const n = S.run.name; log('check', `${n}, done`); S.run = null; show('done', { big: 'Done', sub: n, pic: 'work' }); },
  sayok() { const d = DAYS[S.val]; log('microphone', `New task: Call the plumber, ${d.toLowerCase() === 'someday' ? 'someday' : d}`); show('done', { big: 'Got it', sub: `Call the plumber, ${d === 'Someday' ? 'someday' : d}`, pic: 'steps' }); },
  again() { listen(); },
  countok() {
    S.ups = S.val; log('barbell', `${S.val} push-ups`); S.plank = 60; show('plank');
  },
  heart() { S.heart = !S.heart; draw(); },
  moon() { log('moon', `Day closed at ${hm(S.now)}`); if (S.heart) log('heart-fill', 'This day has a heart. It’s kept for your year'); log('bell-slash', 'Nothing buzzes till morning'); show('sleep'); },
  ok() { show('face'); },
  undo() { S.log = []; pick(S.m); },
};
function finish(n) {
  const k = S.run.k, T = { game: ['game-controller', `${words(n)} on ${GAME}, on your shelf`], walk: ['sneaker-move', `A walk of ${words(n)}`] }[k];
  log(...T); S.run = null; show('done', { big: words(n), sub: { game: GAME, walk: 'Walk' }[k], pic: { game: 'game', walk: 'steps' }[k] });
}
const HEARD = { say: ['Call', 'Call the', 'Call the plumber', 'Call the plumber on Monday'], kept: ['The dog', 'The dog stole', 'The dog stole Ar’s', 'The dog stole Ar’s ice cream'] };
/** Made up: nothing is recorded here. */
function listen(what = 'say') {
  show('say'); const mine = S.ear = {}; const still = () => S.scr === 'say' && S.ear === mine;
  HEARD[what].forEach((w, i) => later(700 + i * 480, () => { if (still()) $('typed').textContent = w; }));
  later(3000, () => {
    if (!still()) return;
    if (what === 'say') return show('sayok', { val: 1, turned: false });
    log('microphone', `“${HEARD.kept[3]}”`); show('done', { big: 'Kept', sub: HEARD.kept[3], pic: 'date' });
  });
}

/* ---------- time ---------- */
let prev = performance.now();
setInterval(() => {
  const n = performance.now(), s = Math.min(.5, (n - prev) / 1000); prev = n;
  if (S.scr === 'plank') {
    S.plank -= s * 9; if (S.plank <= 0) { S.now += 5; log('check', 'Plank, 1 minute'); if (S.ups >= 20) log('check', 'Push-ups are ticked for today'); show('done', { big: 'Done', sub: `${S.ups} push-ups, 1 min plank`, pic: 'home' }); buzz(); return; }
    $('tm').textContent = Math.ceil(S.plank); $('arc')?.setAttribute('d', arc(0, 360 * (1 - S.plank / 60))); return phoneText();
  }
  const r = S.run; if (!r || r.paused || !['run', 'face', 'menu'].includes(S.scr)) return;
  const v = { game: 3, read: 3, walk: 3, film: 9, work: .5, five: .62 }[r.k] * s; S.now += v;
  if (r.left) { r.left = Math.max(.01, r.left - v); if (r.k === 'five' && r.left <= .01) { S.now = r.from + 5; show('fiveup'); return buzz(); } }
  if (r.limit && S.now >= r.limit) { S.now = r.limit; show('limit'); return buzz(); }
  if (r.k === 'film' && S.now - r.from >= 134) { S.now = r.from + 134; r.paused = true; r.over = true; draw(); }
  if ($('tm')) $('tm').textContent = clock(r);
  if ($('arc')) $('arc').setAttribute('d', arc(0, share(r)));
  if ($('clk')) $('clk').textContent = hm(S.now);
  phoneText();
}, 100);
const clock = r => r.k === 'five' ? dur(r.left * 60) : r.left ? Math.ceil(r.left) + ' min' : dur(S.now - r.from);
const share = r => r.left ? 360 * (1 - r.left / r.total) : r.limit ? 359 * Math.min(1, (S.now - r.from) / (r.limit - r.from)) : r.k === 'film' ? 359 * Math.min(1, (S.now - r.from) / 134) : ((S.now - r.from) / 60 * 360) % 360;

/* ---------- drawing ---------- */
function arc(a, b, r = 212) {
  b = Math.min(b, a + 359.9); const p = d => { const x = (d - 90) * Math.PI / 180; return [225 + r * Math.cos(x), 225 + r * Math.sin(x)].map(v => v.toFixed(1)).join(' '); };
  return b - a < .5 ? '' : `M${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}`;
}
const ringArc = (d, c = 'var(--a2)') => `<svg class="dial" viewBox="0 0 450 450" aria-hidden="true"><path id="arc" d="${arc(0, d)}" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/></svg>`;
function ticks(n, hi) {
  let h = ''; for (let i = 0; i < n; i++) h += `<path d="M225 ${i % 5 ? 20 : 16}V${i % 5 ? 32 : 38}" transform="rotate(${i * 360 / n} 225 225)" stroke="${i < hi ? 'var(--a)' : '#ffffff50'}" stroke-width="${i % 5 ? 4 : 6}" stroke-linecap="round"/>`;
  return `<svg class="dial" viewBox="0 0 450 450" aria-hidden="true">${h}</svg>`;
}
const rb = (i, act, c, label) => `<button class="rb ${c}" data-act="${act}" aria-label="${label}">${icon(i)}</button>`;
const top_ = (big, sub, f = 62, y = 62) => `<div class="top" style="top:${y}px"><p class="big" style="--f:${f}px">${big}</p><p class="sub">${sub}</p></div>`;
const bot = x => `<div class="bot">${x}</div>`;

const head = () => `<img class="head" src="a/${WORLDS[world][1]}/mentor.webp" alt="">`;

const ring = (icons, step) => '<div class="ring" id="ring">' + icons.map((x, i) => `<span data-i="${i}" style="rotate:${i * step}deg"><b>${icon(x)}</b></span>`).join('') + '</div>';
const SCREENS = {
  face: () => [S.held ? 'work' : S.run ? sceneOf(S.run.k) : MOMENTS[S.m].scene, ringArc((Math.max(540, S.now) - 540) / 1020 * 360) +
    `<div class="top"><p class="big" id="clk" style="--f:86px">${hm(S.now)}</p>` + (S.run ? `<p style="margin-top:14px"><button class="chip" data-act="open">${icon(RUN_ICON[S.run.k] || ITEMS[at(S.run.k)].i)} ${{ game: 'Playing', read: 'Reading', film: 'Film', walk: 'Walking' }[S.run.k] || S.run.name}</button></p>` : `<p class="sub">${MOMENTS[S.m].idle[1]}</p>`) + '</div>'],
  menu: () => [ITEMS[S.sel].s, '<div class="band"></div>' + ring(ITEMS.map(x => x.i), STEP) + `<div class="top" style="top:116px"><p class="big" id="mn" style="--f:46px"></p></div>` + bot('<button class="go" data-act="go" id="mg"></button>')],
  ask: () => ['cinema_2', top_('Film starting?', 'Cinema, 19:00', 46) + bot(rb('check', 'yes', 'y', 'Yes, start') + rb('x', 'no', 'q', 'Not yet'))],
  run: () => {
    const r = S.run, k = r.k, sub = r.paused && !r.over ? 'Paused' : k === 'film' ? 'Quiet till you stop' : r.name ? r.name : r.limit ? `Stops you at ${hm(r.limit)}` : { game: GAME, read: BOOK, walk: 'Walk' }[k];
    const b = k === 'work' ? rb('hand-palm', 'hand', 'y', 'Something came up') + rb('check', 'workdone', '', 'Done') : k === 'film' || k === 'five' ? rb('stop', 'stop', 'y', 'Stop') : rb(r.paused ? 'play' : 'pause', 'pause', '', r.paused ? 'Go on' : 'Pause') + rb('stop', 'stop', 'y', 'Stop');
    return [sceneOf(k), ringArc(share(r), r.limit ? 'var(--a)' : 'var(--a2)') + top_(`<span id="tm">${clock(r)}</span>`, sub, 74, 52) + bot(b)];
  },
  day: () => { const x = LIST[S.val]; return ['', ring(LIST.map(x => x.cal ? 'calendar-blank' : 'list-checks'), 40) + `<div class="top" style="top:112px;left:78px;right:78px"><p class="big" style="--f:46px;min-height:2.04em;display:grid;place-content:center">${x.t}</p><p class="sub">${x.say}</p></div>` + bot(x.cal ? `<button class="go" data-act="plus">Make it a task</button>` : rb('play', 'begin', 'y', 'Start') + rb('check', 'tick', '', 'Done'))]; },
  when: () => ['', ticks(56, (S.val + 1) * 14) + `<div class="top" style="top:80px;left:64px;right:64px"><p class="sub" style="margin:0">${S.pick.task}</p><p class="big" style="--f:56px;margin:20px 0 12px">${SLOTS[S.val][0].replace(', ', '<br>')}</p><p class="sub">${SLOTS[S.val][1]}</p></div>` + bot(rb('check', 'whenok', 'y', 'Make it a task'))],
  fiveup: () => ['', head() + `<div class="top" style="top:176px"><p class="big" style="--f:46px">That’s five</p><p class="sub">Carry on, or stop here?</p></div>` + bot(rb('play', 'carry', 'y', 'Carry on') + rb('stop', 'enough', 'q', 'Stop here'))],
  kept: () => ['date', top_('Kept', `${S.kept}, with Ar`, 62) + bot(rb('microphone', 'words', 'q', 'Say what it was') + rb('check', 'ok', 'y', 'Fine'))],
  limit: () => [sceneOf(S.run.k), top_(hm(S.now), 'You wanted to stop here', 74, 52) + bot(rb('stop', 'stop', 'y', 'Stop') + `<button class="rb q" data-act="more" aria-label="15 more minutes" style="font-size:25px;font-weight:700">+15</button>`)],
  still: () => ['', head() + `<div class="top" style="top:176px"><p class="big" style="--f:42px">Still ${S.run.k === 'read' ? 'reading' : S.run.k === 'walk' ? 'walking' : 'playing'}?</p><p class="sub">Since ${hm(S.run.from)}</p></div>` + bot(rb('check', 'still', '', 'Yes') + rb('x', 'notstill', 'y', 'No'))],
  ended: () => ['', ticks(48, Math.round((S.val - S.run.from) / 5) % 49) + `<div class="top" style="top:92px"><p class="sub" style="margin:0">I stopped at</p><p class="big" style="--f:92px;margin:8px 0">${hm(S.val)}</p><p class="sub">${words(S.val - S.run.from)}</p></div>` + bot(rb('check', 'endedok', 'y', 'Save'))],
  pages: () => ['', ticks(60, Math.min(60, S.val - 84)) + `<div class="top" style="top:82px"><p class="sub" style="margin:0">I’m on page</p><p class="big" style="--f:120px;margin:4px 0">${S.val}</p><p class="sub">${S.val - 84} today</p></div>` + bot(rb('check', 'pagesok', 'y', 'Save'))],
  count: () => ['', ticks(60, S.val) + `<div class="top" style="top:82px"><p class="sub" style="margin:0">Push-ups</p><p class="big" style="--f:120px;margin:4px 0">${S.val}</p><p class="sub">${S.val >= 20 ? 'That’s all of them' : `of 20`}</p></div>` + bot(rb('check', 'countok', 'y', 'Save and go to the plank'))],
  plank: () => ['pushups', ringArc(360 * (1 - S.plank / 60), 'var(--a)') + `<div class="top" style="top:46px"><p class="big" id="tm" style="--f:100px">${Math.ceil(S.plank)}</p><p class="sub">Plank. Eyes on the floor</p></div>`],
  rate: () => ['cinema_2', `<div class="top" style="top:70px"><p class="big" style="--f:46px">How was it?</p><p class="hearts">${[1, 2, 3, 4, 5].map(i => `<span class="${i <= S.val ? 'on' : ''}">${icon('heart-fill')}</span>`).join('')}</p></div>` + bot(rb('check', 'rateok', 'y', 'Save'))],
  came: () => ['', ticks(56, (S.val + 1) * 8) + `<div class="top" style="top:84px"><p class="sub" style="margin:0">Hold: ${S.run.name}</p><p class="big" style="--f:52px;margin:18px 0 12px">Back<br>${WHEN[S.val].replace(/^In/, 'in').replace(/^(After|Before|Tomorrow)/, x => x.toLowerCase())}</p></div>` + bot(rb('check', 'cameok', 'y', 'Hold it'))],
  held: () => ['work', `<div class="top"><p class="big" style="--f:46px">I’ve got it</p><p class="sub">Back ${S.held.toLowerCase()}</p></div>`],
  back: () => ['', head() + `<div class="top" style="top:174px;left:52px;right:52px"><p class="big" style="--f:40px">Back into it?</p><p class="sub">${S.run.name === 'The report' ? 'You were at the numbers on page 3' : S.run.name}</p></div>` + bot(rb('check', 'backok', 'y', 'Get back in') + rb('clock', 'backlater', 'q', 'Later'))],
  say: () => ['', `<div class="top" style="top:60px"><span class="rb p" style="margin:0 auto">${icon('microphone')}</span><div class="bars" style="margin-top:22px">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<i style="animation-delay:-${(i * 37 % 50) / 100}s"></i>`).join('')}</div><p id="typed" style="font-size:31px;margin-top:20px;min-height:76px">Listening</p></div>`],
  sayok: () => ['', ticks(56, (S.val + 1) * 8) + `<div class="top" style="top:80px"><p class="big" style="--f:50px">Call the<br>plumber</p><p style="margin-top:16px"><span class="chip">${DAYS[S.val]}</span></p></div>` + bot(rb('check', 'sayok', 'y', 'Save') + rb('microphone', 'again', 'q', 'Say it again'))],
  night: () => ['sleep', top_('Good night', S.heart ? 'This day is kept' : 'Remember this day?', 52, 56) + bot(rb(S.heart ? 'heart-fill' : 'heart', 'heart', S.heart ? 'p' : 'q', 'Remember this day') + rb('moon', 'moon', 'y', 'Close the day'))],
  sleep: () => ['', `<div class="off"><div class="top" style="top:150px"><p class="big" style="--f:86px">${hm(S.now)}</p><p class="sub" style="color:inherit">Sleep well</p></div></div>`],
  done: () => [S.pic, top_(S.big, S.sub, 58) + bot(rb('arrow-u-up-left', 'undo', 'q', 'Undo') + rb('check', 'ok', 'y', 'Fine'))],
};
const sceneOf = k => ({ game: 'game', read: 'read', film: 'cinema_2', walk: 'steps', work: 'work', five: 'work' })[k];

function picture(el, scene, crop) {
  const key = world + scene; if (el.dataset.k === key) return; el.dataset.k = key;
  if (!scene) { el.replaceChildren(); return; }
  const base = `a/${WORLDS[world][1]}/${scene}`, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const img = new Image(); img.src = base + '.webp'; img.alt = ''; const all = [img];
  if (!still) { const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: true, src: base + '.webm' }); v.setAttribute('muted', ''); v.style.opacity = 0; v.onplaying = () => v.style.opacity = 1; v.play?.().catch(() => {}); all.push(v); }
  if (crop) { const [x, y, w] = CROP[scene], k = 450 / w; all.forEach(e => e.style.cssText += `;width:${390 * k}px;left:${-x * k}px;top:${-y * k}px`); }
  el.replaceChildren(...all);
}
/** Turns the ring so that the chosen one is on top; what would lie under the button is hidden. */
function turnRing(step, rot, far) {
  $('ring').style.rotate = -rot * step + 'deg';
  $('ring').querySelectorAll('span').forEach((e, i) => { const d = far(i); e.classList.toggle('on', !d); e.style.opacity = d * step > 115 ? 0 : 1; e.style.pointerEvents = d * step > 115 ? 'none' : ''; e.firstChild.style.rotate = (rot - i) * step + 'deg'; });
}
function drawMenu() {
  const x = ITEMS[S.sel]; turnRing(STEP, S.rot, i => Math.min((i - S.sel + N) % N, (S.sel - i + N) % N));
  $('mn').textContent = x.n; $('mg').textContent = x.go; picture($('wbg'), x.s, true); tone(x.s); hint(); phoneText();
}
function tone(scene) {
  const lit = LIGHT.has(scene); $('fg').classList.toggle('lit', lit);
  $('wbg').style.background = lit ? '#fff8ee' : '';
  $('fg').style.setProperty('--v', `rgba(${lit ? '255,248,238' : INKS[world]},${lit ? .9 : .93})`);
}
function draw() {
  const [scene, html] = SCREENS[S.scr](); picture($('wbg'), scene, true); tone(scene);
  $('fg').innerHTML = (scene ? '<div class="veil"></div>' : '') + html; if (S.scr === 'menu') drawMenu(); if (S.scr === 'day') turnRing(40, S.val, i => Math.abs(i - S.val));
  $('moments').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === S.m));
  $('narr').textContent = MOMENTS[S.m].narr;
  $('skip').hidden = !(S.scr === 'run' && ['game', 'read', 'walk'].includes(S.run.k)); $('skip').textContent = 'What if I forget to stop?';
  phone(); hint();
}

/* the line that says what to do now, and which control lights up */
function hint() {
  const M = MOMENTS[S.m], it = ITEMS[S.sel], r = S.run; let t = '', c = '';
  const press = S.once ? 'And once more, quickly.' : 'Press the top button twice.';
  switch (S.scr) {
    case 'face': t = S.log.length ? 'That’s it. Pick another moment above, or press twice again.' : r ? `${press} You’ll be back where it’s running.` : press; c = 'press'; break;
    case 'menu': if (it.k === M.want || S.log.length) { t = it.k === M.guess ? `${it.n} is already on top. Tap “${it.go}”.` : `Tap “${it.go}”.`; } else { t = `Turn the bezel to “${ITEMS[at(M.want)]?.n || 'Read'}”. Drag the ring or use “Turn”.`; c = 'turn'; } break;
    case 'day': { const x = LIST[S.val]; t = !x.cal ? 'A task of yours. Start it, tick it, or turn to “Send the cut list”.' : S.val ? 'This one is from your calendar. Tap “Make it a task”.' : 'Also from your calendar. A task to get ready for it, maybe?'; if (!x.cal) c = 'turn'; break; }
    case 'when': t = S.val ? 'Tap the tick, and it’s planned for then.' : '“Now” fits before your call. Turn for another time, or tap the tick.'; break;
    case 'fiveup': t = 'Starting was the hard part. Carry on or stop, both count.'; break;
    case 'kept': t = 'Kept, with the time. Tap the microphone to add a few words.'; break;
    case 'ask': t = 'A buzz on your wrist. Tap the tick.'; break;
    case 'run': t = r.k === 'game' ? (r.limit ? 'It buzzes then. Tap the square when you’re done.' : 'Just play. Turn to set a time to stop, or tap the square when you’re done.')
      : r.k === 'read' ? 'Just read. Tap the square when you close the book.' : r.k === 'film' ? (r.over ? 'The film is over. Tap the square.' : 'Nothing will buzz now. When the lights come on, tap the square.')
      : r.k === 'five' ? 'Only five minutes. Time runs fast here, so wait for the buzz.' : r.k === 'work' ? (S.m !== 'came' ? 'It’s running, on your phone and laptop too. Tap the tick when it’s done.' : S.log.length ? 'You’re back in, right where you were. The tick means it’s done.' : 'Tap the hand: something came up.') : 'Walk. Tap the square when you’re home.'; if (r.k === 'game' && !r.limit) c = 'turn'; break;
    case 'limit': t = 'It buzzes at the time you set. Stop, or give yourself 15 more minutes.'; break;
    case 'still': t = 'Three hours later it buzzes and asks. Tap the cross.'; break;
    case 'ended': t = 'Turn to the time you really stopped, then tap the tick.'; c = 'turn'; break;
    case 'pages': t = S.val > 84 ? 'Tap the tick when the number is right.' : 'Turn the bezel to the page you’re on. One click is one page.'; if (S.val === 84) c = 'turn'; break;
    case 'count': t = S.val ? 'Tap the tick when it’s right. The plank comes next.' : 'Do your push-ups, then turn the bezel to the number.'; if (!S.val) c = 'turn'; break;
    case 'plank': t = 'Hold it, no need to look. It buzzes when the minute is over.'; break;
    case 'rate': t = S.val ? 'Tap the tick to keep it.' : 'Turn the bezel to give it hearts.'; if (!S.val) c = 'turn'; break;
    case 'came': t = S.turned ? 'Tap the tick, and turn to your colleague.' : 'Turn to choose when it should come back, then tap the tick.'; if (!S.turned) c = 'turn'; break;
    case 'held': t = 'You talk to your colleague. The watch remembers for you.'; break;
    case 'back': t = 'It knows where you were. Tap the tick to get back in.'; break;
    case 'say': t = 'Just say it, in your own words.'; break;
    case 'sayok': t = 'It heard the day too. Turn to change it, or tap the tick.'; break;
    case 'night': t = 'Tap the heart if the day was worth keeping. Then the moon.'; break;
    case 'sleep': t = 'The day is closed and the watch goes dark. Pick another moment above.'; break;
    case 'done': t = 'Saved. The first button undoes it, the tick is fine.'; break;
  }
  $('hint').textContent = t; document.querySelector('.ctrl').className = 'ctrl ' + c; $('watch').classList.toggle('call', c === 'press');
}

/* the phone next to it */
function phoneState() {
  const M = MOMENTS[S.m], r = S.run, w = 'From your watch';
  if (S.scr === 'sleep') return ['sleep', 'Good night', 'The day is closed', S.heart ? 'It has a heart' : 'See you at nine', 'moon', w];
  if (S.scr === 'plank') return ['pushups', 'Plank', `${Math.ceil(S.plank)} seconds to go`, `${S.ups} push-ups are in`, 'barbell', w, 1 - S.plank / 60];
  if (S.scr === 'count') return ['pushups', 'Push-ups', `${S.val} of 20`, 'Plank comes next', 'barbell', w, S.val / 20];
  if (S.scr === 'pages') return ['read', 'Reading', `Page ${S.val}`, `${BOOK}, ${S.val - 84} today`, 'book-open', w, (S.val - 84) / 10];
  if (S.scr === 'day') return ['plan', 'Tuesday', LIST[S.val].t, LIST[S.val].say, LIST[S.val].cal ? 'calendar-blank' : 'list-checks', 'Open on your watch'];
  if (S.scr === 'when') return ['plan', 'Make time', S.pick.task, SLOTS[S.val].join('. '), 'calendar-check', w];
  if (S.scr === 'fiveup') return ['work', 'That’s five', 'Annual report', 'Carry on, or stop here?', 'timer', w, 1];
  if (S.scr === 'kept') return ['date', 'Kept', `${S.kept}, with Ar`, 'It comes back in your yearly wrap', 'heart-fill', w];
  if (S.scr === 'done') return [S.pic, S.big, S.sub, 'Saved just now', 'check', w];
  if (S.held && ['held', 'back', 'face'].includes(S.scr)) return ['work', 'On hold', `${S.run.name}, back ${S.held.toLowerCase()}`, 'It knows where you were', 'hand-palm', w];
  if (r) {
    const e = S.now - r.from;
    if (r.k === 'game') return ['game', 'Playing', GAME, `${dur(e)}${r.limit ? `, till ${hm(r.limit)}` : ', since ' + hm(r.from)}`, 'game-controller', w, r.limit && e / (r.limit - r.from)];
    if (r.k === 'read') return ['read', 'Reading', BOOK, `${dur(e)}, from page 84`, 'book-open', w];
    if (r.k === 'film') return ['cinema_2', 'Shh', 'Reminders are quiet', e > 40 ? '2 notes are waiting for you' : 'Nothing buzzes till you stop', 'bell-slash', w, e / 134];
    if (r.k === 'walk') return ['steps', 'Out for a walk', `${Math.round(e * 100).toLocaleString('en-IN')} steps`, `${dur(e)} so far`, 'sneaker-move', w];
    if (r.k === 'five') return ['work', 'Just five', r.name, `${clock(r)} to go`, 'timer', w, 1 - r.left / 5];
    return ['work', 'On it', r.name, `${clock(r)} left`, 'laptop', S.log.length ? w : '', 1 - r.left / r.total];
  }
  return [M.scene, M.idle[0], M.idle[1], M.idle[2], '', ''];
}
let cardWas = '';
function phoneText() {
  const [scene, title, a, b, i, tag, bar] = phoneState(); $('pt').textContent = title; $('pt').className = 'pt' + (LIGHT.has(scene) ? ' lit' : ''); $('pbg').className = 'bg' + (LIGHT.has(scene) ? ' day' : '');
  const h = `${tag ? `<p class="tag">${icon(i)}${tag}</p>` : ''}<b>${a}</b><p>${b}</p>${bar ? `<div class="bar"><i style="width:${Math.min(100, bar * 100).toFixed(1)}%"></i></div>` : ''}`;
  if (h !== cardWas) $('card').innerHTML = cardWas = h;
  picture($('pbg'), scene);
}
let logWas = '';
function phone() { phoneText(); const h = JSON.stringify(S.log); if (h !== logWas) { logWas = h; $('log').innerHTML = S.log.map(([i, t]) => `<li>${icon(i)}<span>${t}</span></li>`).join(''); } }

/* ---------- controls ---------- */
$('bezel').innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true">' + Array.from({ length: 72 }, (_, i) => `<path d="M100 1.5V7" transform="rotate(${i * 5} 100 100)" stroke="${i % 3 ? '#0d0c10' : '#8c8a96'}" stroke-width="${i % 3 ? 2.6 : 1.6}"/>`).join('') + '<path d="M100 9.5V15.5" stroke="var(--a)" stroke-width="3" stroke-linecap="round"/></svg>';
$('left').innerHTML = icon('arrow-counter-clockwise') + 'Turn'; $('right').innerHTML = 'Turn' + icon('arrow-clockwise');
$('worlds').innerHTML = Object.entries(WORLDS).map(([k, [n]]) => `<button data-w="${k}" aria-pressed="${k === world}">${n}</button>`).join('');
$('moments').innerHTML = Object.entries(MOMENTS).map(([k, m]) => `<button data-m="${k}">${icon(m.i)}${m.label}${m.isNew ? '<small>New</small>' : ''}</button>`).join('');
$('worlds').onclick = e => { const b = e.target.closest('button'); if (!b) return; world = b.dataset.w; document.body.className = world; $('worlds').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); };
$('moments').onclick = e => { const b = e.target.closest('button'); if (b) pick(b.dataset.m); };
$('fg').onclick = e => { const b = e.target.closest('[data-act]'); if (b) return ACT[b.dataset.act](); const i = e.target.closest('[data-i]'); if (i && S.scr === 'day') { S.val = +i.dataset.i; return draw(); } if (i && S.scr === 'menu') { let d = (+i.dataset.i - S.sel + N) % N; if (d > N / 2) d -= N; S.rot += d; S.sel = +i.dataset.i; drawMenu(); } };
$('k1').onclick = $('top2').onclick = pressTop; $('k2').onclick = pressBack;
$('left').onclick = () => turn(-1); $('right').onclick = () => turn(1);
$('skip').onclick = () => { S.now += 185; if (S.run.limit) S.run.limit = 0; show('still'); buzz(); };
$('bezel').onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); turn(d); } };
$('watch').addEventListener('wheel', e => { e.preventDefault(); wheel += e.deltaY; while (Math.abs(wheel) >= 60) { turn(Math.sign(wheel)); wheel -= 60 * Math.sign(wheel); } }, { passive: false });
let wheel = 0, drag = null;
const angle = e => { const b = $('bezel').getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI; };
$('bezel').onpointerdown = e => { drag = { a: angle(e), left: 0 }; $('bezel').setPointerCapture(e.pointerId); };
$('bezel').onpointermove = e => { if (!drag) return; let d = angle(e) - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360; drag.a += d; drag.left += d; while (Math.abs(drag.left) >= 15) { const s = Math.sign(drag.left); drag.left -= 15 * s; turn(s); } };
$('bezel').onpointerup = $('bezel').onpointercancel = () => drag = null;
const size = new ResizeObserver(() => { $('px').style.transform = `scale(${$('px').parentNode.clientWidth / 450})`; }); size.observe($('px').parentNode);
pick('day');
}
