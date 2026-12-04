// ducky-view.js — Q 版手办展示：懒加载 + 拖转 + 惯性（webgl-craft 纪律 v2）
// 渐进增强：模型加载失败 → 移除 canvas 留占位文案。调试：?still=1 静帧 | window.GD.report()
import * as THREE from 'three';

const stage = document.getElementById('ducky-stage');
const canvas = document.getElementById('ducky-gl');
const note = stage?.querySelector('.ducky-note');
if (!stage || !canvas || !note) { /* 未接线，安静退出 */ }
else boot();

function boot() {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = new URLSearchParams(location.search).has('still');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (e) { return fail(e); }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;   // 不开它白团子必糊死白（11-28 过曝事故）
  renderer.toneMappingExposure = 0.85;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);

  // PBR 材质没环境光就是黑的——RoomEnvironment 现场生成 IBL，不下载 HDR
  (async () => {
    try {
      const { RoomEnvironment } = await import('./RoomEnvironment.js');
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch (e) { console.warn('[ducky] IBL fallback:', e); }
  })();

  const root = new THREE.Group();
  scene.add(root);
  // 朝向修正：11-30 实测截图——上一版 +π 是给旧模型定的结论，换 ducky.glb 后
  // 加 π 反而转到背面。源模型本就面向镜头（+Z），初始 0。若新模型朝向再变，改这里。
  const YAW0 = 0;
  root.rotation.y = YAW0;

  // ---- 尺寸 ----
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  // ---- 拖转 + 惯性 + 闲置自转 ----
  // 双轴均无限制：水平拖转 yaw（带惯性），上下拖点头 pitch（无惯性，拖到哪停哪）
  const yaw = { cur: 0, vel: 0, target: 0 };
  const pitch = { cur: 0, target: 0 };
  let dragging = false, lastX = 0, lastY = 0, idleSince = 0, moved = 0;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY; moved = 0; yaw.vel = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    yaw.target += dx * 0.011;
    yaw.vel = dx * 0.011;
    pitch.target += dy * 0.008;
    moved += Math.abs(dx) + Math.abs(dy);
  });
  const endDrag = (e) => {
    if (dragging) {
      dragging = false; idleSince = performance.now();
      if (e && e.clientX !== undefined && moved < 8 && performance.now() - downAt < 350) {
        canvas.dispatchEvent(new CustomEvent('ducky:poke', { bubbles: true }));
      }
    }
  };
  let downAt = 0;
  canvas.addEventListener('pointerdown', (e) => { downAt = performance.now(); });
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // ---- 光标视差 + 呼吸浮动（C档 flair，2026-11-30）----
  // 桌面未拖拽时模型轻偏向指针；拖拽/触屏/移动端不参与。呼吸在模型加载成功后启动。
  const par = { tx: 0, ty: 0, x: 0, y: 0 };
  let breathAmp = 0;
  if (matchMedia('(pointer: fine)').matches && !reduceMotion && !still) {
    canvas.addEventListener('pointermove', (e) => {
      if (dragging) { par.tx = 0; par.ty = 0; return; }
      const r = canvas.getBoundingClientRect();
      par.tx = ((e.clientX - r.left) / r.width - 0.5) * 0.10;
      par.ty = ((e.clientY - r.top) / r.height - 0.5) * 0.06;
    }, { passive: true });
    canvas.addEventListener('pointerleave', () => { par.tx = 0; par.ty = 0; });
  }

  // ---- 帧循环（时间只从 rAF 取；隐藏页自停自恢复）----
  const clock = { last: null, frames: 0, acc: 0 };
  let running = false;
  function frame(nowMs) {
    const now = nowMs * 0.001;
    const dt = clock.last === null ? 0.016 : Math.min(now - clock.last, 0.1);
    clock.last = now;

    if (!dragging) {
      yaw.target += yaw.vel;                 // 惯性
      yaw.vel *= Math.pow(0.04, dt);         // 指数衰减，帧率无关
      const idle = reduceMotion || still ? Infinity : now * 1000 - idleSince;
      if (idle > 3000) yaw.target += dt * 0.25;   // 闲置 3 秒慢自转
    }
    yaw.cur += (yaw.target - yaw.cur) * Math.min(1, dt * 10);
    pitch.cur += (pitch.target - pitch.cur) * Math.min(1, dt * 10);
    par.x += (par.tx - par.x) * Math.min(1, dt * 6);
    par.y += (par.ty - par.y) * Math.min(1, dt * 6);
    root.rotation.y = YAW0 + yaw.cur + par.x;
    root.rotation.x = pitch.cur + par.y;
    root.position.y = breathAmp > 0 ? Math.sin(now * 1.4) * breathAmp : 0;

    renderer.render(scene, camera);
    clock.frames++; clock.acc += dt;
    if (running && !document.hidden && !still) requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && running && !still) { clock.last = null; requestAnimationFrame(frame); }
  });

  window.GD = {
    report() {
      return { frames: clock.frames, avgFrameMs: clock.frames ? (clock.acc / clock.frames * 1000).toFixed(2) : 'n/a',
               dpr: renderer.getPixelRatio(), rotY: (root.rotation.y - YAW0).toFixed(2), pitch: pitch.cur.toFixed(2),
               drawCalls: renderer.info.render.calls, still, reduceMotion };
    },
  };

  // ---- 懒加载：滚近了才拉 loader + GLB ----
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((en) => en.isIntersecting)) return;
    io.disconnect();
    load();
  }, { rootMargin: '300px' });
  io.observe(stage);

  async function load() {
    try {
      note.textContent = '本体加载中——第一次来要拉 3.4MB，稍等。';
      const { GLTFLoader } = await import('./GLTFLoader.js');
      const gltf = await new Promise((res, rej) => {
        new GLTFLoader().load('./assets/ducky.glb', res,
          (ev) => {
            // Pages 开 gzip：total 是压缩字节、loaded 是解压字节，loaded 会超 total
            // → 限幅 100；total 缺失时改报 MB
            if (ev.total) note.textContent = `本体加载中 ${Math.min(100, ev.loaded / ev.total * 100) | 0}%`;
            else note.textContent = `本体加载中 ${(ev.loaded / 1048576).toFixed(1)}MB`;
          },
          rej);
      });

      const model = gltf.scene;
      // 居中 + 归一化：包围盒减中心，缩到固定半径，换模型不改手感
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      const radius = box.getSize(new THREE.Vector3()).length() * 0.5;
      model.position.sub(center);
      const fit = 1.6 / radius;
      model.scale.setScalar(fit);
      root.add(model);

      // 相机站位：按包围球算距离，整只入画
      camera.position.set(0, 0.25, radius * fit / Math.sin((camera.fov * Math.PI / 180) / 2) * 0.62);
      camera.lookAt(0, 0, 0);

      note.textContent = '拖一拖，她会转。';
      breathAmp = (!reduceMotion && !still) ? 0.018 : 0;
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
        if (still) { /* 单帧自停 */ }
        canvas.classList.add('is-on');
      }
    } catch (e) { fail(e); }
  }

  function fail(e) {
    console.warn('[ducky] disabled:', e);
    canvas.remove();
    note.textContent = '加载失败——本体还在手机里睡觉，回头再试。';
  }
}
