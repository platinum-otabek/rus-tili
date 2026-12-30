{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<span lang="ru">$1</span>').replace(/\{(.+?)\}/g, '<span class="e">$1</span>');
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/\u0301/g, '').replace(/[.,!?;:«»“”"()…–—-]/g, ' ').replace(/\s+/g, ' ').trim();
const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3500); };
const N = Object.keys(L).length;

// ---------- Natijalar: shu brauzerda va (kirilgan bo‘lsa) hisobda ----------
let P = {}, doc = null, saving = false, again = false;
try { P = JSON.parse(localStorage.getItem('rus24') || '{}'); } catch {}
const merge = o => { for (const k in o) if (typeof o[k] === 'number' && o[k] > (P[k] ?? -1)) P[k] = o[k]; };
const local = () => { try { localStorage.setItem('rus24', JSON.stringify(P)); } catch {} };
async function push() {
  if (!doc) return;
  if (saving) { again = true; return; }
  saving = true;
  try { await doc.set({best: {...P}}); } catch {}
  saving = false;
  if (again) { again = false; push(); }
}
function save(k, v) { if (v > (P[k] ?? -1)) { P[k] = v; local(); push(); } }
(async () => {
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const d = db.doc('data/users/' + id + '/progress'), s = await d.get();
    if (s.exists) merge(s.data().best || {});
    else if (s.metadata && s.metadata.fromCache) return;
    doc = d; local(); push();
    if (!run) draw(true);
  } catch {}
})();

