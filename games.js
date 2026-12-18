/* 抱抱的遊戲場：五個 three.js 小遊戲 */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const gm = $('gm'), stage = $('gstage'), hud = $('ghud'), title = $('gmt');
const panel = $('gpanel'), pImg = $('gpi'), pH = $('gph'), pP = $('gpp'), pA = $('gpa'), pB = $('gpb');
const toastEl = $('gtoast'), info = $('ginfo');
if (!gm) return;

/* ---------- 存檔 ---------- */
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('oka2027-g-' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('oka2027-g-' + k, JSON.stringify(v)); } catch {} }
};
const COST = 10;
const coins = { get: () => store.get('coins', 0), add(n) { n = Math.max(0, Math.floor(n)); if (n) store.set('coins', coins.get() + n); return n; } };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

/* ---------- 圖鑑與獎品資料 ---------- */
const SPECIES = [
  { id: 'shark', name: '鯨鯊', note: '世界上最大的魚，美麗海水族館的明星「ジンタ」。' },
  { id: 'manta', name: '魔鬼魟', note: '像大翅膀一樣在水裡飛。' },
  { id: 'clown', name: '小丑魚', note: '躲在海葵裡的橘白條紋小魚。' },
  { id: 'turtle', name: '海龜', note: '慢慢划水的綠蠵龜。' },
  { id: 'tang', name: '藍倒吊', note: '藍色身體、黃色尾巴。' }
];
const PRIZES = [
  { id: 'chinsuko', img: 'img/ira-chinsuko.png', name: '金楚糕', note: '沖繩代表伴手禮，酥酥鹹甜。' },
  { id: 'sugarcane', img: 'img/ira-sugarcane.png', name: '甘蔗', note: '沖繩黑糖就是用它做的。' },
  { id: 'hibiscus', img: 'img/ira-hibiscus.png', name: '扶桑花', note: '沖繩到處都看得到的紅色花。' },
  { id: 'tanna', img: 'img/ira-tanna.png', name: '黑糖餅', note: 'タンナファクルー，樸素的黑糖小餅乾。' },
  { id: 'icecream', img: 'img/ira-icecream.png', name: '冰淇淋', note: 'Blue Seal 冰淇淋，集合地點就在店前。' },
  { id: 'shisa', img: 'img/ira-shisa.png', name: '風獅爺', note: '屋頂上守護家的シーサー。' },
  { id: 'jinbe', img: 'img/ira-jinbe.png', name: '鯨鯊', note: '1/25 在美麗海水族館見面。' },
  { id: 'soba', img: 'img/ira-soba.png', name: '沖繩麵', note: '1/27 自由日的午餐候選。' },
  { id: 'daruma', img: 'img/ira-daruma.png', name: '達摩', note: '1/26 去首里的達摩寺。' },
  { id: 'torii', img: 'img/ira-torii.png', name: '鳥居', note: '波上宮在海邊的懸崖上。' },
  { id: 'yui', img: 'img/ira-yui.png', name: '單軌電車', note: 'ゆいレール，從美栄橋站到機場。' },
  { id: 'cat', img: 'img/cat-dora.jpg', name: '竹蜻蜓抱抱', note: '超稀有！抱抱戴上竹蜻蜓，自己飛來沖繩了。', rare: true }
];

function refreshCards() {
  const run = store.get('run', null);
  $('gs-run').textContent = run ? `最遠 ${run.dist} 公尺 · 最高 ${run.score} 分${run.done ? ' · 已解鎖蝦蝦飯' : ''}` : '還沒玩過';
  const dex = store.get('dex', []);
  const db = store.get('divebest', 0);
  $('gs-dive').textContent = `圖鑑 ${dex.length} / ${SPECIES.length}${db ? ' · 最高 ★' + db : ''}`;
  $('dex').innerHTML = SPECIES.map(s => `<span title="${s.name}" style="${dex.includes(s.id) ? 'background:#2bb5d6;color:#fff;border-color:#2bb5d6' : ''}">${dex.includes(s.id) ? s.name.slice(0, 2) : '？'}</span>`).join('');
  const got = store.get('gacha', []);
  $('gs-gacha').textContent = `收藏 ${got.length} / ${PRIZES.length}` + (store.get('gday', '') === today() ? ' · 今天轉過了' : ' · 今天可以轉');
  $('gdex').innerHTML = PRIZES.map(p => got.includes(p.id) ? `<span title="${p.name}"><img src="${p.img}" alt="${p.name}"></span>` : '<span>？</span>').join('');
  $('gcoin').textContent = `抱抱的撲滿：🐟 ${coins.get()} 條小魚乾（玩遊戲會存進來，扭蛋機 ${COST} 條可以多轉一次）`;
  const st = store.get('stack', 0);
  $('gs-stack').textContent = st ? `最高疊到 ${st} 層` : '還沒玩過';
}
refreshCards();

/* ---------- three.js 延遲載入 ---------- */
let threeP = null;
function loadThree() {
  if (window.THREE) return Promise.resolve();
  if (!threeP) threeP = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload = res;
    s.onerror = () => { threeP = null; s.remove(); rej(new Error('load')); };
    document.head.appendChild(s);
  });
  return threeP;
}

/* ---------- 共用框架 ---------- */
let renderer = null, game = null, raf = 0, last = 0, listeners = [], opener = null, toastT = 0;
const imgCache = {}, texCache = {};
function loadImg(src) {
  return imgCache[src] || (imgCache[src] = new Promise(res => {
    const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src;
  }));
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  return t;
}
/* 圓形大頭貼（抱抱的臉） */
async function faceTex(src) {
  if (texCache['face' + src]) return texCache['face' + src];
  const im = await loadImg(src);
  return texCache['face' + src] = canvasTex(256, 256, (g, w) => {
    g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fillStyle = '#fff'; g.fill();
    g.save(); g.beginPath(); g.arc(128, 128, 110, 0, 7); g.clip();
    if (im) { const s = Math.min(im.width, im.height); g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 18, 18, 220, 220); }
    else { g.fillStyle = '#c9a77a'; g.fillRect(0, 0, w, w); }
    g.restore();
  });
}
/* 圖片放在色塊上 */
async function cardTex(src, bg, round) {
  const key = src + bg;
  if (texCache[key]) return texCache[key];
  const im = await loadImg(src);
  return texCache[key] = canvasTex(256, 256, (g, w) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, w);
    if (round) { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); }
    if (im) { const s = Math.min(200 / im.width, 200 / im.height); g.drawImage(im, 128 - im.width * s / 2, 128 - im.height * s / 2, im.width * s, im.height * s); }
  });
}
function labelTex(text, color) {
  return canvasTex(512, 128, (g) => {
    g.font = 'bold 54px "Huninn","Noto Sans TC",sans-serif';
    const w = Math.min(500, g.measureText(text).width + 50);
    g.fillStyle = '#ffffff'; g.strokeStyle = color; g.lineWidth = 8;
    const x = 256 - w / 2;
    g.beginPath(); g.roundRect ? g.roundRect(x, 18, w, 92, 46) : g.rect(x, 18, w, 92); g.fill(); g.stroke();
    g.fillStyle = '#14384a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 66);
  });
}
function mat(color, extra) { return new THREE.MeshLambertMaterial(Object.assign({ color }, extra)); }

/* 抱抱 3D 模型：虎斑貓身體＋照片臉 */
async function makeCat(scale = 1) {
  const g = new THREE.Group();
  const fur = mat(0xb08a5c), dark = mat(0x6e5236), white = mat(0xf4ece0);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), fur);
  body.scale.set(0.85, 0.75, 1.15); body.position.y = 0.55; g.add(body);
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 6, 20, Math.PI), dark);
    s.position.set(0, 0.6, -0.25 + i * 0.22); s.rotation.y = Math.PI / 2; s.scale.set(1, 0.95, 0.85); g.add(s);
  }
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), white);
  belly.position.set(0, 0.45, 0.3); belly.scale.set(0.9, 0.8, 0.9); g.add(belly);
  const legGeo = new THREE.CylinderGeometry(0.09, 0.1, 0.4, 8);
  g.userData.legs = [];
  [[-0.22, 0.32], [0.22, 0.32], [-0.22, -0.32], [0.22, -0.32]].forEach(([x, z]) => {
    const l = new THREE.Mesh(legGeo, fur); l.position.set(x, 0.2, z); g.add(l); g.userData.legs.push(l);
  });
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.6, 8), dark);
  tail.position.set(0, 0.62, -0.72); tail.rotation.x = -1.1; g.add(tail); g.userData.tail = tail;
  const earGeo = new THREE.ConeGeometry(0.13, 0.26, 4);
  [-0.22, 0.22].forEach(x => { const e = new THREE.Mesh(earGeo, fur); e.position.set(x, 1.62, 0.36); e.rotation.z = -x; g.add(e); });
  const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: await faceTex('img/cat-hi.jpg') }));
  head.scale.set(0.95, 0.95, 1); head.position.set(0, 1.22, 0.4); g.add(head); g.userData.head = head;
  g.scale.setScalar(scale);
  return g;
}

function toast(msg, ms = 1600) {
  toastEl.textContent = msg; toastEl.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms);
}
const popEl = document.createElement('div'); popEl.className = 'dpop'; stage.appendChild(popEl);
let popT2 = 0;
function pop(t, bad) {
  popEl.textContent = t; popEl.classList.toggle('bad', !!bad);
  popEl.classList.remove('on'); void popEl.offsetWidth; popEl.classList.add('on');
  clearTimeout(popT2); popT2 = setTimeout(() => popEl.classList.remove('on'), 900);
}
function showPanel({ img = '', h, p = '', a, b = '離開', onA, onB }) {
  info.hidden = true;
  pImg.src = img; pImg.alt = img ? h : ''; pH.textContent = h; pP.textContent = p;
  pA.hidden = !a; pA.textContent = a || '';
  pB.hidden = !b; pB.textContent = b || '';
  pA.onclick = onA || null;
  pB.onclick = onB || close;
  panel.hidden = false;
  setTimeout(() => (a ? pA : pB).focus({ preventScroll: true }), 30);
}
function hidePanel() { panel.hidden = true; }
function on(type, fn, opts) { stage.addEventListener(type, fn, opts); listeners.push([type, fn, opts]); }

function ensureRenderer() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  stage.appendChild(renderer.domElement);
  new ResizeObserver(resize).observe(stage);
}
function resize() {
  if (!renderer || !game) return;
  const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
  renderer.setSize(w, h, false);
  game.cam.aspect = w / h; game.cam.updateProjectionMatrix();
  if (game.fit) game.fit(w / h);
}
function loop(t) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
  if (!game) return;
  game.tick(dt, t / 1000);
  renderer.render(game.scene, game.cam);
}
function disposeScene(scene) {
  scene.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) [].concat(o.material).forEach(m => { if (m.map && !Object.values(texCache).includes(m.map)) m.map.dispose(); m.dispose(); });
  });
}
function stopGame() {
  cancelAnimationFrame(raf); raf = 0;
  listeners.forEach(([t, f, o]) => stage.removeEventListener(t, f, o)); listeners = [];
  if (game) { game.end && game.end(); disposeScene(game.scene); game = null; }
  hud.innerHTML = ''; info.hidden = true; toastEl.classList.remove('on'); popEl.classList.remove('on');
}
function close() {
  stopGame(); hidePanel();
  gm.hidden = true; document.body.style.overflow = '';
  refreshCards();
  if (opener) opener.focus({ preventScroll: true });
}

