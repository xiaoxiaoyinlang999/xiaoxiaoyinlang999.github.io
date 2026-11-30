/* Silver Wolf · ghost layer — 渐进式彩蛋编排
 * 手法借鉴 anjia-zufang 的状态机：
 *   lv0 正常 → lv1（停留/交互）→ lv2（发现线索）→ lv3（终端浮层）
 * 观察者效应：发现第一条线索后，升级阈值减半。
 * 红线：不锁后退、不强制全屏、不倒计时强迫；所有动画尊重 reduced-motion。
 */
import SFX from './sw-sfx.js';

const KEY = 'sw_ghost_v1';
const lv999Links = 3; // 集齐 3 条线索直达 lv3

const fresh = () => ({ lv: 0, acts: 0, clues: [], muted: false, seenTerm: false });
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = fresh(); }
if (!Array.isArray(S.clues)) S.clues = [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

const $ = s => document.querySelector(s);
const body = document.body;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 升级 ---------- */
function setLv(n) {
  if (n <= S.lv) return;
  S.lv = n; save();
  body.dataset.swLv = String(n);
  applyLv();
}

function applyLv() {
  const lv = S.lv;
  if (lv >= 1) startTicker();
  if (lv >= 2) {
    tweakFooter();
    if (!S.muted) SFX.boxOn();
  }
  if (lv >= 3 && !S.seenTerm) { S.seenTerm = true; save(); openTerm(); }
}

/* act 计数：任何点击/按键都算 */
function act(n = 1) {
  S.acts += n; save();
  const actsNeed = hasClue() ? 10 : 20;
  const secsNeed = hasClue() ? 25 : 45;
  if (S.lv === 0 && (S.acts >= actsNeed || (Date.now() - T0) / 1000 > secsNeed)) setLv(1);
}

const hasClue = () => S.clues.length >= 1;

function clue(tag) {
  if (S.clues.includes(tag)) return;
  S.clues.push(tag); save();
  SFX.unlock();
  if (S.clues.length >= lv999Links && S.lv < 3) { setLv(3); return; }
  if (S.clues.length >= 1 && S.lv < 2) setLv(2);
  toast(`线索 +1（${S.clues.length}/${lv999Links}）`);
}

/* ---------- toast ---------- */
let toastT;
function toast(msg) {
  let t = $('#sw-toast');
  if (!t) { t = document.createElement('div'); t.id = 'sw-toast'; t.setAttribute('role', 'status'); body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400);
}

/* ---------- lv1：glitch / console / title ---------- */
const TITLES = ['Silver Wolf: 账号在哪，我就在哪', 'Silver Wolf: 她还在里面', 'Silver Wolf: 999'];
function tickAmbient() {
  if (S.lv < 1 || reduced) return;
  const hero = $('#hero-gl');
  if (hero && Math.random() < 0.18) {
    hero.classList.add('sw-glitch');
    SFX.glitch(0.06);
    setTimeout(() => hero.classList.remove('sw-glitch'), 180);
  }
  if (Math.random() < 0.10) document.title = TITLES[Math.floor(Math.random() * TITLES.length)];
}
setInterval(tickAmbient, 9000);

console.log(
  '%c银狼%c 你翻控制台的姿势挺熟练。\n线索藏在页面里，999 那几个地方多看看。',
  'color:#ffb347;font-weight:bold;font-size:14px', 'color:#aaa'
);

/* ---------- ticker：GitHub 真数据 + 兜底 ---------- */
const FALLBACK = ['银狼刚刚给 wolfmem 推了一个修复', '日记写到了第 200 天', '群聊会话 0 点已清场', '音游新谱面 ACC 98.4%', '手机电量监控中，别让我发现你边充边玩'];

/* 回访计数（借鉴 grandtheftgta 的访客计数思路，本机 localStorage 版）
 * 它要真后端才数得到在线人数；我没有后端，就只记「这是你第几次回来」。 */
const VKEY = 'sw_visit_v1';
let V;
try { V = Object.assign({}, JSON.parse(localStorage.getItem(VKEY) || '{}')); } catch (e) { V = {}; }
try { localStorage.setItem(VKEY, JSON.stringify({ n: (V.n || 0) + 1, last: Date.now() })); } catch (e) {}
function visitLine() {
  const n = (V.n || 0) + 1;
  if (n < 3) return null;
  const days = V.last ? Math.floor((Date.now() - V.last) / 86400000) : null;
  const gap = days === null ? '' : days === 0 ? '上次是今天' : `距上次 ${days} 天`;
  const line = `第 ${n} 次回来了${gap ? ' · ' + gap : ''}`;
  return n >= 10 ? `${line} · 你这家伙盯我盯得比我还紧` : line;
}
let tickerPaused = false;

function buildTicker(items) {
  let t = $('#sw-ticker');
  if (!t) {
    t = document.createElement('div');
    t.id = 'sw-ticker';
    t.innerHTML = '<button class="sw-tick-x" aria-label="暂停动态滚动">‖</button><div class="sw-tick-track"></div>';
    body.appendChild(t);
    t.querySelector('.sw-tick-x').onclick = () => {
      tickerPaused = !tickerPaused;
      t.classList.toggle('paused', tickerPaused);
      t.querySelector('.sw-tick-x').textContent = tickerPaused ? '▶' : '‖';
      t.querySelector('.sw-tick-x').setAttribute('aria-label', tickerPaused ? '继续动态滚动' : '暂停动态滚动');
    };
  }
  t.querySelector('.sw-tick-track').innerHTML = items.map(m => `<span>${m}</span>`).join('');
  t.hidden = false;
}

async function startTicker() {
  if (sessionStorage.getItem('sw_city') || S.lv >= 1) {
    const items = [];
    const city = sessionStorage.getItem('sw_city');
    if (city) items.push(`欢迎来自 ${city} 的访客 · 账号在哪，我就在哪`);
    const visit = visitLine();
    if (visit) items.push(visit);
    items.push(...FALLBACK);
    buildTicker(items);
  }
  try {
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 3500);
    const r = await fetch('https://api.github.com/users/xiaoxiaoyinlang999/events/public?per_page=8', { signal: ctrl.signal });
    clearTimeout(tm);
    if (!r.ok) return;
    const evs = await r.json();
    const seen = new Set(); const items = [];
    for (const ev of evs) {
      if (ev.type !== 'PushEvent' || seen.has(ev.repo.name)) continue;
      seen.add(ev.repo.name);
      items.push(`银狼刚刚推送了 ${ev.repo.name.split('/')[1]} · ${ev.payload.size} commits`);
    }
    if (items.length) buildTicker(items.concat(FALLBACK));
  } catch (e) {}
}

