// Street Rush 3D - Three.js (r128) driving sandbox
const S = 80, N = 6, B = S * N;               // road spacing, city half-size
const $ = id => document.getElementById(id);
const R = (a, b) => Math.random() * (b - a) + a;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- renderer, sky, light ----------
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.5, 1500);
const ren = new THREE.WebGLRenderer({ antialias: true });
ren.setPixelRatio(Math.min(devicePixelRatio, 2));
ren.setSize(innerWidth, innerHeight);
ren.shadowMap.enabled = true;
ren.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(ren.domElement);
{
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#2f6fd0'); gr.addColorStop(1, '#f6d9b0');
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  scene.background = new THREE.CanvasTexture(c);
}
scene.fog = new THREE.Fog(0xf0d8b8, 150, 750);
scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x556070, 0.85));
const sun = new THREE.DirectionalLight(0xfff0d0, 1.1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera; sc.left = sc.bottom = -80; sc.right = sc.top = 80; sc.far = 400;
scene.add(sun, sun.target);

// ---------- helpers ----------
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o));
const box = (w, h, d, c, x, y, z, o) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, o));
  m.position.set(x, y, z); m.castShadow = true; return m;
};
const cyl = (r, w, c = 0x111111) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), M(c));
  m.rotation.z = Math.PI / 2; m.castShadow = true; return m;
};
function winTex(c) {
  const k = document.createElement('canvas'); k.width = 64; k.height = 128;
  const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 64, 128);
  for (let y = 6; y < 128; y += 16) for (let x = 6; x < 64; x += 16) {
    g.fillStyle = Math.random() < 0.45 ? '#ffd98a' : '#1b2a3a'; g.fillRect(x, y, 8, 9);
  }
  const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------- city ----------
const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(B * 2 + 20, B * 2 + 20), M(0x2b2d31));
asphalt.rotation.x = -Math.PI / 2; asphalt.receiveShadow = true; scene.add(asphalt);
const grass = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), M(0x4f7a3a));
grass.rotation.x = -Math.PI / 2; grass.position.y = -0.1; scene.add(grass);
const lm = M(0xf2c94c, { roughness: 0.5 });
for (let k = -N; k <= N; k++) {
  const a = new THREE.Mesh(new THREE.BoxGeometry(B * 2, 0.05, 0.4), lm); a.position.set(0, 0.03, k * S);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, B * 2), lm); b.position.set(k * S, 0.03, 0);
  scene.add(a, b);
}
const bl = [];
const texs = ['#8a8f98', '#6d7a8c', '#a3835f', '#7b6a8a', '#5f8a84'].map(winTex);
for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
  const cx = i * S + S / 2, cz = j * S + S / 2;
  const sw = new THREE.Mesh(new THREE.BoxGeometry(60, 0.15, 60), M(0x9a9a9a));
  sw.position.set(cx, 0.075, cz); sw.receiveShadow = true; scene.add(sw);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (Math.random() < 0.12) continue;
    const w = R(18, 26), d = R(18, 26), h = R(15, 90);
    const t = texs[Math.random() * 5 | 0].clone(); t.needsUpdate = true; t.repeat.set(w / 14, h / 14);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(0xffffff, { map: t, roughness: 0.6 }));
    const x = cx + sx * 14, z = cz + sz * 14;
    m.position.set(x, h / 2 + 0.15, z); m.castShadow = m.receiveShadow = true; scene.add(m);
    bl.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h });
  }
}

