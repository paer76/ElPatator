/* ══════════════════════════════════════════════════════════════════════════
   Le Patator — app.js
   Three.js PS2-style potato character + drag-drop upload + SSE progress
   ══════════════════════════════════════════════════════════════════════════ */

'use strict';

// ── Seeded RNG (mulberry32) ──────────────────────────────────────────────────
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── 128×128 realistic potato texture ────────────────────────────────────────
function makePotatoTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');

  // Base warm tan
  ctx.fillStyle = '#c49038';
  ctx.fillRect(0, 0, 128, 128);

  // Dark organic blotches
  for (let i = 0; i < 200; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const r = 2 + Math.random() * 13;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(88, 52, 10, ${0.18 + Math.random() * 0.30})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Light warm patches
  for (let i = 0; i < 80; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const r = 2 + Math.random() * 9;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(218, 174, 82, ${0.12 + Math.random() * 0.18})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Potato eye dark blemishes
  for (let i = 0; i < 5; i++) {
    const x = 10 + Math.random() * 108;
    const y = 10 + Math.random() * 108;
    ctx.fillStyle = `rgba(48, 26, 6, ${0.62 + Math.random() * 0.32})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + Math.random() * 3, 1 + Math.random() * 2, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine grain
  for (let i = 0; i < 700; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    ctx.fillStyle = `rgba(65, 38, 8, ${0.04 + Math.random() * 0.09})`;
    ctx.fillRect(x, y, 1, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

// ── 128×128 PS2-style bazooka texture ───────────────────────────────────────
function makeBazookaTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');

  // Gunmetal gradient base
  const grd = ctx.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, '#3a4858');
  grd.addColorStop(0.5, '#28364a');
  grd.addColorStop(1, '#1a2535');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 128);

  // Metal wear blotches
  for (let i = 0; i < 55; i++) {
    const x = Math.random() * 128, y = Math.random() * 128, r = 2 + Math.random() * 10;
    ctx.fillStyle = `rgba(0,0,0,${0.12 + Math.random() * 0.22})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  // Highlight scratches along the barrel length
  for (let i = 0; i < 18; i++) {
    const y = Math.random() * 128;
    ctx.strokeStyle = `rgba(80,120,160,${0.15 + Math.random() * 0.20})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.random() * 80, y);
    ctx.lineTo(Math.random() * 80 + 40, y + (Math.random() - 0.5) * 4);
    ctx.stroke();
  }

  // Fine pixel grain (PS2 texture feel)
  for (let i = 0; i < 400; i++) {
    const x = Math.random() * 128, y = Math.random() * 128;
    ctx.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.08})`;
    ctx.fillRect(x, y, 1, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

// ── 128×128 GBN fry holder back texture ─────────────────────────────────────
function makeGBNTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');

  // Brand red background
  ctx.fillStyle = '#bb0f0f';
  ctx.fillRect(0, 0, 128, 128);

  // Top stripe / header
  ctx.fillStyle = '#8a0808';
  ctx.fillRect(0, 0, 128, 24);

  // Bottom stripe
  ctx.fillStyle = '#8a0808';
  ctx.fillRect(0, 108, 128, 20);

  // Pixel grain
  for (let i = 0; i < 300; i++) {
    const x = Math.random() * 128, y = Math.random() * 128;
    ctx.fillStyle = `rgba(0,0,0,${0.06 + Math.random() * 0.1})`;
    ctx.fillRect(x, y, 1, 1);
  }

  // gbn letters — g and n in blue, b in gray (lowercase)
  ctx.font = 'bold 56px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillText('g', 24, 73); ctx.fillText('b', 65, 73); ctx.fillText('n', 107, 73);

  // g — blue
  ctx.fillStyle = '#2255ff';
  ctx.fillText('g', 22, 71);

  // b — gray
  ctx.fillStyle = '#8888a0';
  ctx.fillText('b', 63, 71);

  // n — blue
  ctx.fillStyle = '#2255ff';
  ctx.fillText('n', 105, 71);

  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

function makeSteamTexture() {
  const S = 64;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const h = S / 2;

  // Core radial gradient — dense cool-white centre, feathered edges
  const core = ctx.createRadialGradient(h, h, 1, h, h, h * 0.94);
  core.addColorStop(0.00, 'rgba(232, 240, 252, 1.00)');
  core.addColorStop(0.18, 'rgba(218, 230, 248, 0.90)');
  core.addColorStop(0.42, 'rgba(200, 218, 240, 0.60)');
  core.addColorStop(0.70, 'rgba(185, 208, 235, 0.22)');
  core.addColorStop(1.00, 'rgba(175, 200, 230, 0.00)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, S, S);

  // Organic wispy blobs layered on top
  const blob = (bx, by, r, a) => {
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
    g.addColorStop(0.0, `rgba(238, 246, 255, ${a})`);
    g.addColorStop(0.5, `rgba(222, 236, 252, ${a * 0.45})`);
    g.addColorStop(1.0, `rgba(222, 236, 252, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
  };
  blob(h - 9,  h - 8,  17, 0.58);
  blob(h + 9,  h + 5,  14, 0.50);
  blob(h - 4,  h + 11, 13, 0.44);
  blob(h + 6,  h - 12, 11, 0.40);
  blob(h - 13, h + 1,   9, 0.34);
  blob(h + 2,  h - 4,   8, 0.28);

  // Fine noise for wispy grain
  const img = ctx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 5) continue;
    const n = (Math.random() - 0.5) * 26;
    d[i]     = Math.max(0, Math.min(255, d[i]     + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * 0.88));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.72));
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

// ── Globals ──────────────────────────────────────────────────────────────────
var scene, camera, renderer, clock;
var potato;
var mousePos = new THREE.Vector2(0, 0);
let uploadedFileId = null;
let cLightShoot = null, cLightCry = null, ambientRef = null;
let ps2Clock = null, glassCubes = null, dustParticles = null;

// Physics scratch
const _tmpMat = new THREE.Matrix4();
const _tmpVec = new THREE.Vector3();

class GlassCubes {
  constructor() {
    this._group = new THREE.Group();
    this._cubes = [];
    this._ffs   = [];
    this._t = 0;
    this._build();
    scene.add(this._group);
  }

  _makeTex(r, g, b) {
    const S = 64, C = S / 2;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const gr = ctx.createRadialGradient(C, C, 0, C, C, C);
    // PS2 clock firefly style: hot white center, colored glow
    gr.addColorStop(0,    `rgba(255,255,255,1)`);
    gr.addColorStop(0.2,  `rgba(${r},${g},${b},0.6)`);
    gr.addColorStop(1,    'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, S, S);
    return new THREE.CanvasTexture(cv);
  }

  _build() {
    // High transmission material with Dispersion (Chromatic Aberration)
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.02, // Small amount of roughness helps catch specular highlights
      emissive: 0x112244, // Brighter PS2-blue glow to prevent them from looking gray in the void
      transmission: 1.0,
      thickness: 0.7, // Increased thickness for more pronounced refraction
      ior: 1.45,
      dispersion: 25.0, // Increased chromatic aberration for better refraction visibility
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      fog: false // Ensure the mist doesn't obscure the refraction
    });

    const geo = new THREE.BoxGeometry(0.48, 0.48, 0.48);

    for (let i = 0; i < 3; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      // Increased spacing from 0.45 to 1.1 to prevent clipping (box width is 0.48)
      const x = 2.8 + i * 1.1;
      const y = (i - 1) * 0.9;
      const z = -1.5;
      mesh.position.set(x, y, z);
      
      this._cubes.push({
        mesh,
        basePos: mesh.position.clone(),
        rotSpeed: new THREE.Euler(
          0.12 + Math.random() * 0.15,
          0.12 + Math.random() * 0.15,
          0.12 + Math.random() * 0.15
        ),
        offset: i * 2.2
      });
      this._group.add(mesh);

      // Add a dedicated light to each cube to create specular highlights on the glass
      const cubeLight = new THREE.PointLight(0xaaddff, 2.0, 3.0);
      cubeLight.position.set(0.3, 0.3, 0.4);
      mesh.add(cubeLight);
    }

    // Red, Green, and Blue fireflies orbiting behind cubes
    const TRAIL = 24;
    const rgb = [
      { r: 255, g: 60,  b: 60  }, // Red
      { r: 60,  g: 255, b: 60  }, // Green
      { r: 60,  g: 100, b: 255 }  // Blue
    ];

    rgb.forEach((c, i) => {
      const positions = new Float32Array(TRAIL * 3);
      const trailColors = new Float32Array(TRAIL * 3);

      // Intensity fade matching the clock fireflies
      const fade = [];
      for (let j = 0; j < TRAIL; j++) {
        fade.push(Math.pow(1 - j / TRAIL, 1.8));
      }

      for (let j = 0; j < TRAIL; j++) {
        trailColors[j * 3]     = (c.r / 255) * fade[j];
        trailColors[j * 3 + 1] = (c.g / 255) * fade[j];
        trailColors[j * 3 + 2] = (c.b / 255) * fade[j];
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color',    new THREE.BufferAttribute(trailColors, 3));

      const pts = new THREE.Points(geo, new THREE.PointsMaterial({
        size: 0.22,
        map: this._makeTex(c.r, c.g, c.b),
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        alphaTest: 0.001
      }));
      this._group.add(pts);

      const light = new THREE.PointLight(new THREE.Color(c.r/255, c.g/255, c.b/255), 3.5, 8.0);
      this._group.add(light);

      this._ffs.push({
        pts, light, positions, cubeIndex: i,
        phase: Math.random() * Math.PI * 2,
        // Random orbital speeds for X, Y, and Z to simulate random directions
        speed: new THREE.Vector3(
          1.4 + Math.random() * 0.6,
          1.1 + Math.random() * 0.7,
          1.5 + Math.random() * 0.5
        )
      });
    });
  }

  update(dt) {
    const luchador = document.body.dataset.skin === 'luchador';
    this._group.visible = !luchador;
    if (luchador) return;

    this._t += dt;
    const portrait = camera && camera.aspect < 0.85;

    this._cubes.forEach((c, i) => {
      // Floating motion on the right side
      const driftX = portrait ? 0 : Math.sin(this._t * 0.45 + c.offset) * 0.18;
      c.mesh.position.x = c.basePos.x + driftX;
      c.mesh.position.y = c.basePos.y + Math.cos(this._t * 0.65 + c.offset) * 0.3;
      c.mesh.position.z = c.basePos.z + Math.sin(this._t * 0.35 + c.offset) * 0.15;

      // Slow rotation
      c.mesh.rotation.x += c.rotSpeed.x * dt;
      c.mesh.rotation.y += c.rotSpeed.y * dt;
      c.mesh.rotation.z += c.rotSpeed.z * dt;

      // Mobile responsive positioning (stacks them at the top)
      if (portrait) {
        c.mesh.position.x = (i - 1) * 1.6;
        c.mesh.position.y = 0.2 + Math.sin(this._t + c.offset) * 0.2;
        c.mesh.position.z = -2;
      }
    });

    // Animate fireflies orbiting around the glass cubes in 3D "random" directions
    this._ffs.forEach(ff => {
      const cube = this._cubes[ff.cubeIndex].mesh;
      const r = 0.55; // Orbital radius, slightly outside the 0.48 cube bounds

      // Use unique frequencies on each axis for a chaotic 3D orbit centered on the cube
      const headX = cube.position.x + Math.sin(this._t * ff.speed.x + ff.phase) * r;
      const headY = cube.position.y + Math.cos(this._t * ff.speed.y + ff.phase * 1.2) * r;
      const headZ = cube.position.z + Math.sin(this._t * ff.speed.z + ff.phase * 1.5) * r;

      // Shift trail positions
      const count = ff.positions.length / 3;
      for (let j = count - 1; j > 0; j--) {
        ff.positions[j * 3]     = ff.positions[(j - 1) * 3];
        ff.positions[j * 3 + 1] = ff.positions[(j - 1) * 3 + 1];
        ff.positions[j * 3 + 2] = ff.positions[(j - 1) * 3 + 2];
      }
      ff.positions[0] = headX; ff.positions[1] = headY; ff.positions[2] = headZ;
      ff.pts.geometry.attributes.position.needsUpdate = true;
      ff.light.position.set(headX, headY, headZ);
    });
  }

  dispose() {
    scene.remove(this._group);
    this._group.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}

// ── PS2 Ambient Dust ───────────────────────────────────────────────────────
class DustParticles {
  constructor() {
    this._group = new THREE.Group();
    this._count = 400;
    this._t = 0;
    this._build();
    scene.add(this._group);
  }

  _build() {
    const positions = new Float32Array(this._count * 3);
    this._seeds = new Float32Array(this._count * 3);
    for (let i = 0; i < this._count; i++) {
      this._seeds[i * 3]     = (Math.random() - 0.5) * 16;
      this._seeds[i * 3 + 1] = (Math.random() - 0.5) * 10;
      this._seeds[i * 3 + 2] = (Math.random() - 0.8) * 12; // Spread into depth
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x7799dd,
      size: 0.045,
      transparent: true,
      opacity: 0.25,
      fog: true, // Enables distance fading via scene.fog
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this._points = new THREE.Points(geo, mat);
    this._group.add(this._points);
  }

  update(dt) {
    const luchador = document.body.dataset.skin === 'luchador';
    this._group.visible = !luchador;
    if (luchador) return;

    this._t += dt;
    const pos = this._points.geometry.attributes.position.array;
    for (let i = 0; i < this._count; i++) {
      const i3 = i * 3;
      pos[i3]     = this._seeds[i3]     + Math.sin(this._t * 0.22 + i) * 0.5;
      pos[i3 + 1] = this._seeds[i3 + 1] + Math.cos(this._t * 0.18 + i) * 0.5;
      pos[i3 + 2] = this._seeds[i3 + 2] + Math.sin(this._t * 0.12 + i) * 0.3;
    }
    this._points.geometry.attributes.position.needsUpdate = true;
  }

  dispose() {
    scene.remove(this._group);
    this._points.geometry.dispose();
    this._points.material.dispose();
  }
}

//

// ════════════════════════════════════════════════════════════════════════════
//  PotatoCharacter
// ════════════════════════════════════════════════════════════════════════════
class PotatoCharacter {
  constructor() {
    this.root          = new THREE.Group();
    this.state         = 'idle';
    this.time          = 0;
    this.targetEyeScaleY = 1;
    this.tears         = [];
    this._danceTl      = null;
    this._isDancing    = false;
    this._clapperBoard = null;
    this._blinkTimer   = null;
    this._spudGun      = null;
    this._fryMat       = null;
    this._lipSyncT      = 0;
    this._lipSyncActive = false;
    this._lipSyncFade   = 0;
    this._flapT         = 0;
    this._closeT        = 0;
    this._activeMouth   = null;
    this._smileWasVisible = true;
    this._build();
    this._scheduleBlink();
    scene.add(this.root);
  }

  _mat(color) {
    return new THREE.MeshLambertMaterial({ color, fog: false });
  }

  // ── Build entire character ──────────────────────────────────────────────
  _build() {
    const rand = mulberry32(9999);
    const potatoTex = makePotatoTexture();

    /* Body — low-poly PS2 look, ~10×8 segments */
    const bodyGeo = new THREE.SphereGeometry(1.05, 10, 8);
    bodyGeo.scale(0.80, 1.28, 0.74);
    const pos = bodyGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setX(i, pos.getX(i) + (rand() - 0.5) * 0.055);
      pos.setY(i, pos.getY(i) + (rand() - 0.5) * 0.055);
      pos.setZ(i, pos.getZ(i) + (rand() - 0.5) * 0.055);
    }
    pos.needsUpdate = true;
    bodyGeo.computeVertexNormals();
    this.body = new THREE.Mesh(bodyGeo, new THREE.MeshLambertMaterial({ map: potatoTex, fog: false }));
    this.root.add(this.body);

    /* Zits — avoid face features */
    this._buildZits();

    /* Eyes */
    this.leftEye  = this._buildEye(-0.32, 0.38, 0.80);
    this.rightEye = this._buildEye( 0.32, 0.38, 0.80);
    this.root.add(this.leftEye.group);
    this.root.add(this.rightEye.group);

    /* Eyebrows */
    this.lBrow = this._buildBrow(-0.32, 0.64, 0.78, -0.12);
    this.rBrow = this._buildBrow( 0.32, 0.64, 0.78,  0.12);
    this.root.add(this.lBrow);
    this.root.add(this.rBrow);

    /* Mouth */
    this.smileMesh = this._buildMouth(false);
    this.sadMesh   = this._buildMouth(true);
    this.root.add(this.smileMesh);
    this.root.add(this.sadMesh);
    this.sadMesh.visible = false;

    /* Vowel mouth shapes — South Park flat, one mesh per vowel */
    const _mouthMat = new THREE.MeshBasicMaterial({ color: 0x0d0402, side: THREE.DoubleSide, fog: false });
    // [rx, ry] in local units; position is face-center slightly below nose
    const _vowelDefs = { A: [0.21, 0.19], E: [0.27, 0.07], I: [0.12, 0.09], O: [0.16, 0.19], U: [0.10, 0.14] };
    this._vowelMouths = {};
    for (const [v, [rx, ry]] of Object.entries(_vowelDefs)) {
      const s = new THREE.Shape();
      s.ellipse(0, 0, rx, ry, 0, Math.PI * 2);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 18), _mouthMat);
      m.position.set(0, -0.07, 0.815);
      m.scale.y = 0;
      m.visible = false;
      this.root.add(m);
      this._vowelMouths[v] = m;
    }

    /* Arms */
    const lArm = this._buildArm(-0.86, 0.22);
    const rArm = this._buildArm( 0.86, 0.22);
    this.lArmPivot = lArm.pivot;
    this.rArmPivot = rArm.pivot;
    this.lElbow    = lArm.elbow;
    this.rElbow    = rArm.elbow;
    this.root.add(this.lArmPivot);
    this.root.add(this.rArmPivot);
    this.lArmPivot.rotation.z = -0.40;
    this.rArmPivot.rotation.z =  0.40;
    this.lElbow.rotation.z    = -0.08;
    this.rElbow.rotation.z    =  0.08;

    /* PS2 textures for gun + fry holder */
    this._bazTex = makeBazookaTexture();
    this._gbnTex = makeGBNTexture();

    /* Stems + leaves hair on top */
    this._buildHair();

    /* Bazooka on right arm */
    this._buildSpudGun();

    /* Shared fry material (for holder fries) */
    this._fryMat = new THREE.MeshLambertMaterial({ color: 0xf5d060 });
  }

  // ── Hair — stems + leaves sprouting from the crown ─────────────────────
  _buildHair() {
    const numLeaves = 1 + Math.floor(Math.random() * 3); // 1–3 leaves
    const greenHues = [0x3d6b18, 0x4e8422, 0x5c9a2a, 0x2e5210];

    // Crown anchor — sits just above the top of the potato ellipsoid
    this._hairRoot = new THREE.Group();
    this._hairRoot.position.set(0, 1.28, 0.05);
    this.root.add(this._hairRoot);

    const stemMat = this._mat(0x3d6b18);

    // Build 1–3 individual stem+leaf pairs, fanning out from crown
    for (let li = 0; li < numLeaves; li++) {
      const stemGroup = new THREE.Group();
      // Fan spread: stems lean slightly in different compass directions
      const fanAngle = (li / numLeaves) * Math.PI * 2 + Math.random() * 0.5;
      const lean     = 0.18 + Math.random() * 0.22;
      stemGroup.rotation.y = fanAngle;
      stemGroup.rotation.z = lean; // leans outward
      stemGroup.rotation.x = (Math.random() - 0.5) * 0.15;
      this._hairRoot.add(stemGroup);

      // Stem — thin capsule
      const stemH   = 0.26 + Math.random() * 0.20;
      const stemGeo = new THREE.CapsuleGeometry(0.032, stemH, 2, 5);
      const stemMesh = new THREE.Mesh(stemGeo, stemMat);
      stemMesh.position.set(0, stemH * 0.5 + 0.03, 0);
      stemGroup.add(stemMesh);

      // Leaf — low-poly bezier shape, PS2 style (3 segments)
      const lw = 0.10 + Math.random() * 0.08; // leaf half-width
      const ll = 0.30 + Math.random() * 0.18; // leaf length
      const leafShape = new THREE.Shape();
      leafShape.moveTo(0, 0);
      leafShape.bezierCurveTo( lw * 1.2,  ll * 0.35,  lw * 1.0,  ll * 0.75,  0, ll);
      leafShape.bezierCurveTo(-lw * 1.0,  ll * 0.75, -lw * 1.2,  ll * 0.35,  0, 0);
      const leafGeo  = new THREE.ShapeGeometry(leafShape, 3);
      const leafMat  = new THREE.MeshLambertMaterial({
        color: greenHues[li % greenHues.length],
        side:  THREE.DoubleSide,
      });
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      // Centre leaf geometry: ShapeGeometry origin is at the base of the leaf
      leaf.position.set(0, stemH + 0.04, 0);
      // Droop outward from stem tip
      leaf.rotation.x = 0.55 + Math.random() * 0.40;
      stemGroup.add(leaf);
    }
  }

  // ── Zits — random surface bumps avoiding facial features ────────────────
  _buildZits() {
    // [cx, cy, cz, exclusion radius] — keep away from these
    const exclusions = [
      [-0.32,  0.38, 0.80, 0.44],  // left eye
      [ 0.32,  0.38, 0.80, 0.44],  // right eye
      [-0.32,  0.64, 0.78, 0.34],  // left brow
      [ 0.32,  0.64, 0.78, 0.34],  // right brow
      [ 0.00, -0.05, 0.80, 0.50],  // mouth
    ];

    // Potato surface ellipsoid semi-axes (with 1.05 base radius)
    const ax = 0.84, ay = 1.344, az = 0.777;

    const zitMat = new THREE.MeshLambertMaterial({ color: 0x7a4a1e });
    const zitGeo = new THREE.SphereGeometry(0.066, 5, 4);
    const target = 3;

    let placed = 0, attempts = 0;
    while (placed < target && attempts < 400) {
      attempts++;
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);

      const sx = Math.sin(phi) * Math.cos(theta) * ax;
      const sy = Math.cos(phi) * ay;
      const sz = Math.sin(phi) * Math.sin(theta) * az;

      let ok = true;
      for (const [ex, ey, ez, er] of exclusions) {
        const d = Math.sqrt((sx - ex) ** 2 + (sy - ey) ** 2 + (sz - ez) ** 2);
        if (d < er) { ok = false; break; }
      }
      if (!ok) continue;

      // Outward normal on ellipsoid, push zit above surface
      const nx = sx / (ax * ax);
      const ny = sy / (ay * ay);
      const nz = sz / (az * az);
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      const push = 0.01;

      const zit = new THREE.Mesh(zitGeo, zitMat);
      zit.position.set(
        sx + (nx / nl) * push,
        sy + (ny / nl) * push,
        sz + (nz / nl) * push
      );
      this.root.add(zit);
      placed++;
    }
  }

  // ── Bazooka on right arm ─────────────────────────────────────────────────
  _buildSpudGun() {
    const g = new THREE.Group();

    const tubeMat  = new THREE.MeshLambertMaterial({ map: this._bazTex });
    const darkMat  = this._mat(0x141e2a);
    const orangeMat = this._mat(0xff5500);

    // Main barrel tube — textured, low-poly PS2 style (8 sides)
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.175, 1.55, 8),
      tubeMat
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0, 0.35);
    g.add(barrel);

    // Wider muzzle flare at front
    const muzzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.155, 0.14, 8),
      darkMat
    );
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0, 1.08);
    g.add(muzzle);

    // Tapered back exhaust
    const exhaust = new THREE.Mesh(
      new THREE.CylinderGeometry(0.10, 0.155, 0.12, 8),
      darkMat
    );
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0, 0, -0.42);
    g.add(exhaust);

    // Shoulder grip / handle below barrel
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.15), darkMat);
    grip.position.set(0, -0.265, -0.65);
    g.add(grip);

    // Front support ring
    const ring1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.20, 0.06, 8),
      orangeMat
    );
    ring1.rotation.x = Math.PI / 2;
    ring1.position.set(0, 0, 0.72);
    g.add(ring1);

    // Rear ring
    const ring2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.06, 8),
      orangeMat
    );
    ring2.rotation.x = Math.PI / 2;
    ring2.position.set(0, 0, -0.14);
    g.add(ring2);

    // Sight on top
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.10, 0.04), orangeMat);
    sight.position.set(0, 0.24, 0.55);
    g.add(sight);

    // 40° CW roll keeps barrel clear of arm; repositioned so grip stays at hand pivot
    g.rotation.z = -Math.PI * (40 / 180);
    g.position.set(0.170, -0.717, 0.65);
    this.rArmPivot.add(g);
    this._spudGun = g;
  }

  // ── Fry holder (GBN back, fries on top) ─────────────────────────────────
  _createFryHolder() {
    const g = new THREE.Group();

    // Holder box — multi-material with GBN on back (-Z) face
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.62, 0.34),
      [
        new THREE.MeshLambertMaterial({ color: 0xcc1111 }), // +X
        new THREE.MeshLambertMaterial({ color: 0xcc1111 }), // -X
        new THREE.MeshLambertMaterial({ color: 0x992222 }), // +Y top
        new THREE.MeshLambertMaterial({ color: 0x881010 }), // -Y bottom
        new THREE.MeshLambertMaterial({ color: 0xdd1414 }), // +Z front
        new THREE.MeshLambertMaterial({ map: this._gbnTex }),// -Z back (GBN)
      ]
    );
    g.add(box);

    // Individual fries sticking out the top
    const fryPositions = [
      [-0.14, 0.48, 0.00,  0.10, 0.00],
      [ 0.00, 0.55, 0.00, -0.05, 0.05],
      [ 0.14, 0.50, 0.00,  0.08, -0.04],
      [-0.07, 0.52, 0.09, -0.07, 0.03],
      [ 0.07, 0.51,-0.09,  0.04, -0.06],
    ];
    fryPositions.forEach(([fx, fy, fz, rz, rx]) => {
      const fry = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.037, 0.29, 2, 5),
        this._fryMat
      );
      fry.position.set(fx, fy, fz);
      fry.rotation.z = rz;
      fry.rotation.x = rx;
      g.add(fry);
    });

    return g;
  }

  _buildEye(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const white = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 6),
      this._mat(0xf0f0f5)
    );
    group.add(white);

    const pupil = new THREE.Mesh(
      new THREE.CircleGeometry(0.092, 14),
      this._mat(0x0e0e1a)
    );
    pupil.position.set(0.03, 0.02, 0.19);
    group.add(pupil);

    const shine = new THREE.Mesh(
      new THREE.CircleGeometry(0.034, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    shine.position.set(0.065, 0.065, 0.20);
    group.add(shine);

    return { group, pupil, shine };
  }

  _buildBrow(x, y, z, tiltZ) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.065, 0.065),
      this._mat(0x2e1808)
    );
    mesh.position.set(x, y, z);
    mesh.rotation.z = tiltZ;
    return mesh;
  }

  _buildMouth(sad) {
    const pts = [];
    const N = 20;
    for (let i = 0; i < N; i++) {
      const t  = i / (N - 1);
      const px = (t - 0.5) * 0.52;
      const py = sad
        ?  0.14 * Math.sin(Math.PI * t)
        : -0.12 * Math.sin(Math.PI * t);
      pts.push(new THREE.Vector3(px, py, 0));
    }
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.040, 6, false),
      this._mat(0x2e1808)
    );
    mesh.position.set(0, -0.05, 0.80);
    return mesh;
  }

  _buildArm(pivotX, pivotY) {
    const pivot  = new THREE.Group();
    pivot.position.set(pivotX, pivotY, 0);
    const armMat = new THREE.MeshLambertMaterial({ color: 0xc49038, fog: false });

    // Upper arm
    const upper = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.130, 0.40, 3, 7),
      armMat
    );
    upper.position.set(0, -0.26, 0);
    pivot.add(upper);

    // Elbow pivot at tip of upper arm
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.50, 0);
    pivot.add(elbow);

    // Forearm
    const fore = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.110, 0.36, 3, 7),
      armMat
    );
    fore.position.set(0, -0.22, 0);
    elbow.add(fore);

    // Hand sphere
    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.148, 7, 6),
      armMat
    );
    hand.position.set(0, -0.42, 0);
    elbow.add(hand);

    return { pivot, elbow };
  }

  // ── Blink ───────────────────────────────────────────────────────────────
  _scheduleBlink() {
    this._blinkTimer = setTimeout(() => this._blink(), (2.5 + Math.random() * 4.5) * 1000);
  }

  _blink() {
    [this.leftEye.group, this.rightEye.group].forEach(g => {
      gsap.to(g.scale, {
        y: 0.08, duration: 0.07, ease: 'power2.in',
        onComplete: () => gsap.to(g.scale, { y: this.targetEyeScaleY, duration: 0.10, ease: 'power2.out' }),
      });
    });
    setTimeout(() => this._scheduleBlink(), 200);
  }

  // ── State machine ────────────────────────────────────────────────────────
  setState(state) {
    if (this.state === state) return;
    this.state = state;

    this._killDance();
    this._removeClapperBoard();
    gsap.killTweensOf(this.lArmPivot.rotation);
    gsap.killTweensOf(this.rArmPivot.rotation);
    gsap.killTweensOf(this.lElbow.rotation);
    gsap.killTweensOf(this.rElbow.rotation);
    gsap.killTweensOf(this.root.position);
    gsap.killTweensOf(this.root.scale);
    gsap.killTweensOf(this.root.rotation);
    this._clearTears();

    this.smileMesh.visible = true;
    this.sadMesh.visible   = false;
    this._setBrows(-0.12, 0.12);

    switch (state) {
      case 'idle':       this._goIdle();       break;
      case 'drag':       this._goDrag();       break;
      case 'processing': this._goProcessing(); break;
      case 'error':      this._goError();      break;
      case 'success':    this._goSuccess();    break;
    }
  }

  _setBrows(lZ, rZ) {
    gsap.to(this.lBrow.rotation, { z: lZ, duration: 0.35 });
    gsap.to(this.rBrow.rotation, { z: rZ, duration: 0.35 });
  }

  _goIdle() {
    const s = camera && camera.aspect < 0.85 ? 0.8 : 1;
    gsap.to(this.root.scale,    { x: s, y: s, z: s, duration: 0.45 });
    gsap.to(this.root.rotation, { x: 0, y: 0, z: 0, duration: 0.45 });
    gsap.to(this.lArmPivot.rotation, { z: -0.40, x: 0, duration: 0.45, ease: 'power2.out' });
    gsap.to(this.rArmPivot.rotation, { z:  0.40, x: 0, duration: 0.45, ease: 'power2.out' });
    gsap.to(this.lElbow.rotation, { z: -0.08, duration: 0.45, ease: 'power2.out' });
    gsap.to(this.rElbow.rotation, { z:  0.08, duration: 0.45, ease: 'power2.out' });
    // Fade out cinematic lights
    if (cLightShoot) gsap.to(cLightShoot, { intensity: 0, duration: 0.9 });
    if (cLightCry)   gsap.to(cLightCry,   { intensity: 0, duration: 0.9 });
    if (ambientRef)  gsap.to(ambientRef,   { intensity: 0.55, duration: 0.9 });
  }

  _goDrag() {
    gsap.to(this.lArmPivot.rotation, { z:  Math.PI * 1.08, x: 0, duration: 0.30, ease: 'back.out(1.6)' });
    gsap.to(this.rArmPivot.rotation, { z: -Math.PI * 1.08, x: 0, duration: 0.30, ease: 'back.out(1.6)' });
    gsap.to(this.lElbow.rotation, { z: -0.50, duration: 0.30, ease: 'back.out(1.6)' });
    gsap.to(this.rElbow.rotation, { z:  0.50, duration: 0.30, ease: 'back.out(1.6)' });
    this._setBrows(-0.35, 0.35);
  }

  _goProcessing() {
    this._setBrows(-0.06, 0.06);
    this._clapperSequence();
  }

  // ── Clapper board ────────────────────────────────────────────────────────
  _buildClapperBoard() {
    const g = new THREE.Group();

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.40, 1.10, 0.06), this._mat(0xf5c518));
    frame.position.y = -0.05;
    g.add(frame);

    const slate = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.72, 0.10), this._mat(0x0e0e1e));
    slate.position.set(0, -0.24, 0.02);
    g.add(slate);

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf0f0f0 });
    [-0.10, -0.25, -0.38].forEach(ly => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.055, 0.11), lineMat);
      line.position.set(0, ly, 0.02);
      g.add(line);
    });

    this._clapperHinge = new THREE.Group();
    this._clapperHinge.position.set(-0.63, 0.28, 0.02);
    const stripeW = 1.26 / 8;
    for (let i = 0; i < 8; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(stripeW - 0.01, 0.22, 0.12),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x111122 : 0xeeeeee })
      );
      stripe.position.x = stripeW * i + stripeW / 2;
      this._clapperHinge.add(stripe);
    }
    this._clapperHinge.rotation.z = 0.65;
    g.add(this._clapperHinge);

    return g;
  }

  _removeClapperBoard() {
    if (this._clapperBoard) {
      scene.remove(this._clapperBoard);
      this._clapperBoard = null;
    }
  }

  _clapperSequence() {
    const board = this._buildClapperBoard();
    this._clapperBoard = board;
    board.position.set(0, 3.5, 0.5);
    board.scale.set(0.01, 0.01, 0.01);
    scene.add(board);

    const tl = gsap.timeline();
    tl.to(board.position, { y: 2.6, duration: 0.45, ease: 'back.out(2.2)' })
      .to(board.scale,    { x: 1, y: 1, z: 1, duration: 0.45, ease: 'back.out(2.2)' }, '<')
      .to(this._clapperHinge.rotation, { z: 0, duration: 0.10, ease: 'power4.in' }, '+=0.25')
      .to(this._clapperHinge.rotation, { z: 0.65, duration: 0.12, ease: 'power2.out' })
      .to(this.lArmPivot.rotation, { z:  Math.PI * 0.95, x: 0, duration: 0.38, ease: 'power2.inOut' }, '-=0.10')
      .to(this.rArmPivot.rotation, { z: -Math.PI * 0.95, x: 0, duration: 0.38, ease: 'power2.inOut' }, '<')
      .to(this.lElbow.rotation, { z: -0.70, duration: 0.38, ease: 'power2.inOut' }, '<')
      .to(this.rElbow.rotation, { z:  0.70, duration: 0.38, ease: 'power2.inOut' }, '<')
      .to(board.position,          { y: 0.6, z: 0.4, duration: 0.40, ease: 'power2.inOut' }, '+=0.05')
      .to(this.lArmPivot.rotation, { z:  Math.PI * 0.50, duration: 0.40, ease: 'power2.inOut' }, '<')
      .to(this.rArmPivot.rotation, { z: -Math.PI * 0.50, duration: 0.40, ease: 'power2.inOut' }, '<')
      .to(board.position, { y: -0.4, z: -1.2, duration: 0.30, ease: 'power3.in' }, '+=0.05')
      .to(board.scale,    { x: 0.01, y: 0.01, z: 0.01, duration: 0.20, ease: 'power2.in' }, '<+=0.10')
      .to(this.lArmPivot.rotation, { z: -0.28, duration: 0.30 }, '<')
      .to(this.rArmPivot.rotation, { z:  0.28, duration: 0.30 }, '<')
      .to(this.lElbow.rotation, { z: -0.08, duration: 0.30 }, '<')
      .to(this.rElbow.rotation, { z:  0.08, duration: 0.30 }, '<')
      .call(() => {
        this._removeClapperBoard();
        if (this.state === 'processing') this._startDance();
      });
  }

  // ── Dance ────────────────────────────────────────────────────────────────
  _startDance() {
    this._isDancing = true;
    const B = 0.28;
    this._danceTl = gsap.timeline({ repeat: -1 });

    this._danceTl
      // Beat 1 — lean left, right arm pumps up
      .to(this.root.rotation,      { z: -0.22, y: -0.08, duration: B, ease: 'sine.inOut' })
      .to(this.root.position,      { x: -0.18, y:  0.10, duration: B, ease: 'sine.inOut' }, '<')
      .to(this.lArmPivot.rotation, { z: -0.28, duration: B, ease: 'sine.inOut' }, '<')
      .to(this.rArmPivot.rotation, { z: -Math.PI * 0.65, duration: B, ease: 'back.out(1.4)' }, '<')
      .to(this.lElbow.rotation,    { z:  0.55, duration: B, ease: 'sine.inOut' }, '<')
      .to(this.rElbow.rotation,    { z: -0.80, duration: B, ease: 'back.out(1.4)' }, '<')

      // Beat 2 — lean right, left arm pumps up
      .to(this.root.rotation,      { z:  0.22, y:  0.08, duration: B, ease: 'sine.inOut' })
      .to(this.root.position,      { x:  0.18, y:  0.10, duration: B, ease: 'sine.inOut' }, '<')
      .to(this.lArmPivot.rotation, { z:  Math.PI * 0.65, duration: B, ease: 'back.out(1.4)' }, '<')
      .to(this.rArmPivot.rotation, { z:  0.28, duration: B, ease: 'sine.inOut' }, '<')
      .to(this.lElbow.rotation,    { z: -0.80, duration: B, ease: 'back.out(1.4)' }, '<')
      .to(this.rElbow.rotation,    { z:  0.55, duration: B, ease: 'sine.inOut' }, '<')

      // Beat 3 — lean left again
      .to(this.root.rotation,      { z: -0.22, y: -0.08, duration: B, ease: 'sine.inOut' })
      .to(this.root.position,      { x: -0.18, y:  0.10, duration: B, ease: 'sine.inOut' }, '<')
      .to(this.lArmPivot.rotation, { z: -0.28, duration: B, ease: 'sine.inOut' }, '<')
      .to(this.rArmPivot.rotation, { z: -Math.PI * 0.65, duration: B, ease: 'back.out(1.4)' }, '<')
      .to(this.lElbow.rotation,    { z:  0.55, duration: B, ease: 'sine.inOut' }, '<')
      .to(this.rElbow.rotation,    { z: -0.80, duration: B, ease: 'back.out(1.4)' }, '<')

      // Beat 4 — jump + both arms fling up
      .to(this.root.rotation,      { z: 0, y: 0, duration: B, ease: 'sine.inOut' })
      .to(this.root.position,      { x: 0, y: 0.30, duration: B / 2, ease: 'power2.out' }, '<')
      .to(this.root.position,      { y: 0, duration: B / 2, ease: 'bounce.out' })
      .to(this.lArmPivot.rotation, { z:  Math.PI * 0.80, duration: B / 2, ease: 'power2.out' }, `<-${B}`)
      .to(this.lArmPivot.rotation, { z: -0.40, duration: B / 2, ease: 'power2.in' })
      .to(this.rArmPivot.rotation, { z: -Math.PI * 0.80, duration: B / 2, ease: 'power2.out' }, `<-${B}`)
      .to(this.rArmPivot.rotation, { z:  0.40, duration: B / 2, ease: 'power2.in' })
      .to(this.lElbow.rotation,    { z: -1.10, duration: B / 2, ease: 'power2.out' }, `<-${B}`)
      .to(this.lElbow.rotation,    { z: -0.08, duration: B / 2, ease: 'power2.in' })
      .to(this.rElbow.rotation,    { z:  1.10, duration: B / 2, ease: 'power2.out' }, `<-${B}`)
      .to(this.rElbow.rotation,    { z:  0.08, duration: B / 2, ease: 'power2.in' });
  }

  _killDance() {
    if (this._danceTl) { this._danceTl.kill(); this._danceTl = null; }
    this._isDancing = false;
    gsap.to(this.root.position, { x: 0, y: 0, duration: 0.25 });
    gsap.to(this.root.rotation, { x: 0, y: 0, z: 0, duration: 0.25 });
  }

  // ── Error ────────────────────────────────────────────────────────────────
  _goError() {
    // Cinematic cry lighting: cold blue from the side, heavy shadow
    if (cLightCry)  gsap.to(cLightCry,  { intensity: 3.0, duration: 0.70, ease: 'power2.out' });
    if (ambientRef) gsap.to(ambientRef,  { intensity: 0.10, duration: 0.70 });

    gsap.to(this.root.scale,    { x: 1.28, y: 0.64, z: 1.12, duration: 0.30, ease: 'bounce.out' });
    gsap.to(this.root.rotation, { x: 0.1, duration: 0.30 });
    // Shoulders slump inward — dejected pose
    gsap.to(this.lArmPivot.rotation, { z:  0.15, x: 0, duration: 0.55, ease: 'power2.out' });
    gsap.to(this.rArmPivot.rotation, { z: -0.15, x: 0, duration: 0.55, ease: 'power2.out' });
    // Elbows curl up — arms raised toward face (crying into hands)
    gsap.to(this.lElbow.rotation, { z: -1.35, duration: 0.60, ease: 'power2.out' });
    gsap.to(this.rElbow.rotation, { z:  1.35, duration: 0.60, ease: 'power2.out' });
    this.smileMesh.visible = false;
    this.sadMesh.visible   = true;
    this._setBrows(0.40, -0.40);
    this._startTears();
  }

  // ── Success — bazooka aims at camera, fires fry holders ─────────────────
  _goSuccess() {
    // Cinematic shoot lighting: warm key from upper-right fades in
    if (cLightShoot) gsap.to(cLightShoot, { intensity: 4.2, duration: 0.55, ease: 'power2.out' });
    if (ambientRef)  gsap.to(ambientRef,   { intensity: 0.18, duration: 0.55 });

    // Face camera + victory hop, then hand off to the 7-phase sequence
    gsap.to(this.root.rotation, { y: 0, x: 0, z: 0, duration: 0.30, ease: 'power2.out' });
    gsap.to(this.root.position, {
      y: 0.22, duration: 0.18, ease: 'power2.out',
      yoyo: true, repeat: 1,
      onComplete: () => this._shootingSequence(),
    });
    this._setBrows(-0.38, 0.38);
  }

  // ── 7-phase shooting sequence (one-handed, handgun style) ────────────────
  _shootingSequence() {
    const tl = gsap.timeline();
    const PI = Math.PI;

    // Reset left arm first (may be raised from processing/drag state)
    tl
      .to(this.lArmPivot.rotation, { z: -0.40, x: 0, duration: 0.30, ease: 'power2.out' })
      .to(this.lElbow.rotation,    { z: -0.08,        duration: 0.30, ease: 'power2.out' }, '<')

    // ── Phase 1 · Ready Pose (0.35 s) — arm sweeps up to aim height ────────
      .to(this.rArmPivot.rotation, { z: -PI * 0.42, x: 0, duration: 0.35, ease: 'power2.out' }, '<')
      .to(this.rElbow.rotation,    { z:  0.18,             duration: 0.35, ease: 'power2.out' }, '<')
      .to(this.root.rotation,      { x: -0.04,             duration: 0.35, ease: 'power2.out' }, '<')

    // ── Phase 2 · Aiming / Settle (0.28 s) ────────────────────────────────
      .to(this.rArmPivot.rotation, { z: -PI * 0.44, x: 0, duration: 0.28, ease: 'sine.inOut' })
      .to(this.rElbow.rotation,    { z:  0.14,             duration: 0.28, ease: 'sine.inOut' }, '<')
      .to(this.root.rotation,      { x: -0.07,             duration: 0.28, ease: 'sine.inOut' }, '<')
      .to(this.root.position,      { y:  0.04,             duration: 0.28, ease: 'sine.inOut' }, '<')

    // ── Phase 3 · Pre-Fire Tension (0.24 s) ───────────────────────────────
      .to(this.root.rotation,      { x: -0.11,             duration: 0.24, ease: 'power1.inOut' })
      .to(this.root.scale,         { z:  0.96,             duration: 0.24, ease: 'power1.inOut' }, '<')
      .to(this.rElbow.rotation,    { z:  0.10,             duration: 0.24, ease: 'power1.inOut' }, '<')
      .to(this.rArmPivot.rotation, { z: -PI * 0.45, x: 0, duration: 0.24, ease: 'power1.inOut' }, '<')

    // ── Phase 4 · Trigger Pull (0.07 s) ───────────────────────────────────
      .to(this.rElbow.rotation,    { z:  0.06, duration: 0.07, ease: 'power4.in' })
      .to(this.root.scale,         { x:  0.97, duration: 0.07, ease: 'power4.in' }, '<')
      .to(this.root.rotation,      { x: -0.15, duration: 0.07, ease: 'power4.in' }, '<')

    // ── Phase 5 · Ignition (0.05 s) ───────────────────────────────────────
      .call(() => { this.root.updateWorldMatrix(true, true); this._fireFry(); })
      .to(this.rArmPivot.rotation, { z: -PI * 0.40, x: 0, duration: 0.05, ease: 'power4.out' })
      .to(this.root.rotation,      { x: -0.22, z: 0.05,   duration: 0.05, ease: 'power4.out' }, '<')
      .to(this.root.scale,         { y:  0.90,             duration: 0.05, ease: 'power4.out' }, '<')

    // ── Phase 6 · Peak Recoil (0.12 s) ────────────────────────────────────
      .to(this.root.rotation,      { x: -0.30, z: 0.09,   duration: 0.12, ease: 'power2.out' })
      .to(this.root.scale,         { y:  0.84, x: 1.05,   duration: 0.12, ease: 'power2.out' }, '<')
      .to(this.root.position,      { y: -0.08,             duration: 0.12, ease: 'power2.out' }, '<')
      .to(this.rArmPivot.rotation, { z: -PI * 0.36, x: 0, duration: 0.12, ease: 'power2.out' }, '<')
      .to(this.rElbow.rotation,    { z:  0.48,             duration: 0.12, ease: 'power2.out' }, '<')

    // ── Phase 7a · Recovery (0.22 s) ──────────────────────────────────────
      .to(this.root.rotation,      { x: -0.08, z: 0.02,   duration: 0.22, ease: 'power2.out' })
      .to(this.root.scale,         { x: 1, y: 1, z: 1,    duration: 0.22, ease: 'power2.out' }, '<')
      .to(this.root.position,      { y:  0.02,             duration: 0.22, ease: 'power2.out' }, '<')
      .to(this.rArmPivot.rotation, { z: -PI * 0.43, x: 0, duration: 0.22, ease: 'power2.out' }, '<')
      .to(this.rElbow.rotation,    { z:  0.15,             duration: 0.22, ease: 'power2.out' }, '<')

    // ── Phase 7b · Correction Wobble (0.20 s) ─────────────────────────────
      .to(this.root.rotation,      { x: -0.04, z: 0,      duration: 0.20, ease: 'sine.inOut' })
      .to(this.root.position,      { y:  0,                duration: 0.20, ease: 'sine.inOut' }, '<')
      .to(this.rArmPivot.rotation, { z: -PI * 0.44, x: 0, duration: 0.20, ease: 'sine.inOut' }, '<')
      .to(this.rElbow.rotation,    { z:  0.12,             duration: 0.20, ease: 'sine.inOut' }, '<')

    // ── Phase 7c · Final Settle (0.18 s) ──────────────────────────────────
      .to(this.root.rotation,      { x: 0, z: 0,          duration: 0.18, ease: 'power1.in' })
      .to(this.root.position,      { y: 0,                 duration: 0.18, ease: 'power1.in' }, '<')
      .to(this.root.scale,         { x: 1, y: 1, z: 1,    duration: 0.18, ease: 'power1.in' }, '<');
  }

  _fireFry() {
    // Barrel tip in gun-local space → world (handles any gun rotation)
    const tipLocal = new THREE.Vector3(0, 0, 1.15);
    this._spudGun.localToWorld(tipLocal);

    // ── Video texture on front face ──
    const video = document.createElement('video');
    video.src         = uploadedFileId ? `/file/${uploadedFileId}` : '';
    video.crossOrigin = 'anonymous';
    video.muted       = true;
    video.loop        = true;
    video.playsInline = true;
    video.play().catch(() => {});
    const vTex = new THREE.VideoTexture(video);
    vTex.minFilter = THREE.LinearFilter;

    // ── Build holder group ──
    const g = new THREE.Group();

    // Box: video on +Z (front), gbn on -Z (back)
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.90, 0.90, 0.50),
      [
        new THREE.MeshBasicMaterial({ color: 0xcc1111 }),       // +X
        new THREE.MeshBasicMaterial({ color: 0xcc1111 }),       // -X
        new THREE.MeshBasicMaterial({ color: 0x992222 }),       // +Y top
        new THREE.MeshBasicMaterial({ color: 0x881010 }),       // -Y bottom
        new THREE.MeshBasicMaterial({ map: vTex }),             // +Z front VIDEO
        new THREE.MeshBasicMaterial({ map: this._gbnTex }),     // -Z back gbn
      ]
    );
    g.add(box);

    // Fries as children initially — will detach one by one
    // 27 fries packed in a 3-wide × 3-deep × 3-row grid above the holder
    const fryPositions = [];
    const cols = 3, deps = 3, rows = 3;
    const spacX = 0.22, spacZ = 0.12, baseY = 0.58, stepY = 0.20;
    for (let row = 0; row < rows; row++) {
      for (let c = 0; c < cols; c++) {
        for (let d = 0; d < deps; d++) {
          const fx = (c - 1) * spacX + (Math.random() - 0.5) * 0.04;
          const fy = baseY + row * stepY + (Math.random() - 0.5) * 0.04;
          const fz = (d - 1) * spacZ + (Math.random() - 0.5) * 0.03;
          const rz = (Math.random() - 0.5) * 0.18;
          const rx = (Math.random() - 0.5) * 0.12;
          fryPositions.push([fx, fy, fz, rz, rx]);
        }
      }
    }
    const fryMeshes = fryPositions.map(([fx, fy, fz, rz, rx]) => {
      const fry = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.042, 0.32, 2, 5),
        this._fryMat
      );
      fry.position.set(fx, fy, fz);
      fry.rotation.z = rz;
      fry.rotation.x = rx;
      g.add(fry);
      return fry;
    });

    // Register each fry as a steam emitter
    fryMeshes.forEach(fry => addSteamEmitter(fry, 10.0));

    // ── Launch holder ──
    g.position.set(tipLocal.x, tipLocal.y, 0.25);
    scene.add(g);

    physicsLaunch(g, {
      x: tipLocal.x, y: tipLocal.y,
      vx: (Math.random() - 0.3) * 2.2,
      vy: 4.5 + Math.random() * 1.5,
      angVx: (Math.random() - 0.5) * 3.5,
      angVy: (Math.random() - 0.5) * 2.5,
      angVz: (Math.random() - 0.5) * 2.8,
      r: 0.52,
    });

    // ── Fries pop off one by one ──
    fryMeshes.forEach((fry, i) => {
      setTimeout(() => {
        if (!g.parent) return; // holder already expired

        // Capture world transform before detaching
        const wPos  = new THREE.Vector3();
        const wQuat = new THREE.Quaternion();
        fry.getWorldPosition(wPos);
        fry.getWorldQuaternion(wQuat);

        g.remove(fry);
        fry.position.set(wPos.x, wPos.y, 0.15);
        fry.quaternion.copy(wQuat);
        scene.add(fry);

        physicsLaunch(fry, {
          x: wPos.x, y: wPos.y,
          vx: (Math.random() - 0.5) * 4.5,
          vy: 1.5 + Math.random() * 4.0,
          angVx: (Math.random() - 0.5) * 11,
          angVy: (Math.random() - 0.5) * 9,
          angVz: (Math.random() - 0.5) * 9,
        });
      }, 300 + i * 120);
    });

  }

  // ── Tears ────────────────────────────────────────────────────────────────
  _startTears() {
    [-0.32, 0.32].forEach((eyeX, ei) => {
      const grp = ei === 0 ? this.leftEye.group : this.rightEye.group;
      for (let i = 0; i < 2; i++) {
        this._spawnTear(eyeX, grp.position.y, grp.position.z, ei * 0.4 + i * 0.25);
      }
    });
  }

  _spawnTear(eyeX, eyeY, eyeZ, delay) {
    const geo  = new THREE.SphereGeometry(0.048, 5, 5);
    const mat  = new THREE.MeshBasicMaterial({ color: 0x44aaff });
    const tear = new THREE.Mesh(geo, mat);
    tear.position.set(eyeX, eyeY - 0.1, eyeZ + 0.1);
    this.root.add(tear);
    this.tears.push({ mesh: tear, geo, mat });

    const loop = () => {
      if (this.state !== 'error') return;
      tear.position.set(eyeX + (Math.random() - 0.5) * 0.06, 0.28, 0.84);
      gsap.to(tear.position, {
        y: -1.6, duration: 0.55 + Math.random() * 0.35, delay,
        ease: 'power1.in', onComplete: loop,
      });
    };
    loop();
  }

  _clearTears() {
    this.tears.forEach(({ mesh, geo, mat }) => {
      gsap.killTweensOf(mesh.position);
      this.root.remove(mesh);
      geo.dispose(); mat.dispose();
    });
    this.tears = [];
  }

  startLipSync() {
    this._lipSyncActive   = true;
    this._smileWasVisible = this.smileMesh.visible;
    this.smileMesh.visible = false;
  }

  stopLipSync() {
    this._lipSyncActive = false;
    this._flapT  = 0;
    this._closeT = 0;
    if (this._activeMouth) { this._activeMouth.visible = false; this._activeMouth.scale.y = 0; }
    this._activeMouth = null;
    this.smileMesh.visible = this._smileWasVisible;
  }

  _detectVowel(word) {
    const counts = { A: 0, E: 0, I: 0, O: 0, U: 0 };
    for (const c of word.toLowerCase()) {
      if (c === 'a') counts.A++;
      else if (c === 'e') counts.E++;
      else if (c === 'i') counts.I++;
      else if (c === 'o') counts.O++;
      else if (c === 'u') counts.U++;
    }
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return best[1] > 0 ? best[0] : 'A';
  }

  // Called per word from onboundary — word text drives shape, chars drives duration
  triggerWordFlap(chars, word) {
    const vowel = this._detectVowel(word || '');
    if (this._activeMouth) { this._activeMouth.visible = false; this._activeMouth.scale.y = 0; }
    this._activeMouth = this._vowelMouths[vowel];
    this._flapT  = 0.07 + Math.min(chars * 0.028, 0.28);
    this._closeT = 0.10;
  }

  // ── Per-frame update ─────────────────────────────────────────────────────
  update(dt) {
    this.time += dt;
    switch (this.state) {
      case 'idle': {
        this.root.position.y = Math.sin(this.time * 1.4) * 0.13;
        // Body deadzone: only engages after mouse crosses the 45° eye threshold
        const DZ = 0.45;
        const bdX = Math.abs(mousePos.x) > DZ ? Math.sign(mousePos.x) * (Math.abs(mousePos.x) - DZ) / (1 - DZ) : 0;
        const bdY = Math.abs(mousePos.y) > DZ ? Math.sign(mousePos.y) * (Math.abs(mousePos.y) - DZ) / (1 - DZ) : 0;
        const tRY = bdX * 0.5 + Math.sin(this.time * 0.6) * 0.03;
        const tRX = -bdY * 0.3;
        this.root.rotation.y += (tRY - this.root.rotation.y) * 0.1;
        this.root.rotation.x += (tRX - this.root.rotation.x) * 0.1;
        // Gentle hair sway — independent from body bob
        if (this._hairRoot) {
          this._hairRoot.rotation.z = Math.sin(this.time * 1.9) * 0.07;
          this._hairRoot.rotation.x = Math.sin(this.time * 2.3 + 1.1) * 0.05;
        }
        break;
      }
      case 'drag':
        this.root.position.y = Math.sin(this.time * 5) * 0.06;
        this.root.rotation.y = Math.sin(this.time * 3) * 0.09;
        break;
      case 'processing':
        if (!this._isDancing) {
          this.root.position.y = Math.sin(this.time * 4) * 0.025;
        }
        break;
      case 'error':
        this.root.rotation.z = Math.sin(this.time * 8) * 0.025;
        break;
    }

    // Eye tracking — pupils lead body, shine follows
    const eyeTX = THREE.MathUtils.clamp(mousePos.x * 0.08, -0.065, 0.065);
    const eyeTY = THREE.MathUtils.clamp(mousePos.y * 0.06, -0.050, 0.050);
    [this.leftEye, this.rightEye].forEach(e => {
      e.pupil.position.x += (0.03  + eyeTX - e.pupil.position.x) * 0.18;
      e.pupil.position.y += (0.02  + eyeTY - e.pupil.position.y) * 0.18;
      e.shine.position.x += (0.065 + eyeTX - e.shine.position.x) * 0.18;
      e.shine.position.y += (0.065 + eyeTY - e.shine.position.y) * 0.18;
    });

    // Vowel lip sync: snap to vowel shape per word, close after, fallback cycles vowels
    if (this._flapT > 0 && this._activeMouth) {
      this._flapT -= dt;
      this._activeMouth.scale.y = 1;
      this._activeMouth.visible = true;
    } else if (this._closeT > 0 && this._activeMouth) {
      this._closeT -= dt;
      const t = Math.max(0, this._closeT / 0.10);
      this._activeMouth.scale.y = t;
      this._activeMouth.visible = t > 0.02;
    } else if (this._lipSyncActive) {
      // Fallback: cycle vowel shapes with sine-wave amplitude
      this._lipSyncT += dt;
      const CYCLE = ['A', 'O', 'E', 'U', 'I'];
      const next = this._vowelMouths[CYCLE[Math.floor(this._lipSyncT * 3.5) % CYCLE.length]];
      if (next !== this._activeMouth) {
        if (this._activeMouth) { this._activeMouth.visible = false; this._activeMouth.scale.y = 0; }
        this._activeMouth = next;
      }
      const v = Math.sin(this._lipSyncT * 6.5 * Math.PI * 2) * 0.6
              + Math.sin(this._lipSyncT * 11  * Math.PI * 2) * 0.4;
      const openAmt = Math.min(1, Math.max(0, v) * 2.2);
      this._activeMouth.scale.y = openAmt;
      this._activeMouth.visible = openAmt > 0.02;
    } else if (this._activeMouth) {
      this._activeMouth.scale.y = 0;
      this._activeMouth.visible = false;
    }
  }

  dispose() {
    if (this._blinkTimer) clearTimeout(this._blinkTimer);
    this._killDance();
    this._removeClapperBoard();
    this._clearTears();
    if (this._fryMat) this._fryMat.dispose();
    if (this._gbnTex)  this._gbnTex.dispose();
    if (this._bazTex)  this._bazTex.dispose();
    scene.remove(this.root);
    this.root.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
      }
    });
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  Steam System
// ════════════════════════════════════════════════════════════════════════════
const _steamEmitters = [];   // { mesh, timer, life }
let _steamTex = null;        // shared 64×64 sprite texture, created on first use

function addSteamEmitter(mesh, duration = 9.0) {
  _steamEmitters.push({ mesh, timer: 0, life: duration });
}

function updateSteam(dt) {
  if (!_steamEmitters.length) return;
  if (!_steamTex) _steamTex = makeSteamTexture();

  const wp = new THREE.Vector3();
  for (let i = _steamEmitters.length - 1; i >= 0; i--) {
    const em = _steamEmitters[i];
    em.life  -= dt;
    if (em.life <= 0 || !em.mesh.parent) { _steamEmitters.splice(i, 1); continue; }
    em.timer -= dt;
    if (em.timer > 0) continue;
    em.timer = 0.09 + Math.random() * 0.09;

    em.mesh.getWorldPosition(wp);
    const ox = (Math.random() - 0.5) * 0.10;
    const oy = 0.18 + Math.random() * 0.12;
    const oz = (Math.random() - 0.5) * 0.10;

    // Sprite always faces camera — perfect for billboard steam
    const mat = new THREE.SpriteMaterial({
      map: _steamTex,
      transparent: true,
      opacity: 0.55 + Math.random() * 0.18,
      depthWrite: false,
    });
    const puff = new THREE.Sprite(mat);
    const s0 = 0.22 + Math.random() * 0.14;
    puff.scale.set(s0, s0, 1);
    puff.position.set(wp.x + ox, wp.y + oy, wp.z + oz);
    scene.add(puff);

    const dur = 0.70 + Math.random() * 0.40;
    gsap.to(puff.position, {
      y: puff.position.y + 0.32 + Math.random() * 0.24,
      x: puff.position.x + (Math.random() - 0.5) * 0.16,
      duration: dur,
      ease: 'power1.out',
    });
    gsap.to(puff.scale, {
      x: s0 * 3.2, y: s0 * 3.2,
      duration: dur,
      ease: 'power1.out',
    });
    gsap.to(mat, {
      opacity: 0,
      duration: dur * 0.80,
      delay: dur * 0.22,
      ease: 'power1.in',
      onComplete: () => { scene.remove(puff); mat.dispose(); },
    });
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  Physics
// ════════════════════════════════════════════════════════════════════════════
const PHYSICS = {
  bodies:      [],
  GRAVITY:     -13,
  RESTITUTION: 0.52,
  FRICTION:    0.80,
  RADIUS:      0.22,
  FLOOR:       -2.15,
  WALL_L:      -4.5,
  WALL_R:       4.5,
  LIFETIME:    22,
  BLINK_START: 16,
  // populated by skins that need environment collision
  platforms:   [], // { x0, x1, y, rest } — horizontal surfaces
  vwalls:      [], // { x, y0, y1, rest } — vertical walls (right wall if x>0, left if x<0)
};

function physicsLaunch(mesh, { x, y, vx, vy, angVx = 0, angVy = 0, angVz = 0, r = PHYSICS.RADIUS }) {
  PHYSICS.bodies.push({ mesh, x, y, vx, vy, angVx, angVy, angVz, r, age: 0, dead: false });
}

function resolveCollision(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  const minD = a.r + b.r;
  if (d2 >= minD * minD || d2 === 0) return;
  const d  = Math.sqrt(d2);
  const nx = dx / d, ny = dy / d;
  const half = (minD - d) / 2;
  a.x -= nx * half; a.y -= ny * half;
  b.x += nx * half; b.y += ny * half;
  const dvx = b.vx - a.vx, dvy = b.vy - a.vy;
  const dot = dvx * nx + dvy * ny;
  if (dot >= 0) return;
  const imp = -(1 + PHYSICS.RESTITUTION) * dot / 2;
  a.vx -= imp * nx; a.vy -= imp * ny;
  b.vx += imp * nx; b.vy += imp * ny;
  const spin = Math.abs(imp) * 1.5;
  a.angVz += (Math.random() - 0.5) * spin;
  b.angVz += (Math.random() - 0.5) * spin;
}

function stepPhysics(dt) {
  dt = Math.min(dt, 0.05);
  const { bodies, GRAVITY, RESTITUTION, FRICTION, FLOOR, WALL_L, WALL_R, LIFETIME, BLINK_START } = PHYSICS;

  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    if (b.dead) continue;
    b.age += dt;

    if (b.age >= LIFETIME) {
      scene.remove(b.mesh);
      bodies.splice(i, 1);
      continue;
    }

    if (b.age >= BLINK_START) {
      const remaining = LIFETIME - b.age;
      const rate = 1 - (remaining / (LIFETIME - BLINK_START));
      const freq = 0.4 + rate * 0.6;
      b.mesh.visible = Math.sin(b.age * freq * Math.PI * 2) > 0;
    } else {
      b.mesh.visible = true;
    }

    b.vy += GRAVITY * dt;
    b.x  += b.vx * dt;
    b.y  += b.vy * dt;

    if (b.y - b.r < FLOOR) {
      b.y   = FLOOR + b.r;
      b.vy *= -RESTITUTION;
      b.vx *= FRICTION;
      if (Math.abs(b.vy) < 0.25) b.vy = 0;
    }

    if (b.x + b.r > WALL_R) { b.x = WALL_R - b.r; b.vx = -Math.abs(b.vx) * RESTITUTION; }
    if (b.x - b.r < WALL_L) { b.x = WALL_L + b.r; b.vx =  Math.abs(b.vx) * RESTITUTION; }

    // Environment platforms (e.g. El Patator ring mat, apron, ropes)
    for (const p of PHYSICS.platforms) {
      if (b.x + b.r > p.x0 && b.x - b.r < p.x1 &&
          b.vy < 0 && b.y - b.r < p.y && b.y + b.r > p.y - 1.5) {
        b.y   = p.y + b.r;
        b.vy *= -(p.rest ?? RESTITUTION);
        b.vx *= FRICTION;
        if (Math.abs(b.vy) < 0.25 && (p.rest ?? RESTITUTION) < 0.60) b.vy = 0;
      }
    }

    // Environment vertical walls (e.g. El Patator ring apron edges)
    for (const w of PHYSICS.vwalls) {
      if (b.y + b.r > w.y0 && b.y - b.r < w.y1) {
        if (w.x > 0 && b.x + b.r > w.x && b.vx > 0) {
          b.x  = w.x - b.r;
          b.vx = -Math.abs(b.vx) * (w.rest ?? RESTITUTION);
        } else if (w.x < 0 && b.x - b.r < w.x && b.vx < 0) {
          b.x  = w.x + b.r;
          b.vx =  Math.abs(b.vx) * (w.rest ?? RESTITUTION);
        }
      }
    }

    b.mesh.rotation.x += b.angVx * dt;
    b.mesh.rotation.y += b.angVy * dt;
    b.mesh.rotation.z += b.angVz * dt;
    b.angVx *= 0.992; b.angVy *= 0.992; b.angVz *= 0.992;

    b.mesh.position.set(b.x, b.y, 0);
  }

  for (let i = 0; i < bodies.length - 1; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      resolveCollision(bodies[i], bodies[j]);
      bodies[i].mesh.position.set(bodies[i].x, bodies[i].y, 0);
      bodies[j].mesh.position.set(bodies[j].x, bodies[j].y, 0);
    }
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  NTSC noise canvas
// ════════════════════════════════════════════════════════════════════════════
function initNTSC() {
  const canvas = document.createElement('canvas');
  canvas.id = 'ntsc-noise';
  canvas.width  = 256;
  canvas.height = 256;
  document.body.appendChild(canvas);

  const ctx  = canvas.getContext('2d');
  const data = ctx.createImageData(256, 256);
  let frame  = 0;

  function tick() {
    requestAnimationFrame(tick);
    frame++;
    if (frame % 3 !== 0) return; // update every 3rd frame
    for (let i = 0; i < data.data.length; i += 4) {
      const v = Math.random() * 255 | 0;
      data.data[i] = v; data.data[i + 1] = v; data.data[i + 2] = v; data.data[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
  }
  tick();
}

// ════════════════════════════════════════════════════════════════════════════
//  PS2 Holographic Clock — Le Patator background
// ════════════════════════════════════════════════════════════════════════════
class PS2Clock {
  constructor() {
    this._group     = new THREE.Group();
    this._group.position.set(-3.2, 0.55, -3.5);
    this._t         = 0;
    this._prisms    = []; // { fillGroup }
    this._fireflies = []; // { pts, positions, angle, baseSpeed, … }
    this._build();
    scene.add(this._group);
  }

  _mat(color, opacity) {
    return new THREE.MeshBasicMaterial({
      color, transparent: true, opacity,
      blending: THREE.AdditiveBlending,
      fog: false,
      depthWrite: false, side: THREE.DoubleSide,
    });
  }

  // Canvas-based soft radial glow sprite texture
  _makeTex(r0, g0, b0, r1, g1, b1, stop) {
    const S = 64, C = S / 2;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const gr = ctx.createRadialGradient(C, C, 0, C, C, C);
    gr.addColorStop(0,    `rgba(${r0},${g0},${b0},1)`);
    gr.addColorStop(stop, `rgba(${r1},${g1},${b1},0.4)`);
    gr.addColorStop(1,    'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, S, S);
    return new THREE.CanvasTexture(cv);
  }

  _build() {
    const g = this._group;

    // ── Crystal obelisk ring ──────────────────────────────────────────────
    // Each prism: wide base inward, narrow tip outward — "longer on the inside"
    const R_ref  = 1.62; // reference circle
    const PH_in  = 1.10; // extension toward center (inner length)
    const PH_out = 0.20; // extension away from center (outer length)
    const PH_tot = PH_in + PH_out;
    const R_ctr  = R_ref + (PH_out - PH_in) / 2; // prism geometric center
    const R_inner_tip = R_ref - PH_in;            // innermost point
    const R_outer_tip = R_ref + PH_out;           // outermost point

    // Taper radii for 4-sided obelisk (wide inner base, narrow outer tip)
    const baseR = 0.085, tipR = 0.028;

    for (let i = 0; i < 12; i++) {
      const angle = Math.PI / 2 - i * (Math.PI * 2 / 12); // 12 o'clock top, CW
      const ca = Math.cos(angle), sa = Math.sin(angle);
      const rot = angle - Math.PI / 2; // aligns local +Y radially outward

      // Group anchored at prism geometric center (handles rotation cleanly)
      const pivot = new THREE.Group();
      pivot.position.set(ca * R_ctr, sa * R_ctr, 0);
      pivot.rotation.z = rot;

      // Glass body: 4-sided tapered prism, almost invisible (dark glass interior)
      // CylinderGeometry: top=outer tip (narrow), bottom=inner base (wide)
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(tipR, baseR, PH_tot, 4),
        this._mat(0x061226, 0.10)
      );
      pivot.add(body);

      // Edge shimmer — slightly larger, catches light on facet edges
      const edge = new THREE.Mesh(
        new THREE.CylinderGeometry(tipR * 1.35, baseR * 1.28, PH_tot * 1.01, 4),
        this._mat(0x1a3a88, 0.065)
      );
      pivot.add(edge);

      // Outer facet highlight (front face catch — thin flat box)
      const facet = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, PH_tot * 0.92, 0.008),
        this._mat(0x88ccff, 0.20)
      );
      facet.position.z = baseR * 0.85; // offset toward camera
      pivot.add(facet);

      // Thin glowing spine running through the crystal's core
      const spine = new THREE.Mesh(
        new THREE.BoxGeometry(0.006, PH_tot * 0.88, 0.006),
        this._mat(0x4488cc, 0.16)
      );
      pivot.add(spine);

      g.add(pivot);

      // Fill group — origin at inner tip, scales outward along +Y (radial direction)
      const fillGroup = new THREE.Group();
      fillGroup.position.set(ca * R_inner_tip, sa * R_inner_tip, 0);
      fillGroup.rotation.z = rot;
      fillGroup.scale.y    = 0;
      fillGroup.visible    = false;

      // Core fill: bright cyan light bar
      const fillCore = new THREE.Mesh(
        new THREE.BoxGeometry(baseR * 0.9, PH_tot, baseR * 0.9),
        this._mat(0x55aaff, 0.88)
      );
      fillCore.position.y = PH_tot / 2; // anchored at inner tip, grows outward
      fillGroup.add(fillCore);

      // Bloom around fill
      const fillBloom = new THREE.Mesh(
        new THREE.BoxGeometry(baseR * 2.6, PH_tot, baseR * 2.6),
        this._mat(0x1a55dd, 0.10)
      );
      fillBloom.position.y = PH_tot / 2;
      fillGroup.add(fillBloom);

      g.add(fillGroup);
      this._prisms.push({ fillGroup });
    }


    // ── Center glow — small tight cluster ────────────────────────────────
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 6), this._mat(0x001133, 0.18)));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), this._mat(0x2255cc, 0.42)));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), this._mat(0x99ddff, 0.94)));

    // ── Firefly sprite textures (3 distinct looks) ────────────────────────
    const texA = this._makeTex(255, 255, 255, 180, 215, 255, 0.10); // hot white, sharp
    const texB = this._makeTex(190, 235, 255, 100, 170, 255, 0.22); // blue-white, medium
    const texC = this._makeTex(160, 230, 200,  50, 140, 160, 0.32); // cool teal, diffuse
    const TEXS = [texA, texB, texC];

    const TRAIL = 12;
    // Static brightness gradient: index 0 = bright head, index 11 = invisible tail
    const TCOLORS = [
      [1.00, 0.96, 1.00], [0.60, 0.68, 1.00], [0.32, 0.40, 0.88],
      [0.16, 0.22, 0.65], [0.07, 0.10, 0.45], [0.03, 0.04, 0.28],
      [0.01, 0.02, 0.14], [0.00, 0.01, 0.06], [0.00, 0.00, 0.02],
      [0.00, 0.00, 0.00], [0.00, 0.00, 0.00], [0.00, 0.00, 0.00],
    ];

    // Point light colours matching each texture style
    const FF_LIGHT_COLORS = [0xeef8ff, 0xbbddff, 0x88eedd]; // texA white, texB blue, texC teal

    const ffCount = 9;
    for (let i = 0; i < ffCount; i++) {
      const positions = new Float32Array(TRAIL * 3);
      const colors    = new Float32Array(TRAIL * 3);

      // Bake static colour fade into geometry (positions shift, colours stay)
      for (let j = 0; j < TRAIL; j++) {
        colors[j*3]   = TCOLORS[j][0];
        colors[j*3+1] = TCOLORS[j][1];
        colors[j*3+2] = TCOLORS[j][2];
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color',    new THREE.BufferAttribute(colors,    3));

      const pts = new THREE.Points(geo, new THREE.PointsMaterial({
        size: 0.06 + (i < 3 ? 0.04 : 0.01),
        map:  TEXS[i % 3],
        vertexColors:  true,
        transparent:   true,
        fog:           false,
        opacity:       1.0,
        blending:      THREE.AdditiveBlending,
        depthWrite:    false,
        sizeAttenuation: true,
        alphaTest:     0.001,
      }));
      g.add(pts);

      // Point light — tracks the firefly head each frame
      const ffLight = new THREE.PointLight(FF_LIGHT_COLORS[i % 3], 0.55, 1.6);
      g.add(ffLight);

      // Seed all trail points at starting position
      const sa0 = (i / ffCount) * Math.PI * 2;
      const sr0 = 0.30 + Math.random() * 0.12;
      for (let j = 0; j < TRAIL; j++) {
        positions[j*3]   = Math.cos(sa0) * sr0;
        positions[j*3+1] = Math.sin(sa0) * sr0;
        positions[j*3+2] = 0;
      }

      this._fireflies.push({
        pts, light: ffLight, positions,
        angle:     sa0,
        baseSpeed: 1.3 + Math.random() * 3.2,
        burstAmp:  0.6 + Math.random() * 1.5,
        burstFreq: 1.3 + Math.random() * 3.4,
        jitterR:   0.020 + Math.random() * 0.040,
        jitterF:   2.0   + Math.random() * 5.0,
        orbitR:    0.28  + Math.random() * 0.14,
        phase:     Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt) {
    const luchador = document.body.dataset.skin === 'luchador';
    this._group.visible = !luchador;
    if (luchador) return;
    this._t += dt;

    const now     = new Date();
    const hour    = now.getHours() % 12; // 0 = 12 o'clock position
    const fillAmt = Math.max(0.016, now.getMinutes() / 60); // always show a sliver at :00

    // Prism fills — only active hour lights up, percentage = minutes/60
    for (let i = 0; i < 12; i++) {
      const { fillGroup } = this._prisms[i];
      if (i === hour) {
        fillGroup.visible = true;
        fillGroup.scale.y = fillAmt;
      } else {
        fillGroup.visible = false;
      }
    }

    // Fireflies — frantic orbit with trail
    for (const ff of this._fireflies) {
      const burst = 1 + ff.burstAmp * Math.sin(this._t * ff.burstFreq + ff.phase);
      ff.angle += ff.baseSpeed * burst * dt;
      const r = ff.orbitR + Math.sin(this._t * ff.jitterF + ff.phase) * ff.jitterR;
      const nx = Math.cos(ff.angle) * r;
      const ny = Math.sin(ff.angle) * r;
      const nz = Math.sin(this._t * ff.jitterF * 0.55 + ff.phase) * 0.05;

      // Shift trail back: index 0 = newest (brightest), index N-1 = oldest (invisible)
      for (let j = 11; j > 0; j--) {
        ff.positions[j*3]   = ff.positions[(j-1)*3];
        ff.positions[j*3+1] = ff.positions[(j-1)*3+1];
        ff.positions[j*3+2] = ff.positions[(j-1)*3+2];
      }
      ff.positions[0] = nx;
      ff.positions[1] = ny;
      ff.positions[2] = nz;
      ff.pts.geometry.attributes.position.needsUpdate = true;
      ff.light.position.set(nx, ny, nz);
    }

    // Responsive position — portrait mobile: above potato; landscape/desktop: upper-left
    const portrait  = camera && camera.aspect < 0.85;
    const floatY    = Math.sin(this._t * 0.37) * 0.05;
    const baseScale = portrait ? 0.64 : 1.18;
    const pulse     = baseScale * (0.978 + Math.sin(this._t * 0.88) * 0.022);

    if (portrait) {
      this._group.position.set(0, 2.7 + floatY, -3.5);
    } else {
      this._group.position.set(-3.2, 0.55 + floatY, -3.5);
    }

    this._group.rotation.y = Math.sin(this._t * 0.11) * 0.038;
    this._group.rotation.x = Math.sin(this._t * 0.16) * 0.016;
    this._group.scale.setScalar(pulse);
  }

  dispose() { scene.remove(this._group); }
}

// ════════════════════════════════════════════════════════════════════════════
//  Loader animation
// ════════════════════════════════════════════════════════════════════════════
function initLoader() {
  const loader = document.getElementById('loader');
  if (!loader) return;

  // Spawn falling fries
  for (let i = 0; i < 22; i++) {
    const fry = document.createElement('div');
    fry.className = 'loader-fry';
    fry.style.setProperty('--x',     `${Math.random() * 100}vw`);
    fry.style.setProperty('--rot',   `${(Math.random() - 0.5) * 70}deg`);
    fry.style.setProperty('--dur',   `${0.75 + Math.random() * 0.85}s`);
    fry.style.setProperty('--delay', `${-Math.random() * 2}s`);
    fry.style.setProperty('--h',     `${28 + Math.random() * 22}px`);
    loader.appendChild(fry);
  }

  // El Patator loader: 2 gloves + 1 mask fall and land
  if (document.body.dataset.skin === 'luchador') {
    [
      { cls: 'loader-glove', text: '🥊', x: '18vw', rot: '-42deg', delay: '0.05s', dur: '1.10s', fsize: '44px' },
      { cls: 'loader-glove', text: '🥊', x: '72vw', rot:  '38deg', delay: '0.45s', dur: '1.05s', fsize: '40px' },
      { cls: 'loader-mask',  text: null,  x: '46vw', rot:  '-8deg', delay: '0.85s', dur: '1.20s' },
    ].forEach(cfg => {
      const el = document.createElement('div');
      el.className = cfg.cls;
      if (cfg.text) el.textContent = cfg.text;
      el.style.setProperty('--x',     cfg.x);
      el.style.setProperty('--rot',   cfg.rot);
      el.style.setProperty('--delay', cfg.delay);
      el.style.setProperty('--dur',   cfg.dur);
      if (cfg.fsize) el.style.setProperty('--fsize', cfg.fsize);
      loader.appendChild(el);
    });
  }

  // Fireflies — small glowing orbs drifting through the loader
  for (let i = 0; i < 20; i++) {
    const ff = document.createElement('div');
    ff.className = 'loader-firefly';
    ff.style.setProperty('--dur',   `${3 + Math.random() * 4}s`);
    ff.style.setProperty('--delay', `${-Math.random() * 6}s`);
    ff.style.setProperty('--dx',    `${(Math.random() - 0.5) * 100}px`);
    ff.style.setProperty('--dy',    `${(Math.random() - 0.5) * 100}px`);
    ff.style.setProperty('--dx2',   `${(Math.random() - 0.5) * 80}px`);
    ff.style.setProperty('--dy2',   `${(Math.random() - 0.5) * 80}px`);
    ff.style.setProperty('--op',    `${0.35 + Math.random() * 0.55}`);
    const size = 3 + Math.random() * 6;
    ff.style.width  = `${size}px`;
    ff.style.height = `${size}px`;
    ff.style.left   = `${10 + Math.random() * 80}vw`;
    ff.style.top    = `${10 + Math.random() * 80}vh`;
    loader.appendChild(ff);
  }

  setTimeout(() => {
    loader.classList.add('fade-out');
    setTimeout(() => loader.remove(), 600);
  }, 2400);
}

// ════════════════════════════════════════════════════════════════════════════
//  Three.js scene
// ════════════════════════════════════════════════════════════════════════════
function initThree() {
  const canvas = document.getElementById('avatar-canvas');

  scene  = new THREE.Scene();
  clock  = new THREE.Clock();

  const W = canvas.clientWidth;
  const H = canvas.clientHeight;

  camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 100);
  const initialZ = (W / H < 1) ? Math.min(5.2 / Math.sqrt(W / H), 12) : 5.2;
  camera.position.set(0, 0.1, initialZ);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  (function() {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    function applyScheme() {
      if (document.body.dataset.skin === 'luchador') {
        renderer.setClearColor(mq.matches ? 0x0d1e38 : 0x000000, mq.matches ? 1 : 0);
      } else {
        renderer.setClearColor(0x000000, 0);
      }
    }
    mq.addEventListener('change', applyScheme);
    applyScheme();
  })();

  // PS2-style lighting: warm key + cool ambient + blue rim
  ambientRef = new THREE.AmbientLight(0x223355, 0.55);
  scene.add(ambientRef);

  const sun = new THREE.DirectionalLight(0xfff8f0, 1.3);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x2244aa, 0.5);
  rim.position.set(-4, -2, -2);
  scene.add(rim);

  // Cinematic accent lights — off by default, animated during shoot/cry
  cLightShoot = new THREE.PointLight(0xff8822, 0, 14);
  cLightShoot.position.set(2.8, 3.5, 4.0);
  scene.add(cLightShoot);

  cLightCry = new THREE.SpotLight(0x1133cc, 0, 16, Math.PI / 5.5, 0.35, 1.2);
  cLightCry.position.set(-3.8, 2.2, 1.8);
  cLightCry.target.position.set(0, -0.5, 0);
  scene.add(cLightCry);
  scene.add(cLightCry.target);

  potato   = new PotatoCharacter();
  ps2Clock = new PS2Clock();
  glassCubes = new GlassCubes();
  dustParticles = new DustParticles();

  const headerEl = document.querySelector('header');
  const onResize = () => {
    const W2 = canvas.clientWidth;
    const H2 = canvas.clientHeight;
    const aspect = W2 / H2;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(W2, H2, false);
    if (potato && potato.state === 'idle') {
      potato.root.scale.setScalar(aspect < 1 ? 0.8 : 1);
    }
    if (headerEl) {
      document.documentElement.style.setProperty('--header-h', `${headerEl.offsetHeight}px`);
    }
  };
  window.addEventListener('resize', onResize);
  onResize();

  window.addEventListener('mousemove', e => {
    mousePos.x = (e.clientX / window.innerWidth)  * 2 - 1;
    mousePos.y = -(e.clientY / window.innerHeight) * 2 + 1;
  });

  if (window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', e => {
      if (e.gamma !== null && e.beta !== null) {
        mousePos.x = THREE.MathUtils.clamp(e.gamma / 35, -1, 1);
        mousePos.y = THREE.MathUtils.clamp((70 - e.beta) / 35, -1, 1);
      }
    }, true);
  }

  (function loop() {
    requestAnimationFrame(loop);
    const dt = clock.getDelta();

    potato.update(dt);
    if (ps2Clock) ps2Clock.update(dt);
    if (glassCubes) glassCubes.update(dt);
    if (dustParticles) dustParticles.update(dt);
    stepPhysics(dt);
    updateSteam(dt);
    renderer.render(scene, camera);
  })();
}

// ════════════════════════════════════════════════════════════════════════════
//  Speech bubble
// ════════════════════════════════════════════════════════════════════════════
const bubbleWrap  = document.getElementById('bubble-wrap');
const bubble      = document.getElementById('bubble');
const bubbleDark  = document.getElementById('bubble-dark');
const bubbleGreen = document.getElementById('bubble-green');
const bubblePct   = document.getElementById('bubble-pct');

function showBubble(mode, text, pct = 0) {
  bubbleDark.textContent  = text;
  bubbleGreen.textContent = text;
  bubble.className = 'bubble' + (mode === 'done' ? ' done' : mode === 'error' ? ' error-bubble' : '');
  setProgress(pct);
  bubbleWrap.classList.add('visible');
}

function hideBubble() {
  bubbleWrap.classList.remove('visible');
}

function setProgress(pct) {
  bubbleGreen.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
  bubblePct.textContent = `${pct}%`;
}

// ════════════════════════════════════════════════════════════════════════════
//  Status strip
// ════════════════════════════════════════════════════════════════════════════
const statusStrip = document.getElementById('status-strip');
const statusText  = document.getElementById('status-text');

function setStatus(msg) {
  statusText.textContent = msg;
  statusStrip.classList.toggle('hidden', !msg);
}

// ════════════════════════════════════════════════════════════════════════════
//  Speech synthesis
// ════════════════════════════════════════════════════════════════════════════
let _voices = [];
function _loadVoices() { _voices = window.speechSynthesis.getVoices(); }
_loadVoices();
window.speechSynthesis.addEventListener('voiceschanged', _loadVoices);

function speak(text) {
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate  = 0.85;
    u.pitch = 1.3;
    const v = _voices.find(v => {
      const n = v.name.toLowerCase();
      return n.includes('alex') || n.includes('daniel') || n.includes('david') || n.includes('male');
    });
    if (v) u.voice = v;
    let _gotBoundary = false;
    u.onboundary = (e) => {
      if (e.name !== 'word') return;
      _gotBoundary = true;
      try {
        const word = text.substr(e.charIndex, e.charLength || 1);
        if (potato) potato.triggerWordFlap(e.charLength || 4, word);
      } catch (_) {}
    };
    u.onstart = () => {
      try {
        if (potato) potato.startLipSync(); // fallback if no onboundary
      } catch (_) {}
    };
    u.onend   = () => { try { if (potato) potato.stopLipSync(); } catch(_) {} };
    u.onerror = () => { try { if (potato) potato.stopLipSync(); } catch(_) {} };
    window.speechSynthesis.speak(u);
  } catch (_) {}
}

// ════════════════════════════════════════════════════════════════════════════
//  Drag-and-drop
// ════════════════════════════════════════════════════════════════════════════
const dropZone  = document.getElementById('drop-zone');
const dropHint  = document.getElementById('drop-hint');
const fileInput = document.getElementById('file-input');
const chooseBtn = document.getElementById('choose-btn');

let selectedRes = 480;

const LABELS = {
  80:      '80p · PEEL',
  120:     '120p · SPUD',
  240:     '240p · MASH',
  360:     '360p · BAKED',
  480:     '480p · CRISPY',
  size30:  '< 30MB · POCKET',
  size50:  '< 50MB · SNACK',
  size100: '< 100MB · MEAL',
  size700: '< 700MB · FEAST',
};

const qualitySelect    = document.getElementById('quality-select');
const qualityLabelText = document.getElementById('quality-label-text');
const qualityOpts      = document.querySelectorAll('.quality-opt');
const qualityBackdrop  = document.getElementById('quality-backdrop');

function _setQualityMenuOpen(open) {
  qualitySelect.classList.toggle('open', open);
  if (qualityBackdrop) {
    qualityBackdrop.style.display = (open && window.innerWidth <= 767) ? 'block' : 'none';
  }
}

document.getElementById('quality-label').addEventListener('click', e => {
  e.stopPropagation();
  _setQualityMenuOpen(!qualitySelect.classList.contains('open'));
});

qualityOpts.forEach(opt => {
  opt.addEventListener('click', () => {
    qualityOpts.forEach(o => o.classList.remove('active'));
    opt.classList.add('active');
    selectedRes = opt.dataset.res.startsWith('size') ? opt.dataset.res : parseInt(opt.dataset.res, 10);
    qualityLabelText.textContent = LABELS[selectedRes];
    _setQualityMenuOpen(false);
  });
});

if (qualityBackdrop) {
  qualityBackdrop.addEventListener('click', () => _setQualityMenuOpen(false));
}

document.addEventListener('click', () => _setQualityMenuOpen(false));

let dragCounter  = 0;
let isProcessing = false;

dropZone.addEventListener('dragenter', e => {
  e.preventDefault();
  if (isProcessing) return;
  dragCounter++;
  dropZone.classList.add('drag-over');
  potato.setState('drag');
});

dropZone.addEventListener('dragleave', () => {
  if (isProcessing) return;
  dragCounter--;
  if (dragCounter <= 0) {
    dragCounter = 0;
    dropZone.classList.remove('drag-over');
    potato.setState('idle');
  }
});

dropZone.addEventListener('dragover', e => e.preventDefault());

dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dragCounter = 0;
  dropZone.classList.remove('drag-over');
  if (isProcessing) return;
  const file = e.dataTransfer.files[0];
  if (file) processFile(file);
});

chooseBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) processFile(fileInput.files[0]);
  fileInput.value = '';
});

// ════════════════════════════════════════════════════════════════════════════
//  File upload + SSE conversion
// ════════════════════════════════════════════════════════════════════════════
async function processFile(file) {
  if (isProcessing) return;
  isProcessing   = true;
  uploadedFileId = null;

  dropHint.classList.add('hidden');
  potato.setState('processing');
  showBubble('processing', 'Processing...', 0);
  speak('Processing. This may take a while');

  const SIZE_LABELS = { size30: '< 30MB', size50: '< 50MB', size100: '< 100MB', size700: '< 700MB' };
  setStatus(`Uploading "${file.name}" → ${SIZE_LABELS[selectedRes] ?? `${selectedRes}p`}…`);

  const formData = new FormData();
  formData.append('video', file);
  formData.append('resolution', selectedRes);

  let response;
  try {
    response = await fetch('/convert', { method: 'POST', body: formData });
  } catch (err) {
    onConvertError(`Network error: ${err.message}`);
    return;
  }

  if (!response.ok) {
    let msg = 'Upload failed.';
    try { msg = (await response.json()).error || msg; } catch (_) {}
    onConvertError(msg);
    return;
  }

  if (!response.body) {
    onConvertError('Browser does not support streaming.');
    return;
  }

  const reader  = response.body.getReader();
  const decoder = new TextDecoder();
  let   buffer  = '';

  setStatus('Converting…');

  while (true) {
    let chunk;
    try { chunk = await reader.read(); } catch {
      onConvertError('Connection lost during conversion.');
      return;
    }
    if (chunk.done) break;

    buffer += decoder.decode(chunk.value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();

    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      let event;
      try { event = JSON.parse(line.slice(5).trim()); } catch { continue; }
      handleSSEEvent(event);
    }
  }
}

function handleSSEEvent(ev) {
  switch (ev.type) {
    case 'progress':
      setProgress(ev.progress);
      setStatus(`Converting… ${ev.progress}%`);
      break;
    case 'done':
      uploadedFileId = ev.fileId;
      onConvertDone();
      break;
    case 'error':
      onConvertError(ev.message || 'Conversion failed.');
      break;
  }
}

async function onConvertDone() {
  isProcessing = false;
  setProgress(100);
  showBubble('done', 'Patatorisé!', 100);
  setStatus('Done! Downloading…');
  speak('Done! Ton vidéo a été patatorisé!');
  potato.setState('success');

  try {
    const resp = await fetch(`/file/${uploadedFileId}`);
    const blob = await resp.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    const resLabel = typeof selectedRes === 'string' && selectedRes.startsWith('size')
      ? `${selectedRes.replace('size', '')}mb`
      : `${selectedRes}p`;
    a.href     = url;
    a.download = `patatorisé_${resLabel}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 120_000);
  } catch (e) {
    setStatus('Conversion done — download failed. Check console.');
    console.error(e);
  }

  setTimeout(resetUI, 14_000);
}

function onConvertError(msg) {
  isProcessing = false;
  showBubble('error', 'Oh non...', 0);
  bubblePct.textContent = '';
  setStatus(`Error: ${msg}`);
  speak('Something went wrong. Oh no. Pas de chance.');
  potato.setState('error');
  setTimeout(resetUI, 8_000);
}

function resetUI() {
  hideBubble();
  setStatus('');
  dropHint.classList.remove('hidden');
  potato.setState('idle');
  isProcessing   = false;
  uploadedFileId = null;
}

// ════════════════════════════════════════════════════════════════════════════
//  Bootstrap
// ════════════════════════════════════════════════════════════════════════════
window.addEventListener('DOMContentLoaded', () => {
  const startLucha = Math.random() < 0.5;
  if (startLucha) {
    document.body.dataset.skin = 'luchador';
    const lt = document.querySelector('.loader-title');
    if (lt) lt.textContent = 'EL PATATOR';
  }
  initLoader();
  initThree();
  initNTSC();
  hideBubble();
  setStatus('');
  if (startLucha && window.ElPatatorSkin) {
    window.ElPatatorSkin.activate();
  }
});