const GAMES = {};
async function open(key, btn) {
  opener = btn || opener;
  stopGame();
  gm.hidden = false;
  title.textContent = GAMES[key].title;
  showPanel({ h: '載入中', p: '正在載入 3D 引擎…', b: '取消' });
  try { await loadThree(); } catch {
    showPanel({ h: '載入失敗', p: '3D 引擎下載不到，請確認網路連線後再試一次。', a: '重試', onA: () => open(key) });
    return;
  }
  if (gm.hidden) return;
  ensureRenderer();
  game = await GAMES[key].make();
  if (gm.hidden) { stopGame(); return; }
  resize(); last = performance.now();
  raf = requestAnimationFrame(loop);
}

document.querySelectorAll('.gbtn').forEach(b => b.addEventListener('click', () => open(b.dataset.g, b)));
$('gx').addEventListener('click', close);
/* 遊戲開著時接管鍵盤，避免方向鍵切換分頁 */
addEventListener('keydown', e => {
  if (gm.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); close(); return; }
  if (e.key === 'Tab') {
    const f = [...gm.querySelectorAll('button')].filter(b => !b.hidden && b.offsetParent);
    if (f.length) {
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
    return;
  }
  if (e.target.closest && e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return;
  e.stopImmediatePropagation();
  if (game && panel.hidden) {
    if (game.keydown) game.keydown(e);
    if (game.key && game.key(e.key) !== false) e.preventDefault();
  }
}, true);
addEventListener('keyup', e => { if (game && game.keyup) game.keyup(e); }, true);

/* 共用：基本燈光 */
function lights(scene, sky = 0xffffff, ground = 0x88aabb, sun = 0.8) {
  scene.add(new THREE.HemisphereLight(sky, ground, 0.6));
  const d = new THREE.DirectionalLight(0xffffff, sun * 0.6); d.position.set(5, 10, 6); scene.add(d);
}
/* 滑動手勢 */
function swipe(cb) {
  let sx = 0, sy = 0, id = null;
  on('pointerdown', e => { id = e.pointerId; sx = e.clientX; sy = e.clientY; });
  on('pointerup', e => {
    if (e.pointerId !== id) return; id = null;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) cb('tap', e);
    else if (Math.abs(dx) > Math.abs(dy)) cb(dx > 0 ? 'right' : 'left', e);
    else cb(dy < 0 ? 'up' : 'down', e);
  });
}

/* =====================================================
   1. 抱抱跳跳古宇利大橋
   ===================================================== */
