// Neon Cab Drift - Three.js r128. Night city taxi + drift physics.
const S = 80, N = 5, B = S * N;
const $ = id => document.getElementById(id);
const R = (a, b) => Math.random() * (b - a) + a, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- renderer / post ----------
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.5, 1200);
const ren = new THREE.WebGLRenderer({ antialias: true });
ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.setSize(innerWidth, innerHeight);
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(ren.domElement);
const FX = !!(THREE.EffectComposer && THREE.UnrealBloomPass);
let comp;
if (FX) {
  comp = new THREE.EffectComposer(ren);
  comp.addPass(new THREE.RenderPass(scene, cam));
  comp.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.9, 0.6, 0.55));
  comp.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
} else { ren.toneMapping = THREE.ACESFilmicToneMapping; ren.outputEncoding = THREE.sRGBEncoding; }
scene.background = new THREE.Color(0x070b16);
scene.fog = new THREE.FogExp2(0x0a1020, 0.0024);
scene.add(new THREE.HemisphereLight(0x5a78b0, 0x15110f, 0.35));
const moon = new THREE.DirectionalLight(0x9db8ff, 0.5); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, far: 350 });
scene.add(moon, moon.target);

// reflections: a fake night sky with neon panels baked into an environment map
(function () {
  const e = new THREE.Scene(), c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  [[0, '#070b18'], [.55, '#1a2440'], [.75, '#6b3a5a'], [1, '#0a0c12']].forEach(s => gr.addColorStop(s[0], s[1]));
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  e.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide })));
  [0xff2a8a, 0x20d0ff, 0xffa030, 0xff2a8a, 0x20d0ff].forEach((col, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(3) }));
    m.position.set(Math.sin(i * 1.26) * 40, 6, Math.cos(i * 1.26) * 40); m.lookAt(0, 6, 0); e.add(m);
  });
  scene.environment = new THREE.PMREMGenerator(ren).fromScene(e).texture;
})();

// ---------- textures ----------
const srgb = t => { t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const canv = (w, h, f) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d')); return k; };
const winTex = () => srgb(new THREE.CanvasTexture(canv(64, 128, g => {
  g.fillStyle = '#0c0f14'; g.fillRect(0, 0, 64, 128);
  for (let y = 6; y < 128; y += 16) for (let x = 6; x < 64; x += 16) {
    g.fillStyle = Math.random() < 0.4 ? ['#ffd98a', '#fff3c4', '#9fd8ff'][Math.random() * 3 | 0] : '#161b24'; g.fillRect(x, y, 8, 9);
  }
})));
const glowTex = srgb(new THREE.CanvasTexture(canv(64, 64, g => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,200,120,.9)'); r.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
})));
const smokeTex = new THREE.CanvasTexture(canv(64, 64, g => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(230,230,235,.8)'); r.addColorStop(1, 'rgba(230,230,235,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
}));

