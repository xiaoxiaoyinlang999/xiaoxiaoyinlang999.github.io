/* voice v2 2026-12-04: 三层声音融入
   ① 首触问候（每会话一次）② 戳手办随机台词 ③ UI 8-bit 音效（WebAudio 合成，零素材）
   + SOUND ON/OFF 开关（localStorage）；VOICE 区曲目单保留互斥播放 */
(function () {
  var SKEY = 'sw_sound', GKEY = 'sw_greeted';
  var ON = localStorage.getItem(SKEY) !== 'off';
  var GREETING = 'assets/voice_archive_silverwolf_2.mp3';
  var POKE_LINES = [
    'assets/voice_companionX_silverwolf_141.mp3',
    'assets/voice_chapter0_1_silverwolf_114.mp3',
    'assets/voice_side1_ytzx_silverwolf_125.mp3',
    'assets/voice_archive_silverwolf_6.mp3'
  ];

  // ---- 音频池 + 互斥播放 ----
  var cache = {}, current = null, currentRow = null;
  function audio(src) {
    if (!cache[src]) { var a = new Audio(src); a.preload = 'none'; cache[src] = a; }
    return cache[src];
  }
  function stopCur() {
    if (current) { current.pause(); current.currentTime = 0; }
    if (currentRow) currentRow.classList.remove('playing');
    current = null; currentRow = null;
  }
  function play(src, row) {
    if (!ON) return;
    if (current !== audio(src)) stopCur();
    var a = audio(src);
    if (a.paused) {
      a.play(); current = a; currentRow = row || null;
      if (row) row.classList.add('playing');
    } else stopCur();
  }

  // ---- SOUND 开关 ----
  var btn = document.querySelector('.sound-toggle');
  function renderBtn() {
    if (!btn) return;
    btn.textContent = ON ? 'SOUND ON' : 'SOUND OFF';
    btn.setAttribute('aria-pressed', String(ON));
  }
  renderBtn();
  if (btn) btn.addEventListener('click', function () {
    ON = !ON;
    localStorage.setItem(SKEY, ON ? 'on' : 'off');
    if (!ON) stopCur();
    renderBtn();
    blip(ON ? 880 : 220);
  });

  // ---- 语音条曲目单 ----
  document.querySelectorAll('.voice-row').forEach(function (row) {
    var src = row.dataset.src;
    audio(src).addEventListener('ended', function () {
      row.classList.remove('playing');
      if (current === audio(src)) { current = null; currentRow = null; }
    });
    row.addEventListener('click', function () { play(src, row); });
  });

  // ---- ① 首触问候 ----
  function greet() {
    if (sessionStorage.getItem(GKEY) === '1') return;
    sessionStorage.setItem(GKEY, '1');
    play(GREETING);
  }
  addEventListener('pointerdown', greet, { once: true, capture: true });
  addEventListener('keydown', greet, { once: true, capture: true });

  // ---- ② 戳手办（ducky-view dispatches ducky:poke）----
  addEventListener('ducky:poke', function () {
    play(POKE_LINES[Math.floor(Math.random() * POKE_LINES.length)]);
  });

  // ---- ③ UI 音效（WebAudio 合成）----
  var actx = null;
  function ctx() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    return actx;
  }
  function tone(f0, f1, dur, vol, type) {
    if (!ON) return;
    try {
      var c = ctx();
      if (!c || c.state === 'suspended') return;
      var t = c.currentTime;
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t); o.stop(t + dur);
    } catch (e) { /* 音效失败静默 */ }
  }
  function tick() { tone(800, 800, 0.018, 0.05); }            // hover：短促 tick
  function blip(freq) { tone(freq || 1200, (freq || 1200) / 3, 0.03, 0.08); } // click：下滑 blip

  if (matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.btn, .voice-row, .menu .row').forEach(function (el) {
      el.addEventListener('pointerenter', tick);
    });
  }
  document.querySelectorAll('.btn').forEach(function (el) {
    el.addEventListener('click', function () { blip(); });
  });
})();