GAMES.run = {
  title: '抱抱跳跳古宇利大橋',
  async make() {
    const GOAL = 800;
    const scene = new THREE.Scene();
    const sky = new THREE.Color(0xbfeaf5);
    scene.background = sky;
    scene.fog = new THREE.Fog(0xbfeaf5, 40, 130);
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
    cam.position.set(0, 4.2, 7.5); cam.lookAt(0, 1, -6);
    lights(scene, 0xffffff, 0x2bb5d6, 0.7);

    const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat(0x2bb5d6));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -3; scene.add(sea);
    const shallow = new THREE.Mesh(new THREE.PlaneGeometry(30, 400), mat(0x6fd6e4));
    shallow.rotation.x = -Math.PI / 2; shallow.position.y = -2.95; scene.add(shallow);
    const sun = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xfff1b0, fog: false }));
    sun.position.set(30, 30, -160); scene.add(sun);

    /* 橋面 */
    const segs = [], SEG = 20;
    const roadM = mat(0xd9d2c4), railM = mat(0xffffff), lineM = mat(0xffd56b), pierM = mat(0xd8d0c0);
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Group();
      const road = new THREE.Mesh(new THREE.BoxGeometry(7, 0.5, SEG), roadM); road.position.y = -0.25; s.add(road);
      [-3.6, 3.6].forEach(x => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, SEG), railM); r.position.set(x, 0.35, 0); s.add(r); });
      [-1, 1].forEach(x => { for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 2.2), lineM); l.position.set(x, 0.01, -SEG / 2 + 2.5 + k * 5); s.add(l); } });
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 3, 10), pierM); pier.position.set(0, -2, 0); s.add(pier);
      s.position.z = -i * SEG; scene.add(s); segs.push(s);
    }
    /* 兩旁的小島和椰子樹、帆船 */
    const sandM = mat(0xf6e7c1), trunkM = mat(0x9c7a4e), leafM = mat(0x3fae5a), sailM = mat(0xffffff), hullM = mat(0xff7b6b);
    const props = [];
    function palmIsle() {
      const g = new THREE.Group();
      const isle = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.6, 1, 16), sandM); g.add(isle);
      for (let k = 0; k < 2; k++) {
        const p = new THREE.Group(); p.position.set(k ? 1.2 : -0.8, 0.5, k ? 0.6 : -0.5);
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 3.2, 6), trunkM); tr.position.y = 1.6; tr.rotation.z = k ? -0.2 : 0.15; p.add(tr);
        for (let l = 0; l < 5; l++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2, 4), leafM); lf.position.y = 3.2; lf.rotation.set(1.2, l * 1.26, 0); lf.translateY(0.8); p.add(lf); }
        g.add(p);
      }
      return g;
    }
    function boat() {
      const g = new THREE.Group();
      const h = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 3), hullM); g.add(h);
      const s = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3, 3), sailM); s.position.y = 1.8; s.scale.z = 0.15; g.add(s);
      return g;
    }
    for (let i = 0; i < 10; i++) {
      const m = i % 3 === 2 ? boat() : palmIsle();
      const side = i % 2 ? 1 : -1;
      m.position.set(side * (14 + Math.random() * 18), -2.6, -i * 16 - Math.random() * 8);
      scene.add(m); props.push(m);
    }
    /* 遠方的古宇利島 */
    const island = new THREE.Group();
    const hill = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x5cbf6a));
    hill.scale.y = 0.35; island.add(hill);
    const beach = new THREE.Mesh(new THREE.CylinderGeometry(33, 34, 1, 24), sandM); beach.position.y = -0.4; island.add(beach);
    island.position.set(0, -3, -200); scene.add(island);

    const cat = await makeCat(0.9); scene.add(cat); cat.rotation.y = Math.PI;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; scene.add(shadow);
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x8fe3ff, transparent: true, opacity: 0.3, depthWrite: false }));
    bubble.position.y = 0.9; cat.add(bubble); bubble.visible = false;

    /* 物件 */
    const waveGeo = new THREE.CylinderGeometry(0.75, 0.75, 1.7, 16, 1, false, 0, Math.PI);
    const waveM = mat(0x7fd3ea, { transparent: true, opacity: 0.92 }), foamM = mat(0xffffff), foamGeo = new THREE.TorusGeometry(0.75, 0.12, 6, 16, Math.PI);
    function makeWave() {
      const g = new THREE.Group();
      const w = new THREE.Mesh(waveGeo, waveM); w.rotation.z = Math.PI / 2; w.rotation.y = Math.PI / 2; g.add(w);
      const f = new THREE.Mesh(foamGeo, foamM); f.rotation.y = Math.PI / 2; g.add(f);
      return g;
    }
    const gullBody = new THREE.SphereGeometry(0.35, 12, 8), wingGeo = new THREE.BoxGeometry(1.1, 0.05, 0.35), beakGeo = new THREE.ConeGeometry(0.08, 0.25, 6);
    const gullM = mat(0xffffff), greyM = mat(0x9aa8b0), orangeM = mat(0xffa53a);
    function makeGull() {
      const g = new THREE.Group();
      const b = new THREE.Mesh(gullBody, gullM); b.scale.set(1, 0.9, 1.5); g.add(b);
      const wl = new THREE.Mesh(wingGeo, greyM); wl.position.set(-0.6, 0.1, 0); g.add(wl);
      const wr = new THREE.Mesh(wingGeo, greyM); wr.position.set(0.6, 0.1, 0); g.add(wr);
      const k = new THREE.Mesh(beakGeo, orangeM); k.rotation.x = Math.PI / 2; k.position.set(0, 0.05, 0.6); g.add(k);
      g.userData.wings = [wl, wr]; g.position.y = 1.1;
      return g;
    }
    /* 螃蟹：在車道間橫著走 */
    const crabM = mat(0xf2665e), crabGeo = new THREE.SphereGeometry(0.45, 12, 8), clawGeo = new THREE.SphereGeometry(0.2, 8, 6), eyeGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.3, 5);
    function makeCrab() {
      const g = new THREE.Group();
      const b = new THREE.Mesh(crabGeo, crabM); b.scale.set(1.3, 0.6, 1); b.position.y = 0.35; g.add(b);
      [-1, 1].forEach(s => { const c = new THREE.Mesh(clawGeo, crabM); c.position.set(s * 0.75, 0.45, 0.25); g.add(c); const e = new THREE.Mesh(eyeGeo, foamM); e.position.set(s * 0.18, 0.7, 0.25); g.add(e); });
      return g;
    }
    const fishGeo = new THREE.SphereGeometry(0.22, 10, 8), finGeo = new THREE.ConeGeometry(0.16, 0.25, 4), fishM = mat(0xff9466);
    function makeFish() {
      const g = new THREE.Group();
      const b = new THREE.Mesh(fishGeo, fishM); b.scale.set(0.6, 0.9, 1.6); g.add(b);
      const t = new THREE.Mesh(finGeo, fishM); t.rotation.x = -Math.PI / 2; t.position.z = -0.42; g.add(t);
      g.position.y = 0.6; return g;
    }
    const hibTex = await cardTex('img/ira-hibiscus.png', 'rgba(0,0,0,0)');
    function makeFlower() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hibTex, transparent: true })); s.position.y = 0.8; return s; }
    const iconTex = {};
    function icon(ch, bg) {
      return iconTex[ch] || (iconTex[ch] = canvasTex(128, 128, g => { g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.font = '64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70); }));
    }
    function makePower(kind) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: kind === 'magnet' ? icon('🧲', '#ff7b6b') : kind === 'shield' ? icon('🫧', '#4a8fe8') : icon('❤️', '#ffd56b'), transparent: true }));
      s.scale.set(1.1, 1.1, 1); s.position.y = 1; return s;
    }

    let objs = [], lane = 1, x = 0, y = 0, vy = 0, dist = 0, score = 0, fishN = 0, speed = 12, hearts = 3, inv = 0, spawnAt = 30, state = 'ready';
    let combo = 0, magnet = 0, shield = false, slide = 0;
    const LANES = [-2, 0, 2];
    const mult = () => 1 + Math.min(4, Math.floor(combo / 8));
    function reset() {
      objs.forEach(o => scene.remove(o.m)); objs = [];
      lane = 1; x = 0; y = 0; vy = 0; dist = 0; score = 0; fishN = 0; speed = 12; hearts = 3; inv = 0; spawnAt = 25;
      combo = 0; magnet = 0; shield = false; bubble.visible = false;
      island.position.z = -200;
    }
    function add(m, li, kind, z = -110) { m.position.x = LANES[li]; m.position.z = z; scene.add(m); const o = { m, lane: li, kind }; objs.push(o); return o; }
    function spawn() {
      const free = [0, 1, 2];
      const nObs = dist > 250 && Math.random() < 0.4 ? 2 : 1;
      for (let i = 0; i < nObs; i++) {
        const li = free.splice(Math.floor(Math.random() * free.length), 1)[0];
        const r = Math.random();
        if (dist > 150 && r < 0.2) { const o = add(makeCrab(), li, 'crab'); o.dir = li === 2 ? -1 : 1; }
        else if (dist > 60 && r < 0.55) add(makeGull(), li, 'gull');
        else add(makeWave(), li, 'wave');
      }
      if (!free.length) return;
      const li = free[Math.floor(Math.random() * free.length)];
      const r = Math.random();
      if (r < 0.06) add(makePower('magnet'), li, 'magnet');
      else if (r < 0.11) add(makePower('shield'), li, 'shield');
      else if (r < 0.14 && hearts < 3) add(makePower('heart'), li, 'heart');
      else if (r < 0.3) add(makeFlower(), li, 'flower');
      else if (r < 0.9) {
        const arc = Math.random() < 0.3; // 跳起來才吃得到的弧形魚
        for (let k = 0; k < 5; k++) { const o = add(makeFish(), li, 'fish', -110 - k * 1.8); if (arc) o.m.position.y = 0.6 + Math.sin(k / 4 * Math.PI) * 1.8; }
      }
    }
    function drawHud() {
      hud.innerHTML = `<span>${'❤️'.repeat(hearts)}${'🤍'.repeat(3 - hearts)}</span><span>${Math.floor(dist)}/${GOAL}m</span><span>★${score}</span>${mult() > 1 ? `<span style="color:#ffd56b">×${mult()}</span>` : ''}${magnet > 0 ? '<span>🧲</span>' : ''}${shield ? '<span>🫧</span>' : ''}`;
    }
    function jump() { if (y <= 0.001 && state === 'play') vy = 9.5; }
    function move(d) { if (state === 'play') lane = Math.max(0, Math.min(2, lane + d)); }
    function duck() { if (state === 'play') { if (y > 0) vy = -14; slide = 0.6; } }
    swipe(dir => {
      if (dir === 'left') move(-1); else if (dir === 'right') move(1);
      else if (dir === 'down') duck();
      else jump();
    });
    function start() { reset(); hidePanel(); state = 'play'; drawHud(); toast('左右滑換車道・往上滑跳・往下滑趴低', 2400); }
    function finish(win) {
      state = 'over';
      if (win) score += hearts * 200;
      const best = store.get('run', { dist: 0, score: 0, done: false });
      const d = Math.floor(dist), rec = score > best.score;
      store.set('run', { dist: Math.max(best.dist, d), score: Math.max(best.score, score), done: best.done || win });
      const got = coins.add(score / 25 + (win ? 15 : 0));
      const tail = `\n★${score}${rec ? '・新紀錄！' : '・最高 ' + best.score}\n小魚乾 ${fishN} 條${got ? `・存進撲滿 🐟${got}` : ''}`;
      if (win) showPanel({ img: 'img/kk-shrimp.jpg', h: '抵達古宇利島！', p: `蝦蝦飯解鎖！剩下的愛心每顆加 200 分。${tail}\n1/25 中午就吃這個。`, a: '再跑一次', onA: start });
      else showPanel({ img: 'img/cat-lazy.jpg', h: '抱抱累倒了', p: `跑了 ${d} 公尺，還差 ${GOAL - d} 公尺到古宇利島。${tail}`, a: '再跑一次', onA: start });
    }
    showPanel({ img: 'img/kk-kouri.jpg', h: '抱抱跳跳古宇利大橋', p: '左右滑換車道・往上滑或點一下跳・往下滑趴低\n浪花跳過去、海鷗趴低躲、螃蟹會橫著走\n連續吃小魚乾分數會翻倍\n🧲 吸魚磁鐵・🫧 泡泡護盾・❤️ 補血\n跑完 800 公尺就到古宇利島！', a: '開始跑', onA: start });

    return {
      scene, cam,
      key(k) {
        if (k === 'ArrowLeft' || k === 'a') move(-1);
        else if (k === 'ArrowRight' || k === 'd') move(1);
        else if (k === 'ArrowUp' || k === ' ' || k === 'w') jump();
        else if (k === 'ArrowDown' || k === 's') duck();
        else return false;
      },
      tick(dt, t) {
        const run = state === 'play';
        const sp = run ? speed : 0;
        x += (LANES[lane] - x) * Math.min(1, dt * 14);
        if (run) { vy -= 26 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0; }
        slide = Math.max(0, slide - dt);
        cat.position.set(x, y, 0);
        cat.scale.set(0.9, slide > 0 ? 0.5 : 0.9, 0.9);
        const ph = t * 16;
        cat.userData.legs.forEach((l, i) => { l.rotation.x = run && y === 0 ? Math.sin(ph + (i % 2 ? Math.PI : 0)) * 0.7 : 0; });
        cat.userData.tail.rotation.x = -1.1 + Math.sin(t * 6) * 0.2;
        cat.visible = !(inv > 0 && Math.floor(t * 12) % 2);
        bubble.visible = shield; bubble.scale.setScalar(1 + Math.sin(t * 6) * 0.04);
        shadow.position.x = x; shadow.scale.setScalar(1 - Math.min(0.5, y * 0.2));
        cam.position.x += (x * 0.4 - cam.position.x) * Math.min(1, dt * 4);
        cam.fov += ((60 + (speed - 12) * 1.2) - cam.fov) * Math.min(1, dt * 2); cam.updateProjectionMatrix();
        segs.forEach(s => { s.position.z += sp * dt; if (s.position.z > SEG) s.position.z -= SEG * segs.length; });
        props.forEach(p => { p.position.z += sp * dt * 0.6; if (p.position.z > 20) p.position.z -= 170; p.position.y = -2.6 + Math.sin(t + p.position.x) * 0.1; });
        if (!run) return;
        dist += sp * dt * 0.5;
        speed = 12 + Math.min(10, dist / 70);
        inv = Math.max(0, inv - dt);
        if (magnet > 0) { magnet -= dt; if (magnet <= 0) drawHud(); }
        // 天色：越接近古宇利島越黃昏
        sky.setRGB(0.75 + dist / GOAL * 0.2, 0.92 - dist / GOAL * 0.12, 0.96 - dist / GOAL * 0.2); scene.fog.color.copy(sky);
        if (dist > GOAL - 90) island.position.z = Math.min(-40, -200 + (dist - (GOAL - 90)) * 1.8);
        if (dist >= spawnAt && dist < GOAL - 30) { spawn(); spawnAt = dist + Math.max(7, 13 - dist / 100); }
        const low = slide > 0;
        for (let i = objs.length - 1; i >= 0; i--) {
          const o = objs[i], z0 = o.m.position.z; o.m.position.z += sp * dt;
          if (o.kind === 'gull') { const a = Math.sin(t * 14) * 0.6; o.m.userData.wings[0].rotation.z = a; o.m.userData.wings[1].rotation.z = -a; o.m.position.y = 1.15 + Math.sin(t * 5) * 0.1; }
          if (o.kind === 'fish') o.m.rotation.y += dt * 3;
          if (o.kind === 'crab') { o.m.position.x += o.dir * dt * 1.6; if (Math.abs(o.m.position.x) > 2.2) { o.dir = -o.dir; o.m.position.x = Math.sign(o.m.position.x) * 2.2; } o.m.rotation.z = Math.sin(t * 12) * 0.1; }
          if (magnet > 0 && (o.kind === 'fish' || o.kind === 'flower') && o.m.position.z > -14) {
            o.m.position.x += (x - o.m.position.x) * Math.min(1, dt * 8); o.m.position.y += (y + 0.6 - o.m.position.y) * Math.min(1, dt * 8);
          }
          const dx = Math.abs(o.m.position.x - x);
          if (z0 <= 0.7 && o.m.position.z >= -0.7 && dx < 0.9) {
            if (o.kind === 'fish' || o.kind === 'flower') {
              if (Math.abs(o.m.position.y - (y + 0.6)) > 1.1) continue;
              combo++; const pts = (o.kind === 'fish' ? 10 : 50) * mult(); score += pts; if (o.kind === 'fish') fishN++;
              if (o.kind === 'flower') pop('扶桑花 +' + pts); else if (combo % 8 === 0 && mult() > 1) pop('連擊 ×' + mult());
              scene.remove(o.m); objs.splice(i, 1); drawHud(); continue;
            }
            if (o.kind === 'magnet' || o.kind === 'shield' || o.kind === 'heart') {
              if (o.kind === 'magnet') { magnet = 8; pop('🧲 吸魚磁鐵！'); }
              if (o.kind === 'shield') { shield = true; pop('🫧 泡泡護盾！'); }
              if (o.kind === 'heart') { hearts = Math.min(3, hearts + 1); pop('❤️ 補一顆愛心'); }
              scene.remove(o.m); objs.splice(i, 1); drawHud(); continue;
            }
            const hit = o.kind === 'wave' ? y < 0.9 : o.kind === 'crab' ? y < 0.7 : !low;
            if (hit && inv <= 0 && !o.hit) {
              o.hit = true; inv = 1.2; combo = 0;
              if (shield) { shield = false; pop('護盾擋住了！'); drawHud(); continue; }
              hearts--; drawHud();
              pop(o.kind === 'gull' ? '被海鷗撞到了！' : o.kind === 'crab' ? '被螃蟹夾到了！' : '被浪打到了！', true);
              if (hearts <= 0) { finish(false); return; }
            }
          }
          if (o.m.position.z > 8) { scene.remove(o.m); objs.splice(i, 1); }
        }
        if (dist >= GOAL) { dist = GOAL; drawHud(); finish(true); return; }
        if (Math.floor(dist) % 5 === 0) drawHud();
      }
    };
  }
};

/* =====================================================
   2. 美麗海潛水找鯨鯊
   ===================================================== */
