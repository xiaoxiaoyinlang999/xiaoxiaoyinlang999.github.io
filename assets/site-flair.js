/* site-flair.js — 呈现增强层（标杆手法借鉴，2026-11-30）
 * 职责：hero 逐字揭幕（全站唯一 authored moment）+ 数据计数。
 * 彩蛋体系（线索/终端/暗房/Konami/音效）在 sw-ghost.js，互不掺和。
 * 纪律：无 JS 时页面原样可用；reduced-motion 下全部跳过。
 */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1) hero h1 逐字揭幕 */
  const h1 = document.querySelector('.hero h1');
  if (h1 && !reduced) {
    const text = h1.textContent;
    h1.textContent = '';
    h1.setAttribute('aria-label', text);
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch;
      s.style.setProperty('--i', String(i));
      h1.appendChild(s);
    });
    h1.classList.add('sw-chars');
  }

  /* 2) 数据带计数：进视口触发一次，0.4s~1.2s ease-out；reduced 或非纯数字跳过 */
  const figures = document.querySelectorAll('.figures .figure');
  const runCount = (el) => {
    const end = parseInt(el.textContent, 10);
    if (!Number.isFinite(end) || end === 0) return;
    el.setAttribute('aria-label', String(end));
    const dur = Math.min(1200, 400 + end * 1.5);
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(end * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (!reduced && figures.length) {
    const io = new IntersectionObserver((ents) => {
      for (const e of ents) {
        if (!e.isIntersecting) continue;
        runCount(e.target);
        io.unobserve(e.target);
      }
    }, { threshold: 0.6 });
    figures.forEach((f) => io.observe(f));
  }
})();