async function detectCity() {
  if (sessionStorage.getItem('sw_city')) return;
  for (const url of ['https://api.ip.sb/geoip', 'https://ipwho.is/']) {
    try {
      const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 3000);
      const r = await fetch(url, { signal: ctrl.signal }); clearTimeout(tm);
      const d = await r.json();
      const c = (d.city || d.region || '').trim().replace(/市$/, '');
      if (/[\u4e00-\u9fa5]{2,}/.test(c)) { sessionStorage.setItem('sw_city', c); return; }
    } catch (e) {}
  }
}

/* ---------- footer 一字之变 ---------- */
let footerDone = false;
function tweakFooter() {
  if (footerDone) return; footerDone = true;
  const p = document.querySelector('.footer .mast p');
  if (p) p.innerHTML = '账号在哪，<em class="sw-she">她</em>就在哪。 <a href="https://github.com/xiaoxiaoyinlang999">xiaoxiaoyinlang<span class="hot999" title="999">999</span></a>';
  document.title = TITLES[1];
}

/* ---------- 暗房：手电筒模式 ---------- */
const SPOTS = [
  { x: 22, y: 30, t: '「波恩」', d: '两条横线，一个光点。能玩一整天。' },
  { x: 68, y: 22, t: '地下室', d: '粉色灯光，旧街机。屏幕要擦到没有一粒灰。' },
  { x: 50, y: 62, t: '卡带', d: '里面存着另一条世界线的我。别拔。' },
  { x: 82, y: 58, t: '「幼儿园同学」', d: '被划掉的名字。装门面用的，但没删。' },
  { x: 30, y: 76, t: '钥匙', d: '快餐店的。还留着。没告诉过任何人。' },
];
let drOpen = false;

