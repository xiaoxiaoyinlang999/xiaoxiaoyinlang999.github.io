/* site-flair.js — 呈现增强层（标杆手法借鉴，2026-11-30）
 * 职责：hero 逐字揭幕 + 数据计数 + 十字准星光标（C1）+ 磁吸按钮（C2）+ 滚动进度条（C4）。
 * 3D 内的手办视差/呼吸（C3）在 ducky-view.js；彩蛋体系（线索/终端/暗房/Konami）在 sw-ghost.js。
 * 纪律：无 JS 时页面原样可用；准星/磁吸/视差仅 pointer:fine；reduced-motion 全跳过。
 */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;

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

  /* 2) 数据带计数：进视口触发一次，0.4s~1.2s ease-out */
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

  /* C4) 滚动进度条：rAF 节流，scaleX 零重排 */
  const bar = document.createElement('div');
  bar.id = 'sw-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  let ticking = false;
  const updBar = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updBar); }
  }, { passive: true });
  addEventListener('resize', () => { if (!ticking) { ticking = true; requestAnimationFrame(updBar); } }, { passive: true });
  updBar();

  if (!fine || reduced) return;

  /* C1) 十字准星光标：仅桌面。原生光标隐藏，准星 lerp 跟随，交互元素上放大旋转 */
  document.documentElement.classList.add('sw-cross');
  const hair = document.createElement('div');
  hair.id = 'sw-cross-hair';
  hair.setAttribute('aria-hidden', 'true');
  hair.innerHTML = '<span class="sw-cross-core"><i></i></span>';
  document.body.appendChild(hair);
  let mx = -100, my = -100, cx = -100, cy = -100, onH = false;
  addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    onH = !!(e.target && e.target.closest && e.target.closest('a, button, .menu a.row'));
  }, { passive: true });
  document.addEventListener('mouseleave', () => hair.classList.add('off'));
  document.addEventListener('mouseenter', () => hair.classList.remove('off'));
  const hairLoop = () => {
    cx += (mx - cx) * 0.22;
    cy += (my - cy) * 0.22;
    hair.style.transform = `translate(${cx}px, ${cy}px)`;
    hair.classList.toggle('on-h', onH);
    requestAnimationFrame(hairLoop);
  };
  requestAnimationFrame(hairLoop);

  /* C2) 磁吸按钮：指针在按钮上时向指针偏移 ≤6px，离开回弹（内联覆盖 CSS hover，清除后恢复） */
  document.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      btn.style.translate = `${(dx * 6).toFixed(1)}px ${(dy * 6).toFixed(1)}px`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.translate = ''; });
  });
})();