// ---------- city ----------
const rough = new THREE.CanvasTexture(canv(128, 128, g => {
  g.fillStyle = '#505050'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 60; i++) { const x = R(0, 128), y = R(0, 128), r = R(6, 22), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#101010'); q.addColorStop(1, '#505050'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
}));
rough.wrapS = rough.wrapT = THREE.RepeatWrapping; rough.repeat.set(70, 70);
const road = new THREE.Mesh(new THREE.PlaneGeometry(B * 2 + 20, B * 2 + 20), new THREE.MeshStandardMaterial({ color: 0x1a1c21, metalness: 0.45, roughnessMap: rough, roughness: 1 }));
road.rotation.x = -Math.PI / 2; road.receiveShadow = true; scene.add(road);
const wild = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ color: 0x0b140c, roughness: 1 }));
wild.rotation.x = -Math.PI / 2; wild.position.y = -0.1; scene.add(wild);
const dash = srgb(new THREE.CanvasTexture(canv(64, 4, g => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 32, 4); })));
dash.repeat.set(B * 2 / 8, 1);
for (let k = -N; k <= N; k++) for (const a of [0, 1]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(B * 2, 0.35), new THREE.MeshBasicMaterial({ map: dash, transparent: true, opacity: 0.7 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.04; if (a) { m.rotation.z = Math.PI / 2; m.position.x = k * S; } else m.position.z = k * S; scene.add(m);
}
const bl = [], texs = [0, 1, 2, 3, 4].map(winTex), neon = [0xff2a8a, 0x20d0ff, 0xffa030, 0x8a5bff, 0x30ff9a];
for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
  const cx = i * S + S / 2, cz = j * S + S / 2;
  const sw = new THREE.Mesh(new THREE.BoxGeometry(60, 0.15, 60), new THREE.MeshStandardMaterial({ color: 0x25272b, roughness: 0.5, metalness: 0.2 }));
  sw.position.set(cx, 0.075, cz); sw.receiveShadow = true; scene.add(sw);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (Math.random() < 0.1) continue;
    const w = R(18, 26), d = R(18, 26), h = R(18, 110), x = cx + sx * 14, z = cz + sz * 14;
    const t = texs[Math.random() * 5 | 0].clone(); t.needsUpdate = true; t.repeat.set(w / 14, h / 14);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.35 }));
    m.position.set(x, h / 2 + 0.15, z); m.castShadow = m.receiveShadow = true; scene.add(m);
    bl.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h });
    if (Math.random() < 0.45) {
      const col = new THREE.Color(neon[Math.random() * 5 | 0]).multiplyScalar(2.5), y = h * R(0.25, 0.7);
      const s = Math.random() < 0.5 ? new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, d * 0.6), new THREE.MeshBasicMaterial({ color: col })) : new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 3, 0.3), new THREE.MeshBasicMaterial({ color: col }));
      s.position.set(x + (s.geometry.parameters.width < 1 ? sx * (w / 2 + 0.2) : 0), y, z + (s.geometry.parameters.depth < 1 ? sz * (d / 2 + 0.2) : 0)); scene.add(s);
    }
  }
}
// street lamps (instanced) with light pools on the wet road
{
  const n = (2 * N + 1) ** 2 * 4, poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.15, 8, 6), new THREE.MeshStandardMaterial({ color: 0x222222 }), n),
    bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc070).multiplyScalar(3) }), n),
    pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 }), n);
  const o = new THREE.Object3D(); let q = 0;
  for (let k = -N; k <= N; k++) for (let j = -N; j <= N; j++) for (const a of [-11, 11]) for (const b of [-11, 11]) {
    o.rotation.set(0, 0, 0); o.position.set(k * S + a, 4, j * S + b); o.updateMatrix(); poles.setMatrixAt(q, o.matrix);
    o.position.y = 8.2; o.updateMatrix(); bulbs.setMatrixAt(q, o.matrix);
    o.rotation.x = -Math.PI / 2; o.position.set(k * S + a * 0.2, 0.08, j * S + b * 0.2); o.updateMatrix(); pools.setMatrixAt(q++, o.matrix);
  }
  scene.add(poles, bulbs, pools);
}
// ramps
const ramps = [];
for (let i = 0; i < 9; i++) {
  const k = Math.floor(R(-N + 1, N)), alongX = i % 2, a = alongX ? (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2) : (Math.random() < 0.5 ? 0 : Math.PI);
  const r = { x: alongX ? R(-B + 80, B - 80) : k * S, z: alongX ? k * S : R(-B + 80, B - 80), a };
  const m = new THREE.Mesh(new THREE.BoxGeometry(8, 0.5, 10.2), new THREE.MeshStandardMaterial({ color: 0x331a08, emissive: 0xff5a00, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.4 }));
  m.rotation.order = 'YXZ'; m.rotation.set(-0.2175, a, 0); m.position.set(r.x, 1.0, r.z); m.castShadow = true; scene.add(m); ramps.push(r);
}

// ---------- vehicles ----------
const glass = new THREE.MeshPhysicalMaterial({ color: 0x060a12, metalness: 0.9, roughness: 0.05 }),
  rubber = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 }), rim = new THREE.MeshStandardMaterial({ color: 0xbfc4cc, metalness: 1, roughness: 0.25 }),
  headM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2c8).multiplyScalar(3) }), tailM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff1010).multiplyScalar(3) });