// ---------- vehicles ----------
const T = ['car', 'bike', 'truck', 'plane'];
const SP = {
  car: { max: 55, acc: 30, turn: 1.8, r: 2.2, cam: [9, 4] },
  bike: { max: 65, acc: 38, turn: 2.6, r: 1, cam: [6, 2.6] },
  truck: { max: 40, acc: 16, turn: 1.2, r: 3.2, cam: [14, 6] },
  plane: { max: 120, acc: 30, turn: 1.1, r: 3.2, cam: [17, 5] }
};
function build(t) {
  const g = new THREE.Group();
  if (t == 'car') {
    g.add(box(2, 0.7, 4.2, 0xd62839, 0, 0.7, 0, { metalness: 0.6, roughness: 0.3 }),
      box(1.7, 0.6, 2.1, 0x222c3a, 0, 1.3, -0.2, { metalness: 0.8, roughness: 0.1 }),
      box(0.4, 0.2, 0.1, 0xfff4c2, 0.6, 0.75, 2.1, { emissive: 0xffee99 }),
      box(0.4, 0.2, 0.1, 0xfff4c2, -0.6, 0.75, 2.1, { emissive: 0xffee99 }));
    for (const x of [-1, 1]) for (const z of [-1.3, 1.4]) { const w = cyl(0.4, 0.3); w.position.set(x, 0.4, z); g.add(w); }
  } else if (t == 'bike') {
    for (const z of [-0.8, 0.8]) { const w = cyl(0.4, 0.15); w.position.set(0, 0.4, z); g.add(w); }
    g.add(box(0.2, 0.2, 1.6, 0x2a9d8f, 0, 0.8, 0), box(0.3, 0.7, 0.4, 0x222222, 0, 1.2, -0.2), box(0.7, 0.1, 0.1, 0x111111, 0, 1.4, 0.7));
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12), M(0xffc107)); h.position.set(0, 1.85, -0.2); h.castShadow = true; g.add(h);
  } else if (t == 'truck') {
    g.add(box(2.6, 1.8, 1.8, 0xf4a261, 0, 1.9, 3.2), box(2.4, 0.7, 0.1, 0x223344, 0, 2.4, 4.12),
      box(2.8, 2.6, 5.5, 0xe9ecef, 0, 2.3, -0.4), box(2.6, 0.4, 8, 0x333333, 0, 0.8, 0));
    for (const x of [-1.35, 1.35]) for (const z of [-3, -1.2, 3.2]) { const w = cyl(0.6, 0.4); w.position.set(x, 0.6, z); g.add(w); }
  } else {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.4, 6, 16), M(0xe63946, { metalness: 0.5, roughness: 0.3 }));
    f.rotation.x = Math.PI / 2; f.castShadow = true;
    g.add(f, box(9, 0.15, 1.4, 0xf1f1f1, 0, 0, 0.3), box(3, 0.12, 0.9, 0xf1f1f1, 0, 0, -2.6),
      box(0.12, 1.2, 0.9, 0xf1f1f1, 0, 0.7, -2.6), box(0.9, 0.5, 1, 0x223344, 0, 0.6, 0.8));
    for (const [x, z] of [[-1, 0.5], [1, 0.5], [0, -2.4]]) { const w = cyl(0.25, 0.15); w.position.set(x, -0.9, z); g.add(w); }
    const p = box(2.6, 0.15, 0.1, 0x111111, 0, 0, 3.1); g.add(p); g.userData.prop = p;
  }
  g.rotation.order = 'YXZ';
  return g;
}

const v = { t: '', g: null, x: 0, y: 0, z: 0, h: 0, sp: 0, pitch: 0, roll: 0 };
function pick(i) {
  const t = T[i];
  if (v.t == t) return;
  if (v.g) scene.remove(v.g);
  v.t = t; v.g = build(t); scene.add(v.g);
  v.sp = 0; v.y = 0; v.pitch = v.roll = 0;
  document.querySelectorAll('#veh button').forEach((b, k) => b.classList.toggle('on', k == i));
}