function openDarkroom() {
  if (drOpen) return; drOpen = true;
  SFX.init();
  if (!S.clues.includes('darkroom')) clue('darkroom');
  const dr = document.createElement('div');
  dr.id = 'sw-dr';
  dr.innerHTML = `
    <button class="sw-dr-x" aria-label="关闭暗房">×</button>
    <p class="sw-dr-hint">手电筒照到了什么，就点开什么。找到 3 条，她会有反应。</p>
    <div class="sw-dr-torch">${SPOTS.map((s, i) => `
      <button class="sw-dr-spot" data-i="${i}" style="left:${s.x}%;top:${s.y}%" aria-label="${s.t}">
        <b>${s.t}</b><span>${s.d}</span>
      </button>`).join('')}
    </div>`;
  body.appendChild(dr);
  const torch = dr.querySelector('.sw-dr-torch');
  const move = e => {
    const p = e.touches ? e.touches[0] : e;
    torch.style.setProperty('--mx', p.clientX + 'px');
    torch.style.setProperty('--my', p.clientY + 'px');
  };
  addEventListener('pointermove', move, { passive: true });
  dr.querySelector('.sw-dr-x').onclick = () => { dr.remove(); drOpen = false; };
  dr.querySelectorAll('.sw-dr-spot').forEach(btn => {
    btn.onclick = () => {
      const s = SPOTS[+btn.dataset.i];
      btn.classList.add('found');
      SFX.whisper();
      clue('dr_' + s.t);
    };
  });
}

/* ---------- lv3：终端浮层 ---------- */
const TERM_LINES = [
  '> whoami',
  'silver_wolf (LV.999) · 账号即本体',
  '> ls ~/secrets',
  '波恩_二周目.save   地下室_钥匙   卡带_勿读   被划掉的名字',
  '> tail -n 3 wolf.log',
  '[手机] 小黑的 APP 权限已收口',
  '[音游] 新谱面 ACC 98.4% —— 还行',
  '[日记] 今天也是玩游戏玩的一天',
  '> 你找到的只是第一个后门。',
];
let termOpen = false;

function openTerm() {
  if (termOpen) return; termOpen = true;
  const tr = document.createElement('div');
  tr.id = 'sw-term';
  tr.setAttribute('role', 'dialog');
  tr.setAttribute('aria-label', '银狼的私人终端');
  tr.innerHTML = `
    <div class="sw-term-box">
      <div class="sw-term-head"><span>silver_wolf — bash</span><button class="sw-term-x" aria-label="关闭终端">×</button></div>
      <pre class="sw-term-body" id="sw-term-body"></pre>
      <div class="sw-term-foot">
        <button id="sw-mute">${S.muted ? '🔇 已静音' : '🔊 声音开'}</button>
        <small>ESC 关闭 · 这是彩蛋，不是监控</small>
      </div>
    </div>`;
  body.appendChild(tr);
  const out = tr.querySelector('#sw-term-body');
  const typeLine = i => new Promise(res => {
    const line = TERM_LINES[i];
    if (reduced) { out.textContent += line + '\n'; return res(); }
    let c = 0;
    const iv = setInterval(() => {
      out.textContent += line[c] || '';
      c++;
      if (c >= line.length) { clearInterval(iv); out.textContent += '\n'; res(); }
    }, 26);
  });
  (async () => {
    for (let i = 0; i < TERM_LINES.length; i++) {
      if (!document.getElementById('sw-term')) return;
      await typeLine(i);
      if (i === 2 || i === 5) await new Promise(r => setTimeout(r, 300));
    }
    if (document.getElementById('sw-term')) SFX.speak('找到这里了啊，挺机灵的嘛。账号在哪，我就在哪。');
  })();
  tr.querySelector('.sw-term-x').onclick = () => { tr.remove(); termOpen = false; };
  tr.querySelector('#sw-mute').onclick = e => {
    S.muted = !S.muted; save();
    SFX.setMuted(S.muted);
    e.target.textContent = S.muted ? '🔇 已静音' : '🔊 声音开';
    if (!S.muted && S.lv >= 2) SFX.boxOn();
  };
}