const part = (g, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
function carBody(color, taxi) {
  const g = new THREE.Group(), paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.6, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05 });
  part(g, 1.9, 0.6, 4.5, paint, 0, 0.72, 0); part(g, 1.6, 0.55, 2.2, glass, 0, 1.27, -0.3); part(g, 1.65, 0.08, 2, paint, 0, 1.58, -0.3);
  for (const s of [-1, 1]) { part(g, 0.4, 0.15, 0.08, headM, s * 0.65, 0.8, 2.26); part(g, 0.4, 0.15, 0.08, tailM, s * 0.65, 0.85, -2.26); }
  const wheels = [];
  for (const x of [-0.95, 0.95]) for (const z of [-1.4, 1.4]) {
    const w = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 18), rubber), r = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), rim);
    t.castShadow = true; w.add(t, r); w.rotation.z = Math.PI / 2; const h = new THREE.Group(); h.position.set(x, 0.38, z); h.add(w); g.add(h); wheels.push(w);
  }
  g.userData.wheels = wheels;
  if (taxi) part(g, 0.7, 0.22, 0.3, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff6d0).multiplyScalar(2) }), 0, 1.75, -0.3);
  return g;
}
const cab = carBody(0xffc400, true), lights = [];
for (const s of [-0.6, 0.6]) {
  const sl = new THREE.SpotLight(0xfff0d0, 2.2, 90, 0.5, 0.6, 1.5), tg = new THREE.Object3D();
  sl.position.set(s, 0.9, 2.2); tg.position.set(s, 0, 16); cab.add(sl, tg); sl.target = tg;
}
cab.rotation.order = 'YXZ'; scene.add(cab);
const car = { x: 0, z: 0, h: 0, vx: 0, vz: 0, y: 0, vy: 0, pitch: 0, roll: 0, air: 0 };
let steer = 0, nitro = 0, shake = 0;

// traffic
const traffic = [];
for (let i = 0; i < 26; i++) {
  const g = carBody(new THREE.Color().setHSL(Math.random(), 0.5, 0.3), false); scene.add(g);
  const dir = Math.random() < 0.5 ? 1 : -1;
  traffic.push({ g, axis: i % 2, k: Math.floor(R(-N, N + 1)), dir, off: dir * 5, p: R(-B, B), spd: R(11, 18) });
}
// smoke
const smoke = [];
for (let i = 0; i < 60; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); s.life = 0; scene.add(s); smoke.push(s); }
let sIdx = 0;
// rain
const RN = 1600, rOff = new Float32Array(RN * 3), rGeo = new THREE.BufferGeometry();
for (let i = 0; i < RN; i++) { rOff[i * 3] = R(-45, 45); rOff[i * 3 + 1] = R(-5, 45); rOff[i * 3 + 2] = R(-45, 45); }
rGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RN * 6), 3));
const rain = new THREE.LineSegments(rGeo, new THREE.LineBasicMaterial({ color: 0x9fb4cc, transparent: true, opacity: 0.35 })); rain.frustumCulled = false; scene.add(rain);