GAMES.dive = {
  title: '美麗海潛水找鯨鯊',
  async make() {
    const TIME = 60, R = 55;
    const scene = new THREE.Scene();
    const water = new THREE.Color(0x0e6c96);
    scene.background = water; scene.fog = new THREE.FogExp2(0x0e6c96, 0.024);
    const cam = new THREE.PerspectiveCamera(65, 1, 0.1, 200);
    lights(scene, 0xaee8ff, 0x0b3a52, 0.6);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 30, 40), mat(0xe7d7a8));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    /* 珊瑚與岩石 */
    const coralCols = [0xff7b6b, 0xffb84d, 0xb57edc, 0xff9ec7, 0x63d1a0];
    const rockM = mat(0x8a8f86);
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R;
      const px = Math.cos(a) * r, pz = Math.sin(a) * r;
      if (Math.random() < 0.35) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + Math.random() * 1.6), rockM);
        rock.position.set(px, 0.3, pz); rock.scale.y = 0.6; scene.add(rock);
      } else {
        const c = new THREE.Group(), m = mat(coralCols[i % coralCols.length]);
        for (let k = 0; k < 4; k++) {
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 1 + Math.random(), 6), m);
          b.position.set((Math.random() - 0.5) * 0.6, 0.5, (Math.random() - 0.5) * 0.6);
          b.rotation.set((Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8); c.add(b);
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), m); tip.position.copy(b.position).multiplyScalar(1).setY(1.1 + Math.random() * 0.3); c.add(tip);
        }
        c.position.set(px, 0, pz); c.scale.setScalar(1 + Math.random()); scene.add(c);
      }
    }
    /* 小魚群 */
    const school = [], smallGeo = new THREE.ConeGeometry(0.12, 0.45, 5);
    const schoolM = [mat(0xfff27a), mat(0xbfe8ff), mat(0xffc06e)];
    for (let s = 0; s < 10; s++) {
      const grp = new THREE.Group(); const cx = (Math.random() - 0.5) * R, cz = (Math.random() - 0.5) * R, cy = 3 + Math.random() * 10;
      for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(smallGeo, schoolM[s % 3]); f.rotation.x = Math.PI / 2; f.position.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 3); grp.add(f); }
      grp.position.set(cx, cy, cz); scene.add(grp); school.push({ g: grp, c: new THREE.Vector3(cx, cy, cz), r: 4 + Math.random() * 6, p: Math.random() * 6 });
    }
    /* 光柱 */
    const rayM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, depthWrite: false });
    for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.5, 34, 8, 1, true), rayM); r.position.set((Math.random() - 0.5) * 70, 17, (Math.random() - 0.5) * 70); r.rotation.z = 0.2; scene.add(r); }

    /* 五種生物 */
    function shark() {
      const g = new THREE.Group(), m = mat(0x46607a), w = mat(0xf2f2f2);
      const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), m); b.scale.set(1.3, 1.1, 4.8); g.add(b);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), w); belly.scale.set(1.15, 0.7, 4.3); belly.position.y = -0.35; g.add(belly);
      for (let i = 0; i < 40; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), w); const z = (Math.random() - 0.5) * 7.5, a = (Math.random() - 0.5) * 2.4, k = Math.sqrt(Math.max(0, 1 - (z / 4.8) ** 2)); s.position.set(Math.sin(a) * 1.3 * k, Math.cos(a) * 1.1 * k, z); g.add(s); }
      const tail = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.4, 3), m); tail.rotation.x = Math.PI / 2; tail.scale.set(0.3, 1, 1.4); tail.position.z = -5.4; g.add(tail);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 3), m); fin.position.set(0, 1.4, -0.5); fin.scale.z = 2; g.add(fin);
      [-1, 1].forEach(sx => { const p = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.8), m); p.position.set(sx * 1.6, -0.4, 1.2); p.rotation.z = sx * -0.3; g.add(p); });
      g.userData.tail = tail; return g;
    }
    function manta() {
      const g = new THREE.Group(), m = mat(0x2d3a44), w = mat(0xeaf2f5);
      const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), m); b.scale.set(1.2, 0.35, 1.6); g.add(b);
      const wingShape = new THREE.Shape(); wingShape.moveTo(0, 1.2); wingShape.lineTo(3.4, -0.6); wingShape.lineTo(0, -1.2); wingShape.lineTo(0, 1.2);
      const wg = new THREE.ShapeGeometry(wingShape);
      const wings = [-1, 1].map(sx => { const p = new THREE.Group(); const wm = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ color: 0x2d3a44, side: THREE.DoubleSide })); wm.rotation.x = -Math.PI / 2; wm.scale.x = sx; p.add(wm); p.position.x = sx * 0.7; g.add(p); return p; });
      const bel = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), w); bel.scale.set(1.1, 0.25, 1.4); bel.position.y = -0.1; g.add(bel);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 2.4, 5), m); tail.rotation.x = Math.PI / 2; tail.position.z = -2.6; g.add(tail);
      [-1, 1].forEach(sx => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.7), m); h.position.set(sx * 0.6, 0, 1.7); g.add(h); });
      g.userData.wings = wings; return g;
    }
    function clown() {
      const g = new THREE.Group();
      const anem = new THREE.Group(), am = mat(0xff9ec7);
      for (let i = 0; i < 24; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.1, 5), am); const a = i / 24 * Math.PI * 2, r = 0.2 + (i % 3) * 0.25; t.position.set(Math.cos(a) * r, 0.55, Math.sin(a) * r); t.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); anem.add(t); }
      g.add(anem);
      const fish = [];
      for (let k = 0; k < 2; k++) {
        const f = new THREE.Group(), o = mat(0xff7a1a), w = mat(0xffffff), bk = mat(0x222222);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), o); b.scale.set(0.55, 0.85, 1.3); f.add(b);
        [0.15, -0.12].forEach(z => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 12), w); s.rotation.x = Math.PI / 2; s.position.z = z; s.scale.set(0.62, 1, 0.98); f.add(s); });
        const t = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 4), o); t.rotation.x = -Math.PI / 2; t.position.z = -0.45; f.add(t);
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), bk); e.position.set(0.15, 0.06, 0.28); f.add(e);
        f.position.set(k ? 0.5 : -0.4, 1.4 + k * 0.4, 0); g.add(f); fish.push(f);
      }
      g.userData.fish = fish; g.userData.floor = true; return g;
    }
    function turtle() {
      const g = new THREE.Group(), sh = mat(0x6b7f3a), sk = mat(0xb9a36a);
      const s = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), sh); s.scale.set(1, 0.5, 1.25); g.add(s);
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 16), sk); pl.scale.z = 1.25; g.add(pl);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), sk); h.position.set(0, 0.1, 1.45); g.add(h);
      const fl = [];
      [[-1, 0.6], [1, 0.6], [-0.8, -0.8], [0.8, -0.8]].forEach(([x, z], i) => { const f = new THREE.Mesh(new THREE.BoxGeometry(i < 2 ? 1.1 : 0.6, 0.08, 0.4), sk); f.position.set(x * 1.05, 0, z); g.add(f); fl.push(f); });
      g.userData.flip = fl; return g;
    }
    function tang() {
      const g = new THREE.Group(), b = mat(0x2a5bd7), y = mat(0xffd22e), bk = mat(0x10204a);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), b); body.scale.set(0.35, 1, 1.3); g.add(body);
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 6, 16), bk); stripe.rotation.y = Math.PI / 2; stripe.scale.set(1, 1, 1.4); stripe.position.y = 0.1; g.add(stripe);
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.45, 3), y); t.rotation.x = -Math.PI / 2; t.position.z = -0.75; t.scale.x = 0.3; g.add(t);
      return g;
    }
    const builders = { shark, manta, clown, turtle, tang };
    const qTex = canvasTex(128, 128, g => { g.fillStyle = '#ffd56b'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#14384a'; g.font = 'bold 76px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 70); });
    const ranges = { shark: 9, manta: 6, clown: 4.5, turtle: 5, tang: 4.5 };
    const creatures = SPECIES.map((sp, i) => {
      const m = builders[sp.id]();
      const a = i / SPECIES.length * Math.PI * 2 + Math.random() * 0.8, r = 20 + Math.random() * 24;
      const c = new THREE.Vector3(Math.cos(a) * r, m.userData.floor ? 0 : 4 + Math.random() * 9, Math.sin(a) * r);
      m.position.copy(c); scene.add(m);
      const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, depthTest: false, fog: false, transparent: true, sizeAttenuation: false }));
      mark.scale.set(0.07, 0.07, 1); mark.renderOrder = 5; scene.add(mark);
      return { sp, m, c, mark, orbit: m.userData.floor ? 0 : 5 + Math.random() * 6, speed: (0.08 + Math.random() * 0.1) * (Math.random() < 0.5 ? -1 : 1), p: Math.random() * 6, found: false };
    });

    /* 金色圈圈：穿過去 +3 秒 */
    const ringGeo = new THREE.TorusGeometry(1.5, 0.2, 8, 28), ringM = new THREE.MeshBasicMaterial({ color: 0xffd56b });
    const rings = [];
    function placeRing(o) {
      const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * (R - 10);
      o.m.position.set(Math.cos(a) * r, 3 + Math.random() * 13, Math.sin(a) * r);
      o.m.rotation.y = Math.random() * Math.PI; o.m.scale.setScalar(1); o.m.visible = true; o.wait = 0;
    }
    for (let i = 0; i < 18; i++) { const o = { m: new THREE.Mesh(ringGeo, ringM), wait: 0 }; scene.add(o.m); placeRing(o); rings.push(o); }
    /* 第一個圈圈放在正前方，教學用 */
    rings[0].m.position.set(0, 6, 9); rings[0].m.rotation.y = 0;

    /* 水母：碰到 -5 秒 */
    const jellyM = new THREE.MeshBasicMaterial({ color: 0xff9ee0, transparent: true, opacity: 0.7 }), tentM = new THREE.MeshBasicMaterial({ color: 0xffc8ef, transparent: true, opacity: 0.6 });
    const domeGeo = new THREE.SphereGeometry(0.8, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), tentGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.6, 4);
    const jellies = [];
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(domeGeo, jellyM));
      for (let k = 0; k < 6; k++) { const t = new THREE.Mesh(tentGeo, tentM); const a = k / 6 * Math.PI * 2; t.position.set(Math.cos(a) * 0.45, -0.8, Math.sin(a) * 0.45); g.add(t); }
      const a = Math.random() * Math.PI * 2, r = 10 + Math.random() * (R - 14);
      g.position.set(Math.cos(a) * r, 4 + Math.random() * 12, Math.sin(a) * r); scene.add(g);
      jellies.push({ g, y: g.position.y, p: Math.random() * 6, dx: (Math.random() - 0.5) * 0.8, dz: (Math.random() - 0.5) * 0.8 });
    }

    /* 海底的貝殼與珍珠：+100 分 */
    const shellM = mat(0xf7c6b5), pearlM = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 120, emissive: 0x334455 });
    const halfGeo = new THREE.SphereGeometry(0.7, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), pearlGeo = new THREE.SphereGeometry(0.22, 12, 8);
    const clams = [];
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      const bot = new THREE.Mesh(halfGeo, shellM); bot.rotation.x = Math.PI; bot.scale.y = 0.4; g.add(bot);
      const lid = new THREE.Group(); lid.position.z = -0.6; g.add(lid);
      const top = new THREE.Mesh(halfGeo, shellM); top.scale.y = 0.4; top.position.z = 0.6; lid.add(top);
      lid.rotation.x = -0.9;
      const pearl = new THREE.Mesh(pearlGeo, pearlM); pearl.position.y = 0.15; g.add(pearl);
      const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * (R - 12);
      g.position.set(Math.cos(a) * r, 0.3, Math.sin(a) * r); g.rotation.y = Math.random() * 6; scene.add(g);
      clams.push({ g, lid, pearl, got: false });
    }

    /* 潛水的抱抱 */
    const diver = await makeCat(0.8);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), new THREE.MeshLambertMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.25, depthWrite: false }));
    helmet.position.set(0, 1.25, 0.4); diver.add(helmet);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 10), mat(0xffd56b)); tank.position.set(0, 0.95, -0.15); diver.add(tank);
    scene.add(diver);
    const bubbles = [], bubGeo = new THREE.SphereGeometry(0.07, 6, 4), bubM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });

    /* 畫面上的衝刺鈕、閃光、拍照卡 */
    const ui = document.createElement('div'); ui.className = 'dui';
    ui.innerHTML = '<div class="dflash"></div><div class="dphoto" aria-live="polite"><b></b><span></span></div><div class="dpop"></div><button type="button" class="dboost">衝刺</button>';
    stage.appendChild(ui);
    const flash = ui.querySelector('.dflash'), photo = ui.querySelector('.dphoto'), pop = ui.querySelector('.dpop'), boostBtn = ui.querySelector('.dboost');
    let photoT = 0, popT = 0;
    function showPhoto(sp) {
      photo.querySelector('b').textContent = `📸 拍到${sp.name}了！`; photo.querySelector('span').textContent = sp.note;
      photo.classList.add('on'); clearTimeout(photoT); photoT = setTimeout(() => photo.classList.remove('on'), 2600);
      flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
    }
    function popText(t, bad) {
      pop.textContent = t; pop.classList.toggle('bad', !!bad);
      pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on');
      clearTimeout(popT); popT = setTimeout(() => pop.classList.remove('on'), 900);
    }

    const pos = new THREE.Vector3(0, 6, 0);
    let yaw = 0, pitch = 0, steerX = 0, steerY = 0, holding = false, keys = {}, time = TIME, state = 'ready', found = [], score = 0, boost = 0, boostCd = 0, sting = 0, ringsGot = 0;
    let pid = null;
    function steerFrom(e) {
      const r = stage.getBoundingClientRect();
      steerX = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width * 0.35)));
      steerY = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height * 0.35)));
    }
    on('pointerdown', e => { if (state !== 'play' || e.target.closest('button')) return; pid = e.pointerId; holding = true; steerFrom(e); try { stage.setPointerCapture(pid); } catch {} });
    on('pointermove', e => { if (e.pointerId === pid) steerFrom(e); });
    const up = e => { if (e.pointerId === pid) { holding = false; pid = null; steerX = steerY = 0; } };
    on('pointerup', up); on('pointercancel', up);
    function doBoost() { if (state !== 'play' || boostCd > 0) return; boost = 1.6; boostCd = 4; }
    boostBtn.addEventListener('click', doBoost);
    boostBtn.hidden = true;

    function drawHud() {
      const left = creatures.filter(c => !c.found);
      let arrow = '';
      if (left.length) {
        let best = null, bd = 1e9;
        left.forEach(c => { const d = c.m.position.distanceTo(pos); if (d < bd) { bd = d; best = c; } });
        const ang = Math.atan2(best.m.position.x - pos.x, best.m.position.z - pos.z) - yaw;
        const vert = best.m.position.y - pos.y;
        arrow = `<span class="ar" style="transform:rotate(${-ang}rad)" aria-hidden="true">↑</span><span>${Math.round(bd)}m${vert < -4 ? '↓' : vert > 4 ? '↑' : ''}</span>`;
      }
      hud.innerHTML = `${arrow}<span>🐠${found.length}/5</span><span${time < 10 ? ' style="color:#ff9e8f"' : ''}>⏱${Math.ceil(time)}</span><span>★${score}</span>`;
      boostBtn.hidden = state !== 'play';
      boostBtn.disabled = boostCd > 0; boostBtn.textContent = boostCd > 0 ? Math.ceil(boostCd) + '' : '衝刺';
    }
    function start() {
      hidePanel(); boostBtn.hidden = false; state = 'play'; time = TIME; found = []; score = 0; ringsGot = 0; boost = boostCd = sting = 0;
      pos.set(0, 6, 0); yaw = 0; pitch = 0;
      creatures.forEach(c => { c.found = false; });
      rings.forEach(placeRing); rings[0].m.position.set(0, 6, 9); rings[0].m.rotation.y = 0;
      clams.forEach(c => { c.got = false; c.pearl.visible = true; c.lid.rotation.x = -0.9; });
      popText('穿過金色圈圈 +3 秒！');
    }
    function finish(all) {
      state = 'over'; holding = false; boostBtn.hidden = true;
      const bonus = all ? Math.ceil(time) * 20 : 0; score += bonus;
      const dex = store.get('dex', []);
      const fresh = found.filter(id => !dex.includes(id));
      const allDex = [...new Set([...dex, ...found])]; store.set('dex', allDex);
      const best = store.get('divebest', 0); if (score > best) store.set('divebest', score);
      const names = found.map(id => SPECIES.find(s => s.id === id).name).join('、') || '沒有';
      const gotC = coins.add(score / 40);
      drawHud();
      showPanel({ img: all ? 'img/kk-aqua.jpg' : 'img/ira-jinbe.png', h: all ? '五種都拍到了！' : '氧氣用完，浮上水面',
        p: `得分 ★${score}${bonus ? `（剩餘時間加分 ${bonus}）` : ''}${score > best ? '・新紀錄！' : `・最高 ${best}`}\n拍到：${names}\n圈圈 ${ringsGot} 個・珍珠 ${clams.filter(c => c.got).length} 顆\n${fresh.length ? '新收進圖鑑 ' + fresh.length + ' 種！' : ''}抱抱的圖鑑 ${allDex.length} / 5${gotC ? `\n存進撲滿 🐟${gotC}` : ''}`, a: '再潛一次', onA: start });
    }
    const dex0 = store.get('dex', []);
    showPanel({ img: 'img/ira-jinbe.png', h: '美麗海潛水找鯨鯊', p: `按住畫面往想去的方向拖曳來游泳\n跟著箭頭找到五種海洋生物拍照\n穿過金色圈圈 +3 秒・撿珍珠 +100 分\n小心粉紅色水母，碰到 -5 秒！\n電腦：方向鍵游、W／S 上下、空白鍵衝刺\n目前圖鑑 ${dex0.length} / 5`, a: '下水', onA: start });

    const fwd = new THREE.Vector3(), camGoal = new THREE.Vector3();
    let hudT = 0;
    return {
      scene, cam,
      key(k) {
        if (k === ' ') { doBoost(); return; }
        return ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 's', 'a', 'd'].includes(k) ? undefined : false;
      },
      keydown(e) { keys[e.key] = true; },
      keyup(e) { keys[e.key] = false; },
      end() { clearTimeout(photoT); clearTimeout(popT); ui.remove(); },
      tick(dt, t) {
        const play = state === 'play';
        let sx = steerX, sy = steerY, go = holding;
        if (play) {
          if (keys.ArrowLeft || keys.a) { sx = -1; go = true; }
          if (keys.ArrowRight || keys.d) { sx = 1; go = true; }
          if (keys.ArrowUp) go = true;
          if (keys.w) { sy = -0.8; go = true; }
          if (keys.ArrowDown || keys.s) { sy = 0.8; go = true; }
        }
        boost = Math.max(0, boost - dt); boostCd = Math.max(0, boostCd - dt); sting = Math.max(0, sting - dt);
        yaw -= sx * dt * 1.8;
        pitch += ((-sy * 0.7) - pitch) * Math.min(1, dt * 3);
        const spd = !play ? 0 : (boost > 0 ? 15 : go ? 7.5 : 1);
        fwd.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
        pos.addScaledVector(fwd, spd * dt);
        pos.y = Math.max(1.2, Math.min(22, pos.y));
        const flat = Math.hypot(pos.x, pos.z); if (flat > R) { pos.x *= R / flat; pos.z *= R / flat; }
        diver.position.copy(pos); diver.rotation.set(-pitch, yaw, -sx * 0.3 + (sting > 0 ? Math.sin(t * 40) * 0.3 : 0));
        diver.userData.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * (boost > 0 ? 22 : 10) + i) * (go || boost > 0 ? 0.8 : 0.2); });
        const back = boost > 0 ? 7.5 : 6;
        camGoal.set(pos.x - Math.sin(yaw) * back, Math.max(1, pos.y + 2.4 - pitch * 2), pos.z - Math.cos(yaw) * back);
        cam.position.lerp(camGoal, Math.min(1, dt * 5));
        cam.fov += ((boost > 0 ? 78 : 65) - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix();
        cam.lookAt(pos.x + fwd.x * 3, pos.y + 0.8 + fwd.y * 3, pos.z + fwd.z * 3);
        // 氣泡
        if (Math.random() < dt * (boost > 0 ? 20 : 6)) { const b = new THREE.Mesh(bubGeo, bubM); b.position.copy(pos).add(new THREE.Vector3(0, 1.6, 0)); scene.add(b); bubbles.push(b); }
        for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.position.y += dt * 2; b.position.x += Math.sin(t * 5 + i) * dt * 0.3; if (b.position.y > pos.y + 6) { scene.remove(b); bubbles.splice(i, 1); } }
        // 生物
        creatures.forEach(c => {
          if (c.orbit) {
            c.p += c.speed * dt;
            const nx = c.c.x + Math.cos(c.p) * c.orbit, nz = c.c.z + Math.sin(c.p) * c.orbit;
            c.m.rotation.y = Math.atan2(nx - c.m.position.x, nz - c.m.position.z) || c.m.rotation.y;
            c.m.position.set(nx, c.c.y + Math.sin(t * 0.5 + c.p) * 0.8, nz);
          }
          const u = c.m.userData;
          if (u.tail) u.tail.rotation.y = Math.sin(t * 2) * 0.4;
          if (u.wings) { u.wings[0].rotation.z = Math.sin(t * 1.6) * 0.45; u.wings[1].rotation.z = -Math.sin(t * 1.6) * 0.45; }
          if (u.flip) u.flip.forEach((f, i) => { f.rotation.x = Math.sin(t * 2 + i) * 0.5; });
          if (u.fish) u.fish.forEach((f, i) => { f.position.x = Math.sin(t * 1.3 + i * 3) * 0.7; f.rotation.y = Math.cos(t * 1.3 + i * 3) > 0 ? Math.PI / 2 : -Math.PI / 2; });
          const d = c.m.position.distanceTo(pos);
          c.mark.visible = play && !c.found && d < 32;
          c.mark.position.copy(c.m.position).add(new THREE.Vector3(0, c.sp.id === 'shark' ? 3 : 2.2, 0));
          if (play && !c.found && d < ranges[c.sp.id] + (c.sp.id === 'shark' ? 2 : 0)) {
            c.found = true; found.push(c.sp.id); score += 300; showPhoto(c.sp);
            if (found.length === 5) { finish(true); }
          }
        });
        // 圈圈
        rings.forEach(o => {
          if (!o.m.visible) { o.wait -= dt; if (o.wait <= 0) placeRing(o); return; }
          if (o.pop) { o.pop += dt; o.m.scale.setScalar(1 + o.pop * 3); if (o.pop > 0.3) { o.pop = 0; o.m.visible = false; o.wait = 6; } return; }
          o.m.rotation.z += dt * 0.6;
          if (play && o.m.position.distanceTo(pos) < 1.9) { o.pop = 0.001; time += 3; score += 50; ringsGot++; popText('+3 秒'); }
        });
        // 水母
        jellies.forEach(j => {
          j.p += dt; const s = 1 + Math.sin(j.p * 3) * 0.12;
          j.g.children[0].scale.set(s, 1 / s, s);
          j.g.position.y = j.y + Math.sin(j.p * 0.8) * 1.5;
          j.g.position.x += j.dx * dt; j.g.position.z += j.dz * dt;
          if (Math.hypot(j.g.position.x, j.g.position.z) > R) { j.dx = -j.dx; j.dz = -j.dz; }
          if (play && sting <= 0 && j.g.position.distanceTo(pos.clone().setY(pos.y + 0.9)) < 1.6) {
            sting = 1.2; time = Math.max(0, time - 5); popText('被水母螫到 -5 秒', true);
            pos.addScaledVector(fwd, -3);
          }
        });
        // 珍珠
        clams.forEach(c => {
          if (c.got) { c.lid.rotation.x = Math.min(0, c.lid.rotation.x + dt * 2); return; }
          c.pearl.position.y = 0.15 + Math.sin(t * 3) * 0.05;
          if (play && c.g.position.distanceTo(pos) < 2.4) { c.got = true; c.pearl.visible = false; score += 100; popText('珍珠 +100'); }
        });
        school.forEach(s => { s.p += dt * 0.4; s.g.position.set(s.c.x + Math.cos(s.p) * s.r, s.c.y + Math.sin(s.p * 2), s.c.z + Math.sin(s.p) * s.r); s.g.rotation.y = -s.p; });
        if (!play) return;
        time -= dt;
        hudT -= dt; if (hudT <= 0) { hudT = 0.12; drawHud(); }
        if (time <= 0) { time = 0; finish(false); }
      }
    };
  }
};