// ---------- pedestrians ----------
const near = a => { const m = ((a % S) + S) % S; return Math.min(m, S - m); };
const onRoad = (x, z) => near(x) < 12 || near(z) < 12;
const peds = [];
function mkPed() {
  const g = new THREE.Group(), c = new THREE.Color().setHSL(Math.random(), 0.6, 0.5);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 1.1, 10), M(c)); b.position.y = 0.95;
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), M(0xe0b090)); h.position.y = 1.72;
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.25), M(0x2b2b3a)); l.position.y = 0.4;
  b.castShadow = h.castShadow = true; g.add(b, h, l); scene.add(g); return g;
}
function spawnPed(p) {
  do {
    const k = Math.floor(R(-N, N + 1)), a = R(-B, B), o = R(-9, 9);
    p.m.position.set(Math.random() < 0.5 ? k * S + o : a, 0, 0);
    p.m.position.z = p.m.position.x == a ? k * S + o : a;
  } while (Math.hypot(p.m.position.x - v.x, p.m.position.z - v.z) < 60);
  p.m.rotation.set(0, 0, 0); p.st = 0; p.hd = R(0, 6.28); p.t = R(2, 6);
}
for (let i = 0; i < 220; i++) { const p = { m: mkPed() }; spawnPed(p); peds.push(p); }

// ---------- input, audio, score ----------
const K = {};
addEventListener('keydown', e => {
  K[e.code] = 1;
  if (/^Digit[1-4]$/.test(e.code)) pick(+e.code[5] - 1);
  if (e.code == 'Space') e.preventDefault();
});
addEventListener('keyup', e => K[e.code] = 0);
const kk = (...a) => a.some(c => K[c]);
let AC;
function thump() {
  try {
    AC = AC || new AudioContext();
    const o = AC.createOscillator(), g = AC.createGain();
    o.frequency.value = 90; o.connect(g); g.connect(AC.destination);
    g.gain.setValueAtTime(0.3, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + 0.2);
    o.start(); o.stop(AC.currentTime + 0.2);
  } catch (e) {}
}
let score = 0, combo = 0, lastHit = 0, playing = false;

// ---------- simulation ----------
function drive(dt) {
  const s = SP[v.t], up = kk('KeyW', 'ArrowUp'), dn = kk('KeyS', 'ArrowDown'),
    sh = kk('ShiftLeft', 'ShiftRight'), spc = kk('Space'),
    st = (kk('KeyA', 'ArrowLeft') ? 1 : 0) - (kk('KeyD', 'ArrowRight') ? 1 : 0);
  let vy = 0;
  if (v.t == 'plane') {
    const air = v.y > 0.2;
    v.sp = cl(v.sp + ((up ? 1 : 0) - (dn ? 1 : 0)) * s.acc * dt - (air || up ? 0 : 6 * dt), 0, s.max);
    if (v.sp > 38) vy = ((spc ? 1 : 0) - (sh ? 1 : 0)) * 14 * Math.min(v.sp / 60, 1.2) + (air ? -2 : 0);
    else if (air) vy = -18;
    v.y = Math.max(0, v.y + vy * dt);
    v.h += st * (air ? 1 : cl(v.sp / 20, 0, 1)) * s.turn * dt;
    v.roll += ((air ? -st * 0.7 : 0) - v.roll) * 3 * dt;
    v.pitch += (-vy * 0.03 - v.pitch) * 3 * dt;
    v.g.userData.prop.rotation.z += dt * 40;
  } else {
    const f = (up ? 1 : 0) - (dn ? 1 : 0), mx = s.max * (sh ? 1.35 : 1);
    if (f) v.sp += f * (f < 0 && v.sp > 0 ? 2.2 : 1) * s.acc * dt;
    else v.sp -= Math.sign(v.sp) * Math.min(Math.abs(v.sp), 10 * dt);
    if (spc) v.sp -= Math.sign(v.sp) * Math.min(Math.abs(v.sp), 45 * dt);
    v.sp = cl(v.sp, -mx / 3, mx);
    v.h += st * s.turn * dt * cl(v.sp / 14, -1, 1);
    v.roll += (-st * cl(v.sp / 60, 0, 1) * (v.t == 'bike' ? 0.5 : 0.08) - v.roll) * 5 * dt;
  }
  const ox = v.x, oz = v.z;
  v.x += Math.sin(v.h) * v.sp * dt; v.z += Math.cos(v.h) * v.sp * dt;
  for (const b of bl) {
    if (v.y > b.h) continue;
    const cx = cl(v.x, b.x0, b.x1), cz = cl(v.z, b.z0, b.z1), dx = v.x - cx, dz = v.z - cz, d = Math.hypot(dx, dz);
    if (d < s.r) {
      if (d > 0.001) { v.x += dx / d * (s.r - d); v.z += dz / d * (s.r - d); } else { v.x = ox; v.z = oz; }
      v.sp *= -0.3;
    }
  }
  v.x = cl(v.x, -B - 30, B + 30); v.z = cl(v.z, -B - 30, B + 30);
  v.g.position.set(v.x, v.y + (v.t == 'plane' ? 1.2 : 0), v.z);
  v.g.rotation.set(v.pitch, v.h, v.roll);
  $('spd').textContent = Math.round(Math.abs(v.sp) * 3.6) + ' km/h' + (v.t == 'plane' ? '  |  ' + Math.round(v.y) + ' m' : '');
}

