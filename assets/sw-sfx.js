/* Silver Wolf · SFX engine — Web Audio 合成，零音频文件
 * 手法借鉴 anjia-zufang：全部音效 oscillator/noise 现场合成。
 * 纪律：AudioContext 必须等首次用户手势 init（autoplay 政策）。
 */
const SFX = (() => {
  let ctx = null, master = null, boxTimer = null, muted = false;
  const now = () => ctx.currentTime;

  /* 过期音效丢弃闸（借鉴 grandtheftgta menu-audio.js 的 220ms 时序闸精神）
   * 原版闸：迟到 >220ms 的 buffer 不播，防止旧导航事件的音效串到新页面。
   * 本站变体：合成音效无异步迟到，改为 per-cue 防连击——
   * minMs 内的重复事件直接丢（鼠标扫过一排链接只出第一声 tick）。
   */
  const lastCue = {};
  function gate(name, minMs) {
    const t = performance.now();
    if (t - (lastCue[name] || 0) < minMs) return false;
    lastCue[name] = t;
    return true;
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.7;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
  }

  const ok = () => !!ctx && !muted;

  function tone(freq, dur = 0.15, vol = 0.2, type = 'square', slideTo = 0, delay = 0) {
    if (!ok()) return;
    const t = now() + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noiseBuf(sec = 1) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function noiseHit(dur = 0.2, vol = 0.15, freq = 900) {
    if (!ok()) return;
    const t = now();
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf(dur + 0.1);
    f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.05);
  }

  /* 街机按键 blip */
  function click() { if (!gate('click', 60)) return; tone(1180, 0.06, 0.14, 'square', 560); }
  /* 极轻 hover tick */
  function hover() { if (!gate('hover', 40)) return; tone(2400, 0.02, 0.04, 'sine'); }
  /* 解锁提示：上行双音 */
  function unlock() {
    tone(660, 0.09, 0.12, 'triangle');
    tone(990, 0.14, 0.12, 'triangle', 0, 0.09);
  }
  /* 静电毛刺 */
  function glitch(vol = 0.12) { noiseHit(0.14, vol, 1400); }
  /* 耳语：滤波噪声渐弱（暗房线索） */
  function whisper(dur = 1.6) { noiseHit(dur, 0.06, 480); }

  /* 八音盒：A 小调音序循环，三角波，音量压得很低 */
  const MELODY = [440, 523.25, 659.25, 880, 783.99, 659.25, 523.25, 329.63];
  function boxOn() {
    if (!ok() || boxTimer) return;
    let i = 0;
    const step = () => {
      if (!ok()) { boxStop(); return; }
      const f = MELODY[i % MELODY.length];
      tone(f, 0.5, 0.05, 'triangle');
      if (i % 4 === 0) tone(f / 4, 0.7, 0.03, 'sine');
      i++;
    };
    step();
    boxTimer = setInterval(step, 520);
  }
  function boxStop() { if (boxTimer) { clearInterval(boxTimer); boxTimer = null; } }

  /* 语音：v1 用浏览器 speechSynthesis；VOICE_URL hook 留给米哈游预合成 */
  const VOICE_URL = ''; // 后续填 assets/wolf_voice.ogg 即换真声
  function speak(text) {
    if (!ok()) return;
    if (VOICE_URL) {
      const a = new Audio(VOICE_URL); a.volume = 0.9; a.play().catch(() => {});
      return;
    }
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN'; u.rate = 1.05; u.pitch = 1.2; u.volume = 0.9;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  function setMuted(m) { muted = !!m; if (muted) boxStop(); }
  const isMuted = () => muted;

  return { init, click, hover, unlock, glitch, whisper, boxOn, boxStop, speak, setMuted, isMuted };
})();

export default SFX;