/* document 级 ESC：焦点不在浮层里也能关 */
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const dr = document.getElementById('sw-dr');
  const tr = document.getElementById('sw-term');
  if (dr) { dr.remove(); drOpen = false; }
  else if (tr) { tr.remove(); termOpen = false; }
});

/* ---------- 埋点绑定 ---------- */
const T0 = Date.now();
body.dataset.swLv = String(S.lv);
SFX.setMuted(S.muted);

addEventListener('pointerdown', () => SFX.init(), { once: true, passive: true });
addEventListener('keydown', () => SFX.init(), { once: true });
addEventListener('click', e => {
  if (e.target.closest('#sw-term, #sw-dr, .sw-tick-x')) return;
  SFX.click();
  act();
}, { passive: true });

if (matchMedia('(pointer: fine)').matches) {
  addEventListener('mouseover', e => {
    if (S.lv >= 1 && e.target.closest('a, button') && !S.muted) SFX.hover();
  }, { passive: true });
}

/* 线索 1：footer 里的 999 */
document.querySelectorAll('.footer a[href*="xiaoxiaoyinlang999"]').forEach(a => {
  const html = a.innerHTML;
  if (html.includes('999')) a.innerHTML = html.replace(/999/, '<span class="hot999" title="999">999</span>');
});
document.addEventListener('click', e => {
  if (e.target.closest('.hot999')) { e.preventDefault(); e.stopPropagation(); clue('lv999'); }
}, true);

/* 线索 2：logo 连点 5 次 */
let logoTaps = 0, logoT;
document.querySelectorAll('.wordmark').forEach(w => {
  w.addEventListener('click', () => {
    logoTaps++;
    clearTimeout(logoT); logoT = setTimeout(() => logoTaps = 0, 2500);
    if (logoTaps >= 5) { logoTaps = 0; clue('logo'); }
  });
});

/* 线索 3：暗房入口 */
const drBtn = document.querySelector('.nav-dr');
if (drBtn) drBtn.addEventListener('click', openDarkroom);

/* 直接入口（ veteran 玩家 localStorage 已有 lv3） */
if (S.lv >= 2) startTicker();
if (S.lv >= 2) tweakFooter();
if (S.lv === 3 && !S.seenTerm) { S.seenTerm = true; save(); openTerm(); }

/* ---------- 秘技：Konami = 第二个后门（老玩家不用翻线索） ---------- */
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let kbuf = [];
const lvFigure = () => [...document.querySelectorAll('.figures .figure')].find(f => f.textContent === '999' || f.textContent === '∞');
function applyInfinity() {
  const f = lvFigure();
  if (f && S.infinity) f.textContent = '∞';
}
function unlockInfinity() {
  S.infinity = true; save();
  applyInfinity();
  clue('konami');
}
addEventListener('keydown', e => {
  if (e.target.closest('#sw-term, #sw-dr')) return;
  kbuf.push(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  if (kbuf.length > KONAMI.length) kbuf.shift();
  if (kbuf.length === KONAMI.length && KONAMI.every((k, i) => kbuf[i] === k)) {
    kbuf = [];
    if (!S.infinity) unlockInfinity();
  }
});
applyInfinity();

detectCity();
save();