// ---------- jobs ----------
let job = null, money = 0, mood = 1, tip = 0, toastT = 0;
const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 70, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd000, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
beam.position.y = 35; scene.add(beam);
const toast = t => { $('toast').textContent = t; $('toast').style.opacity = 1; toastT = 2.2; };
const rp = () => { const k = Math.floor(R(-N, N + 1)), a = R(-B + 50, B - 50), o = R(-5, 5); return Math.random() < 0.5 ? { x: k * S + o, z: a } : { x: a, z: k * S + o }; };
const dist = (p, x, z) => Math.hypot(p.x - x, p.z - z);
function newJob() {
  let p; do p = rp(); while (dist(p, car.x, car.z) < 150);
  job = { st: 'pick', p }; beam.material.color.set(0xffd000); beam.position.x = p.x; beam.position.z = p.z;
  $('job').textContent = 'Passenger waiting - go to the yellow beam';
}
function updateJob(dt, spd) {
  const tgt = job.st == 'pick' ? job.p : job.d, d = dist(tgt, car.x, car.z);
  if (job.st == 'pick' && d < 9 && spd < 10) {
    let q; do q = rp(); while (dist(q, tgt.x, tgt.z) < 250 || dist(q, tgt.x, tgt.z) > 700);
    job = { st: 'ride', p: tgt, d: q, len: dist(q, tgt.x, tgt.z) }; job.t = job.len / 17 + 14; mood = 1; tip = 0;
    beam.material.color.set(0x30ff9a); beam.position.x = q.x; beam.position.z = q.z;
    $('job').textContent = 'Take them to the green beam'; toast('"Downtown, and make it quick!"');
  } else if (job.st == 'ride') {
    job.t -= dt;
    if (d < 10 && spd < 14) {
      const fare = 50 + job.len * 0.35, bonus = job.t * 2, t = tip * (0.3 + mood * 0.7), total = Math.round(fare + bonus + t); money += total;
      toast((mood > 0.7 ? '"Best ride ever!"' : mood > 0.35 ? '"That was... bumpy."' : '"Never again."') + '  +$' + total + ' (tip $' + Math.round(t) + ')'); newJob();
    } else if (job.t <= 0) { money = Math.max(0, money - 40); toast('Passenger bailed  -$40'); newJob(); }
  }
}

// ---------- input & audio ----------
const K = {};
addEventListener('keydown', e => { K[e.code] = 1; if (e.code == 'Space') e.preventDefault(); if (e.code == 'KeyR') Object.assign(car, { x: 0, z: 0, h: 0, vx: 0, vz: 0, y: 0, vy: 0 }); });
addEventListener('keyup', e => K[e.code] = 0);
const kk = (...a) => a.some(c => K[c]);
let AC, eo, sg;
function audio() {
  AC = new AudioContext(); eo = AC.createOscillator(); eo.type = 'sawtooth';
  const eg = AC.createGain(), f = AC.createBiquadFilter(); eg.gain.value = 0.035; f.frequency.value = 500; eo.connect(f); f.connect(eg); eg.connect(AC.destination); eo.start();
  const so = AC.createOscillator(), f2 = AC.createBiquadFilter(); so.type = 'square'; so.frequency.value = 880; sg = AC.createGain(); sg.gain.value = 0; f2.type = 'bandpass'; f2.frequency.value = 1300;
  so.connect(f2); f2.connect(sg); sg.connect(AC.destination); so.start();
}

