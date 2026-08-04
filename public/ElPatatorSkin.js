/* ═══════════════════════════════════════════════════════════════════════════
   El Patator — Luchador Variant Skin
   ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ── Palettes ──────────────────────────────────────────────────────────────
  const PALETTES = [
    { base: 0xcc1122, accent: 0xffcc00, trim: 0xffffff },
    { base: 0x1122cc, accent: 0xffbb00, trim: 0xff4400 },
    { base: 0x116622, accent: 0xff0000, trim: 0xffffff },
    { base: 0x7700cc, accent: 0xffaa00, trim: 0x00ccff },
    { base: 0xff4400, accent: 0x111111, trim: 0xffffff },
    { base: 0x111111, accent: 0xff2200, trim: 0xffdd00 },
  ];
  const randomPal = () => PALETTES[Math.floor(Math.random() * PALETTES.length)];

  function hex3(h) { return '#' + h.toString(16).padStart(6, '0'); }

  function randomBodyColor() {
    const h = Math.random() * 360;
    const s = 48 + Math.random() * 34;   // 48–82 %
    const l = 38 + Math.random() * 22;   // 38–60 %
    const css      = `hsl(${h|0},${s|0}%,${l|0}%)`;
    const lightCss = `hsl(${h|0},${s|0}%,${Math.min(80, (l+18))|0}%)`;
    const darkCss  = `hsl(${h|0},${(s-8)|0}%,${Math.max(14, (l-20))|0}%)`;
    const deepCss  = `hsl(${h|0},${(s-12)|0}%,${Math.max(8,  (l-32))|0}%)`;
    const hex = new THREE.Color().setStyle(css).getHex();
    return { hex, css, lightCss, darkCss, deepCss };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MASK AS TEXTURE
  // SphereGeometry(1.05) UV layout: front (+Z) is at U≈0.25, V=0.5=equator.
  // Left eye world pos (-0.32, 0.38, z) → U≈0.185, V≈0.41
  // Right eye                           → U≈0.315, V≈0.41
  // ─────────────────────────────────────────────────────────────────────────
  function makeMaskedPotatoTex(pal, embellishment, body) {
    const S = 512;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');

    // ── base body gradient (random colour) ───────────────────────────────
    const bg = ctx.createRadialGradient(S*0.44, S*0.40, S*0.04, S*0.50, S*0.50, S*0.52);
    bg.addColorStop(0.00, body.lightCss);
    bg.addColorStop(0.38, body.css);
    bg.addColorStop(0.76, body.darkCss);
    bg.addColorStop(1.00, body.deepCss);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, S, S);

    // light sheen on base
    const sh = ctx.createRadialGradient(S*0.38, S*0.34, 0, S*0.38, S*0.34, S*0.22);
    sh.addColorStop(0, 'rgba(255,255,255,0.22)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, 0, S, S);

    // ── mask region ──────────────────────────────────────────────────────
    // Face centre in UV: (0.25, 0.44)
    const FCX = 0.25 * S;  // 128
    const FCY = 0.44 * S;  // 225
    const MW  = 0.136 * S; // half-width  ≈ 70
    const MH  = 0.185 * S; // half-height ≈ 95

    ctx.fillStyle = hex3(pal.base);
    ctx.beginPath();
    ctx.ellipse(FCX, FCY, MW, MH, 0, 0, Math.PI * 2);
    ctx.fill();

    // eye holes (restore potato colour)
    const LEX = 0.186 * S; // 95 — left eye
    const REX = 0.314 * S; // 161 — right eye
    const EY  = 0.410 * S; // 210
    const ERX = 0.036 * S; // x radius  ≈ 18
    const ERY = 0.043 * S; // y radius  ≈ 22

    ctx.fillStyle = body.css;
    [LEX, REX].forEach(ex => {
      ctx.beginPath();
      ctx.ellipse(ex, EY, ERX, ERY, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // eye rings
    ctx.strokeStyle = hex3(pal.accent);
    ctx.lineWidth = 0.018 * S;
    [LEX, REX].forEach(ex => {
      ctx.beginPath();
      ctx.ellipse(ex, EY, ERX + 0.012*S, ERY + 0.010*S, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    // central vertical stripe
    ctx.fillStyle = hex3(pal.accent);
    ctx.fillRect(FCX - 0.008*S, FCY - MH*0.90, 0.016*S, MH * 1.80);

    // forehead 6-point star
    ctx.fillStyle = hex3(pal.trim);
    ctx.save();
    ctx.translate(FCX, FCY - MH * 0.62);
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 0.030*S : 0.015*S;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a)*r, Math.sin(a)*r);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // chin band
    ctx.fillStyle = hex3(pal.accent);
    ctx.fillRect(FCX - MW*0.44, FCY + MH*0.66, MW * 0.88, 0.016*S);

    // cheek chevrons
    ctx.fillStyle = hex3(pal.trim);
    [[LEX - 0.010*S, EY + 0.018*S, -0.42], [REX + 0.010*S, EY + 0.018*S, 0.42]].forEach(([ex, ey, rot]) => {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(rot);
      ctx.fillRect(-0.032*S, -0.008*S, 0.064*S, 0.016*S);
      ctx.restore();
    });

    // random embellishment
    if (embellishment === 'flames') {
      ctx.fillStyle = hex3(pal.trim);
      [[-1, LEX - MW + 0.002*S], [1, REX + MW - 0.002*S]].forEach(([dir, bx]) => {
        ctx.beginPath();
        ctx.moveTo(bx, EY - 0.040*S);
        ctx.lineTo(bx + dir * 0.044*S, EY + 0.002*S);
        ctx.lineTo(bx, EY + 0.044*S);
        ctx.closePath(); ctx.fill();
      });
    } else {
      // diamond pips
      ctx.fillStyle = hex3(pal.trim);
      [[LEX - 0.030*S, EY - 0.065*S], [REX + 0.030*S, EY - 0.065*S]].forEach(([dx, dy]) => {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-0.015*S, -0.015*S, 0.030*S, 0.030*S);
        ctx.restore();
      });
    }

    // subtle edge vignette on mask
    const vg = ctx.createRadialGradient(FCX, FCY, MW*0.60, FCX, FCY, MW*1.10);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = vg;
    ctx.beginPath(); ctx.ellipse(FCX, FCY, MW*1.1, MH*1.1, 0, 0, Math.PI*2); ctx.fill();

    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RING MAT TEXTURE
  // ─────────────────────────────────────────────────────────────────────────
  function makeMatTex() {
    const S = 256, cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#e8d5a0'; ctx.fillRect(0, 0, S, S);
    const c = ctx.createRadialGradient(S/2,S/2,10,S/2,S/2,S*0.40);
    c.addColorStop(0,'#d4b870'); c.addColorStop(1,'#e8d5a0');
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(S/2,S/2,S*0.40,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#8a3000';
    ctx.font='bold 14px monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText('EL',S/2,S/2-12);
    ctx.font='bold 20px monospace';
    ctx.fillText('PATATOR',S/2,S/2+12);
    [[36,36],[S-36,36],[36,S-36],[S-36,S-36]].forEach(([cx,cy])=>{
      ctx.fillStyle='#cc4400';
      ctx.beginPath(); ctx.arc(cx,cy,9,0,Math.PI*2); ctx.fill();
    });
    const img=ctx.getImageData(0,0,S,S); const d=img.data;
    for(let i=0;i<d.length;i+=4){const n=(Math.random()-0.5)*14;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}
    ctx.putImageData(img,0,0);
    const tex=new THREE.CanvasTexture(cv); tex.minFilter=THREE.LinearFilter;
    return tex;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // DUNES
  // ─────────────────────────────────────────────────────────────────────────
  function duneH(x, z) {
    const dist = Math.sqrt(x*x + z*z);
    const fade = Math.min(1, Math.max(0, (dist - 4.8) / 11));
    return (
      Math.sin(x * 0.140 + z * 0.072) * 2.1 +
      Math.sin(x * 0.072 - z * 0.108) * 3.0 +
      Math.sin(x * 0.040 + z * 0.052) * 5.0 +
      Math.cos(x * 0.098 + z * 0.044) * 1.4
    ) * fade;
  }

  function buildDuneMesh() {
    const geo = new THREE.PlaneGeometry(110, 110, 64, 64);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, duneH(pos.getX(i), pos.getZ(i)) - 0.10);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xc4a060 }));
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SKYBOX
  // ─────────────────────────────────────────────────────────────────────────
  function makeSkyTex(sunset) {
    const W = 1024, H = 512;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    if (sunset) {
      // sunset gradient
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0.00, '#18042a');
      g.addColorStop(0.22, '#4a1060');
      g.addColorStop(0.48, '#cc3a00');
      g.addColorStop(0.70, '#ff7010');
      g.addColorStop(0.82, '#ffcc44');
      g.addColorStop(1.00, '#c4a060');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // sun disc
      const sx = W*0.62, sy = H*0.70;
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, H*0.16);
      sg.addColorStop(0.00, 'rgba(255,255,190,1.00)');
      sg.addColorStop(0.18, 'rgba(255,200,50,0.88)');
      sg.addColorStop(0.55, 'rgba(255,100,0,0.28)');
      sg.addColorStop(1.00, 'rgba(255,60,0,0.00)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);

      // silhouette clouds
      for (let i = 0; i < 9; i++) {
        const cx = (i/9)*W + (Math.random()-0.5)*W*0.12;
        const cy = H*(0.46 + Math.random()*0.22);
        const cw = 55 + Math.random()*110; const ch = 16 + Math.random()*24;
        ctx.fillStyle = `rgba(140,30,0,${0.22 + Math.random()*0.20})`;
        ctx.beginPath(); ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = `rgba(255,110,0,${0.10 + Math.random()*0.14})`;
        ctx.beginPath(); ctx.ellipse(cx, cy-ch*0.45, cw*0.65, ch*0.5, 0, 0, Math.PI*2); ctx.fill();
      }
    } else {
      // noon gradient
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0.00, '#082040');
      g.addColorStop(0.30, '#1060c8');
      g.addColorStop(0.60, '#44a4f0');
      g.addColorStop(0.78, '#b8d8f2');
      g.addColorStop(0.88, '#d8c090');
      g.addColorStop(1.00, '#c4a060');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // sun
      const sx = W*0.55, sy = H*0.11;
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, H*0.09);
      sg.addColorStop(0.00, 'rgba(255,255,220,1.00)');
      sg.addColorStop(0.14, 'rgba(255,248,180,0.88)');
      sg.addColorStop(0.50, 'rgba(255,240,120,0.28)');
      sg.addColorStop(1.00, 'rgba(255,230,100,0.00)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);

      // procedural cumulus clouds
      function puff(cx, cy, r) {
        const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grd.addColorStop(0.00, 'rgba(255,255,255,0.94)');
        grd.addColorStop(0.45, 'rgba(240,246,255,0.68)');
        grd.addColorStop(1.00, 'rgba(220,234,255,0.00)');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
      }

      const clouds = [
        [W*0.08, H*0.16, 52], [W*0.22, H*0.09, 72], [W*0.38, H*0.19, 46],
        [W*0.55, H*0.08, 66], [W*0.70, H*0.17, 54], [W*0.84, H*0.12, 60],
        [W*0.94, H*0.22, 40], [W*0.14, H*0.27, 36],
      ];
      clouds.forEach(([cx, cy, sc]) => {
        puff(cx, cy, sc);
        puff(cx - sc*0.5, cy + sc*0.2, sc*0.68);
        puff(cx + sc*0.5, cy + sc*0.15, sc*0.72);
        puff(cx - sc*0.22, cy - sc*0.28, sc*0.58);
        puff(cx + sc*0.28, cy - sc*0.22, sc*0.54);
        puff(cx, cy - sc*0.48, sc*0.48);
      });
    }

    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function buildSkybox(sunset) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(82, 28, 18),
      new THREE.MeshBasicMaterial({ map: makeSkyTex(sunset), side: THREE.BackSide, depthWrite: false })
    );
    scene.add(mesh);
    return mesh;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // WRESTLING RING
  // ─────────────────────────────────────────────────────────────────────────
  class WrestlingRing {
    constructor() {
      this.group = new THREE.Group();
      this.group.position.y = -1.38;
      this._build();
      scene.add(this.group);
    }

    _build() {
      const RS  = 3.8, PH = 2.40;
      const postMat  = new THREE.MeshLambertMaterial({ color: 0xccaa44 });
      const ropeMat  = new THREE.MeshLambertMaterial({ color: 0xdd2200 });
      const apronMat = new THREE.MeshLambertMaterial({ color: 0x8a2800 });

      // Mat
      const mat = new THREE.Mesh(
        new THREE.BoxGeometry(RS, 0.14, RS),
        new THREE.MeshLambertMaterial({ map: makeMatTex() })
      );
      mat.position.y = 0.07; this.group.add(mat);

      // Apron
      const apron = new THREE.Mesh(new THREE.BoxGeometry(RS+0.55,0.11,RS+0.55), apronMat);
      apron.position.y = -0.01; this.group.add(apron);

      // Dune ground
      const dunes = buildDuneMesh();
      dunes.position.y = -0.10;
      this.group.add(dunes);

      // Posts + caps
      const postGeo = new THREE.CylinderGeometry(0.058, 0.075, PH, 6);
      const HS = RS / 2;
      [[-HS,0,-HS],[HS,0,-HS],[-HS,0,HS],[HS,0,HS]].forEach(([px,,pz]) => {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(px, PH/2+0.14, pz); this.group.add(post);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.10,6,4), postMat);
        cap.position.set(px, PH+0.18, pz); this.group.add(cap);
      });

      // Ropes — segmented so each row can ripple
      const SEGS = 8, segLen = RS / SEGS;
      this._ropeRows = [];
      [0.80, 1.30, 1.78].forEach(ry => {
        const yPos = ry + 0.14;
        // X-direction ropes (front / back at z = ±HS)
        [-HS, HS].forEach(rz => {
          const row = [];
          for (let s = 0; s < SEGS; s++) {
            const r = new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,segLen+0.006,4), ropeMat);
            r.rotation.z = Math.PI / 2;
            r.position.set(-RS/2 + (s+0.5)*segLen, yPos, rz);
            r.userData.baseY = yPos;
            this.group.add(r); row.push(r);
          }
          this._ropeRows.push(row);
        });
        // Z-direction ropes (left / right at x = ±HS)
        [-HS, HS].forEach(rx => {
          const row = [];
          for (let s = 0; s < SEGS; s++) {
            const r = new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,segLen+0.006,4), ropeMat);
            r.rotation.x = Math.PI / 2;
            r.position.set(rx, yPos, -RS/2 + (s+0.5)*segLen);
            r.userData.baseY = yPos;
            this.group.add(r); row.push(r);
          }
          this._ropeRows.push(row);
        });
      });
    }

    ripple() {
      const ryList = [0.80, 1.30, 1.78];
      this._ropeRows.forEach((segs, rowIdx) => {
        const ry = ryList[Math.floor(rowIdx / 4)];
        // Lower ropes hit harder (closer to impact point)
        const heightFactor = 1 - ((ry - 0.80) / 0.98) * 0.45;
        const amp = 0.16 * heightFactor;
        segs.forEach((seg, i) => {
          const t = i / (segs.length - 1);
          const distFromCenter = Math.abs(t - 0.5) * 2; // 0=center, 1=edges
          const delay    = distFromCenter * 0.11;
          const segAmp   = amp * (1 - distFromCenter * 0.30);
          const baseY    = seg.userData.baseY;
          gsap.killTweensOf(seg.position);
          gsap.to(seg.position, {
            y: baseY + segAmp,
            duration: 0.09,
            delay,
            ease: 'power2.out',
            onComplete() {
              gsap.to(seg.position, { y: baseY, duration: 0.70, ease: 'elastic.out(1.2, 0.38)' });
            },
          });
        });
      });
    }

    dispose() { scene.remove(this.group); }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CACTUS
  // ─────────────────────────────────────────────────────────────────────────
  function spawnCactus(wx, wz, s) {
    const g   = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x2a6620 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,1.9,5), mat);
    trunk.position.y = 0.95; g.add(trunk);
    [[-0.12, 0.8, -1, 0.50, 0.90], [0.12, 1.1, 1, 0.38, 0.75]].forEach(([ox,oy,dir,hH,vH]) => {
      const hs = new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.10,hH,5), mat);
      hs.rotation.z = Math.PI/2; hs.position.set(ox+dir*hH*0.5, oy, 0); g.add(hs);
      const vs = new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.09,vH,5), mat);
      vs.position.set(ox+dir*hH, oy+vH*0.5, 0); g.add(vs);
    });
    // sit on dune surface: ring group at world y=-1.38, local ground at -0.10
    const worldY = -1.38 + (-0.10) + duneH(wx, wz);
    g.position.set(wx, worldY, wz); g.scale.setScalar(s);
    scene.add(g); return g;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LUCHADOR POTATO
  // ─────────────────────────────────────────────────────────────────────────
  class LuchadorPotato {
    constructor() {
      this.root         = new THREE.Group();
      this.state        = 'idle';
      this.time         = 0;
      this.tears        = [];
      this._danceTl     = null;
      this._blinkTimer  = null;
      this._hairRoot    = null;
      this._videoBox    = null;
      this._videoEl     = null;
      this._pal         = randomPal();
      this._embellish   = Math.random() > 0.5 ? 'flames' : 'diamonds';
      this._bodyColor   = randomBodyColor();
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

    _mat(col) { return new THREE.MeshLambertMaterial({ color: col }); }

    _build() {
      const rand = mulberry32(55555);
      const bodyGeo = new THREE.SphereGeometry(1.05, 10, 8);
      bodyGeo.scale(0.80, 1.28, 0.74);
      const pos = bodyGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setX(i, pos.getX(i) + (rand()-0.5)*0.032);
        pos.setY(i, pos.getY(i) + (rand()-0.5)*0.032);
        pos.setZ(i, pos.getZ(i) + (rand()-0.5)*0.032);
      }
      pos.needsUpdate = true; bodyGeo.computeVertexNormals();

      // Body with mask baked into the texture
      this.body = new THREE.Mesh(bodyGeo,
        new THREE.MeshLambertMaterial({ map: makeMaskedPotatoTex(this._pal, this._embellish, this._bodyColor) })
      );
      this.root.add(this.body);

      // Eyes
      this.leftEye  = this._buildEye(-0.32, 0.38, 0.80);
      this.rightEye = this._buildEye( 0.32, 0.38, 0.80);
      this.root.add(this.leftEye.group); this.root.add(this.rightEye.group);

      // Brows
      this.lBrow = this._buildBrow(-0.32, 0.64, 0.78, -0.12);
      this.rBrow = this._buildBrow( 0.32, 0.64, 0.78,  0.12);
      this.root.add(this.lBrow); this.root.add(this.rBrow);

      // Mouth
      this.smileMesh = this._buildMouth(false);
      this.sadMesh   = this._buildMouth(true);
      this.root.add(this.smileMesh); this.root.add(this.sadMesh);
      this.sadMesh.visible = false;

      /* Vowel mouth shapes — South Park flat, one mesh per vowel */
      const _mouthMat = new THREE.MeshBasicMaterial({ color: 0x0d0402, side: THREE.DoubleSide, fog: false });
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

      // Arms
      const lArm = this._buildArm(-0.86, 0.22);
      const rArm = this._buildArm( 0.86, 0.22);
      this.lArmPivot = lArm.pivot; this.rArmPivot = rArm.pivot;
      this.lElbow    = lArm.elbow; this.rElbow    = rArm.elbow;
      this.root.add(this.lArmPivot); this.root.add(this.rArmPivot);
      this.lArmPivot.rotation.z = -0.40; this.rArmPivot.rotation.z = 0.40;
      this.lElbow.rotation.z    = -0.08; this.rElbow.rotation.z    =  0.08;

      this._buildHair();
    }

    _buildEye(x, y, z) {
      const group = new THREE.Group(); group.position.set(x, y, z);
      group.add(new THREE.Mesh(new THREE.SphereGeometry(0.18,8,6), this._mat(0xf0f0f5)));
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.092,14), this._mat(0x0e0e1a));
      pupil.position.set(0.03,0.02,0.19); group.add(pupil);
      const shine = new THREE.Mesh(new THREE.CircleGeometry(0.034,8), new THREE.MeshBasicMaterial({color:0xffffff}));
      shine.position.set(0.065,0.065,0.20); group.add(shine);
      return { group, pupil, shine };
    }

    _buildBrow(x, y, z, tZ) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.25,0.065,0.065), this._mat(0x2e1808));
      m.position.set(x,y,z); m.rotation.z = tZ; return m;
    }

    _buildMouth(sad) {
      const pts=[], N=20;
      for(let i=0;i<N;i++){
        const t=i/(N-1), px=(t-0.5)*0.52;
        pts.push(new THREE.Vector3(px, sad ? 0.14*Math.sin(Math.PI*t) : -0.12*Math.sin(Math.PI*t), 0));
      }
      const m = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),20,0.040,6,false),
        this._mat(0x2e1808)
      );
      m.position.set(0,-0.05,0.80); return m;
    }

    _buildArm(pivotX, pivotY) {
      const side = Math.sign(pivotX); // +1 = right arm, -1 = left arm
      const pivot = new THREE.Group(); pivot.position.set(pivotX, pivotY, 0);
      const armMat    = new THREE.MeshLambertMaterial({ color: this._bodyColor.hex });
      const gloveMat  = new THREE.MeshLambertMaterial({ color: this._pal.base });
      const accentMat = new THREE.MeshLambertMaterial({ color: this._pal.accent });
      const trimMat   = new THREE.MeshLambertMaterial({ color: this._pal.trim });

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.130,0.40,3,7), armMat);
      upper.position.set(0,-0.26,0); pivot.add(upper);
      const elbow = new THREE.Group(); elbow.position.set(0,-0.50,0); pivot.add(elbow);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.110,0.36,3,7), armMat);
      fore.position.set(0,-0.22,0); elbow.add(fore);

      // Boxing glove
      const glove = new THREE.Group();
      glove.position.set(0, -0.42, 0);

      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 7), gloveMat);
      fist.scale.set(1.12, 0.88, 1.10);
      glove.add(fist);

      // Thumb on the inward (center-facing) side
      const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.10, 6, 5), gloveMat);
      thumb.position.set(-side * 0.15, 0.06, 0.06);
      glove.add(thumb);

      // Knuckle stripe across front face
      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.035, 0.04), accentMat);
      knuckle.position.set(0, 0, 0.19);
      glove.add(knuckle);

      // Wrist band
      const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.10, 8), trimMat);
      wrist.position.set(0, 0.15, 0);
      glove.add(wrist);

      elbow.add(glove);
      return { pivot, elbow };
    }

    _buildHair() {
      const greens = [0x3d6b18,0x4e8422,0x5c9a2a,0x2e5210];
      const n = 1 + Math.floor(Math.random()*3);
      this._hairRoot = new THREE.Group(); this._hairRoot.position.set(0,1.28,0.05);
      this.root.add(this._hairRoot);
      const stemMat = this._mat(0x3d6b18);
      for(let li=0;li<n;li++){
        const sg = new THREE.Group();
        sg.rotation.y=(li/n)*Math.PI*2+Math.random()*0.5;
        sg.rotation.z=0.18+Math.random()*0.22; sg.rotation.x=(Math.random()-0.5)*0.15;
        this._hairRoot.add(sg);
        const sH=0.26+Math.random()*0.20;
        const sm=new THREE.Mesh(new THREE.CapsuleGeometry(0.032,sH,2,5),stemMat);
        sm.position.set(0,sH*0.5+0.03,0); sg.add(sm);
        const lw=0.10+Math.random()*0.08, ll=0.30+Math.random()*0.18;
        const ls=new THREE.Shape();
        ls.moveTo(0,0); ls.bezierCurveTo(lw*1.2,ll*0.35,lw*1.0,ll*0.75,0,ll);
        ls.bezierCurveTo(-lw*1.0,ll*0.75,-lw*1.2,ll*0.35,0,0);
        const lm=new THREE.Mesh(new THREE.ShapeGeometry(ls,3),
          new THREE.MeshLambertMaterial({color:greens[li%greens.length],side:THREE.DoubleSide}));
        lm.position.set(0,sH+0.04,0); lm.rotation.x=0.55+Math.random()*0.40; sg.add(lm);
      }
    }

    _scheduleBlink() { this._blinkTimer=setTimeout(()=>this._blink(),(2.5+Math.random()*4.5)*1000); }
    _blink() {
      [this.leftEye.group,this.rightEye.group].forEach(g=>{
        gsap.to(g.scale,{y:0.08,duration:0.07,ease:'power2.in',
          onComplete:()=>gsap.to(g.scale,{y:1,duration:0.10,ease:'power2.out'})});
      });
      setTimeout(()=>this._scheduleBlink(),200);
    }

    _setBrows(lZ,rZ){
      gsap.to(this.lBrow.rotation,{z:lZ,duration:0.35});
      gsap.to(this.rBrow.rotation,{z:rZ,duration:0.35});
    }

    setState(state) {
      if(this.state===state) return;
      this.state=state;
      if(this._danceTl){this._danceTl.kill();this._danceTl=null;}
      gsap.killTweensOf(this.lArmPivot.rotation); gsap.killTweensOf(this.rArmPivot.rotation);
      gsap.killTweensOf(this.lElbow.rotation);    gsap.killTweensOf(this.rElbow.rotation);
      gsap.killTweensOf(this.root.position);
      gsap.killTweensOf(this.root.scale);
      gsap.killTweensOf(this.root.rotation);
      this._clearTears();
      this.smileMesh.visible=true; this.sadMesh.visible=false;
      this._setBrows(-0.12,0.12);
      switch(state){
        case 'idle':       this._goIdle();       break;
        case 'drag':       this._goDrag();       break;
        case 'processing': this._goProcessing(); break;
        case 'error':      this._goError();      break;
        case 'success':    this._goSuccess();    break;
      }
    }

    _goIdle(){
      gsap.to(this.root.scale,{x:1,y:1,z:1,duration:0.45});
      gsap.to(this.root.rotation,{x:0,y:0,z:0,duration:0.45});
      gsap.to(this.lArmPivot.rotation,{z:-0.40,duration:0.45,ease:'power2.out'});
      gsap.to(this.rArmPivot.rotation,{z: 0.40,duration:0.45,ease:'power2.out'});
      gsap.to(this.lElbow.rotation,{z:-0.08,duration:0.45});
      gsap.to(this.rElbow.rotation,{z: 0.08,duration:0.45});
    }

    _goDrag(){
      gsap.to(this.lArmPivot.rotation,{z: Math.PI*1.08,duration:0.30,ease:'back.out(1.6)'});
      gsap.to(this.rArmPivot.rotation,{z:-Math.PI*1.08,duration:0.30,ease:'back.out(1.6)'});
      gsap.to(this.lElbow.rotation,{z:-0.50,duration:0.30,ease:'back.out(1.6)'});
      gsap.to(this.rElbow.rotation,{z: 0.50,duration:0.30,ease:'back.out(1.6)'});
      this._setBrows(-0.35,0.35);
    }

    _goProcessing(){
      const B=0.30;
      this._danceTl=gsap.timeline({repeat:-1});
      this._danceTl
        .to(this.root.rotation,{z:-0.20,duration:B,ease:'sine.inOut'})
        .to(this.lArmPivot.rotation,{z:-Math.PI*0.78,duration:B,ease:'back.out(1.4)'},'<')
        .to(this.rArmPivot.rotation,{z: 0.24,duration:B},'<')
        .to(this.lElbow.rotation,{z:-0.88,duration:B},'<')
        .to(this.rElbow.rotation,{z: 0.25,duration:B},'<')
        .to(this.root.rotation,{z:0.20,duration:B,ease:'sine.inOut'})
        .to(this.rArmPivot.rotation,{z:-Math.PI*0.78,duration:B,ease:'back.out(1.4)'},'<')
        .to(this.lArmPivot.rotation,{z:-0.24,duration:B},'<')
        .to(this.rElbow.rotation,{z:0.88,duration:B},'<')
        .to(this.lElbow.rotation,{z:-0.25,duration:B},'<')
        .to(this.root.position,{y:0.42,duration:B*0.55,ease:'power2.out'})
        .to(this.root.position,{y:0,duration:B*0.45,ease:'bounce.out'})
        .to(this.root.scale,{x:1.10,y:0.86,z:1.10,duration:0.06},'<')
        .to(this.root.scale,{x:1,y:1,z:1,duration:0.18});
    }

    _goError(){
      gsap.to(this.root.scale,{x:1.28,y:0.64,z:1.12,duration:0.30,ease:'bounce.out'});
      gsap.to(this.root.rotation,{x:0.1,duration:0.30});
      gsap.to(this.lArmPivot.rotation,{z: 0.15,duration:0.55});
      gsap.to(this.rArmPivot.rotation,{z:-0.15,duration:0.55});
      gsap.to(this.lElbow.rotation,{z:-1.35,duration:0.60});
      gsap.to(this.rElbow.rotation,{z: 1.35,duration:0.60});
      this.smileMesh.visible=false; this.sadMesh.visible=true;
      this._setBrows(0.40,-0.40);
      this._startTears();
    }

    _goSuccess(){ this._groundPoundSequence(); }

    _groundPoundSequence(){
      if(this._danceTl){this._danceTl.kill();this._danceTl=null;}
      const tl=gsap.timeline(), PI=Math.PI;
      tl.to(this.root.rotation,{y:0,x:0,z:0,duration:0.28})
        .to(this.lArmPivot.rotation,{z:-PI*0.88,duration:0.32,ease:'back.out(1.5)'},'<')
        .to(this.rArmPivot.rotation,{z: PI*0.88,duration:0.32,ease:'back.out(1.5)'},'<')
        .to(this.lElbow.rotation,{z:-1.10,duration:0.32},'<')
        .to(this.rElbow.rotation,{z: 1.10,duration:0.32},'<')
        .to(this.root.scale,{x:1.08,y:0.94,duration:0.28,ease:'power2.out'},'<')
        .to(this.root.position,{y:0.12,duration:0.28},'<')
        .call(()=>this._dropVideoOnFloor())
        .to(this.root.position,{z:0.72,y:0,duration:0.38,ease:'power2.inOut'},'+=0.30')
        .to(this.root.rotation,{x:-0.14,duration:0.22},'<')
        .to(this.lArmPivot.rotation,{z:-PI*0.60,duration:0.38},'<')
        .to(this.rArmPivot.rotation,{z: PI*0.60,duration:0.38},'<')
        .to(this.root.position,{y:-0.28,duration:0.22,ease:'power3.in'},'+=0.08')
        .to(this.root.scale,{x:1.20,y:0.76,z:1.16,duration:0.22},'<')
        .to(this.root.rotation,{x:0.10,duration:0.22},'<')
        .to(this.lArmPivot.rotation,{z:-PI*0.25,duration:0.22},'<')
        .to(this.rArmPivot.rotation,{z: PI*0.25,duration:0.22},'<')
        .to(this.lElbow.rotation,{z:-0.20,duration:0.22},'<')
        .to(this.rElbow.rotation,{z: 0.20,duration:0.22},'<')
        .to(this.root.position,{y:2.80,duration:0.52,ease:'power3.out'})
        .to(this.root.scale,{x:0.86,y:1.26,z:0.86,duration:0.52},'<')
        .to(this.lArmPivot.rotation,{z:-PI*1.08,duration:0.40,ease:'power2.out'},'<')
        .to(this.rArmPivot.rotation,{z: PI*1.08,duration:0.40,ease:'power2.out'},'<')
        .to(this.lElbow.rotation,{z:-0.18,duration:0.40},'<')
        .to(this.rElbow.rotation,{z: 0.18,duration:0.40},'<')
        .to(this.root.position,{y:-0.50,duration:0.16,ease:'power4.in'})
        .to(this.root.scale,{x:1.28,y:0.68,z:1.24,duration:0.16},'<')
        .to(this.lArmPivot.rotation,{z:-PI*0.40,duration:0.14},'<')
        .to(this.rArmPivot.rotation,{z: PI*0.40,duration:0.14},'<')
        .call(()=>this._impact())
        .to(this.root.position,{y:0.24,duration:0.30,ease:'elastic.out(1.3,0.5)'},'+=0.04')
        .to(this.root.scale,{x:1,y:1,z:1,duration:0.40,ease:'elastic.out(1,0.6)'},'<')
        .to(this.lArmPivot.rotation,{z:-PI*0.85,duration:0.30,ease:'power2.out'},'<')
        .to(this.rArmPivot.rotation,{z: PI*0.85,duration:0.30,ease:'power2.out'},'<')
        .to(this.lElbow.rotation,{z:-0.80,duration:0.30},'<')
        .to(this.rElbow.rotation,{z: 0.80,duration:0.30},'<')
        .to(this.root.position,{z:0,y:0,duration:0.45,ease:'power2.inOut'},'+=0.15')
        .to(this.lArmPivot.rotation,{z:-PI*0.95,duration:0.40,ease:'back.out(2)'})
        .to(this.rArmPivot.rotation,{z: PI*0.95,duration:0.40,ease:'back.out(2)'},'<')
        .to(this.lElbow.rotation,{z:-1.30,duration:0.40,ease:'back.out(2)'},'<')
        .to(this.rElbow.rotation,{z: 1.30,duration:0.40,ease:'back.out(2)'},'<')
        .to({},{duration:0.60})
        .to(this.lArmPivot.rotation,{z:-0.40,duration:0.45,ease:'power2.out'})
        .to(this.rArmPivot.rotation,{z: 0.40,duration:0.45,ease:'power2.out'},'<')
        .to(this.lElbow.rotation,{z:-0.08,duration:0.45},'<')
        .to(this.rElbow.rotation,{z: 0.08,duration:0.45},'<');
      this._setBrows(-0.40,0.40);
    }

    _dropVideoOnFloor(){
      const video=document.createElement('video');
      video.src=(typeof uploadedFileId!=='undefined'&&uploadedFileId)?`/file/${uploadedFileId}`:'';
      video.crossOrigin='anonymous'; video.muted=true; video.loop=true; video.playsInline=true;
      video.play().catch(()=>{});
      const vTex=new THREE.VideoTexture(video); vTex.minFilter=THREE.LinearFilter;
      const box=new THREE.Mesh(new THREE.BoxGeometry(1.30,0.06,0.90),[
        new THREE.MeshBasicMaterial({color:0x1a1a1a}),
        new THREE.MeshBasicMaterial({color:0x1a1a1a}),
        new THREE.MeshBasicMaterial({map:vTex}),
        new THREE.MeshBasicMaterial({color:0x0a0a0a}),
        new THREE.MeshBasicMaterial({color:0x1a1a1a}),
        new THREE.MeshBasicMaterial({color:0x1a1a1a}),
      ]);
      box.position.set(0,3,0.72); scene.add(box);
      this._videoBox=box; this._videoEl=video;
      gsap.to(box.position,{y:-1.21,duration:0.38,ease:'bounce.out'});
    }

    _impact(){
      if(this._videoBox){
        scene.remove(this._videoBox);
        if(this._videoEl){this._videoEl.pause();this._videoEl=null;}
        this._videoBox=null;
      }
      this._shakeScreen(0.40);
      const fryMat=new THREE.MeshLambertMaterial({color:0xf5d060});
      for(let i=0;i<20;i++){
        const fry=new THREE.Mesh(new THREE.CapsuleGeometry(0.042,0.32,2,5),fryMat.clone());
        fry.position.set((Math.random()-0.5)*0.50,-1.18,0.72+(Math.random()-0.5)*0.40);
        scene.add(fry);
        physicsLaunch(fry,{x:fry.position.x,y:fry.position.y,
          vx:(Math.random()-0.5)*7.0,vy:3.0+Math.random()*6.0,
          angVx:(Math.random()-0.5)*13,angVy:(Math.random()-0.5)*11,angVz:(Math.random()-0.5)*11});
        addSteamEmitter(fry,5.0);
      }
      this._dustBurst(0,-1.10,0.72);
      if(_ring) _ring.ripple();
      if(typeof cLightShoot!=='undefined'&&cLightShoot)
        gsap.to(cLightShoot,{intensity:6.0,duration:0.05,onComplete:()=>gsap.to(cLightShoot,{intensity:0,duration:0.60})});
    }

    _dustBurst(ix,iy,iz){
      for(let i=0;i<14;i++){
        const s=0.06+Math.random()*0.09;
        const mat=new THREE.MeshBasicMaterial({color:0xc4a060,transparent:true,opacity:0.72});
        const dust=new THREE.Mesh(new THREE.SphereGeometry(s,4,3),mat);
        dust.position.set(ix+(Math.random()-0.5)*0.7,iy+Math.random()*0.20,iz+(Math.random()-0.5)*0.7);
        scene.add(dust);
        gsap.to(dust.position,{x:dust.position.x+(Math.random()-0.5)*2.8,
          y:dust.position.y+0.6+Math.random()*0.8,z:dust.position.z+(Math.random()-0.5)*2.8,
          duration:0.75+Math.random()*0.40,ease:'power1.out'});
        gsap.to(dust.scale,{x:3.5,y:3.5,z:3.5,duration:0.70});
        gsap.to(mat,{opacity:0,duration:0.55,delay:0.28,ease:'power1.in',
          onComplete:()=>{scene.remove(dust);mat.dispose();}});
      }
    }

    _shakeScreen(dur){
      const el=document.getElementById('drop-zone'); if(!el) return;
      let elapsed=0;
      const iv=setInterval(()=>{
        elapsed+=16;
        const mag=Math.max(0,1-elapsed/(dur*1000));
        el.style.transform=`translate(${(Math.random()-0.5)*16*mag}px,${(Math.random()-0.5)*11*mag}px)`;
        if(elapsed>dur*1000){clearInterval(iv);el.style.transform='';}
      },16);
    }

    _startTears(){
      [-0.32,0.32].forEach((ex,ei)=>{
        for(let i=0;i<2;i++) this._spawnTear(ex,ei*0.4+i*0.25);
      });
    }
    _spawnTear(ex,delay){
      const geo=new THREE.SphereGeometry(0.048,5,5);
      const mat=new THREE.MeshBasicMaterial({color:0x44aaff});
      const t=new THREE.Mesh(geo,mat);
      t.position.set(ex,0.28,0.84); this.root.add(t); this.tears.push({mesh:t,geo,mat});
      const loop=()=>{
        if(this.state!=='error') return;
        t.position.set(ex+(Math.random()-0.5)*0.06,0.28,0.84);
        gsap.to(t.position,{y:-1.6,duration:0.55+Math.random()*0.35,delay,ease:'power1.in',onComplete:loop});
      };
      loop();
    }
    _clearTears(){
      this.tears.forEach(({mesh,geo,mat})=>{gsap.killTweensOf(mesh.position);this.root.remove(mesh);geo.dispose();mat.dispose();});
      this.tears=[];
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

    triggerWordFlap(chars, word) {
      const vowel = this._detectVowel(word || '');
      if (this._activeMouth) { this._activeMouth.visible = false; this._activeMouth.scale.y = 0; }
      this._activeMouth = this._vowelMouths[vowel];
      this._flapT  = 0.07 + Math.min(chars * 0.028, 0.28);
      this._closeT = 0.10;
    }

    update(dt){
      this.time+=dt;
      switch(this.state){
        case 'idle':{
          this.root.position.y=Math.sin(this.time*1.4)*0.10+0.06;
          // Body deadzone: only engages after mouse crosses the 45° eye threshold
          const DZ = 0.45;
          const bdX = Math.abs(mousePos.x) > DZ ? Math.sign(mousePos.x) * (Math.abs(mousePos.x) - DZ) / (1 - DZ) : 0;
          const bdY = Math.abs(mousePos.y) > DZ ? Math.sign(mousePos.y) * (Math.abs(mousePos.y) - DZ) / (1 - DZ) : 0;
          const tRY=bdX*0.45+Math.sin(this.time*0.6)*0.03;
          const tRX=-bdY*0.28;
          this.root.rotation.y+=(tRY-this.root.rotation.y)*0.10;
          this.root.rotation.x+=(tRX-this.root.rotation.x)*0.10;
          if(this._hairRoot){
            this._hairRoot.rotation.z=Math.sin(this.time*1.9)*0.07;
            this._hairRoot.rotation.x=Math.sin(this.time*2.3+1.1)*0.05;
          }
          break;
        }
        case 'drag':
          this.root.position.y=Math.sin(this.time*5)*0.06;
          this.root.rotation.y=Math.sin(this.time*3)*0.09;
          break;
        case 'error':
          this.root.rotation.z=Math.sin(this.time*8)*0.025;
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

      // Vowel lip sync: vowel-specific shape per word, cycle in fallback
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

    dispose(){
      if(this._blinkTimer) clearTimeout(this._blinkTimer);
      if(this._danceTl) this._danceTl.kill();
      this._clearTears();
      if(this._videoBox) scene.remove(this._videoBox);
      scene.remove(this.root);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SKIN CONTROLLER
  // ─────────────────────────────────────────────────────────────────────────
  let _active    = false;
  let _toggling  = false;
  let _luchaChar = null;
  let _ring      = null;
  let _cacti     = [];
  let _skybox    = null;
  let _sun       = null;
  let _spot      = null;
  let _skyMq     = null;
  let _skyMqCb   = null;
  let _prevAmbientColor = null, _prevAmbientIntensity = null;
  let _savedCam  = null; // { x, y, z, rx, ry, rz }

  function _updateSunLight(sunset) {
    if (!_sun) return;
    if (sunset) {
      // Sunset sun: UV (0.62, 0.70) → low right horizon, slightly behind scene
      _sun.position.set(8, 1.2, -8);
      _sun.color.setHex(0xff8822);
      _sun.intensity = 2.2;
    } else {
      // Noon sun: UV (0.55, 0.11) → high, right of center, slightly behind scene
      _sun.position.set(6, 17, -2);
      _sun.color.setHex(0xfff0cc);
      _sun.intensity = 2.8;
    }
    if (_sun.shadow && _sun.shadow.camera) {
      _sun.shadow.camera.updateProjectionMatrix();
    }
  }

  function _rebuildSky(sunset) {
    if (_skybox) { scene.remove(_skybox); _skybox.geometry.dispose(); _skybox.material.map.dispose(); _skybox.material.dispose(); }
    _skybox = buildSkybox(sunset);
    _updateSunLight(sunset);
  }

  window.ElPatatorSkin = {
    activate() {
      if (_active) return;
      _active = true;

      if (typeof potato !== 'undefined' && potato && potato.dispose) potato.dispose();

      _ring  = new WrestlingRing();
      _cacti = [
        spawnCactus(-7.5, -4.5, 1.00),
        spawnCactus( 8.2, -5.2, 1.35),
        spawnCactus(-9.2,  2.2, 0.82),
        spawnCactus( 6.8,  3.8, 1.15),
        spawnCactus( 4.0, -8.0, 0.70),
        spawnCactus(-5.0, -7.5, 0.90),
      ];

      // Lighting — noon-bright directional
      if (typeof ambientRef !== 'undefined' && ambientRef) {
        _prevAmbientColor     = ambientRef.color.getHex();
        _prevAmbientIntensity = ambientRef.intensity;
        ambientRef.color.setHex(0x4a3820);
        ambientRef.intensity = 0.55;
      }
      _sun = new THREE.DirectionalLight(0xfff0cc, 2.8);
      _sun.position.set(4, 12, 3); scene.add(_sun);
      _spot = new THREE.SpotLight(0xfff4cc, 1.6, 22, Math.PI/5.5, 0.35, 1.1);
      _spot.position.set(0, 10, 3); _spot.target.position.set(0,0,0);
      scene.add(_spot); scene.add(_spot.target);

      // Skybox — dark mode → sunset, light mode → noon
      _skyMq   = window.matchMedia('(prefers-color-scheme: dark)');
      _skyMqCb = e => _rebuildSky(e.matches);
      _skybox  = buildSkybox(_skyMq.matches);


      // When sunset, warm up the directional light
      if (_skyMq.matches) { _sun.color.setHex(0xff8822); _sun.intensity = 2.2; }

      // ── Ring collision surfaces ──────────────────────────────────────────
      // ring.group.y = -1.38 (world)
      // Mat top   = -1.38 + 0.07 + 0.07 = -1.24   (BoxGeo h=0.14, centre at local 0.07)
      // Apron top = -1.38 + (-0.01) + 0.055 = -1.335 (BoxGeo h=0.11)
      // Desert floor (dune base) = -1.38 + (-0.10) = -1.48
      // Ropes: local y = ry + 0.14, world y = -1.38 + ry + 0.14; top += rope radius 0.022
      //   ry=0.80 → world -0.440, top -0.418
      //   ry=1.30 → world  0.060, top  0.082
      //   ry=1.78 → world  0.540, top  0.562
      // Apron outer half-width = (3.8 + 0.55) / 2 = 2.175
      // Mat half-width = 3.8 / 2 = 1.9
      if (typeof PHYSICS !== 'undefined') {
        PHYSICS._savedFloor = PHYSICS.FLOOR;
        PHYSICS.FLOOR = -1.52; // desert base catches anything below ring/apron

        PHYSICS.platforms = [
          // ring mat — firm canvas
          { x0: -1.9,   x1:  1.9,   y: -1.240, rest: 0.38 },
          // apron ledge (outside mat, inside ring edge)
          { x0: -2.175, x1: -1.9,   y: -1.335, rest: 0.30 },
          { x0:  1.9,   x1:  2.175, y: -1.335, rest: 0.30 },
        ];

        // Apron outer walls — contain fries below rope height
        PHYSICS.vwalls = [
          { x: -2.175, y0: -1.52, y1: 0.60, rest: 0.45 },
          { x:  2.175, y0: -1.52, y1: 0.60, rest: 0.45 },
        ];
      }

      _luchaChar = new LuchadorPotato();
      window.potato = _luchaChar;

      // Enable directional sun shadows
      if (typeof renderer !== 'undefined' && renderer) {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
        const mq = window.matchMedia('(prefers-color-scheme: light)');
        renderer.setClearColor(mq.matches ? 0x0d1e38 : 0x000000, mq.matches ? 1 : 0);
      }
      _sun.castShadow = true;
      _sun.shadow.mapSize.setScalar(2048);
      _sun.shadow.camera.near   = 1;
      _sun.shadow.camera.far    = 40;
      _sun.shadow.camera.left   = -8;
      _sun.shadow.camera.right  =  8;
      _sun.shadow.camera.top    =  8;
      _sun.shadow.camera.bottom = -8;
      _sun.shadow.bias = -0.0005;

      [_ring.group, _luchaChar.root, ..._cacti].forEach(g => {
        g.traverse(obj => {
          if (!obj.isMesh) return;
          obj.castShadow    = true;
          obj.receiveShadow = true;
        });
      });

      if (typeof camera !== 'undefined' && camera) {
        gsap.killTweensOf(camera.position); gsap.killTweensOf(camera.rotation);
        _savedCam = {
          x: camera.position.x, y: camera.position.y, z: camera.position.z,
          rx: camera.rotation.x, ry: camera.rotation.y, rz: camera.rotation.z,
        };
        // Pull back further so we see the ring + desert
        gsap.to(camera.position, { y: 1.0, z: _savedCam.z * 1.55, duration: 1.2, ease: 'power2.out' });
        gsap.to(camera.rotation, { z: 0, duration: 1.2, ease: 'power2.out' });
      }

      document.body.dataset.skin = 'luchador';
      const title = document.querySelector('.title');
      if (title) title.textContent = 'EL PATATOR';
    },

    deactivate() {
      if (!_active) return;
      _active = false;

      if (_luchaChar) { _luchaChar.dispose(); _luchaChar = null; }
      if (_ring)      { _ring.dispose(); _ring = null; }
      _cacti.forEach(c => scene.remove(c)); _cacti = [];
      if (_skybox) { scene.remove(_skybox); _skybox.geometry.dispose(); _skybox.material.map.dispose(); _skybox.material.dispose(); _skybox = null; }
      if (_sun)  { scene.remove(_sun);  _sun  = null; }
      if (_spot) { scene.remove(_spot); scene.remove(_spot.target); _spot = null; }
      if (_skyMq && _skyMqCb) { _skyMq.removeEventListener('change', _skyMqCb); _skyMq = null; _skyMqCb = null; }
      if (typeof PHYSICS !== 'undefined') {
        PHYSICS.platforms = [];
        PHYSICS.vwalls    = [];
        if (PHYSICS._savedFloor !== undefined) {
          PHYSICS.FLOOR = PHYSICS._savedFloor;
          delete PHYSICS._savedFloor;
        }
      }

      if (typeof ambientRef !== 'undefined' && ambientRef && _prevAmbientColor !== null) {
        ambientRef.color.setHex(_prevAmbientColor);
        ambientRef.intensity = _prevAmbientIntensity;
      }

      if (typeof camera !== 'undefined' && camera && _savedCam) {
        gsap.killTweensOf(camera.position); gsap.killTweensOf(camera.rotation);
        gsap.to(camera.position, { x: _savedCam.x, y: _savedCam.y, z: _savedCam.z, duration: 0.8, ease: 'power2.inOut' });
        gsap.to(camera.rotation, { x: _savedCam.rx, y: _savedCam.ry, z: _savedCam.rz, duration: 0.8 });
        _savedCam = null;
      }

      if (typeof renderer !== 'undefined' && renderer) {
        renderer.shadowMap.enabled = false;
        renderer.setClearColor(0x000000, 0);
      }

      window.potato = new PotatoCharacter();
      delete document.body.dataset.skin;
      const title = document.querySelector('.title');
      if (title) title.textContent = 'Le Patator';
    },

    toggle() {
      if (_toggling) return;
      _toggling = true;
      setTimeout(() => { _toggling = false; }, 1600);
      _active ? this.deactivate() : this.activate();
    },
    isActive: () => _active,
  };
})();