/* =====================================================
   3. 3D 沖繩地圖小旅行
   ===================================================== */
GAMES.map = {
  title: '3D 沖繩地圖（示意）',
  async make() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcdeff7);
    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
    lights(scene, 0xffffff, 0x6fb7c9, 0.75);
    const K = 42, LON0 = 127.95, LAT0 = 26.48;
    const P = (lon, lat) => [(lon - LON0) * K, -(lat - LAT0) * K * 1.1];

    const sea = new THREE.Mesh(new THREE.CircleGeometry(80, 48), mat(0x58c7dc)); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.05; scene.add(sea);
    const outline = [[127.66,26.09],[127.64,26.15],[127.645,26.19],[127.66,26.225],[127.70,26.27],[127.745,26.32],[127.75,26.37],[127.72,26.42],[127.735,26.445],[127.79,26.46],[127.845,26.505],[127.88,26.55],[127.93,26.585],[127.965,26.59],[127.93,26.615],[127.88,26.62],[127.85,26.64],[127.86,26.685],[127.89,26.715],[127.95,26.71],[128.00,26.685],[128.04,26.68],[128.08,26.72],[128.14,26.78],[128.20,26.84],[128.26,26.87],[128.32,26.84],[128.31,26.77],[128.26,26.70],[128.19,26.63],[128.11,26.56],[128.04,26.50],[127.98,26.44],[127.92,26.405],[127.98,26.35],[127.95,26.31],[127.87,26.31],[127.83,26.27],[127.80,26.21],[127.78,26.15],[127.73,26.11]];
    const shape = new THREE.Shape();
    outline.forEach(([lo, la], i) => { const [x, z] = P(lo, la); i ? shape.lineTo(x, z) : shape.moveTo(x, z); });
    const ext = { depth: 0.8, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 2 };
    const landM = [mat(0x7ccf7a), mat(0xf3e2b3)];
    const land = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, ext), landM);
    land.rotation.x = Math.PI / 2; land.position.y = 0.8; scene.add(land);
    // 古宇利島
    const kouri = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 0.9, 20), [mat(0xf3e2b3), mat(0x7ccf7a), mat(0xf3e2b3)]);
    const [kx, kz] = P(128.022, 26.703); kouri.position.set(kx, 0.4, kz); scene.add(kouri);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 1.5), mat(0xffffff));
    const [bx, bz] = P(128.012, 26.69); bridge.position.set(bx, 0.6, bz); bridge.rotation.y = 0.6; scene.add(bridge);
    // 山和樹
    const hillM = mat(0x5cb866), treeM = mat(0x3f9e55);
    [[128.18,26.72,2.2],[128.10,26.64,1.6],[127.92,26.66,1.3],[128.25,26.80,1.8],[127.85,26.40,0.6]].forEach(([lo, la, h]) => {
      const [x, z] = P(lo, la); const m = new THREE.Mesh(new THREE.ConeGeometry(h * 1.4, h, 12), hillM); m.position.set(x, 1.05 + h / 2, z); scene.add(m);
    });
    for (let i = 0; i < 60; i++) {
      const [lo, la] = outline[Math.floor(Math.random() * outline.length)];
      const [x0, z0] = P(lo, la), [cx, cz] = P(128.05, 26.55);
      const f = 0.25 + Math.random() * 0.6, x = x0 + (cx - x0) * f, z = z0 + (cz - z0) * f;
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 6), treeM); t.position.set(x, 1.35, z); scene.add(t);
    }

    const PINS = [
      { n: '那霸・飯店', ly: 3.7, lo: 127.6855, la: 26.2185, c: 0x1a9fb8, d: 'HOTEL STRATA NAHA，住 4 晚。\n美栄橋站走路 1 分鐘，國際通就在旁邊。', go: '#hotel', btn: '看飯店資訊' },
      { n: '那霸機場', ly: 2.1, lo: 127.6459, la: 26.1958, c: 0x4a8fe8, d: '1/24 20:50 降落（MM930）\n1/28 08:15 起飛回台北（MM921）', go: '#d5', btn: '看 1/28 回程' },
      { n: '波上宮', ly: 5.1, lo: 127.6715, la: 26.2205, c: 0xf2665e, d: '1/26 參拜，蓋在海邊懸崖上的神社。', go: '#d3', btn: '看 1/26 行程' },
      { n: '達摩寺', ly: 2.1, lo: 127.722, la: 26.2225, c: 0xf2665e, d: '1/26 去首里的達摩寺（西來院）。\n晚上 17:00 在ぶち 久茂地店吃燒肉。', go: '#d3', btn: '看 1/26 行程' },
      { n: '美國村', ly: 2.1, lo: 127.7574, la: 26.3155, c: 0x2bb5d6, d: '1/25 一日遊第二個集合點（09:00）\n17:20 也在這裡解散。', go: '#d2', btn: '看 1/25 行程' },
      { n: '萬座毛', ly: 2.1, lo: 127.851, la: 26.505, c: 0x2bb5d6, d: '1/25 09:40，看像大象鼻子的懸崖。', go: '#d2', btn: '看 1/25 行程' },
      { n: '美麗海水族館', ly: 2.1, lo: 127.8779, la: 26.6943, c: 0x2bb5d6, d: '1/25 12:30 起玩 3.5 小時，\n海豚秀 13:00、15:00，鯨鯊不能錯過。', go: '#d2', btn: '看 1/25 行程' },
      { n: '古宇利島', ly: 2.1, lo: 128.022, la: 26.703, c: 0x2bb5d6, d: '1/25 11:15，走古宇利大橋過去，\n午餐吃蝦蝦飯。', go: '#d2', btn: '看 1/25 行程' }
    ];
    const pinGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), headGeo = new THREE.SphereGeometry(0.4, 14, 10);
    const hit = [];
    PINS.forEach((p, i) => {
      const [x, z] = P(p.lo, p.la); const top = (p.n === '古宇利島' ? 0.85 : 1.05);
      const g = new THREE.Group(); g.position.set(x, top, z);
      const stick = new THREE.Mesh(pinGeo, mat(0xffffff)); stick.position.y = 0.7; g.add(stick);
      const head = new THREE.Mesh(headGeo, mat(p.c)); head.position.y = 1.45; g.add(head);
      const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(p.n, '#' + p.c.toString(16).padStart(6, '0')), depthTest: false, sizeAttenuation: false }));
      lab.scale.set(0.22, 0.055, 1); lab.position.y = p.ly; lab.renderOrder = 2; g.add(lab);
      const hb = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hb.position.y = 1.4; g.add(hb);
      hb.userData.pin = p; lab.userData.pin = p; hit.push(hb, lab);
      p.g = g; p.pos = new THREE.Vector3(x, top, z); p.head = head; scene.add(g);
    });

    const cat = await makeCat(0.55); scene.add(cat);
    const home = PINS[0]; cat.position.copy(home.pos).add(new THREE.Vector3(0.6, 0, 0.3));
    let hop = null;

    /* 攝影機軌道控制 */
    const target = new THREE.Vector3(...[P(127.85, 26.42)[0], 0, P(127.85, 26.42)[1]]);
    let az = 0.5, el = 0.95, dist = 34, near = 22, tgtGoal = target.clone();
    function placeCam() {
      cam.position.set(target.x + Math.sin(az) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, target.z + Math.cos(az) * Math.cos(el) * dist);
      cam.lookAt(target);
    }
    const pts = new Map(); let moved = 0, pinch0 = 0, dist0 = 0;
    on('pointerdown', e => { if (e.target.closest('button')) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; try { stage.setPointerCapture(e.pointerId); } catch {} if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = dist; } });
    on('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 1) { az -= dx * 0.008; el = Math.max(0.25, Math.min(1.45, el + dy * 0.006)); }
      else if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) dist = Math.max(8, Math.min(60, dist0 * pinch0 / d)); }
    });
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const upH = e => {
      const had = pts.delete(e.pointerId);
      if (pts.size < 2) pinch0 = 0;
      if (!had || moved > 10 || e.type === 'pointercancel') return;
      const r = stage.getBoundingClientRect();
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ndc, cam);
      const h = ray.intersectObjects(hit, false)[0];
      stopTour();
      if (h) visit(h.object.userData.pin); else info.hidden = true;
    };
    on('pointerup', upH); on('pointercancel', upH);
    on('wheel', e => { e.preventDefault(); dist = Math.max(8, Math.min(60, dist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });

    let sel = 0, tour = null;
    const stampM = new THREE.MeshBasicMaterial({ color: 0xffd56b }), stampGeo = new THREE.TorusGeometry(0.55, 0.1, 6, 24);
    const stamped = new Set(store.get('stamps', []));
    function ringOn(p) { if (p.ring) return; p.ring = new THREE.Mesh(stampGeo, stampM); p.ring.rotation.x = Math.PI / 2; p.ring.position.y = 0.08; p.g.add(p.ring); }
    PINS.forEach(p => { if (stamped.has(p.n)) ringOn(p); });
    function mapHud() { hud.innerHTML = `<span>印章 ${stamped.size}/${PINS.length}</span><span>🐟${coins.get()}</span>`; }
    function stamp(p) {
      if (stamped.has(p.n)) return;
      stamped.add(p.n); store.set('stamps', [...stamped]); ringOn(p);
      coins.add(3);
      if (stamped.size === PINS.length) { coins.add(20); setTimeout(() => toast('8 個印章集滿了！撲滿 +🐟20', 2600), 700); }
      pop(`蓋章！${stamped.size}/${PINS.length}`);
      mapHud();
    }
    const STEPS = [
      [1, '1/24（日）20:50', '搭樂桃 MM930 降落那霸機場，坐單軌電車到美栄橋站。', '#d1'],
      [0, '1/24（日）晚上', '入住 HOTEL STRATA NAHA，這 4 晚都住這裡。', '#hotel'],
      [0, '1/25（一）08:20', '到縣廳前 RYUBO 百貨 BLUE SEAL 店前集合，一日遊出發！', '#d2'],
      [4, '1/25（一）09:00', '美國村集合點，其他旅客也在這裡上車。', '#d2'],
      [5, '1/25（一）09:40', '萬座毛：看像大象鼻子的懸崖，停留 30 分鐘。', '#d2'],
      [7, '1/25（一）11:15', '走古宇利大橋過去，午餐吃蝦蝦飯。', '#d2'],
      [6, '1/25（一）12:30', '美麗海水族館玩 3.5 小時，海豚秀 13:00、15:00。', '#d2'],
      [4, '1/25（一）17:20', '在美國村解散（也可以坐到 18:10 回縣廳前）。', '#d2'],
      [2, '1/26（二）', '參拜蓋在海邊懸崖上的波上宮。', '#d3'],
      [3, '1/26（二）', '去首里的達摩寺，晚上 17:00 在ぶち 久茂地店吃燒肉。', '#d3'],
      [0, '1/27（三）', '自由日！睡飽再出門，國際通就在飯店旁邊。', '#d4'],
      [1, '1/28（四）08:15', '搭 MM921 回台北，下次見了沖繩！', '#d5']
    ];
    const tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.className = 'dboost mtour'; tbtn.textContent = '行程導覽';
    stage.appendChild(tbtn);
    function stopTour() { tour = null; tbtn.textContent = '行程導覽'; }
    function step() {
      if (!tour) return;
      if (tour.i >= STEPS.length) { stopTour(); toast('導覽結束，一路順風！', 2200); return; }
      const [pi, when, text, go] = STEPS[tour.i];
      visit(PINS[pi], { h: `${tour.i + 1}. ${when}・${PINS[pi].n}`, p: text, btn: '看這天的行程', go });
      tour.i++; tour.t = 3.2;
    }
    tbtn.addEventListener('click', () => { if (tour) { stopTour(); return; } tour = { i: 0, t: 0 }; tbtn.textContent = '停止'; step(); });
    function visit(p, o) {
      sel = PINS.indexOf(p);
      stamp(p);
      const from = cat.position.clone(), to = p.pos.clone().add(new THREE.Vector3(0.6, 0, 0.3));
      hop = { from, to, t: 0, dur: Math.min(1.6, 0.5 + from.distanceTo(to) * 0.06) };
      tgtGoal.set(p.pos.x, 0, p.pos.z);
      dist = Math.min(dist, near);
      $('gih').textContent = o ? o.h : p.n; $('gip').textContent = o ? o.p : p.d; $('gib').textContent = o ? o.btn : p.btn;
      $('gib').onclick = () => { close(); location.hash = o ? o.go : p.go; };
      info.hidden = false;
    }
    hidePanel();
    mapHud();
    toast('點地標讓抱抱跳過去蓋章，或按「行程導覽」', 2600);
    placeCam();

    return {
      scene, cam,
      fit(a) { if (a < 1) { dist = Math.max(dist, 34 / a * 0.8); near = 30; } else near = 22; },
      key(k) {
        if (k === 'ArrowLeft') az += 0.12; else if (k === 'ArrowRight') az -= 0.12;
        else if (k === 'ArrowUp') dist = Math.max(8, dist * 0.9); else if (k === 'ArrowDown') dist = Math.min(60, dist * 1.1);
        else if (k === 'n' || k === 'Enter') visit(PINS[(sel + 1) % PINS.length]);
        else return false;
      },
      end() { tbtn.remove(); },
      tick(dt, t) {
        if (tour) { tour.t -= dt; if (tour.t <= 0) step(); }
        target.lerp(tgtGoal, Math.min(1, dt * 2.5));
        placeCam();
        PINS.forEach((p, i) => { p.head.position.y = 1.45 + (i === sel && !info.hidden ? Math.abs(Math.sin(t * 4)) * 0.3 : 0); });
        if (hop) {
          hop.t += dt / hop.dur; const k = Math.min(1, hop.t);
          cat.position.lerpVectors(hop.from, hop.to, k); cat.position.y += Math.sin(k * Math.PI) * (2 + hop.from.distanceTo(hop.to) * 0.15);
          cat.rotation.y = Math.atan2(hop.to.x - hop.from.x, hop.to.z - hop.from.z);
          if (k >= 1) hop = null;
        } else cat.rotation.y += Math.sin(t * 2) * dt * 0.3;
        cat.userData.tail.rotation.x = -1.1 + Math.sin(t * 5) * 0.25;
      }
    };
  }
};