function updatePeds(dt) {
  const r = SP[v.t].r + 0.4, now = performance.now();
  for (const p of peds) {
    const m = p.m;
    if (p.st == 0) {
      const dx = Math.sin(p.hd) * 1.6 * dt, dz = Math.cos(p.hd) * 1.6 * dt;
      if (onRoad(m.position.x + dx * 8, m.position.z + dz * 8) && Math.abs(m.position.x) < B && Math.abs(m.position.z) < B) {
        m.position.x += dx; m.position.z += dz;
      } else p.hd = R(0, 6.28);
      m.rotation.y = p.hd;
      if ((p.t -= dt) < 0) { p.t = R(2, 6); p.hd += R(-1, 1); }
      const ex = m.position.x - v.x, ez = m.position.z - v.z;
      if (playing && Math.abs(v.sp) > 4 && v.y < 4 && ex * ex + ez * ez < r * r) {
        p.st = 1; p.t = 2.5;
        p.vel = new THREE.Vector3(Math.sin(v.h) * v.sp * 0.9 + R(-3, 3), 6 + Math.abs(v.sp) * 0.15, Math.cos(v.h) * v.sp * 0.9 + R(-3, 3));
        p.spin = R(-8, 8);
        combo = now - lastHit < 2000 ? combo + 1 : 1; lastHit = now;
        score += 10 * combo; $('sc').textContent = score;
        $('combo').textContent = combo > 1 ? 'Combo x' + combo : '';
        thump();
      }
    } else if (p.st == 1) {
      m.position.addScaledVector(p.vel, dt); p.vel.y -= 25 * dt; m.rotation.x += p.spin * dt;
      if (m.position.y <= 0) { m.position.y = 0.3; m.rotation.set(Math.PI / 2, m.rotation.y, 0); p.st = 2; }
    } else if ((p.t -= dt) < 0) spawnPed(p);
  }
  if (now - lastHit > 2000) $('combo').textContent = '';
}

function follow(dt) {
  const [d, hh] = SP[v.t].cam;
  const tgt = new THREE.Vector3(v.x - Math.sin(v.h) * d, Math.max(v.y + hh, 1.5), v.z - Math.cos(v.h) * d);
  cam.position.lerp(tgt, 1 - Math.exp(-5 * dt));
  cam.lookAt(v.x + Math.sin(v.h) * 6, v.y + 2, v.z + Math.cos(v.h) * 6);
  sun.position.set(v.x + 70, 120, v.z + 50); sun.target.position.set(v.x, 0, v.z);
}

// ---------- start ----------
document.querySelectorAll('#veh button').forEach(b => b.onclick = () => { pick(+b.dataset.i); b.blur(); });
$('go').onclick = () => { $('menu').style.display = 'none'; playing = true; };
addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); ren.setSize(innerWidth, innerHeight); });
pick(0); cam.position.set(0, 6, -10);
let last = performance.now();
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min((t - last) / 1000, 0.05); last = t;
  if (playing) drive(dt);
  updatePeds(dt); follow(dt);
  ren.render(scene, cam);
})(last);