// ---------- physics ----------
let driftPts = 0, driftIdle = 0, lastCrash = 0;
function crash(nx, nz, vn) {
  car.vx -= 1.4 * vn * nx; car.vz -= 1.4 * vn * nz;
  const now = performance.now();
  if (Math.abs(vn) > 6 && now - lastCrash > 500) { lastCrash = now; mood = Math.max(0, mood - 0.12); shake = 0.7; if (job && job.st == 'ride') toast('Crash! Passenger is not happy'); }
}
function physics(dt) {
  const up = kk('KeyW', 'ArrowUp'), dn = kk('KeyS', 'ArrowDown'), hb = kk('Space'), nit = kk('ShiftLeft', 'ShiftRight') && nitro > 0;
  steer += (((kk('KeyA', 'ArrowLeft') ? 1 : 0) - (kk('KeyD', 'ArrowRight') ? 1 : 0)) - steer) * Math.min(1, 9 * dt);
  const fx = Math.sin(car.h), fz = Math.cos(car.h), lx = Math.cos(car.h), lz = -Math.sin(car.h);
  let vF = car.vx * fx + car.vz * fz, vL = car.vx * lx + car.vz * lz;
  const air = car.vy != 0;
  if (!air) {
    if (up) vF += (nit ? 55 : 26) * dt; else if (dn) vF -= (vF > 0 ? 48 : 16) * dt; else vF -= vF * 0.25 * dt;
    if (nit) nitro = Math.max(0, nitro - 30 * dt);
    if (hb) vF -= vF * 0.6 * dt;
    vF = cl(vF, -14, nit ? 70 : 46);
    let g = 7; if (hb) g = 1.2; else if (Math.abs(steer) > 0.6 && up && vF > 28) g = 3.4;
    vL *= Math.exp(-g * dt);
    const sp = Math.abs(vF), rate = steer * cl(sp / 8, 0, 1) * Math.sign(vF || 1) * (2.3 / (1 + sp / 38)) * (hb ? 1.5 : 1);
    car.vx = fx * vF + lx * vL; car.vz = fz * vF + lz * vL; car.h += rate * dt;
  }
  car.x += car.vx * dt; car.z += car.vz * dt;
  // ramps and air
  if (car.vy == 0) {
    let on = false;
    for (const r of ramps) {
      const dx = car.x - r.x, dz = car.z - r.z, s = Math.sin(r.a), c = Math.cos(r.a), lz2 = dx * s + dz * c, lx2 = dx * c - dz * s, along = car.vx * s + car.vz * c;
      if (Math.abs(lx2) < 4 && lz2 > -5 && lz2 < 5 && along > 8) { on = true; car.y = (lz2 + 5) / 10 * 2.2; if (lz2 > 4.5) { car.vy = along * 0.3; car.y = 2.3; car.air = 0; } }
    }
    if (!on && car.vy == 0) car.y = 0;
  } else {
    car.vy -= 24 * dt; car.y += car.vy * dt; car.air += dt;
    if (car.y <= 0) { car.y = 0; car.vy = 0; if (car.air > 0.6) { const p = Math.round(car.air * 400); toast('AIR TIME +' + p); if (job && job.st == 'ride') tip += p * 0.04; shake = 0.5; } }
  }
  // buildings
  for (const b of bl) {
    const cx = cl(car.x, b.x0, b.x1), cz = cl(car.z, b.z0, b.z1), dx = car.x - cx, dz = car.z - cz, d = Math.hypot(dx, dz);
    if (d < 2.3) { const nx = d > 0.001 ? dx / d : 1, nz = d > 0.001 ? dz / d : 0; car.x += nx * (2.3 - d); car.z += nz * (2.3 - d); const vn = car.vx * nx + car.vz * nz; if (vn < 0) crash(nx, nz, vn); }
  }
  car.x = cl(car.x, -B - 20, B + 20); car.z = cl(car.z, -B - 20, B + 20);
  // traffic
  for (const t of traffic) {
    t.p += t.dir * t.spd * dt; if (Math.abs(t.p) > B + 10) t.p = -Math.sign(t.p) * B;
    const x = t.axis ? t.k * S + t.off : t.p, z = t.axis ? t.p : t.k * S + t.off;
    t.g.position.set(x, 0, z); t.g.rotation.y = t.axis ? (t.dir > 0 ? 0 : Math.PI) : (t.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    const dx = car.x - x, dz = car.z - z, d = Math.hypot(dx, dz);
    if (d < 3.6 && car.y < 1) { const nx = dx / d, nz = dz / d; car.x += nx * (3.6 - d); car.z += nz * (3.6 - d); const vn = car.vx * nx + car.vz * nz; if (vn < 0) crash(nx, nz, vn); }
  }
  // drift scoring
  const spd = Math.hypot(car.vx, car.vz), slip = Math.abs(car.vx * lx + car.vz * lz), drifting = !air && slip > 5 && spd > 12;
  if (drifting) {
    driftPts += slip * spd * 0.02 * dt * (1 + driftPts / 400); driftIdle = 0; nitro = Math.min(100, nitro + 22 * dt);
    for (const s of [-1, 1]) { const p = smoke[sIdx++ % 60]; p.life = 1; p.position.set(car.x - fx * 1.4 + lx * s * 0.9, 0.5, car.z - fz * 1.4 + lz * s * 0.9); }
    $('drift').textContent = 'DRIFT ' + Math.round(driftPts);
  } else if (driftPts > 0 && (driftIdle += dt) > 0.5) {
    if (driftPts > 60) { toast('Drift bonus +' + Math.round(driftPts)); if (job && job.st == 'ride') { tip += driftPts * 0.04; mood = Math.min(1, mood + driftPts / 2500); } }
    driftPts = 0; $('drift').textContent = '';
  }
  if (sg) { eo.frequency.value = 45 + spd * 2.6; sg.gain.value = drifting ? 0.03 : 0; }
  return { spd, slip };
}

// ---------- loop ----------
function render(dt, spd) {
  const fx = Math.sin(car.h), fz = Math.cos(car.h);
  cab.position.set(car.x, car.y, car.z); car.pitch += (-cl(car.vy * 0.03, -0.4, 0.4) - car.pitch) * 4 * dt; car.roll += (-steer * cl(spd / 40, 0, 1) * 0.05 - car.roll) * 5 * dt;
  cab.rotation.set(car.pitch, car.h, car.roll);
  for (const w of cab.userData.wheels) w.parent.children[0].rotation.y += 0;
  for (const s of smoke) { if (s.life > 0) { s.life -= dt * 0.8; s.material.opacity = Math.max(0, s.life * 0.5); s.scale.setScalar(2 + (1 - s.life) * 6); s.position.y += dt * 1.2; } else s.material.opacity = 0; }
  const va = spd > 5 ? Math.atan2(car.vx, car.vz) : car.h, ca = car.h + wrapA(va - car.h) * 0.45;
  const tx = car.x - Math.sin(ca) * 9, tz = car.z - Math.cos(ca) * 9, ty = 3.6 + car.y * 0.6;
  cam.position.lerp(new THREE.Vector3(tx, ty, tz), 1 - Math.exp(-6 * dt));
  shake = Math.max(0, shake - dt * 2); cam.position.x += R(-1, 1) * shake * 0.4; cam.position.y += R(-1, 1) * shake * 0.4;
  cam.lookAt(car.x + fx * 5, 1.4 + car.y * 0.7, car.z + fz * 5);
  cam.fov += (62 + spd * 0.35 + (kk('ShiftLeft', 'ShiftRight') && nitro > 0 ? 10 : 0) - cam.fov) * 4 * dt; cam.updateProjectionMatrix();
  moon.position.set(car.x + 60, 110, car.z + 40); moon.target.position.set(car.x, 0, car.z);
  beam.rotation.y += dt;
  const p = rGeo.attributes.position.array;
  for (let i = 0; i < RN; i++) {
    rOff[i * 3 + 1] -= 45 * dt; if (rOff[i * 3 + 1] < -5) rOff[i * 3 + 1] += 50;
    const x = cam.position.x + rOff[i * 3], y = cam.position.y + rOff[i * 3 + 1] - 5, z = cam.position.z + rOff[i * 3 + 2];
    p.set([x, y, z, x, y + 1, z + 0.1], i * 6);
  }
  rGeo.attributes.position.needsUpdate = true;
  // HUD
  $('spd').textContent = Math.round(spd * 3.6); $('money').textContent = '$' + money; $('nitro').style.width = nitro + '%'; $('mood').style.width = mood * 100 + '%';
  $('mood').style.background = mood > 0.6 ? '#35e08a' : mood > 0.3 ? '#ffb020' : '#ff4040';
  if (job) {
    const tg = job.st == 'pick' ? job.p : job.d, rel = wrapA(Math.atan2(tg.x - car.x, tg.z - car.z) - car.h);
    $('arrow').style.transform = 'rotate(' + (-rel) + 'rad)';
    $('timer').textContent = job.st == 'ride' ? Math.max(0, job.t).toFixed(1) + ' s' : Math.round(dist(tg, car.x, car.z)) + ' m';
  }
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').style.opacity = 0;
}
let playing = false, last = performance.now();
$('go').onclick = () => { $('menu').style.display = 'none'; playing = true; try { audio(); } catch (e) {} };
addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); ren.setSize(innerWidth, innerHeight); if (comp) comp.setSize(innerWidth, innerHeight); });
newJob(); cam.position.set(0, 4, -9);
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min((t - last) / 1000, 0.05); last = t;
  let o = { spd: 0 };
  if (playing) { o = physics(dt); updateJob(dt, o.spd); }
  render(dt, o.spd);
  FX ? comp.render() : ren.render(scene, cam);
})(last);