/* =====================================================
   4. 抱抱的扭蛋機
   ===================================================== */
GAMES.gacha = {
  title: '抱抱的扭蛋機',
  async make() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff4e8);
    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    cam.position.set(0, 3.2, 9); cam.lookAt(0, 2.2, 0);
    lights(scene, 0xffffff, 0xffd9c2, 0.8);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 32), mat(0xffe2c9)); floor.rotation.x = -Math.PI / 2; scene.add(floor);

    const mach = new THREE.Group(); scene.add(mach);
    const red = mat(0xff6b5e), cream = mat(0xfff8ee), gold = mat(0xffd56b);
    const base = new THREE.Mesh(new THREE.BoxGeometry(3, 2.4, 2.6), red); base.position.y = 1.2; mach.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.3, 32), red); top.position.y = 2.55; mach.add(top);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 20), new THREE.MeshPhongMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.28, shininess: 90, depthWrite: false }));
    dome.position.y = 3.9; dome.renderOrder = 3; mach.add(dome);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.4, 24), red); cap.position.y = 5.5; mach.add(cap);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), gold); knob.position.y = 5.85; mach.add(knob);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.7), new THREE.MeshBasicMaterial({ map: labelTex('抱抱扭蛋', '#ff6b5e'), transparent: true }));
    plate.position.set(0, 2.0, 1.31); mach.add(plate);
    const handle = new THREE.Group(); handle.position.set(0, 1.25, 1.32); mach.add(handle);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.15, 24), cream); disc.rotation.x = Math.PI / 2; handle.add(disc);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.2), gold); bar.position.z = 0.15; handle.add(bar);
    const chute = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.4), mat(0x5a2a24)); chute.position.set(0.95, 0.45, 1.15); mach.add(chute);
    const capCols = [0xff7b6b, 0x2bb5d6, 0xffd56b, 0x7ccf7a, 0xb57edc, 0xff9ec7];
    const capGeoTop = new THREE.SphereGeometry(0.32, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), capGeoBot = new THREE.SphereGeometry(0.32, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const clearM = mat(0xffffff, { transparent: true, opacity: 0.85 });
    function capsule(col) {
      const g = new THREE.Group();
      const a = new THREE.Mesh(capGeoTop, mat(col)); g.add(a);
      const b = new THREE.Mesh(capGeoBot, clearM); g.add(b);
      g.userData.halves = [a, b]; return g;
    }
    const inside = [];
    for (let i = 0; i < 22; i++) {
      const c = capsule(capCols[i % capCols.length]);
      const a = Math.random() * Math.PI * 2, r = Math.random() * 1.0, h = 2.9 + Math.random() * 1.4 * (1 - r / 1.3);
      c.position.set(Math.cos(a) * r, h, Math.sin(a) * r); c.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      mach.add(c); inside.push({ c, p: c.position.clone() });
    }
    const cat = await makeCat(0.9); cat.position.set(-2.6, 0, 1); cat.rotation.y = 0.5; scene.add(cat);

    let state = 'idle', anim = 0, out = null, openT = 0, prize = null, isNew = false;
    const got = () => store.get('gacha', []);
    function pick() {
      if (Math.random() < 0.06) return PRIZES[PRIZES.length - 1];
      const common = PRIZES.filter(p => !p.rare);
      const g = got(), miss = common.filter(p => !g.includes(p.id));
      const pool = miss.length && Math.random() < 0.6 ? miss : common;
      return pool[Math.floor(Math.random() * pool.length)];
    }
    const free = () => store.get('gday', '') !== today();
    const canSpin = () => free() || coins.get() >= COST;
    function drawHud() { hud.innerHTML = `<span>收藏 ${got().length}/${PRIZES.length}</span><span>🐟${coins.get()}</span>`; }
    function intro() {
      const g = got(), c = coins.get();
      if (free()) showPanel({ img: 'img/cat-go.jpg', h: '今天可以免費轉一次', p: `點把手或下面的按鈕轉扭蛋，\n掉出來的扭蛋連點 3 下敲開。\n收藏 ${g.length} / ${PRIZES.length}・撲滿 🐟${c}`, a: '轉扭蛋！', onA: spin, b: '晚點再說' });
      else if (c >= COST) showPanel({ img: 'img/cat-go.jpg', h: '用小魚乾再轉一次？', p: `今天的免費次數用完了。\n撲滿裡有 🐟${c} 條，轉一次要 ${COST} 條。\n收藏 ${g.length} / ${PRIZES.length}`, a: `轉！（🐟${COST}）`, onA: spin, b: '先不要' });
      else showPanel({ img: 'img/cat-lazy.jpg', h: '小魚乾不夠了', p: `今天的免費次數用完了，撲滿只有 🐟${c} 條。\n去玩其他遊戲存小魚乾（${COST} 條轉一次），\n或明天再來免費轉。\n收藏 ${g.length} / ${PRIZES.length}`, b: '回到遊戲場' });
    }
    function spin() {
      if (state !== 'idle' && state !== 'done') return;
      if (!canSpin()) return intro();
      if (out) { scene.remove(out); out = null; }
      confetti.forEach(c => scene.remove(c.m)); confetti.length = 0;
      hidePanel(); state = 'spin'; anim = 0; taps = 0;
      prize = pick();
      if (free()) store.set('gday', today()); else store.set('coins', coins.get() - COST);
      store.set('glast', prize.id);
      const g = got(); isNew = !g.includes(prize.id);
      if (isNew) { g.push(prize.id); store.set('gacha', g); }
      drawHud();
    }
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let downAt = null;
    on('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY }; });
    on('pointerup', e => {
      if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 12) return; downAt = null;
      if (state === 'idle' && panel.hidden) {
        const r = stage.getBoundingClientRect();
        ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
        ray.setFromCamera(ndc, cam);
        if (ray.intersectObjects(mach.children, true).length) { if (free()) spin(); else intro(); }
      } else if (state === 'waiting') crack();
    });
    let taps = 0, shake = 0;
    const confetti = [], confGeo = new THREE.PlaneGeometry(0.16, 0.24);
    function crack() {
      if (state !== 'waiting') return;
      taps++; shake = 0.25;
      if (taps < 3) { pop(taps === 1 ? '喀！' : '喀喀！'); return; }
      state = 'open'; openT = 0;
      const cols = prize.rare ? [0xffd56b, 0xffe9a0, 0xffffff] : [0xff7b6b, 0x2bb5d6, 0xffd56b, 0x7ccf7a, 0xb57edc];
      for (let i = 0; i < (prize.rare ? 140 : 70); i++) {
        const m = new THREE.Mesh(confGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }));
        m.position.copy(out.position); scene.add(m);
        const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 3;
        confetti.push({ m, v: new THREE.Vector3(Math.cos(a) * v * 0.6, 4 + Math.random() * 4, Math.sin(a) * v * 0.4), r: new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0) });
      }
    }
    function reveal() {
      state = 'done';
      const more = canSpin();
      showPanel({ img: prize.img, h: (prize.rare ? '超稀有！' : '') + prize.name, p: `${prize.note}\n${isNew ? '新收藏！' : '已經有了，再收一顆'}\n收藏 ${got().length} / ${PRIZES.length}・撲滿 🐟${coins.get()}`, a: more ? `再轉一次（🐟${COST}）` : '', onA: spin, b: '收進收藏' });
    }
    drawHud();
    intro();

    return {
      scene, cam,
      fit(a) { const z = a < 1 ? 9 + (1 - a) * 10 : 9; cam.position.set(0, a < 1 ? 4 : 3.2, z); cam.lookAt(0, a < 1 ? 2.6 : 2.2, 0); },
      key(k) { if (k === ' ' || k === 'Enter') { if (state === 'idle') { if (free()) spin(); else intro(); } else if (state === 'waiting') crack(); } else return false; },
      tick(dt, t) {
        cat.userData.tail.rotation.x = -1.1 + Math.sin(t * 4) * 0.3;
        cat.position.y = state === 'open' ? Math.abs(Math.sin(t * 8)) * 0.3 : 0;
        mach.rotation.y = Math.sin(t * 0.5) * 0.08;
        if (state === 'spin') {
          anim += dt;
          handle.rotation.z = -Math.min(1, anim / 1.4) * Math.PI * 2;
          inside.forEach((o, i) => { o.c.position.y = o.p.y + Math.abs(Math.sin(anim * 9 + i)) * 0.12; });
          if (anim > 1.4 && !out) {
            out = capsule(prize.rare ? 0xffd56b : capCols[Math.floor(Math.random() * capCols.length)]);
            out.scale.setScalar(1.5); out.position.set(0.95, 0.45, 1.4); scene.add(out); out.userData.v = 0;
          }
          if (out) {
            out.position.z += dt * 2.2; out.position.x -= dt * 0.9; out.rotation.x += dt * 7;
            if (out.position.z > 3.2) { out.position.z = 3.2; out.rotation.set(0.4, 0, 0); state = 'waiting'; toast(prize.rare ? '金色的扭蛋！連點 3 下敲開' : '連點 3 下把扭蛋敲開！', 2400); }
          }
        }
        shake = Math.max(0, shake - dt);
        if (state === 'waiting' && out) { out.position.y = 0.48 + Math.abs(Math.sin(t * 5)) * 0.15; out.rotation.z = Math.sin(t * 8) * 0.15 + Math.sin(t * 60) * shake * 1.5; out.scale.setScalar(1.5 + taps * 0.12 + shake); }
        confetti.forEach(c => { c.v.y -= 9 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.r.x * dt; c.m.rotation.y += c.r.y * dt; if (c.m.position.y < 0.05) { c.m.position.y = 0.05; c.v.set(0, 0, 0); c.r.set(0, 0, 0); } });
        if (prize && prize.rare && state !== 'idle') { inside.forEach((o, i) => { o.c.rotation.y += dt * (1 + i % 3); }); }
        if (state === 'open' && out) {
          openT += dt; const [a, b] = out.userData.halves;
          a.position.y = Math.min(1, openT * 2) * 0.6; a.rotation.z = Math.min(1, openT * 2) * 0.8;
          b.position.y = -Math.min(1, openT * 2) * 0.2;
          if (openT > 0.7) reveal();
        }
      }
    };
  }
};