// ---------- Ovoz ----------
let tts = null;
try { claude.use('tts').then(t => tts = t).catch(() => {}); } catch {}
const ruVoice = () => window.speechSynthesis ? speechSynthesis.getVoices().find(v => /^ru/i.test(v.lang)) : null;
if (window.speechSynthesis) speechSynthesis.getVoices();
function say(text, quiet) {
  text = text.replace(/\s–\s/g, ', ').replace(/\//g, ', ');
  const S = window.speechSynthesis, v = ruVoice();
  // Ba’zi telefonlar ovozlar ro‘yxatini bo‘sh qaytaradi: unda tilning o‘zi bilan urinib ko‘ramiz
  if (v || (S && !tts && !S.getVoices().length)) {
    S.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (v) u.voice = v;
    u.lang = v ? v.lang.replace('_', '-') : 'ru-RU'; u.rate = .85;
    u.onerror = e => { if (!quiet && !/^(interrupted|canceled)$/.test(e.error)) toast(NOVOICE); };
    S.speak(u);
  }
  else if (tts) tts.speak(text, {language: 'ru', rate: .85}).catch(e => { if (e && e.code !== 'viewer_stopped') toast('Hozir ovoz chiqmadi. Birozdan keyin qayta bosing.'); });
  else if (!quiet) toast(NOVOICE);
}
const NOVOICE = 'Bu yerda ruscha ovoz topilmadi. Sahifani Chrome yoki Safari’da ochib ko‘ring.';
const spk = t => `<button class="sp" data-say="${esc(t)}" aria-label="Tinglash: ${esc(t)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg></button>`;

// ---------- Mashqlar ----------
const EX = {
  test: ['Test', 'To‘g‘ri javobni tanlang. Har bir javobdan keyin izoh chiqadi.'],
  soz: ['So‘z qo‘yish', 'Bo‘sh joyga uchta shakldan mosini qo‘ying.'],
  yozish: ['Shaklni yozish', 'Qavsdagi so‘zni kerakli shaklda o‘zingiz yozing.'],
  lugat: ['Lug‘at diktanti', 'O‘zbekchasini ko‘rib, ruschasini yozing.'],
  gap: ['Gap tuzish', 'Aralashgan so‘zlardan gap yig‘ing.'],
  dialog: ['Dialogni to‘ldirish', 'Dialogdan tushib qolgan so‘zlarni joyiga qo‘ying.'],
  juft: ['Juftini topish', 'Ruscha so‘zni o‘zbekchasi bilan ulang.'],
};
const KEYS = Object.keys(EX), PASS = 70;
const best = (n, k) => P[n + '-' + k];
const done = n => KEYS.filter(k => best(n, k) >= PASS).length;

function orderPool(l) {
  const c = [];
  for (const d of l.d) c.push([d.ru, d.uz]);
  for (const f of l.f) c.push([f.a + f.o[0] + f.z, f.uz]);
  return c.filter(([r]) => { const w = r.split(' '); return w.length >= (l.n < 3 ? 3 : 4) && w.length <= 8 && !/[.!?:].+/.test(r) && !/–/.test(r) && new Set(w).size === w.length; });
}
function build(n, k) {
  const l = L[n];
  if (k === 'test') return shuf(l.q);
  if (k === 'soz') return shuf(l.f);
  if (k === 'yozish') return shuf(l.w);
  if (k === 'lugat') return shuf(l.v.filter(([r]) => !/[–/]|\.\.\./.test(r) && r.split(' ').length <= 4)).slice(0, 10).map(([r, u]) => ({t: 'w', a: '', z: '', o: [r], uz: u, voc: 1}));
  if (k === 'gap') return shuf(orderPool(l)).slice(0, 7).map(([r, u]) => ({t: 'o', ru: r, uz: u}));
  if (k === 'juft') return [{t: 'm', p: shuf(l.v.filter(([r]) => r.length < 32)).slice(0, 7)}];
  if (k === 'dialog') {
    const used = new Set(), g = [];
    for (const [i, d] of l.d.entries()) {
      if (g.length > 6) break;
      const w = (d.ru.match(/[А-Яа-яЁё-]{4,}/g) || []).filter(x => !/^[А-ЯЁ]/.test(x) && !used.has(x.toLowerCase())).sort((a, b) => b.length - a.length)[0];
      if (w) { used.add(w.toLowerCase()); g.push([i, w]); }
    }
    return [{t: 'g', n, g, b: shuf(g.map(x => x[1]))}];
  }
}
function mixed() {
  const ns = Object.keys(L).filter(n => done(n) > 0), pool = ns.length ? ns : [1, 2, 3];
  return shuf(shuf(pool.flatMap(n => L[n].q)).slice(0, 8).concat(shuf(pool.flatMap(n => L[n].f)).slice(0, 7), shuf(pool.flatMap(n => L[n].w)).slice(0, 5)));
}

let run = null;
function start(key, items, retry) {
  run = {key, items: items.map(x => ({...x, sh: x.t === 'q' || x.t === 'f' ? shuf(x.o) : x.t === 'o' ? shuf(x.ru.split(' ').map((w, i) => i)) : null})), i: 0, ok: 0, tot: 0, bad: [], ans: null, pick: [], val: '', retry: !!retry};
  step();
}
const full = x => x.t === 'q' ? x.o[0] : x.t === 'o' ? x.ru : x.a + x.o[0] + x.z;
const kbOn = () => { try { return localStorage.getItem('rus24kb') !== '0'; } catch { return true; } };

function step(focus = true) {
  const r = run, x = r.items[r.i];
  const [n, k] = r.key === 'aralash' ? [0, ''] : r.key.slice(1).split('-');
  const back = n ? '#d' + n : '#bosh', name = n ? n + '-dars. ' + EX[k][0] : 'Aralash takrorlash';
  if (!x) return finish(back, name, n, k);
  const right = x.t === 'q' || x.t === 'f' ? x.o[0] : '';
  let h = '';
  if (x.t === 'q') {
    h = `<p class="ask">${esc(x.ask)}</p><p class="hint">Bitta to‘g‘ri javob bor.</p><div class="opts">${x.sh.map((o, i) => `<button data-o="${i}" ${r.ans ? 'disabled' : ''} class="${r.ans ? (o === right ? 'r' : o === r.ans.v ? 'n' : '') : ''}">${esc(o)}</button>`).join('')}</div>`;
  } else if (x.t === 'f') {
    const v = r.ans ? r.ans.v : '';
    h = `<p class="ask">${esc(x.a)}<span class="gap ${r.ans ? (r.ans.ok ? 'r' : 'n') : ''}">${esc(v) || '&nbsp;'}</span>${esc(x.z)}</p><p class="hint">${esc(x.uz)}</p><div class="opts t">${x.sh.map((o, i) => `<button class="tile ${r.ans ? (o === right ? 'r' : o === v ? 'n' : '') : ''}" data-o="${i}" ${r.ans ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  } else if (x.t === 'w') {
    const only = !x.a && !x.z;
    h = (only ? `<p class="ask">${esc(x.uz)}</p><p class="hint">Ruschasini yozing.</p>` : `<p class="ask">${esc(x.a)}<span class="gap">?</span>${esc(x.z)}</p><p class="hint">${esc(x.uz)}</p>`) +
      `<input class="inp" id="javob" lang="ru" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Javobingiz" placeholder="Shu yerga yozing" value="${esc(r.val)}" ${r.ans ? 'readonly' : ''}>` +
      (r.ans ? '' : (kbOn() ? `<div class="kb">${['йцукенгшщзхъ', 'фывапролджэё', 'ячсмитьбю'].map((w, i) => `<div>${[...w].map(c => `<button data-c="${c}" tabindex="-1">${c}</button>`).join('')}${i === 2 ? '<button class="sx" data-c="back" tabindex="-1" aria-label="O‘chirish">←</button>' : ''}</div>`).join('')}<div><button class="sx" data-c=" " tabindex="-1" style="max-width:260px">bo‘sh joy</button></div></div>` : ''));
  } else if (x.t === 'o') {
    const w = x.ru.split(' ');
    h = `<p class="ask">${esc(x.uz)}</p><p class="hint">Bosh harfli so‘z birinchi, tinish belgili so‘z oxirgi turadi.</p><div class="line" aria-label="Sizning gapingiz">${r.pick.map((i, j) => `<button class="tile" data-un="${j}" ${r.ans ? 'style="opacity:1" disabled' : ''}>${esc(w[i])}</button>`).join('')}</div><div class="opts t">${x.sh.map(i => `<button class="tile" data-w="${i}" ${r.pick.includes(i) || r.ans ? 'disabled' : ''}>${esc(w[i])}</button>`).join('')}</div>`;
  } else if (x.t === 'm') return matchGame(x, name, back);
  else if (x.t === 'g') return gapGame(x, name, back);
  const a = r.ans, last = r.i === r.items.length - 1;
  const fb = a ? `<div class="fb ${a.ok ? 'r' : 'n'}" role="status"><b>${a.ok ? 'To‘g‘ri!' : a.near ? 'Deyarli to‘g‘ri, bitta harf xato.' : x.t === 'o' ? 'Namunadagi tartib boshqacha.' : 'Xato.'}</b>${a.ok && x.t === 'q' ? '' : `<p lang="ru">${esc(full(x))}</p>`}${x.why ? `<p>${esc(x.why)}</p>` : ''}</div>` : '';
  app.innerHTML = `<div class="w"><div class="run"><div class="row" style="margin:0"><b>${name}</b><a href="${back}">Chiqish</a></div><div class="bar"><i style="width:${(r.i + (a ? 1 : 0)) / r.items.length * 100}%"></i></div>${h}${fb}<div class="act">${a ? `<button class="btn" id="next">${last ? 'Natijani ko‘rish' : 'Keyingisi'}</button>${x.t !== 'q' ? spk(full(x)) : ''}` : x.t === 'w' || x.t === 'o' ? `<button class="btn" id="check">Tekshirish</button>` : ''}${x.t === 'w' && !a ? `<button class="btn g" id="kb">${kbOn() ? 'Klaviaturani yashirish' : 'Ruscha klaviatura'}</button><button class="btn g" id="skip">Bilmayman</button>` : ''}</div><p class="hint" style="margin-top:18px">${r.i + 1} / ${r.items.length}</p></div></div>`;
  if (focus) (a ? $('#next') : matchMedia('(pointer:fine)').matches ? $('#javob') : null)?.focus();
}
function near(a, b) { if (Math.abs(a.length - b.length) > 1 || b.length < 4) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i); }
function answer(v, ok, nr) {
  const r = run; if (r.ans) return;
  r.ans = {v, ok, near: nr}; r.tot++;
  if (ok) r.ok++; else r.bad.push(r.i);
  step();
}
function check() {
  const r = run, x = r.items[r.i];
  if (r.ans) return next();
  if (x.t === 'w') {
    const v = norm(r.val); if (!v) return toast('Avval javobni yozing.');
    const c = x.o.map(norm).concat(norm(full(x)));
    answer(r.val, c.includes(v), near(v, norm(x.o[0])));
  } else if (x.t === 'o') {
    const w = x.ru.split(' '); if (r.pick.length < w.length) return toast('Hamma so‘zni joylashtiring.');
    const v = r.pick.map(i => w[i]).join(' '); answer(v, v === x.ru);
  }
}
function next() { const r = run; r.i++; r.ans = null; r.pick = []; r.val = ''; step(); scrollTo(0, 0); }

function matchGame(x, name, back) {
  const r = run; r.m ??= {l: shuf(x.p.map((_, i) => i)), r: shuf(x.p.map((_, i) => i)), ok: [], miss: [], s: null};
  const m = r.m, b = (side, i) => `<button data-m="${side}${i}" ${m.ok.includes(i) ? 'disabled' : ''} class="${m.ok.includes(i) ? 'r' : m.w && m.w[side] === i ? 'n' : ''}" aria-pressed="${!!m.s && m.s[0] === side && m.s[1] === i}" ${side === 'l' ? 'lang="ru"' : ''}>${esc(x.p[i][side === 'l' ? 0 : 1])}</button>`;
  const fin = m.ok.length === x.p.length;
  app.innerHTML = `<div class="w"><div class="run"><div class="row" style="margin:0"><b>${name}</b><a href="${back}">Chiqish</a></div><div class="bar"><i style="width:${m.ok.length / x.p.length * 100}%"></i></div><p class="hint">Avval bir ustundan, keyin ikkinchisidan so‘z bosing.</p><div class="mt"><div>${m.l.map(i => b('l', i)).join('')}</div><div>${m.r.map(i => b('r', i)).join('')}</div></div><div class="act">${fin ? '<button class="btn" id="mdone">Natijani ko‘rish</button>' : ''}</div></div></div>`;
  $('#mdone')?.focus();
}
function matchPick(s, i) {
  const m = run.m; m.w = null;
  if (!m.s || m.s[0] === s) { m.s = [s, i]; if (s === 'l') say(run.items[0].p[i][0], true); }
  else {
    const j = m.s[1]; m.s = null;
    const p = run.items[0].p;
    if (i === j || p[i][1] === p[j][1]) m.ok.push(j === i ? i : s === 'l' ? i : j);
    else { m.w = {[s]: i, [s === 'l' ? 'r' : 'l']: j}; const q = s === 'l' ? i : j; if (!m.miss.includes(q)) m.miss.push(q); }
  }
  step(false);
}
function gapGame(x, name, back) {
  const r = run; r.g ??= {a: {}, sel: 0, fin: false};
  const g = r.g, l = L[x.n], used = Object.values(g.a);
  const rows = l.d.map((d, i) => {
    const gi = x.g.findIndex(q => q[0] === i); let t = esc(d.ru);
    if (gi >= 0) {
      const w = x.g[gi][1], at = d.ru.search(new RegExp('(?<![А-Яа-яЁё-])' + w + '(?![А-Яа-яЁё-])')), v = g.a[gi] ?? '';
      t = esc(d.ru.slice(0, at)) + `<button class="gap ${g.fin ? (v === w ? 'r' : 'n') : ''}" style="background:${!g.fin && g.sel === gi ? 'var(--soft)' : g.fin ? '' : 'none'};border-width:0 0 3px;min-height:36px" data-g="${gi}" ${g.fin ? 'disabled' : ''} aria-label="Bo‘sh joy ${gi + 1}">${esc(v) || '&nbsp;'}</button>` + (g.fin && v !== w ? ` <b style="color:var(--ok)">${esc(w)}</b> ` : '') + esc(d.ru.slice(at + w.length));
    }
    return `<div><span></span><span><span class="who">${esc(d.who)}:</span> <span lang="ru">${t}</span><small>${esc(d.uz)}</small></span></div>`;
  }).join('');
  const all = used.length === x.g.length;
  app.innerHTML = `<div class="w"><div class="run"><div class="row" style="margin:0"><b>${name}</b><a href="${back}">Chiqish</a></div><h2 style="margin:20px 0 6px">${esc(l.dt)}</h2><p class="hint">Bo‘sh joyni tanlang, keyin so‘zni bosing. So‘zni olib tashlash uchun joyini qayta bosing.</p><div class="opts t" style="position:sticky;top:54px;background:var(--bg);padding:8px 0;z-index:2">${x.b.map((w, i) => `<button class="tile" data-b="${i}" ${used.includes(w) || g.fin ? 'disabled' : ''}>${esc(w)}</button>`).join('')}</div><div class="dl">${rows}</div><div class="act">${g.fin ? '<button class="btn" id="gdone">Natijani ko‘rish</button>' : `<button class="btn" id="gcheck" ${all ? '' : 'disabled'}>Tekshirish</button>`}</div></div></div>`;
}
function finish(back, name, n, k) {
  const r = run, pc = Math.round(r.ok / r.tot * 100);
  if (n && !r.retry && !r.saved) { r.saved = 1; save(n + '-' + k, pc); }
  const nk = n && KEYS[KEYS.indexOf(k) + 1];
  const bad = r.bad.map(i => r.items[i]);
  const list = (r.gb || []).concat(bad.map(x => [full(x), x.t === 'q' ? x.ask : x.uz]));
  app.innerHTML = `<div class="w"><div class="run"><b>${name}</b><div class="score" style="margin:26px 0 10px">${r.ok} / ${r.tot}</div><p>${pc === 100 ? 'Hammasi to‘g‘ri! Mavzuni yaxshi o‘zlashtiribsiz.' : pc >= PASS ? 'Yaxshi natija. Xatolarni ko‘rib chiqing va davom eting.' : 'Qoidani yana bir o‘qib, qayta urinib ko‘ring. 70% dan boshlab mashq bajarilgan hisoblanadi.'}</p>${list.length ? `<h3 style="margin-top:26px">Shularni takrorlang</h3><ul class="mis">${list.map(([a, u]) => `<li><span lang="ru">${esc(a)}</span><br>${esc(u)}</li>`).join('')}</ul>` : ''}<div class="act">${bad.length ? '<button class="btn" id="fix">Xatolarni qayta ishlash</button>' : ''}${nk ? `<a class="btn ${bad.length ? 'g' : ''}" href="#d${n}-${nk}">Keyingi mashq: ${EX[nk][0]}</a>` : ''}<button class="btn g" id="redo">Boshidan</button><a class="btn g" href="${back}">${n ? 'Darsga qaytish' : 'Bosh sahifa'}</a></div></div></div>`;
}

// ---------- Bosh sahifa ----------
const CASES = ['Именительный', 'Родительный', 'Дательный', 'Винительный', 'Творительный', 'Предложный'];
const WORDS = [
  ['книга', ['кто? что?|книг{а}|Это книга.|Bu kitob.', 'чего?|книг{и}|У меня нет книги.|Menda kitob yo‘q.', 'чему?|книг{е}|Я рад книге.|Kitobdan xursandman.', 'что?|книг{у}|Я читаю книгу.|Kitobni o‘qiyapman.', 'чем?|книг{ой}|Я доволен книгой.|Kitobdan mamnunman.', 'о чём?|о книг{е}|Мы говорим о книге.|Kitob haqida gaplashamiz.']],
  ['брат', ['кто?|брат|Это мой брат.|Bu mening akam.', 'кого?|брат{а}|Машина брата.|Akamning mashinasi.', 'кому?|брат{у}|Я звоню брату.|Akamga qo‘ng‘iroq qilyapman.', 'кого?|брат{а}|Я вижу брата.|Akamni ko‘ryapman.', 'с кем?|с брат{ом}|Я иду с братом.|Akam bilan ketyapman.', 'о ком?|о брат{е}|Думаю о брате.|Akam haqida o‘ylayapman.']],
  ['окно', ['что?|окн{о}|Большое окно.|Katta deraza.', 'чего?|у окн{а}|Стол у окна.|Stol deraza yonida.', 'чему?|к окн{у}|Подойди к окну.|Deraza oldiga kel.', 'что?|окн{о}|Открой окно.|Derazani och.', 'под чем?|под окн{ом}|Сад под окном.|Bog‘ deraza ostida.', 'на чём?|на окн{е}|Цветы на окне.|Gullar derazada.']],
  ['друзья', ['кто?|друзь{я}|Это мои друзья.|Bular do‘stlarim.', 'кого?|друз{ей}|Много друзей.|Do‘stlar ko‘p.', 'кому?|друзь{ям}|Помогаю друзьям.|Do‘stlarga yordam beraman.', 'кого?|друз{ей}|Жду друзей.|Do‘stlarni kutyapman.', 'с кем?|с друзь{ями}|Гуляю с друзьями.|Do‘stlar bilan sayr qilaman.', 'о ком?|о друзь{ях}|Рассказ о друзьях.|Do‘stlar haqida hikoya.']],
];
let hw = 0, hc = 3;
const petal = 'M0-222C24-204 26-168 0-140C-26-168-24-204 0-222Z';
const plate = `<svg viewBox="-250 -250 500 500" aria-hidden="true"><defs><radialGradient id="pg" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d5def6"/></radialGradient></defs><ellipse cx="10" cy="16" rx="240" ry="236" fill="#0f2466" opacity=".55"/><circle r="240" fill="url(#pg)"/><circle r="233" fill="none" stroke="#1b3a9c" stroke-width="5"/>${Array.from({length: 12}, (_, i) => `<g transform="rotate(${i * 30})"><path d="${petal}" fill="#1b3a9c"/><path d="M0-214C12-200 13-172 0-152C4-174 4-196 0-214Z" fill="#8ea6ee"/><g transform="rotate(15)" fill="none" stroke="#3f62cf" stroke-width="4" stroke-linecap="round"><path d="M0-146C-3-166 3-178 0-192"/><path d="M0-168C14-170 18-182 15-194M0-160C-14-164-18-176-15-188"/><circle cx="0" cy="-206" r="7" fill="${i % 3 ? '#1b3a9c' : '#cf2f1e'}" stroke="none"/></g></g>`).join('')}<circle r="137" fill="#fff" stroke="#1b3a9c" stroke-width="2.5"/><circle r="130" fill="none" stroke="#8ea6ee" stroke-width="1.5"/></svg>`;
function plateText() { const [q, w, s, u] = WORDS[hw][1][hc].split('|'); return `<span class="q">${q}</span><span class="word" lang="ru">${esc(w).replace(/\{(.+?)\}/, '<b>$1</b>')}</span><small><span lang="ru">${s}</span><br>${u}</small>`; }
const GR = [['Asoslar va fe’l', 'Harflar, rod va uch zamon: birinchi gaplaringiz shu yerda.', 1, 7], ['Olmosh, sifat, vaqt', 'Tasvirlash, solishtirish, buyurish va vaqtni aytish.', 8, 12], ['Kelishiklar', 'Olti kelishik: avval otlar, keyin sifatlar, oxirida ko‘plik.', 13, 24]];
function home() {
  let go = Object.keys(L).find(n => done(n) < KEYS.length) || 1;
  const any = Object.keys(P).length > 0;
  app.innerHTML = `<section class="hero"><div class="w"><div><h1>Rus tili: 24 dars, alifbodan kelishiklargacha</h1><p>Har bir darsda avval mavzu o‘zbekcha tushuntiriladi, keyin yetti xil mashq bor. So‘z oxiri kelishikda qanday o‘zgarishini shu yerning o‘zida sinab ko‘ring.</p><div class="words">${WORDS.map((w, i) => `<button data-hw="${i}" lang="ru" aria-pressed="${i === hw}">${w[0]}</button>`).join('')}</div><a class="btn" href="#d${go}">${any ? 'Davom etish: ' + go + '-dars' : '1-darsni boshlash'}</a></div><div><div class="plate">${plate}<div id="pt" aria-live="polite">${plateText()}</div></div><div class="cases">${CASES.map((c, i) => `<button data-hc="${i}" aria-pressed="${i === hc}">${c}</button>`).join('')}</div></div></div></section>
  <section class="b"><div class="w">${GR.map(([t, s, a, b]) => `<div class="grp"><h2>${t}</h2><p>${s}</p><div class="ls">${Array.from({length: b - a + 1}, (_, i) => { const l = L[a + i], d = done(l.n); return `<a href="#d${l.n}"><i>${l.n}</i><span><strong>${esc(l.uz)}</strong><small>Suhbat: ${esc(l.topic)}</small></span><span class="pr ${d === KEYS.length ? 'done' : ''}">${d === KEYS.length ? 'Tugadi' : d ? d + ' / ' + KEYS.length : ''}</span></a>`; }).join('')}</div></div>`).join('')}</div></section>`;
}

// ---------- Dars ----------
function table(r) {
  const c = Math.max(...r.map(x => x.length)), wd = c > 4;
  const row = (x, t) => `<tr>${Array.from({length: c}, (_, i) => `<${t} ${wd && !i ? 'class="name"' : ''}>${md(x[i] || '')}</${t}>`).join('')}</tr>`;
  return `<div class="scroll"><table class="${wd ? 'wide' : ''}"><thead>${row(r[0], 'th')}</thead><tbody>${r.slice(1).map(x => row(x, 'td')).join('')}</tbody></table></div>`;
}
const theory = l => l.th.map(b => b.t === 'h' ? `<h3>${b.x ? '<span class="x">Qo‘shimcha</span>' : ''}${md(b.s)}</h3>` : b.t === 'tb' ? table(b.r) : b.t === 'ul' ? `<ul>${b.r.map(x => `<li>${md(x)}</li>`).join('')}</ul>` : b.t === 'note' ? `<div class="note"><b>Eslab qoling</b>${md(b.s)}</div>` : b.t === 'err' ? `<div class="err"><b>Ko‘p uchraydigan xato</b>${md(b.s)}</div>` : `<p>${md(b.s)}</p>`).join('');
function lesson(n) {
  const l = L[n];
  app.innerHTML = `<div class="lh"><div class="w"><p style="margin:0 0 6px">${n}-dars</p><h1>${esc(l.uz)}</h1><p class="ru" lang="ru">${esc(l.ru)}</p><p>${md(l.goal)}</p></div></div>
  <div class="w"><nav class="nav" aria-label="Dars bo‘limlari"><a href="#" data-to="s1">Tushuntirish</a><a href="#" data-to="s2">Lug‘at</a><a href="#" data-to="s3">Dialog</a><a href="#" data-to="s4">Mashqlar</a></nav>
  <section class="part" id="s1"><div class="th">${theory(l)}</div></section>
  <section class="part" id="s2"><div class="row"><h2>Lug‘at: ${esc(l.topic)}</h2><button class="btn g" id="hide">Tarjimani yashirish</button></div><div class="voc">${l.v.map(([r, u]) => `<div>${spk(r)}<span lang="ru">${esc(r)}</span><span class="uz">${esc(u)}</span></div>`).join('')}</div></section>
  <section class="part" id="s3"><h2>Dialog: ${esc(l.dt)}</h2><div class="dl">${l.d.map(d => `<div>${spk(d.ru)}<span><span class="who">${esc(d.who)}:</span> <span lang="ru">${esc(d.ru)}</span><small>${esc(d.uz)}</small></span></div>`).join('')}</div></section>
  <section class="part" id="s4"><h2>Mashqlar</h2><div class="ex">${KEYS.map(k => { const b = best(n, k); return `<a href="#d${n}-${k}"><strong>${EX[k][0]}</strong><small>${EX[k][1]}</small><em class="${b >= PASS ? 'ok' : ''}">${b == null ? 'Boshlash' : 'Eng yaxshi natija: ' + b + '%'}</em></a>`; }).join('')}</div>
  <div class="act" style="margin-top:28px">${n > 1 ? `<a class="btn g" href="#d${n - 1}">${n - 1}-dars</a>` : ''}${n < N ? `<a class="btn" href="#d${+n + 1}">Keyingi dars: ${esc(L[+n + 1].uz)}</a>` : ''}</div></section></div>`;
}
function ref() {
  const g = (a, h) => { const i = L[a].th.findIndex(b => b.t === 'h' && b.s.startsWith(h)); return table(L[a].th[i + 1].r); };
  app.innerHTML = `<div class="lh"><div class="w"><h1>Kelishiklar jadvali</h1><p>Mashq paytida qarab turish uchun: savollar, qo‘shimchalar va predloglar bir joyda.</p></div></div><div class="w"><div class="th" style="padding-block:20px 50px;max-width:none"><h2>Birlik</h2><h3>Savol va ma’no</h3>${g(22, 'Olti')}<h3>Ot qo‘shimchalari</h3><p>Р, Д, В, Т, П: kelishiklarning birinchi harflari. 0: qo‘shimcha yo‘q.</p>${g(22, 'Qo‘shimchalar')}<h3>Predloglar</h3>${g(22, 'Predlog')}<h3>Ikki kelishikda keladigan predloglar</h3>${g(22, 'Ikki')}<h2 style="margin-top:24px">Ko‘plik</h2><h3>Otlar</h3>${g(23, 'Umumiy')}<h3>Sifatlar</h3>${g(24, 'Bitta')}<h2 style="margin-top:24px">Shaxs olmoshlari</h2>${g(8, 'Olmoshlar kelishikda')}</div></div>`;
}

// ---------- Yo‘nalish ----------
function draw(keep) {
  const h = location.hash.slice(1), m = h.match(/^d(\d+)(?:-(\w+))?$/), y = scrollY;
  const okl = m && L[m[1]];
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (okl && EX[m[2]]) { if (!keep || !run) start(h, build(m[1], m[2])); }
  else if (h === 'aralash') { if (!keep || !run) start(h, mixed()); }
  else { run = null; if (okl) lesson(+m[1]); else if (h === 'jadval') ref(); else home(); }
  document.title = okl ? m[1] + '-dars: ' + L[m[1]].uz : 'Rus tili darslari';
  scrollTo(0, keep ? y : 0);
}
addEventListener('hashchange', () => draw());
document.addEventListener('click', e => {
  const b = e.target.closest('button,a,.uz'); if (!b) return;
  const d = b.dataset, r = run;
  if (d.say) return say(d.say);
  if (d.to) { e.preventDefault(); return document.getElementById(d.to).scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); }
  if (b.classList.contains('uz')) return b.classList.toggle('on');
  if (b.id === 'hide') { const on = $('.voc').classList.toggle('hide'); $$('.uz.on').forEach(x => x.classList.remove('on')); b.textContent = on ? 'Tarjimani ko‘rsatish' : 'Tarjimani yashirish'; return; }
  if (d.hw || d.hc) {
    if (d.hw) hw = +d.hw; else hc = +d.hc;
    $('#pt').innerHTML = plateText();
    $$('[data-hw]').forEach((x, i) => x.setAttribute('aria-pressed', i === hw)); $$('[data-hc]').forEach((x, i) => x.setAttribute('aria-pressed', i === hc)); return;
  }
  if (!r) return;
  const x = r.items[r.i];
  if (d.o) { const v = x.sh[+d.o]; return answer(v, v === x.o[0]); }
  if (d.w) { r.pick.push(+d.w); return step(false); }
  if (d.un) { r.pick.splice(+d.un, 1); return step(false); }
  if (d.m) return matchPick(d.m[0], +d.m.slice(1));
  if (d.g) { const i = +d.g; if (r.g.a[i]) delete r.g.a[i]; r.g.sel = i; return keepY(); }
  if (d.b) {
    const g = r.g; if (g.sel == null || g.a[g.sel]) g.sel = x.g.findIndex((_, i) => !g.a[i]);
    g.a[g.sel] = x.b[+d.b]; const nx = x.g.findIndex((_, i) => !g.a[i]); g.sel = nx < 0 ? null : nx; return keepY();
  }
  if (d.c) { const i = $('#javob'); r.val = d.c === 'back' ? r.val.slice(0, -1) : r.val + d.c; i.value = r.val; return; }
  if (b.id === 'check') return check();
  if (b.id === 'next') return next();
  if (b.id === 'skip') return answer('', false);
  if (b.id === 'kb') { try { localStorage.setItem('rus24kb', kbOn() ? '0' : '1'); } catch {} return step(); }
  if (b.id === 'redo') return draw();
  if (b.id === 'fix') return start(r.key, r.bad.map(i => r.items[i]), true);
  if (b.id === 'mdone') { r.tot = x.p.length; r.ok = r.tot - r.m.miss.length; r.gb = r.m.miss.map(i => x.p[i]); r.i = 1; return step(); }
  if (b.id === 'gcheck') { r.g.fin = true; return keepY(); }
  if (b.id === 'gdone') { const l = L[x.n]; r.tot = x.g.length; r.gb = []; r.ok = 0; x.g.forEach(([i, w], j) => r.g.a[j] === w ? r.ok++ : r.gb.push([l.d[i].ru, l.d[i].uz])); r.i = 1; scrollTo(0, 0); return step(); }
});
function keepY() { const y = scrollY; step(false); scrollTo(0, y); }
addEventListener('input', e => { if (e.target.id === 'javob' && run) run.val = e.target.value; });
addEventListener('keydown', e => {
  if (!run) return;
  if (e.key === 'Enter' && e.target.id === 'javob') { e.preventDefault(); check(); }
  const x = run.items[run.i];
  if (x && (x.t === 'q' || x.t === 'f') && !run.ans && /^[1-4]$/.test(e.key) && x.sh[e.key - 1]) { const v = x.sh[e.key - 1]; answer(v, v === x.o[0]); }
});
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({run, hash: location.hash}));
const boot = d => { if (d && d.run && d.hash === location.hash) { run = d.run; step(false); } else draw(); };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