/* =====================================================
   5. 風獅爺疊疊樂
   ===================================================== */
GAMES.stack = {
  title: '風獅爺疊疊樂',
  async make() {
    const W = 2.4, H = 1.1, D = 2.4;
    const scene = new THREE.Scene();
    const sky = new THREE.Color(0xd7f2f8); scene.background = sky;
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 300);
    lights(scene, 0xffffff, 0x9fd0dc, 0.8);
    const sea = new THREE.Mesh(new THREE.CircleGeometry(80, 40), mat(0x58c7dc)); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.6; scene.add(sea);
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5, 1, 32), mat(0xf3e2b3)); ground.position.y = -0.5; scene.add(ground);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.4, D + 0.4), mat(0xd2553f)); roof.position.y = 0.2; scene.add(roof);
    /* 星星（疊高了會變晚上） */
    const sg = new THREE.BufferGeometry(), sp = [];
    for (let i = 0; i < 300; i++) { const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 30; sp.push(Math.cos(a) * r, 10 + Math.random() * 90, Math.sin(a) * r); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.8, transparent: true, opacity: 0 })); scene.add(stars);

    const KINDS = [
      { img: 'img/ira-shisa.png', bg: '#ffe7a8', col: 0xf0b429 },
      { img: 'img/ira-suitcase.png', bg: '#cfeefa', col: 0x2bb5d6 },
      { img: 'img/ira-chinsuko.png', bg: '#ffe0d2', col: 0xff9466 },
      { img: 'img/ira-daruma.png', bg: '#ffd6d2', col: 0xf2665e },
      { img: 'img/ira-tanna.png', bg: '#efe2cf', col: 0xb08a5c },
      { img: 'img/ira-icecream.png', bg: '#dfe9ff', col: 0x4a8fe8 },
      { img: 'img/ira-hibiscus.png', bg: '#ffe0ea', col: 0xff7b9c },
      { img: 'img/ira-sugarcane.png', bg: '#dff5d8', col: 0x5cb866 }
    ];
    const faceM = await Promise.all(KINDS.map(k => cardTex(k.img, k.bg, true).then(t => new THREE.MeshLambertMaterial({ map: t }))));
    const boxGeo = new THREE.BoxGeometry(W, H, D);
    function block(i) { const f = faceM[i % KINDS.length]; return new THREE.Mesh(boxGeo, f); }
    const cat = await makeCat(0.8); scene.add(cat);

    const SKY = [[0, new THREE.Color(0xd7f2f8)], [12, new THREE.Color(0xffc49a)], [22, new THREE.Color(0x3a3f78)], [32, new THREE.Color(0x0c1638)]];
    let camD = 11, tower = [], cur = null, fall = null, state = 'ready', camY = 3, dir = 1, speed = 2.2, topple = null, s = 0, axis = 'x';
    let score = 0, streak = 0, perfects = 0, hop = 0;
    const topY = () => 0.4 + tower.length * H;
    const topB = () => tower.length ? tower[tower.length - 1] : { x: 0, z: 0 };
    function next() {
      cur = block(tower.length); axis = tower.length % 2 ? 'z' : 'x';
      s = (Math.random() < 0.5 ? -1 : 1) * 3.2; dir = -Math.sign(s);
      const b = topB(); cur.userData.base = { x: b.x, z: b.z };
      scene.add(cur);
      speed = 2.2 + Math.min(3.6, tower.length * 0.17);
    }
    function reset() {
      tower.forEach(b => scene.remove(b.m)); tower = [];
      if (cur) scene.remove(cur); if (fall) scene.remove(fall.m); cur = fall = topple = null;
      camY = 3; score = 0; streak = 0; perfects = 0; next(); drawHud();
    }
    function drawHud() { hud.innerHTML = `<span>${tower.length} 層</span><span>★${score}</span>${streak >= 2 ? `<span style="color:#ffd56b">完美×${streak}</span>` : ''}`; }
    function drop() { if (state !== 'play' || !cur || fall) return; fall = { m: cur, v: 0 }; cur = null; }
    function comBad() {
      const out = (c, b, half) => Math.abs(c.x - b.x) > half || Math.abs(c.z - b.z) > half;
      for (let i = 0; i < tower.length - 1; i++) {
        const above = tower.slice(i + 1);
        const c = { x: above.reduce((a, b) => a + b.x, 0) / above.length, z: above.reduce((a, b) => a + b.z, 0) / above.length };
        if (out(c, tower[i], W / 2)) return { i, c };
      }
      const c = { x: tower.reduce((a, b) => a + b.x, 0) / tower.length, z: tower.reduce((a, b) => a + b.z, 0) / tower.length };
      return out(c, { x: 0, z: 0 }, (W + 0.4) / 2) ? { i: -1, c } : null;
    }
    function land() {
      const b = topB(); let px = fall.m.position.x, pz = fall.m.position.z;
      const dx = px - b.x, dz = pz - b.z;
      if (Math.abs(dx) >= W * 0.95 || Math.abs(dz) >= D * 0.95) { fall.miss = true; fall.vx = Math.sign(dx) * 1.5; fall.vz = Math.sign(dz) * 1.5; return; }
      if (Math.abs(dx) < 0.16 && Math.abs(dz) < 0.16) {
        px = b.x; pz = b.z; streak++; perfects++; hop = 0.5;
        score += 10 + streak * 10; pop(streak >= 2 ? `完美 ×${streak}！` : '完美！');
      } else { streak = 0; score += 10; }
      fall.m.position.set(px, topY() + H / 2, pz);
      tower.push({ m: fall.m, x: px, z: pz }); fall = null;
      if (tower.length === 12) toast('太陽下山了…', 1600);
      if (tower.length === 24) toast('星星出來了！', 1600);
      drawHud();
      const bad = comBad();
      if (bad) {
        const base = bad.i >= 0 ? tower[bad.i] : { x: 0, z: 0 };
        const vx = bad.c.x - base.x, vz = bad.c.z - base.z, l = Math.hypot(vx, vz) || 1;
        topple = { from: bad.i + 1, vx: vx / l, vz: vz / l, t: 0 }; pop('要倒了！', true); return;
      }
      next();
    }
    function over(reason, n) {
      state = 'over';
      const best = store.get('stack', 0); if (n > best) store.set('stack', n);
      const got = coins.add(n * 2 + perfects * 2);
      showPanel({ img: 'img/ira-shisa.png', h: `疊了 ${n} 層！`, p: `${reason}\n★${score}・完美 ${perfects} 次\n${n > best ? '新紀錄！' : '最高紀錄 ' + Math.max(best, n) + ' 層'}${got ? `\n存進撲滿 🐟${got}` : ''}`, a: '再疊一次', onA: start });
    }
    function start() { hidePanel(); reset(); state = 'play'; toast('點一下畫面放下去', 1800); }
    swipe(() => drop());
    showPanel({ img: 'img/ira-shisa.png', h: '風獅爺疊疊樂', p: '方塊會左右、前後輪流擺動，點一下（或空白鍵）放下去。\n放在正中間是「完美」，連續完美分數越來越多。\n放歪太多，上面的重心跑出去整座塔就會倒！\n疊到 12 層太陽下山，24 層星星出來。', a: '開始疊', onA: start });

    const tmp = new THREE.Color();
    return {
      scene, cam,
      fit(a) { camD = a < 1 ? 11 + (1 - a) * 12 : 11; },
      key(k) { if (k === ' ' || k === 'Enter' || k === 'ArrowDown') drop(); else return false; },
      tick(dt, t) {
        const h = topY();
        camY += (h + 2.5 - camY) * Math.min(1, dt * 2);
        const ca = 0.62 + Math.sin(t * 0.15) * 0.08;
        cam.position.set(Math.sin(ca) * camD, camY + 3.5, Math.cos(ca) * camD); cam.lookAt(0, camY - 0.6, 0);
        // 天空
        const n = tower.length; let k = 0; while (k < SKY.length - 2 && n >= SKY[k + 1][0]) k++;
        const f = Math.min(1, (n - SKY[k][0]) / (SKY[k + 1][0] - SKY[k][0]));
        tmp.copy(SKY[k][1]).lerp(SKY[k + 1][1], Math.max(0, f)); sky.lerp(tmp, Math.min(1, dt * 2));
        stars.material.opacity += ((n >= 20 ? 1 : 0) - stars.material.opacity) * Math.min(1, dt);
        hop = Math.max(0, hop - dt);
        cat.position.set(3.6, Math.sin(hop / 0.5 * Math.PI) * 1.2, 1.6); cat.rotation.y = 0.3 + Math.sin(t) * 0.1;
        cat.userData.tail.rotation.x = -1.1 + Math.sin(t * 4) * 0.3;
        if (state !== 'play') return;
        if (cur) {
          s += dir * speed * dt; if (Math.abs(s) > 3.4) { s = Math.sign(s) * 3.4; dir = -dir; }
          const b = cur.userData.base;
          cur.position.set(axis === 'x' ? b.x + s : b.x, h + H / 2 + 1.6, axis === 'z' ? b.z + s : b.z);
        }
        if (fall) {
          fall.v += 22 * dt; fall.m.position.y -= fall.v * dt;
          if (fall.miss) { fall.m.position.x += fall.vx * dt; fall.m.position.z += fall.vz * dt; fall.m.rotation.z -= fall.vx * dt; fall.m.rotation.x += fall.vz * dt; if (fall.m.position.y < -6) { scene.remove(fall.m); fall = null; streak = 0; over('方塊掉進海裡了。', tower.length); } }
          else if (fall.m.position.y <= h + H / 2) land();
        }
        if (topple) {
          topple.t += dt;
          const kk = Math.min(1, topple.t / 1.2), from = Math.max(0, topple.from);
          tower.slice(from).forEach((b, i) => {
            b.m.rotation.z = -topple.vx * kk * (1.2 + i * 0.1); b.m.rotation.x = topple.vz * kk * (1.2 + i * 0.1);
            b.m.position.x = b.x + topple.vx * kk * kk * (2 + i * 0.6);
            b.m.position.z = b.z + topple.vz * kk * kk * (2 + i * 0.6);
            b.m.position.y = 0.4 + (from + i) * H + H / 2 - kk * kk * (from + i + 2) * 0.9;
          });
          if (topple.t > 1.4) { const n2 = tower.length - 1; topple = null; over('重心跑出去，塔倒了！', n2); }
        }
      }
    };
  }
};
})();
