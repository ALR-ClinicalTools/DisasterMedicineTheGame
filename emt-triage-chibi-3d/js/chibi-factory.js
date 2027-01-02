/* ==========================================================================
   EMT Triage Chibi 3D — Modular Clinical, Trauma & Action Factory (v3)
   Reference-calibrated ~2.85-head Tactical Chibi 3D Engine:
   - Sculpted oval-jaw chibi head + expressive anime/JRPG facial decals
   - 10 Hair/Headgear styles (spiky, messy, ponytail, bob, curly, cap, hood_up,
     folded Indonesian hijab, elder, detailed SAR helmet) + optional 3D glasses
   - Modular Anatomical Injury System (mix-and-match per body region:
     head_bleed, c_spine, chest_trauma, abdomen_trauma, pelvis_trauma,
     arm_fracture, leg_arterial with live pulsing blood pool, leg_fracture,
     burn_soot, trapped_rubble concrete slab + rebar)
   - Modular Clinical LSI & Triage Tag System (tourniquet, pelvic_binder,
     chest_decomp, o2_mask, c_collar, arm_sling, leg_splint, iv_fluid + 3D
     color-coded triage tag ribbon)
   - Responder 3D Handheld Gear (clipboard, medbag, radio, stretcher, rubble)
   - 17 Procedural 60 FPS Two-Segment Animations (Responder + Victim poses)
   ========================================================================== */
import * as THREE from '../vendor/three.module.min.js';

function mat(color, roughness = 0.62, metalness = 0.05, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra
  });
}

// ============================================================================
// 1. SCULPTED CHIBI HEAD GEOMETRY (Tapered Anime Jaw + Soft Cheeks)
// ============================================================================
let cachedHeadGeo = null;

function getSculptedHeadGeometry() {
  if (cachedHeadGeo) return cachedHeadGeo;
  const geo = new THREE.SphereGeometry(0.34, 34, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = 0.34;
    const nx = x / r;
    const ny = y / r;
    const nz = z / r;

    y *= 1.02;
    if (ny < 0) {
      const t = Math.min(1, -ny);
      z *= 1.0 - 0.18 * (t * t);
      if (nx > 0.15) {
        const cheekBell = Math.exp(-Math.pow((ny + 0.24) / 0.24, 2)) * Math.exp(-Math.pow((Math.abs(nz) - 0.52) / 0.35, 2));
        x += cheekBell * 0.018;
        z += Math.sign(nz) * cheekBell * 0.014;
      }
      const chinBell = Math.exp(-Math.pow((ny + 0.85) / 0.25, 2)) * Math.max(0, nx);
      x += chinBell * 0.014;
      y -= chinBell * 0.010;
    }
    if (nx > 0.35) {
      x *= 1.0 - (nx - 0.35) * 0.09;
    }
    z *= 1.03;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedHeadGeo = geo;
  return geo;
}

// ============================================================================
// 2. EXPRESSIVE TACTICAL CHIBI FACE TEXTURE GENERATOR (512x256)
// ============================================================================
const faceTextureCache = new Map();

function createChibiFaceTexture(opts = {}) {
  const {
    skin = '#f0be96',
    expression = 'calm', // 'calm' | 'focused' | 'worried' | 'pain' | 'gasping' | 'unconscious' | 'deceased'
    blush = true,
    beard = false,
    soot = false,
    bruise = false,
    tears = false,
    headBandage = false,
    eyelashes = false
  } = opts;

  const key = JSON.stringify(opts);
  if (faceTextureCache.has(key)) return faceTextureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 512, 256);

  const rad = ctx.createRadialGradient(256, 126, 22, 256, 134, 125);
  rad.addColorStop(0, 'rgba(255,248,240,0.10)');
  rad.addColorStop(0.68, 'rgba(0,0,0,0)');
  rad.addColorStop(1, 'rgba(85,38,18,0.16)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 256);

  const cx = 256;
  const eyeY = 134;
  const eyeSpan = 26;

  if (soot) {
    ctx.fillStyle = 'rgba(42, 34, 28, 0.36)';
    ctx.beginPath(); ctx.ellipse(cx - 34, eyeY + 18, 15, 7, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 30, eyeY + 23, 12, 6, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(55, 44, 36, 0.26)';
    ctx.beginPath(); ctx.ellipse(cx + 16, eyeY - 22, 13, 5, 0.12, 0, Math.PI * 2); ctx.fill();
  }
  if (bruise) {
    ctx.fillStyle = 'rgba(136, 54, 72, 0.34)';
    ctx.beginPath(); ctx.ellipse(cx + 31, eyeY + 15, 11, 6, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 25, eyeY + 12); ctx.lineTo(cx + 35, eyeY + 16);
    ctx.moveTo(cx + 27, eyeY + 18); ctx.lineTo(cx + 34, eyeY + 20);
    ctx.stroke();
  }

  if (blush && expression !== 'deceased') {
    ctx.fillStyle = expression === 'pain' || expression === 'gasping'
      ? 'rgba(225, 92, 92, 0.16)'
      : 'rgba(236, 118, 126, 0.22)';
    ctx.beginPath(); ctx.ellipse(cx - 36, eyeY + 17, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 36, eyeY + 17, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  }

  if (expression === 'unconscious' || expression === 'deceased') {
    ctx.strokeStyle = '#1b1822';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    [-1, 1].forEach(s => {
      const ex = cx + s * eyeSpan;
      ctx.beginPath();
      ctx.moveTo(ex - 11, eyeY + 2);
      ctx.quadraticCurveTo(ex, eyeY + 8, ex + 11, eyeY + 2);
      ctx.stroke();
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(ex - s * 10, eyeY - 14);
      ctx.lineTo(ex + s * 10, eyeY - 17);
      ctx.stroke();
      ctx.lineWidth = 4.6;
    });
  } else if (expression === 'pain') {
    ctx.strokeStyle = '#1b1822';
    ctx.lineWidth = 4.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - eyeSpan - 10, eyeY - 7);
    ctx.lineTo(cx - eyeSpan + 8, eyeY + 1);
    ctx.lineTo(cx - eyeSpan - 10, eyeY + 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + eyeSpan + 10, eyeY - 7);
    ctx.lineTo(cx + eyeSpan - 8, eyeY + 1);
    ctx.lineTo(cx + eyeSpan + 10, eyeY + 8);
    ctx.stroke();
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(cx - eyeSpan - 10, eyeY - 15); ctx.lineTo(cx - eyeSpan + 10, eyeY - 22);
    ctx.moveTo(cx + eyeSpan + 10, eyeY - 15); ctx.lineTo(cx + eyeSpan - 10, eyeY - 22);
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(cx + 46, eyeY - 20);
    ctx.quadraticCurveTo(cx + 52, eyeY - 8, cx + 46, eyeY - 6);
    ctx.quadraticCurveTo(cx + 40, eyeY - 8, cx + 46, eyeY - 20);
    ctx.fill();
  } else {
    [-1, 1].forEach(s => {
      const ex = cx + s * eyeSpan;
      const isTired = expression === 'worried' || expression === 'gasping';

      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(ex, eyeY + 1, 11.2, 13.8, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#18141e';
      ctx.beginPath(); ctx.ellipse(ex, eyeY + 1, 8.6, 12.2, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#473028';
      ctx.beginPath(); ctx.ellipse(ex, eyeY + 6.5, 5.8, 4.2, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex - 3.2, eyeY - 4.2, 3.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 2.8, eyeY + 4.8, 1.4, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = '#0e0c14';
      ctx.lineWidth = eyelashes ? 4.8 : 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (isTired) {
        ctx.moveTo(ex - 11.5, eyeY - 5 - s * 2);
        ctx.quadraticCurveTo(ex, eyeY - 10, ex + 11.5, eyeY - 5 + s * 2);
      } else {
        ctx.arc(ex, eyeY + 2, 12.4, 1.12 * Math.PI, 1.88 * Math.PI);
      }
      ctx.stroke();

      if (eyelashes) {
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(ex + s * 10, eyeY - 4);
        ctx.lineTo(ex + s * 14, eyeY - 7);
        ctx.stroke();
      }

      ctx.strokeStyle = beard ? '#94a3b8' : '#241a15';
      ctx.lineWidth = 4.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (expression === 'focused') {
        ctx.moveTo(ex - s * 10, eyeY - 18); ctx.lineTo(ex + s * 10, eyeY - 22);
      } else if (expression === 'worried' || expression === 'gasping') {
        ctx.moveTo(ex - s * 10, eyeY - 23); ctx.lineTo(ex + s * 10, eyeY - 16);
      } else {
        ctx.moveTo(ex - 9.5, eyeY - 20); ctx.quadraticCurveTo(ex, eyeY - 23.5, ex + 9.5, eyeY - 20);
      }
      ctx.stroke();
    });

    if (tears) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.beginPath(); ctx.ellipse(cx - eyeSpan - 4, eyeY + 13, 2.6, 5.5, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + eyeSpan + 4, eyeY + 13, 2.6, 5.5, -0.15, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.strokeStyle = 'rgba(128, 70, 44, 0.55)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 1.5, eyeY + 11);
  ctx.lineTo(cx + 2.2, eyeY + 15);
  ctx.stroke();

  if (beard) {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.ellipse(cx, eyeY + 34, 30, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.ellipse(cx, eyeY + 22, 16, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  }

  ctx.strokeStyle = '#5c2b29';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  if (expression === 'calm') {
    ctx.beginPath(); ctx.arc(cx, eyeY + 21, 7.5, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
  } else if (expression === 'focused') {
    ctx.beginPath(); ctx.moveTo(cx - 7.5, eyeY + 25.5); ctx.quadraticCurveTo(cx, eyeY + 27, cx + 7.5, eyeY + 24.5); ctx.stroke();
  } else if (expression === 'worried') {
    ctx.beginPath(); ctx.arc(cx, eyeY + 31, 7.5, 1.18 * Math.PI, 1.82 * Math.PI); ctx.stroke();
  } else if (expression === 'pain') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath(); ctx.roundRect(cx - 9, eyeY + 21, 18, 9, 4); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 7, eyeY + 22, 14, 3.5);
  } else if (expression === 'gasping') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath(); ctx.ellipse(cx, eyeY + 26, 8.5, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 2.4; ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - 6.5, eyeY + 26); ctx.lineTo(cx + 6.5, eyeY + 26); ctx.stroke();
  }

  if (headBandage) {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 66, 512, 22);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 86, 512, 4);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.ellipse(cx + 22, 77, 10, 6, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.beginPath(); ctx.ellipse(cx + 24, 78, 5, 3.5, 0.1, 0, Math.PI * 2); ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  faceTextureCache.set(key, tex);
  return tex;
}

// ============================================================================
// 3. CANVAS-PAINTED OUTFIT & BADGE TEXTURES (512x256)
// ============================================================================
const outfitTexCache = new Map();

function createTorsoTexture(opts = {}) {
  const {
    baseColor = '#2563eb',
    innerShirt = null,
    style = 'scrub',
    bloodStain = false,
    dirt = false,
    torn = false
  } = opts;

  const key = JSON.stringify(opts);
  if (outfitTexCache.has(key)) return outfitTexCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 256);

  for (let x = 0; x < 512; x += 64) {
    const g = ctx.createLinearGradient(x, 0, x + 64, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.08)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.05)');
    g.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 64, 256);
  }
  const hemGrad = ctx.createLinearGradient(0, 200, 0, 256);
  hemGrad.addColorStop(0, 'rgba(0,0,0,0)');
  hemGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = hemGrad;
  ctx.fillRect(0, 200, 512, 56);

  const fx = 256;

  if (style === 'vest' || style === 'scrub') {
    ctx.fillStyle = innerShirt || '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(fx - 40, 0); ctx.lineTo(fx + 40, 0); ctx.lineTo(fx, 68);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx - 40, 0); ctx.lineTo(fx, 68); ctx.lineTo(fx + 40, 0);
    ctx.stroke();

    if (style === 'vest') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(fx, 66); ctx.lineTo(fx, 256); ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(fx, 68); ctx.lineTo(fx, 252); ctx.stroke();
      ctx.setLineDash([]);

      [0, 512].forEach(bx => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx - 12, 62, 24, 72);
        ctx.fillRect(bx - 36, 86, 72, 24);
      });
    }
  } else if (style === 'sar') {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(fx, 0); ctx.lineTo(fx, 256); ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 146, 512, 22);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 166, 512, 4);

    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.roundRect(fx - 46, 62, 92, 48, 6); ctx.fill();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SAR', fx, 87);

    [0, 512].forEach(bx => {
      ctx.fillStyle = '#111827';
      ctx.fillRect(bx - 42, 66, 84, 42);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('SAR', bx, 88);
    });
  } else if (style === 'jacket') {
    ctx.fillStyle = innerShirt || '#e2e8f0';
    ctx.fillRect(fx - 36, 0, 72, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(fx - 42, 0, 8, 256);
    ctx.fillRect(fx + 34, 0, 8, 256);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(fx - 37, 20, 3, 220);
    ctx.fillRect(fx + 34, 20, 3, 220);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.arc(fx, 0, 34, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(fx, 0, 38, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  }

  if (dirt) {
    ctx.fillStyle = 'rgba(54, 46, 38, 0.36)';
    ctx.beginPath(); ctx.ellipse(fx - 48, 175, 28, 18, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(fx + 52, 130, 22, 15, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(fx + 10, 215, 34, 14, 0.1, 0, Math.PI * 2); ctx.fill();
  }

  if (torn) {
    // Stylized torn rubble scuffs & jagged rips along lower hem (matching image_(13).jpg victim!)
    ctx.fillStyle = 'rgba(25, 20, 18, 0.45)';
    ctx.beginPath();
    ctx.moveTo(fx - 35, 118); ctx.lineTo(fx - 12, 128); ctx.lineTo(fx - 26, 136); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx + 28, 182); ctx.lineTo(fx + 54, 176); ctx.lineTo(fx + 44, 194); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(130, 86, 62, 0.55)';
    ctx.beginPath(); ctx.ellipse(fx - 24, 126, 8, 4, 0.2, 0, Math.PI * 2); ctx.fill();
  }

  if (bloodStain) {
    ctx.fillStyle = 'rgba(153, 27, 27, 0.85)';
    ctx.beginPath(); ctx.ellipse(fx + 18, 165, 28, 22, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(127, 29, 29, 0.92)';
    ctx.beginPath(); ctx.ellipse(fx + 22, 172, 16, 13, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(fx - 14, 195, 11, 9, 0.1, 0, Math.PI * 2); ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  outfitTexCache.set(key, tex);
  return tex;
}

function createPlateTexture(text, bg = '#111827', fg = '#f8fafc', border = '#f97316') {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 96);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 374, 86);
  ctx.fillStyle = fg;
  const fontSize = text.length > 5 ? 44 : 60;
  ctx.font = `bold ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 192, 51, 344);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 4. 10 SCULPTED HAIR, HIJAB, HOOD, CAP & SAR HELMET STYLES + 3D GLASSES
// ============================================================================
function addHairStyle(headGroup, style, colorHex, capColor = '#16a34a') {
  const hairMat = mat(colorHex, 0.68, 0.05);

  if (style === 'short_spiky' || style === 'child_messy') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.368, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
      hairMat
    );
    cap.scale.set(1.03, 1.02, 1.02);
    cap.rotation.x = -0.54;
    cap.castShadow = true;
    headGroup.add(cap);

    const nape = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 14), hairMat);
    nape.scale.set(0.96, 0.84, 0.72);
    nape.position.set(0, -0.04, -0.14);
    headGroup.add(nape);

    const bangs = [
      { x: -0.24, y: 0.21, z: 0.21, rx: 2.75, rz: 0.58, r: 0.068, h: 0.14 },
      { x: -0.14, y: 0.24, z: 0.26, rx: 2.72, rz: 0.30, r: 0.072, h: 0.15 },
      { x: -0.04, y: 0.25, z: 0.28, rx: 2.70, rz: 0.12, r: 0.074, h: 0.16 },
      { x:  0.07, y: 0.25, z: 0.28, rx: 2.72, rz: -0.18, r: 0.070, h: 0.14 },
      { x:  0.17, y: 0.23, z: 0.25, rx: 2.74, rz: -0.38, r: 0.068, h: 0.14 },
      { x:  0.25, y: 0.20, z: 0.20, rx: 2.78, rz: -0.60, r: 0.062, h: 0.13 }
    ];
    bangs.forEach(b => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(b.r, b.h, 8), hairMat);
      tuft.position.set(b.x, b.y, b.z);
      tuft.rotation.set(b.rx, 0, b.rz);
      tuft.castShadow = true;
      headGroup.add(tuft);
    });

    const spikes = [
      { x: -0.16, y: 0.34, z: 0.06, rx: 0.15, rz: 0.55 },
      { x:  0.02, y: 0.37, z: 0.04, rx: 0.10, rz: -0.18 },
      { x:  0.18, y: 0.33, z: 0.03, rx: 0.08, rz: -0.58 },
      { x: -0.12, y: 0.31, z: -0.18, rx: -0.55, rz: 0.35 },
      { x:  0.12, y: 0.31, z: -0.18, rx: -0.55, rz: -0.35 }
    ];
    spikes.forEach(sp => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 7), hairMat);
      cone.position.set(sp.x, sp.y, sp.z);
      cone.rotation.set(sp.rx, 0, sp.rz);
      headGroup.add(cone);
    });

    [-1, 1].forEach(s => {
      const sb = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.15, 7), hairMat);
      sb.position.set(s * 0.32, 0.04, 0.11);
      sb.rotation.set(Math.PI, 0, -s * 0.18);
      headGroup.add(sb);
    });

    if (style === 'child_messy') {
      const ahoge = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 7), hairMat);
      ahoge.position.set(0.05, 0.42, 0.04);
      ahoge.rotation.z = -0.48;
      headGroup.add(ahoge);
    }
  } else if (style === 'ponytail' || style === 'bob') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.368, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    cap.scale.set(1.04, 1.02, 1.03);
    cap.rotation.x = -0.52;
    cap.castShadow = true;
    headGroup.add(cap);

    const backVol = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), hairMat);
    backVol.scale.set(0.98, 0.92, 0.80);
    backVol.position.set(0, -0.02, -0.12);
    headGroup.add(backVol);

    const leftSweep = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), hairMat);
    leftSweep.scale.set(1.15, 0.46, 0.42);
    leftSweep.position.set(-0.14, 0.21, 0.25);
    leftSweep.rotation.set(0.18, 0.38, 0.32);
    headGroup.add(leftSweep);

    const rightSweep = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), hairMat);
    rightSweep.scale.set(1.10, 0.44, 0.40);
    rightSweep.position.set(0.15, 0.20, 0.24);
    rightSweep.rotation.set(0.18, -0.38, -0.34);
    headGroup.add(rightSweep);

    [-1, 1].forEach(s => {
      const len = style === 'bob' ? 0.30 : 0.17;
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, len, 6, 10), hairMat);
      lock.position.set(s * 0.31, style === 'bob' ? -0.06 : 0.01, 0.11);
      lock.rotation.set(0.10, 0, s * 0.10);
      headGroup.add(lock);
    });

    if (style === 'bob') {
      // Curved shoulder-length rear bob curtain
      const curtain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.37, 0.34, 18, 1, false, Math.PI * 0.45, Math.PI * 1.1),
        hairMat
      );
      curtain.position.set(0, -0.16, -0.05);
      curtain.castShadow = true;
      headGroup.add(curtain);
    } else {
      const ponyPivot = new THREE.Group();
      ponyPivot.position.set(0, 0.04, -0.35);

      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.026, 8, 16), mat('#38bdf8', 0.35));
      tie.rotation.x = Math.PI / 2;
      ponyPivot.add(tie);

      const tailUpper = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), hairMat);
      tailUpper.scale.set(0.95, 1.25, 0.95);
      tailUpper.position.set(0, -0.12, -0.09);
      tailUpper.rotation.x = 0.35;
      tailUpper.castShadow = true;
      ponyPivot.add(tailUpper);

      const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.24, 10), hairMat);
      tailTip.position.set(0, -0.28, -0.14);
      tailTip.rotation.set(Math.PI - 0.22, 0, 0);
      ponyPivot.add(tailTip);

      headGroup.add(ponyPivot);
      headGroup.userData.ponytail = ponyPivot;
    }
  } else if (style === 'afro_curly') {
    // Sculpted layered curly/puff clusters (matching image_(1).jpg diversity!)
    const puffs = [
      [0, 0.26, -0.02, 0.25], [-0.20, 0.22, 0.02, 0.19], [0.20, 0.22, 0.02, 0.19],
      [-0.28, 0.06, -0.05, 0.17], [0.28, 0.06, -0.05, 0.17],
      [0, 0.12, -0.24, 0.24], [-0.18, -0.02, -0.22, 0.18], [0.18, -0.02, -0.22, 0.18],
      [0, 0.36, -0.12, 0.18]
    ];
    puffs.forEach(([px, py, pz, pr]) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(pr, 14, 12), hairMat);
      p.position.set(px, py, pz);
      p.castShadow = true;
      headGroup.add(p);
    });
  } else if (style === 'cap') {
    const capMat = mat(capColor, 0.62, 0.05);
    const hairUnder = new THREE.Mesh(
      new THREE.SphereGeometry(0.352, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.50),
      hairMat
    );
    hairUnder.rotation.x = -0.58;
    headGroup.add(hairUnder);

    const nape = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), hairMat);
    nape.scale.set(0.95, 0.80, 0.72);
    nape.position.set(0, -0.04, -0.13);
    headGroup.add(nape);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.378, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.43),
      capMat
    );
    dome.position.y = 0.13;
    dome.castShadow = true;
    headGroup.add(dome);

    const button = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), capMat);
    button.position.y = 0.51;
    headGroup.add(button);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.035, 20, 1, false, -Math.PI * 0.36, Math.PI * 0.72), capMat);
    brim.position.set(0, 0.18, 0.18);
    brim.rotation.x = -0.10;
    headGroup.add(brim);
  } else if (style === 'hood_up') {
    // Pulled-up casual hoodie hood framing face cleanly (matching image.jpg red-hoodie victim!)
    const hoodMat = mat(colorHex, 0.76, 0.02, { side: THREE.DoubleSide });
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.395, 28, 22, 0, Math.PI * 2, Math.PI * 0.33, Math.PI * 0.67),
      hoodMat
    );
    hood.rotation.x = Math.PI / 2;
    hood.scale.set(1.06, 1.05, 1.08);
    hood.position.set(0, 0.015, -0.025);
    hood.castShadow = true;
    headGroup.add(hood);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.052, 12, 26), hoodMat);
    rim.position.set(0, 0.01, 0.185);
    rim.scale.set(1.02, 1.04, 0.78);
    headGroup.add(rim);

    // Messy dark bangs peeking slightly inside top of hood
    [-0.10, 0.0, 0.10].forEach((bx, idx) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 7), mat('#1f1b18', 0.7));
      tuft.position.set(bx, 0.25 + (idx % 2) * 0.015, 0.24);
      tuft.rotation.x = Math.PI + 0.38;
      headGroup.add(tuft);
    });
  } else if (style === 'hijab') {
    const hijabMat = mat(colorHex, 0.72, 0.02, { side: THREE.DoubleSide });
    const innerCiputMat = mat(new THREE.Color(colorHex).multiplyScalar(0.84), 0.78, 0.02);

    const ciput = new THREE.Mesh(
      new THREE.TorusGeometry(0.305, 0.032, 10, 26, Math.PI * 1.15),
      innerCiputMat
    );
    ciput.position.set(0, 0.04, 0.175);
    ciput.rotation.z = -0.08;
    headGroup.add(ciput);

    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.388, 30, 24, 0, Math.PI * 2, Math.PI * 0.31, Math.PI * 0.69),
      hijabMat
    );
    hood.rotation.x = Math.PI / 2;
    hood.scale.set(1.03, 1.04, 1.06);
    hood.position.set(0, 0.015, -0.02);
    hood.castShadow = true;
    headGroup.add(hood);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.048, 12, 28), hijabMat);
    rim.position.set(0, 0.005, 0.185);
    rim.scale.set(1.01, 1.04, 0.78);
    headGroup.add(rim);

    const chinWrap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.046, 10, 20, Math.PI * 1.1), hijabMat);
    chinWrap.rotation.set(Math.PI / 2 + 0.35, 0, Math.PI * 0.95);
    chinWrap.position.set(0, -0.24, 0.06);
    headGroup.add(chinWrap);

    const drapeBack = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.33, 0.22, 22), hijabMat);
    drapeBack.position.set(0, -0.34, -0.05);
    drapeBack.scale.set(1.02, 1.0, 0.84);
    drapeBack.castShadow = true;
    headGroup.add(drapeBack);

    const frontFold = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 12), hijabMat);
    frontFold.scale.set(1.12, 0.48, 0.58);
    frontFold.position.set(0.01, -0.32, 0.12);
    frontFold.rotation.set(0.26, 0.16, -0.10);
    headGroup.add(frontFold);
  } else if (style === 'elder') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.362, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.50),
      hairMat
    );
    cap.rotation.x = -0.60;
    headGroup.add(cap);
    [-1, 1].forEach(s => {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), hairMat);
      tuft.position.set(s * 0.31, 0.02, 0.02);
      headGroup.add(tuft);
    });
    const beardMesh = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), hairMat);
    beardMesh.scale.set(1.08, 0.56, 0.62);
    beardMesh.position.set(0, -0.25, 0.19);
    headGroup.add(beardMesh);
  } else if (style === 'sar_helmet') {
    const helmMat = mat('#f97316', 0.32, 0.16);
    const darkMat = mat('#1e293b', 0.48, 0.25);
    const underHairMat = mat('#1e1b24', 0.72, 0.04);

    const backNape = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14), underHairMat);
    backNape.scale.set(1.02, 0.88, 0.78);
    backNape.position.set(0, -0.02, -0.13);
    headGroup.add(backNape);

    [-1, 1].forEach(s => {
      const sb = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.11, 5, 8), underHairMat);
      sb.position.set(s * 0.31, 0.04, 0.07);
      headGroup.add(sb);
    });

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.398, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.49),
      helmMat
    );
    dome.position.y = 0.105;
    dome.castShadow = true;
    headGroup.add(dome);

    const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.46, 8, 12), helmMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.set(0, 0.465, -0.02);
    headGroup.add(ridge);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.388, 0.032, 8, 26), helmMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.115;
    headGroup.add(rim);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.036, 0.18), helmMat);
    visor.position.set(0, 0.12, 0.35);
    visor.rotation.x = 0.14;
    headGroup.add(visor);

    const sarPlateMat = new THREE.MeshStandardMaterial({
      map: createPlateTexture('SAR', '#111827', '#f8fafc', '#fb923c'),
      roughness: 0.4,
      metalness: 0.1
    });
    const sarPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.03), sarPlateMat);
    sarPlate.position.set(0, 0.21, 0.395);
    sarPlate.rotation.x = -0.15;
    headGroup.add(sarPlate);

    const gogStrap = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.020, 8, 26), darkMat);
    gogStrap.rotation.x = Math.PI / 2 + 0.16;
    gogStrap.position.set(0, 0.295, -0.01);
    headGroup.add(gogStrap);

    [-0.115, 0.115].forEach(gx => {
      const gRim = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.055, 14), darkMat);
      gRim.rotation.x = Math.PI / 2 - 0.34;
      gRim.position.set(gx, 0.35, 0.295);
      const gLens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, 0.06, 14),
        mat('#0ea5e9', 0.10, 0.72, { emissive: '#0284c7', emissiveIntensity: 0.35 })
      );
      gLens.rotation.x = Math.PI / 2 - 0.34;
      gLens.position.set(gx, 0.35, 0.30);
      headGroup.add(gRim, gLens);
    });

    const lampBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.075, 0.10), darkMat);
    lampBody.position.set(0.36, 0.23, 0.12);
    const led = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 2.6, roughness: 0.15 })
    );
    led.rotation.x = Math.PI / 2;
    led.position.set(0.36, 0.23, 0.175);
    headGroup.add(lampBody, led);

    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.25, 0.036), darkMat);
    strapL.position.set(-0.29, -0.06, 0.08);
    strapL.rotation.z = 0.24;
    const strapR = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.25, 0.036), darkMat);
    strapR.position.set(0.29, -0.06, 0.08);
    strapR.rotation.z = -0.24;
    const chinCup = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.02, 8, 16, Math.PI), darkMat);
    chinCup.rotation.set(Math.PI / 2 + 0.52, 0, Math.PI);
    chinCup.position.set(0, -0.23, 0.08);
    headGroup.add(strapL, strapR, chinCup);
  }
}

function addChibiGlasses(headGroup) {
  const frameMat = mat('#111827', 0.35, 0.4);
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd', transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.6
  });
  [-0.105, 0.105].forEach(gx => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 8, 18), frameMat);
    rim.position.set(gx, -0.02, 0.335);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.066, 16), lensMat);
    lens.position.set(gx, -0.02, 0.332);
    headGroup.add(rim, lens);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.016), frameMat);
  bridge.position.set(0, -0.01, 0.338);
  headGroup.add(bridge);
}

// ============================================================================
// 5. MODULAR INJURY, LSI, TRIAGE TAG & RESPONDER PROP BUILDERS
// ============================================================================
function buildConcreteRubbleSlab() {
  const g = new THREE.Group();
  const concMat = mat('#64748b', 0.92, 0.04);
  const darkConc = mat('#475569', 0.94, 0.05);
  const rebarMat = mat('#7c2d12', 0.65, 0.6);

  const mainSlab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.62), concMat);
  mainSlab.rotation.set(0.08, 0.18, -0.14);
  mainSlab.castShadow = true;
  mainSlab.receiveShadow = true;
  g.add(mainSlab);

  const chunkA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), darkConc);
  chunkA.position.set(-0.36, 0.12, 0.16);
  chunkA.scale.set(1.2, 0.7, 1.0);
  chunkA.castShadow = true;
  const chunkB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), concMat);
  chunkB.position.set(0.38, -0.04, -0.18);
  chunkB.scale.set(1.1, 0.65, 0.9);
  g.add(chunkA, chunkB);

  // Exposed rusted steel rebar rods poking out of earthquake rubble!
  [-0.14, 0.10].forEach((rz, idx) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.65, 6), rebarMat);
    bar.rotation.z = Math.PI / 2 - 0.16 + idx * 0.12;
    bar.position.set(0.55, 0.06, rz);
    g.add(bar);
  });
  return g;
}

function buildMedicBagProp() {
  const g = new THREE.Group();
  const bagMat = mat('#1d4ed8', 0.55, 0.08);
  const trimMat = mat('#0f172a', 0.65, 0.15);
  const white = mat('#f8fafc', 0.45, 0.05);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.16), bagMat);
  body.castShadow = true;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 14, Math.PI), trimMat);
  handle.position.y = 0.13;
  const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.27, 0.17), trimMat);
  strap1.position.x = -0.10;
  const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.27, 0.17), trimMat);
  strap2.position.x = 0.10;
  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.13, 0.02), white);
  cv.position.z = 0.085;
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.02), white);
  ch.position.z = 0.085;
  g.add(body, handle, strap1, strap2, cv, ch);
  return g;
}

// ============================================================================
// 6. CORE MODULAR CHIBI 3D CHARACTER BUILDER (~2.85 HEADS)
// ============================================================================
export function createChibiCharacter(spec) {
  const {
    id = 'char',
    name = 'Chibi',
    role = 'victim',
    scale = 1.0,
    skin = '#f0be96',
    shirt = '#2563eb',
    innerShirt = null,
    sleeveColor = null,
    pants = '#1e3a5f',
    shoes = '#f1f5f9',
    shoeSole = '#334155',
    hairStyle = 'short_spiky',
    hairColor = '#1f1d24',
    capColor = '#16a34a',
    glasses = false,
    expression = 'calm',
    eyelashes = false,
    headBandage = false,
    armBandage = false,
    legSplint = false,
    bloodStain = false,
    soot = false,
    bruise = false,
    tears = false,
    torn = false,
    beard = false,
    medicalVest = false,
    stethoscope = false,
    idBadge = false,
    latexGloves = false,
    sarGear = false,
    modestTunic = false,
    openJacket = false,
    hoodie = false,
    defaultInjuries = [],
    defaultLsiSet = [],
    defaultTag = null,
    defaultTool = null
  } = spec;

  const root = new THREE.Group();
  root.userData = {
    id, name, role, spec,
    pose: 'idle',
    injuries: new Set(defaultInjuries),
    lsiSet: new Set(defaultLsiSet),
    triageTag: defaultTag,
    responderTool: defaultTool
  };

  const rig = new THREE.Group();
  root.add(rig);

  const skinMat = mat(skin, 0.65, 0.02);
  const pantsMat = mat(pants, 0.74, 0.04);
  const shoeMat = mat(shoes, 0.48, 0.08);
  const soleMat = mat(shoeSole, 0.85, 0.04);
  const whiteMat = mat('#f8fafc', 0.55, 0.02);
  const darkBeltMat = mat('#1e293b', 0.52, 0.22);
  const redCrossMat = mat('#ef4444', 0.42, 0.05);
  const bloodMat = mat('#991b1b', 0.28, 0.08);
  const brightBloodMat = mat('#dc2626', 0.22, 0.10, { emissive: '#7f1d1d', emissiveIntensity: 0.25 });
  const burnMat = mat('#29211d', 0.88, 0.02);
  const sleeveMat = mat(sleeveColor || shirt, 0.66, 0.04);

  const torsoTex = createTorsoTexture({
    baseColor: shirt,
    innerShirt: innerShirt || (medicalVest ? '#f1f5f9' : '#e2e8f0'),
    style: sarGear ? 'sar' : (medicalVest ? 'vest' : (openJacket ? 'jacket' : (role === 'nakes' ? 'scrub' : 'casual'))),
    bloodStain,
    dirt: soot,
    torn
  });
  const torsoMat = new THREE.MeshStandardMaterial({
    map: torsoTex,
    roughness: 0.68,
    metalness: 0.04
  });

  // ---- HIPS / PELVIS ----
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.72;
  rig.add(pelvis);

  const hipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.225, 18, 12), pantsMat);
  hipMesh.scale.set(1.06, 0.62, 0.82);
  hipMesh.position.y = 0.01;
  pelvis.add(hipMesh);

  // ---- TORSO ----
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.04;
  pelvis.add(torsoPivot);

  const torsoGeo = modestTunic
    ? new THREE.CylinderGeometry(0.215, 0.295, 0.62, 22)
    : new THREE.CylinderGeometry(0.225, 0.215, 0.52, 22);
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  torsoMesh.rotation.y = Math.PI;
  torsoMesh.scale.set(1.06, 1.0, 0.78);
  torsoMesh.position.y = modestTunic ? 0.22 : 0.26;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoPivot.add(torsoMesh);

  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(shirt, 0.66, 0.04));
  shoulderCap.scale.set(1.18, 0.44, 0.78);
  shoulderCap.position.y = 0.49;
  torsoPivot.add(shoulderCap);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.098, 0.14, 14), skinMat);
  neck.position.y = 0.56;
  torsoPivot.add(neck);

  if (!modestTunic || medicalVest || sarGear) {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.224, 0.228, 0.068, 20), darkBeltMat);
    belt.scale.set(1.06, 1.0, 0.80);
    belt.position.y = 0.05;
    torsoPivot.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.058, 0.03), mat('#cbd5e1', 0.28, 0.78));
    buckle.position.set(0, 0.05, 0.185);
    torsoPivot.add(buckle);
  }

  if (medicalVest) {
    const vestTrimMat = mat(new THREE.Color(shirt).multiplyScalar(0.82), 0.62, 0.06);
    [-1, 1].forEach(s => {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.13, 0.045), vestTrimMat);
      lapel.position.set(s * 0.095, 0.45, 0.155);
      lapel.rotation.z = s * 0.28;
      torsoPivot.add(lapel);
    });
    [-0.105, 0.105].forEach(px => {
      const lowPock = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.105, 0.042), vestTrimMat);
      lowPock.position.set(px, 0.16, 0.175);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.048), mat('#93c5fd', 0.5));
      flap.position.set(px, 0.205, 0.178);
      torsoPivot.add(lowPock, flap);
    });
    const crossBg = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.02), mat('#1d4ed8', 0.5));
    crossBg.position.set(-0.105, 0.34, 0.18);
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.068, 0.026), whiteMat);
    cv.position.set(-0.105, 0.34, 0.186);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.024, 0.026), whiteMat);
    ch.position.set(-0.105, 0.34, 0.186);
    torsoPivot.add(crossBg, cv, ch);

    const hipPouch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.09), darkBeltMat);
    hipPouch.position.set(-0.23, 0.06, 0.03);
    torsoPivot.add(hipPouch);
  }

  if (idBadge) {
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.108, 0.018), whiteMat);
    badge.position.set(0.105, 0.33, 0.188);
    const photo = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.038, 0.02), mat('#38bdf8', 0.4));
    photo.position.set(0.092, 0.345, 0.191);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.022, 0.024), mat('#0284c7', 0.35));
    clip.position.set(0.105, 0.388, 0.191);
    torsoPivot.add(badge, photo, clip);
  }

  if (stethoscope) {
    const stethMat = mat('#1e293b', 0.38, 0.3);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.016, 8, 20, Math.PI * 1.2), stethMat);
    arc.rotation.x = Math.PI / 2 + 0.38;
    arc.rotation.z = -0.10;
    arc.position.set(0, 0.49, 0.04);
    torsoPivot.add(arc);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), stethMat);
    tube.position.set(-0.085, 0.37, 0.175);
    tube.rotation.z = 0.22;
    torsoPivot.add(tube);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 12), mat('#e2e8f0', 0.2, 0.85));
    bell.rotation.x = Math.PI / 2;
    bell.position.set(-0.065, 0.28, 0.192);
    torsoPivot.add(bell);
  }

  if (hoodie || openJacket) {
    const hoodMat = mat(shirt, 0.72, 0.04);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.042, 8, 18), hoodMat);
    collar.rotation.x = Math.PI / 2 + 0.15;
    collar.position.set(0, 0.51, -0.02);
    torsoPivot.add(collar);
    if (hoodie && hairStyle !== 'hood_up') {
      const backHood = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hoodMat);
      backHood.scale.set(1.25, 0.65, 0.75);
      backHood.position.set(0, 0.46, -0.16);
      torsoPivot.add(backHood);
    }
  }

  if (sarGear) {
    [-0.12, 0.12].forEach(sx => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.36), darkBeltMat);
      strap.position.set(sx, 0.29, -0.01);
      torsoPivot.add(strap);
    });
    [-0.21, -0.11, 0.11, 0.21].forEach(px => {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.07), darkBeltMat);
      pouch.position.set(px, 0.06, Math.abs(px) > 0.15 ? 0.06 : 0.175);
      torsoPivot.add(pouch);
    });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.18), darkBeltMat);
    pack.position.set(0, 0.29, -0.25);
    pack.castShadow = true;
    torsoPivot.add(pack);
    const packTop = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.32, 12), darkBeltMat);
    packTop.rotation.z = Math.PI / 2;
    packTop.position.set(0, 0.48, -0.25);
    torsoPivot.add(packTop);

    const crV = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.15, 0.02), whiteMat);
    crV.position.set(0, 0.30, -0.345);
    const crH = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.048, 0.02), whiteMat);
    crH.position.set(0, 0.30, -0.345);
    torsoPivot.add(crV, crH);

    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.10, 0.04), mat('#0f172a', 0.4, 0.3));
    radio.position.set(0.14, 0.44, 0.15);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.24, 6), darkBeltMat);
    ant.position.set(0.13, 0.59, -0.23);
    torsoPivot.add(radio, ant);
  }

  // ---- SCULPTED HEAD ----
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.86;
  torsoPivot.add(headGroup);

  const faceTex = createChibiFaceTexture({
    skin, expression, beard, soot, bruise, tears, headBandage, eyelashes
  });
  const headMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.58,
    metalness: 0.02
  });
  const headMesh = new THREE.Mesh(getSculptedHeadGeometry(), headMat);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  if (hairStyle !== 'hijab' && hairStyle !== 'hood_up') {
    [-1, 1].forEach(s => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), skinMat);
      ear.scale.set(0.55, 1.05, 0.72);
      ear.position.set(s * 0.34, -0.02, -0.01);
      headGroup.add(ear);
    });
  }

  addHairStyle(headGroup, hairStyle, hairColor, capColor);
  if (glasses) addChibiGlasses(headGroup);

  // ---- MODULAR HEAD BLEED / BANDAGE OVERLAY (toggleable live!) ----
  const injHeadBleed = new THREE.Group();
  const hBand = new THREE.Mesh(new THREE.TorusGeometry(0.322, 0.032, 8, 26), whiteMat);
  hBand.rotation.x = Math.PI / 2 - 0.14;
  hBand.position.set(0, 0.16, 0.01);
  const hSpot = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), brightBloodMat);
  hSpot.scale.set(1.25, 0.75, 0.55);
  hSpot.position.set(0.11, 0.15, 0.322);
  const hTrickle = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.08, 4, 6), brightBloodMat);
  hTrickle.position.set(0.14, 0.09, 0.325);
  hTrickle.rotation.z = -0.18;
  injHeadBleed.add(hBand, hSpot, hTrickle);
  injHeadBleed.visible = !!headBandage;
  headGroup.add(injHeadBleed);

  // ---- TWO-SEGMENT ARTICULATED ARMS ----
  function makeArm(side) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.285, 0.44, 0);

    const shCap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), sleeveMat);
    shCap.castShadow = true;
    armPivot.add(shCap);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.14, 6, 12), sleeveMat);
    upperArm.position.y = -0.10;
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    if ((role === 'nakes' || role === 'sar') && side === 1) {
      const patchBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.076, 0.076, 0.075, 12, 1, false, 0.8, 1.4),
        role === 'sar' ? darkBeltMat : mat('#1d4ed8', 0.5)
      );
      patchBase.position.y = -0.09;
      armPivot.add(patchBase);
      const cr1 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.062, 0.022), role === 'sar' ? redCrossMat : whiteMat);
      cr1.position.set(0.076, -0.09, 0);
      const cr2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.062), role === 'sar' ? redCrossMat : whiteMat);
      cr2.position.set(0.076, -0.09, 0);
      armPivot.add(cr1, cr2);
    }

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.21;
    armPivot.add(elbowPivot);

    const isLongSleeve = sarGear || modestTunic || hoodie || openJacket || (medicalVest && sleeveColor === '#f8fafc');
    const foreMat = isLongSleeve ? (sleeveColor ? mat(sleeveColor, 0.66, 0.04) : sleeveMat) : skinMat;

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.060, 10, 8), foreMat);
    elbowPivot.add(elbowJoint);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.14, 6, 12), foreMat);
    forearm.position.y = -0.095;
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    if (sarGear) {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.038, 12), mat('#e2e8f0', 0.25, 0.6));
      cuff.position.y = -0.13;
      elbowPivot.add(cuff);
    }

    // Arm forearm gauze / injury wrap (right arm)
    const armWrap = new THREE.Group();
    if (side === 1) {
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.067, 0.067, 0.12, 12), whiteMat);
      wrap.position.y = -0.095;
      const bDot = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.04, 0.028), brightBloodMat);
      bDot.position.set(0.058, -0.095, 0.02);
      armWrap.add(wrap, bDot);
    }
    armWrap.visible = !!armBandage && side === 1;
    elbowPivot.add(armWrap);

    // Burn / soot sleeve marks (both forearms)
    const armBurn = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.061, 0.11, 10), burnMat);
    armBurn.position.y = -0.10;
    armBurn.visible = false;
    elbowPivot.add(armBurn);

    // IV Cannula + Fluid line on Left Forearm
    const ivMesh = new THREE.Group();
    if (side === -1) {
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.065), whiteMat);
      tape.position.set(-0.05, -0.13, 0.02);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.05, 8),
        mat('#38bdf8', 0.2, 0.5, { emissive: '#0284c7', emissiveIntensity: 0.6 })
      );
      hub.position.set(-0.072, -0.12, 0.03);
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6), mat('#bae6fd', 0.2, 0.1, { transparent: true, opacity: 0.78 }));
      line.position.set(-0.095, -0.02, 0.05);
      line.rotation.z = 0.22;
      ivMesh.add(tape, hub, line);
    }
    ivMesh.visible = false;
    elbowPivot.add(ivMesh);

    const handMat = sarGear
      ? mat('#1e293b', 0.52, 0.1)
      : (latexGloves ? mat('#7dd3fc', 0.35, 0.05) : skinMat);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.060, 12, 10), handMat);
    hand.scale.set(0.86, 1.05, 0.78);
    hand.position.y = -0.21;
    hand.castShadow = true;
    elbowPivot.add(hand);

    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), handMat);
    thumb.position.set(-side * 0.044, -0.195, 0.032);
    elbowPivot.add(thumb);

    // 3D Color-Coded Triage Tag Ribbon on Right Wrist!
    let tagMesh = null;
    if (side === 1) {
      tagMesh = new THREE.Group();
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.035, 12), mat('#ef4444', 0.35));
      ribbon.position.y = -0.16;
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.11, 0.014), mat('#ef4444', 0.35, 0.05, { emissive: '#ef4444', emissiveIntensity: 0.35 }));
      card.position.set(0.065, -0.20, 0.03);
      card.rotation.z = -0.25;
      tagMesh.add(ribbon, card);
      tagMesh.userData.ribbon = ribbon;
      tagMesh.userData.card = card;
      tagMesh.visible = false;
      elbowPivot.add(tagMesh);
    }

    // Responder handheld props attached to hands!
    let propClipboard = null;
    let propMedbag = null;
    let propRadio = null;
    if (side === -1) {
      propClipboard = new THREE.Group();
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.022), darkBeltMat);
      const paper = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.195, 0.026), whiteMat);
      const clipTop = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.032), mat('#94a3b8', 0.3, 0.8));
      clipTop.position.y = 0.105;
      propClipboard.add(board, paper, clipTop);
      propClipboard.position.set(0.02, -0.23, 0.10);
      propClipboard.rotation.set(-0.65, 0.25, 0.15);
      propClipboard.visible = false;
      elbowPivot.add(propClipboard);
    }
    if (side === 1) {
      propMedbag = buildMedicBagProp();
      propMedbag.position.set(0.04, -0.34, 0.02);
      propMedbag.rotation.y = Math.PI / 2;
      propMedbag.visible = false;
      elbowPivot.add(propMedbag);

      propRadio = new THREE.Group();
      const rBody = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.13, 0.045), darkBeltMat);
      const rAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.18, 6), darkBeltMat);
      rAnt.position.set(0.018, 0.14, 0);
      const rLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), mat('#22c55e', 0.2, 0.1, { emissive: '#22c55e', emissiveIntensity: 2.0 }));
      rLed.position.set(-0.015, 0.045, 0.025);
      propRadio.add(rBody, rAnt, rLed);
      propRadio.position.set(-0.02, -0.22, 0.06);
      propRadio.rotation.x = 0.35;
      propRadio.visible = false;
      elbowPivot.add(propRadio);
    }

    armPivot.userData = { elbow: elbowPivot, armWrap, armBurn, ivMesh, tagMesh, propClipboard, propMedbag, propRadio };
    return armPivot;
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torsoPivot.add(leftArm, rightArm);

  // ---- TWO-SEGMENT ARTICULATED LEGS ----
  function makeLeg(side) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.125, -0.01, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.20, 6, 12), pantsMat);
    thigh.position.y = -0.15;
    thigh.castShadow = true;
    legPivot.add(thigh);

    if (sarGear || medicalVest) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.09), mat(new THREE.Color(pants).multiplyScalar(0.85), 0.7));
      pocket.position.set(side * 0.085, -0.16, 0.01);
      legPivot.add(pocket);
    }

    // Arterial Thigh Wound + Pulsing Blood Spurt (Right Thigh)
    let thighArterial = null;
    if (side === 1) {
      thighArterial = new THREE.Group();
      const wound = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), brightBloodMat);
      wound.scale.set(1.0, 1.35, 0.45);
      wound.position.set(0.03, -0.17, 0.075);
      const spurt1 = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 7), brightBloodMat);
      spurt1.position.set(0.04, -0.17, 0.15);
      spurt1.rotation.x = Math.PI / 2;
      const spurt2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), brightBloodMat);
      spurt2.position.set(0.06, -0.19, 0.22);
      thighArterial.add(wound, spurt1, spurt2);
      thighArterial.userData = { spurt1, spurt2 };
      thighArterial.visible = false;
      legPivot.add(thighArterial);
    }

    // CAT Tourniquet on Right Thigh (LSI!)
    let tqMesh = null;
    if (side === 1) {
      tqMesh = new THREE.Group();
      const tqStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.075, 14), mat('#0f172a', 0.45));
      const tqRed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.032), mat('#ef4444', 0.35));
      tqStrap.position.set(0, -0.11, 0);
      tqRed.position.set(0, -0.11, 0.095);
      tqMesh.add(tqStrap, tqRed);
      tqMesh.visible = false;
      legPivot.add(tqMesh);
    }

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.31;
    legPivot.add(kneePivot);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.076, 10, 8), pantsMat);
    kneePivot.add(kneeCap);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.19, 6, 12), pantsMat);
    shin.position.y = -0.15;
    shin.castShadow = true;
    kneePivot.add(shin);

    if (sarGear) {
      const legStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.082, 0.048, 12), mat('#e2e8f0', 0.25, 0.6));
      legStripe.position.y = -0.20;
      kneePivot.add(legStripe);
    }

    // Open Leg Fracture Wound (Right Shin, before splint!)
    let shinFractureWound = null;
    if (side === 1) {
      shinFractureWound = new THREE.Group();
      const slash = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), brightBloodMat);
      slash.scale.set(0.95, 1.3, 0.42);
      slash.position.set(0.02, -0.15, 0.068);
      const boneTip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 6), mat('#fef3c7', 0.5));
      boneTip.position.set(0.025, -0.14, 0.095);
      boneTip.rotation.x = Math.PI / 2 - 0.35;
      shinFractureWound.add(slash, boneTip);
      shinFractureWound.visible = false;
      kneePivot.add(shinFractureWound);
    }

    // White Molded Plaster Cast / SAM Splint (LSI!)
    let splintMesh = null;
    if (side === 1) {
      splintMesh = new THREE.Group();
      const cast = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.089, 0.26, 14), whiteMat);
      cast.position.y = -0.17;
      const strapA = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.026, 14), mat('#2563eb', 0.45));
      strapA.position.y = -0.10;
      const strapB = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.026, 14), mat('#2563eb', 0.45));
      strapB.position.y = -0.23;
      splintMesh.add(cast, strapA, strapB);
      splintMesh.visible = !!legSplint;
      kneePivot.add(splintMesh);
    }

    // Rounded Sculpted Tactical Boot / Sneaker
    const bootGroup = new THREE.Group();
    bootGroup.position.set(0, -0.33, 0.02);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.080, 0.084, 0.07, 12), shoeMat);
    collar.position.y = 0.01;
    bootGroup.add(collar);

    const vamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.11, 6, 12), shoeMat);
    vamp.rotation.x = Math.PI / 2;
    vamp.scale.set(1.02, 1.0, 0.85);
    vamp.position.set(0, -0.025, 0.048);
    vamp.castShadow = true;
    bootGroup.add(vamp);

    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.115, 6, 12), soleMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.06, 1.04, 0.34);
    sole.position.set(0, -0.068, 0.044);
    sole.castShadow = true;
    bootGroup.add(sole);

    kneePivot.add(bootGroup);

    legPivot.userData = { knee: kneePivot, thighArterial, tqMesh, shinFractureWound, splintMesh };
    return legPivot;
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  pelvis.add(leftLeg, rightLeg);

  // ---- MODULAR TORSO / NECK / PELVIS INJURY & LSI MESHES ----
  // 1) Chest Trauma (Open Sucking Chest Wound on Left Anterior Thorax)
  const injChest = new THREE.Group();
  const cWound = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), brightBloodMat);
  cWound.scale.set(1.15, 0.95, 0.32);
  cWound.position.set(-0.085, 0.34, 0.176);
  const cCore = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mat('#450a0a', 0.2));
  cCore.scale.set(1.0, 0.85, 0.4);
  cCore.position.set(-0.085, 0.34, 0.194);
  injChest.add(cWound, cCore);
  injChest.visible = false;
  torsoPivot.add(injChest);

  // 2) Abdomen Trauma (Blunt/Penetrating Belly Laceration & Bruising)
  const injAbdomen = new THREE.Group();
  const aBruise = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), mat('#581c87', 0.7, 0.02, { transparent: true, opacity: 0.55 }));
  aBruise.scale.set(1.25, 0.85, 0.28);
  aBruise.position.set(0.03, 0.16, 0.175);
  const aBlood = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), bloodMat);
  aBlood.scale.set(1.15, 0.75, 0.34);
  aBlood.position.set(0.04, 0.15, 0.184);
  injAbdomen.add(aBruise, aBlood);
  injAbdomen.visible = false;
  torsoPivot.add(injAbdomen);

  // 3) Pelvis Crush / Ecchymosis Trauma
  const injPelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.248, 0.12, 18), bloodMat);
  injPelvis.scale.set(1.06, 1.0, 0.82);
  injPelvis.position.y = 0.05;
  injPelvis.visible = false;
  torsoPivot.add(injPelvis);

  // 4) Burn / Soot Chest & Shoulder Marks
  const injBurnChest = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), burnMat);
  injBurnChest.scale.set(1.3, 0.9, 0.28);
  injBurnChest.position.set(-0.04, 0.28, 0.178);
  injBurnChest.visible = false;
  torsoPivot.add(injBurnChest);

  // 5) LSI: Rigid Cervical Collar (C-Spine)
  const lsiCCollar = new THREE.Group();
  const cRing = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.145, 0.125, 18), whiteMat);
  const cTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.148, 0.038, 18), mat('#0284c7', 0.4));
  const cVent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.04), darkBeltMat);
  cVent.position.set(0, 0, 0.13);
  lsiCCollar.add(cRing, cTrim, cVent);
  lsiCCollar.position.y = 0.56;
  lsiCCollar.visible = false;
  torsoPivot.add(lsiCCollar);

  // 6) LSI: Pelvic Binder
  const lsiBinder = new THREE.Group();
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.275, 0.18, 20), whiteMat);
  bBase.scale.set(1.06, 1, 0.84);
  const bBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.276, 0.280, 0.065, 20), mat('#2563eb', 0.4));
  bBelt.scale.set(1.06, 1, 0.84);
  bBase.position.y = 0.04;
  bBelt.position.y = 0.04;
  lsiBinder.add(bBase, bBelt);
  lsiBinder.visible = false;
  torsoPivot.add(lsiBinder);

  // 7) LSI: Needle Chest Decompression + Occlusive Seal
  const lsiChestDecomp = new THREE.Group();
  const seal = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.018), mat('#e0f2fe', 0.3, 0.1, { transparent: true, opacity: 0.78 }));
  seal.position.set(-0.085, 0.34, 0.186);
  const valve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.075, 12),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.9, roughness: 0.25 })
  );
  valve.rotation.x = Math.PI / 2;
  valve.position.set(-0.085, 0.34, 0.215);
  lsiChestDecomp.add(seal, valve);
  lsiChestDecomp.visible = false;
  torsoPivot.add(lsiChestDecomp);

  // 8) LSI: Translucent Cyan Oxygen Non-Rebreather Mask
  const lsiO2Mask = new THREE.Group();
  const maskCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.125, 12),
    new THREE.MeshStandardMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.74, roughness: 0.2 })
  );
  maskCone.rotation.x = -Math.PI / 2;
  maskCone.position.set(0, -0.07, 0.36);
  const maskStrap = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.012, 6, 22), mat('#38bdf8', 0.4));
  maskStrap.rotation.x = Math.PI / 2;
  maskStrap.position.y = -0.07;
  lsiO2Mask.add(maskCone, maskStrap);
  lsiO2Mask.visible = false;
  headGroup.add(lsiO2Mask);

  // 9) LSI: Realistic 3D Triangular White Arm Sling (sculpted rounded cradle + connected neck strap)
  const lsiArmSling = new THREE.Group();
  const slingCradle = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.18, 8, 12), whiteMat);
  slingCradle.rotation.z = Math.PI / 2 + 0.16;
  slingCradle.scale.set(1.0, 1.0, 0.82);
  slingCradle.position.set(0.04, 0.21, 0.22);
  const neckStrap = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.020, 8, 22), whiteMat);
  neckStrap.scale.set(0.62, 1.05, 0.72);
  neckStrap.position.set(0.03, 0.35, 0.12);
  neckStrap.rotation.x = 0.42;
  lsiArmSling.add(slingCradle, neckStrap);
  lsiArmSling.visible = false;
  torsoPivot.add(lsiArmSling);

  // ---- GROUND-LEVEL TRAUMA PROPS (Blood Pool + Earthquake Rubble Slab) ----
  const bloodPool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.50, 0.015, 22),
    mat('#7f1d1d', 0.18, 0.12, { transparent: true, opacity: 0.88 })
  );
  bloodPool.position.set(0.08, 0.012, 0.18);
  bloodPool.scale.set(1.1, 1, 0.88);
  bloodPool.visible = false;
  root.add(bloodPool);

  const trappedSlab = buildConcreteRubbleSlab();
  trappedSlab.position.set(0, 0.25, 0.44);
  trappedSlab.visible = false;
  root.add(trappedSlab);

  // ---- SAR HANDHELD FOLDING STRETCHER & LIFTED RUBBLE BLOCK ----
  const heldStretcher = createVelbedProp(true);
  heldStretcher.scale.setScalar(0.62);
  heldStretcher.rotation.set(0.18, Math.PI / 2, 0);
  heldStretcher.position.set(0, 0.14, 0.50);
  heldStretcher.visible = false;
  torsoPivot.add(heldStretcher);

  const liftedRubble = buildConcreteRubbleSlab();
  liftedRubble.scale.setScalar(0.58);
  liftedRubble.position.set(0, 0.42, 0.46);
  liftedRubble.visible = false;
  torsoPivot.add(liftedRubble);

  rig.scale.setScalar(scale);

  root.userData.parts = {
    rig, pelvis, torsoPivot, headGroup,
    leftArm, rightArm,
    leftElbow: leftArm.userData.elbow,
    rightElbow: rightArm.userData.elbow,
    leftLeg, rightLeg,
    leftKnee: leftLeg.userData.knee,
    rightKnee: rightLeg.userData.knee,
    // Injuries
    injHeadBleed, injChest, injAbdomen, injPelvis, injBurnChest,
    armWrap: rightArm.userData.armWrap,
    leftArmBurn: leftArm.userData.armBurn,
    rightArmBurn: rightArm.userData.armBurn,
    thighArterial: rightLeg.userData.thighArterial,
    shinFractureWound: rightLeg.userData.shinFractureWound,
    bloodPool, trappedSlab,
    // LSI Gear
    tqMesh: rightLeg.userData.tqMesh,
    splintMesh: rightLeg.userData.splintMesh,
    lsiCCollar, lsiBinder, lsiChestDecomp, lsiO2Mask, lsiArmSling,
    ivMesh: leftArm.userData.ivMesh,
    // Triage Tag & Responder Tools
    tagMesh: rightArm.userData.tagMesh,
    propClipboard: leftArm.userData.propClipboard,
    propMedbag: rightArm.userData.propMedbag,
    propRadio: rightArm.userData.propRadio,
    heldStretcher, liftedRubble
  };

  // Sync initial default modular flags
  syncChibiVisualState(root);
  return root;
}

// ============================================================================
// 7. MODULAR VISUAL STATE CONTROLLERS (INJURIES, LSI, TRIAGE TAG, TOOLS)
// ============================================================================
const TAG_COLORS = {
  green:  { main: '#22c55e', emissive: '#16a34a' },
  yellow: { main: '#eab308', emissive: '#ca8a04' },
  red:    { main: '#ef4444', emissive: '#dc2626' },
  black:  { main: '#374151', emissive: '#111827' }
};

export function syncChibiVisualState(charRoot) {
  const p = charRoot.userData.parts;
  if (!p) return;
  const inj = charRoot.userData.injuries;
  const lsi = charRoot.userData.lsiSet;
  const spec = charRoot.userData.spec || {};

  // ---- ANATOMICAL INJURIES ----
  p.injHeadBleed.visible = inj.has('head_bleed') || !!spec.headBandage;
  p.injChest.visible = inj.has('chest_trauma');
  p.injAbdomen.visible = inj.has('abdomen_trauma');
  p.injPelvis.visible = inj.has('pelvis_trauma');
  p.armWrap.visible = inj.has('arm_fracture') || !!spec.armBandage;
  p.leftArmBurn.visible = inj.has('burn_soot');
  p.rightArmBurn.visible = inj.has('burn_soot');
  p.injBurnChest.visible = inj.has('burn_soot');

  // Arterial hemorrhage + ground blood pool (suppresses active spurt when tourniquet is on!)
  const hasArterial = inj.has('leg_arterial');
  p.thighArterial.visible = hasArterial;
  if (p.thighArterial.userData.spurt1) {
    const activeSpurt = hasArterial && !lsi.has('tourniquet');
    p.thighArterial.userData.spurt1.visible = activeSpurt;
    p.thighArterial.userData.spurt2.visible = activeSpurt;
  }

  // Open shin fracture hides bone tip once splinted
  const hasLegFrac = inj.has('leg_fracture');
  p.shinFractureWound.visible = hasLegFrac && !lsi.has('leg_splint');

  // Ground blood pool shows on heavy bleeding / abdominal / chest / arterial trauma
  p.bloodPool.visible = hasArterial || inj.has('abdomen_trauma') || inj.has('pelvis_trauma') || inj.has('chest_trauma');
  p.trappedSlab.visible = inj.has('trapped_rubble');

  // ---- CLINICAL LSI INTERVENTIONS ----
  p.tqMesh.visible = lsi.has('tourniquet');
  p.lsiBinder.visible = lsi.has('pelvic_binder');
  p.lsiChestDecomp.visible = lsi.has('chest_decomp');
  p.lsiO2Mask.visible = lsi.has('o2_mask');
  p.lsiCCollar.visible = lsi.has('c_collar') || inj.has('c_spine');
  p.lsiArmSling.visible = lsi.has('arm_sling');
  p.splintMesh.visible = lsi.has('leg_splint') || !!spec.legSplint;
  p.ivMesh.visible = lsi.has('iv_fluid');

  // ---- 3D TRIAGE TAG ----
  const tag = charRoot.userData.triageTag;
  if (p.tagMesh) {
    p.tagMesh.visible = !!tag && !!TAG_COLORS[tag];
    if (tag && TAG_COLORS[tag]) {
      p.tagMesh.userData.ribbon.material.color.set(TAG_COLORS[tag].main);
      p.tagMesh.userData.card.material.color.set(TAG_COLORS[tag].main);
      p.tagMesh.userData.card.material.emissive.set(TAG_COLORS[tag].emissive);
    }
  }

  // ---- RESPONDER HANDHELD GEAR ----
  const tool = charRoot.userData.responderTool;
  if (p.propClipboard) p.propClipboard.visible = tool === 'clipboard';
  if (p.propMedbag) p.propMedbag.visible = tool === 'medbag';
  if (p.propRadio) p.propRadio.visible = tool === 'radio';
}

export function setChibiInjuries(charRoot, listOrSet) {
  charRoot.userData.injuries = new Set(listOrSet || []);
  syncChibiVisualState(charRoot);
}

export function setChibiLsiSet(charRoot, listOrSet) {
  charRoot.userData.lsiSet = new Set(listOrSet || []);
  syncChibiVisualState(charRoot);
}

// Backwards-compatible single-LSI helper
export function setChibiLsiVisual(charRoot, lsiType) {
  const map = { tourniquet: ['tourniquet'], pelvic: ['pelvic_binder'], chest: ['chest_decomp', 'o2_mask'] };
  setChibiLsiSet(charRoot, lsiType ? (map[lsiType] || [lsiType]) : []);
}

export function setChibiTriageTag(charRoot, color) {
  charRoot.userData.triageTag = color || null;
  syncChibiVisualState(charRoot);
}

export function setResponderTool(charRoot, toolName) {
  charRoot.userData.responderTool = toolName || null;
  syncChibiVisualState(charRoot);
}

// ============================================================================
// 8. 17 PROCEDURAL 60 FPS ANIMATIONS (RESPONDER ACTIONS + VICTIM POSES)
// ============================================================================
export const CHIBI_POSES = [
  // Responder & General Actions
  { id: 'idle',          group: 'RESPONDER', label: '🧍 Siaga (Idle)' },
  { id: 'walk',          group: 'RESPONDER', label: '🚶 Jalan Normal' },
  { id: 'run',           group: 'RESPONDER', label: '🏃 Lari Darurat' },
  { id: 'kneel',         group: 'RESPONDER', label: '🩺 Berlutut Rawat' },
  { id: 'squat',         group: 'RESPONDER', label: '⬇️ Jongkok Periksa' },
  { id: 'action_cpr',    group: 'RESPONDER', label: '🫀 Kompresi / Dekompresi' },
  { id: 'action_triage', group: 'RESPONDER', label: '📋 Catat & Tag Triase' },
  { id: 'stretcher',     group: 'RESPONDER', label: '🛟 Bawa Tandu SAR' },
  { id: 'sar_extract',   group: 'RESPONDER', label: '🪨 SAR Angkat Puing' },
  // Victim Trauma & Clinical Poses
  { id: 'limp_walk',     group: 'KORBAN',    label: '🩹 Jalan Pincang' },
  { id: 'crawl',         group: 'KORBAN',    label: '🧱 Merangkak Puing' },
  { id: 'sit_wince',     group: 'KORBAN',    label: '😣 Duduk Meringis' },
  { id: 'sit_headache',  group: 'KORBAN',    label: '🤕 Duduk Pegang Kepala' },
  { id: 'sit_abdomen',   group: 'KORBAN',    label: '🤢 Duduk Guarding Perut' },
  { id: 'lying_fetal',   group: 'KORBAN',    label: '🩸 Miring Meringkuk' },
  { id: 'supine_critical', group: 'KORBAN',  label: '🚨 Supine Kritis (RR)' },
  { id: 'deceased',      group: 'KORBAN',    label: '⚫ Hitam / Expectant' }
];

export function animateChibi(charRoot, mode, t, opts = {}) {
  const p = charRoot.userData.parts;
  if (!p) return;

  const {
    rig, pelvis, torsoPivot, headGroup,
    leftArm, rightArm, leftElbow, rightElbow,
    leftLeg, rightLeg, leftKnee, rightKnee,
    heldStretcher, liftedRubble, thighArterial
  } = p;
  const rr = opts.rr !== undefined ? opts.rr : 20;
  const inj = charRoot.userData.injuries;
  const lsi = charRoot.userData.lsiSet;

  // Reset all transforms cleanly
  rig.position.set(0, 0, 0);
  rig.rotation.set(0, 0, 0);
  pelvis.position.set(0, 0.72, 0);
  pelvis.rotation.set(0, 0, 0);
  torsoPivot.position.set(0, 0.04, 0);
  torsoPivot.rotation.set(0, 0, 0);
  torsoPivot.scale.set(1, 1, 1);
  headGroup.rotation.set(0, 0, 0);
  leftArm.rotation.set(0, 0, 0.12);
  rightArm.rotation.set(0, 0, -0.12);
  leftElbow.rotation.set(-0.18, 0, 0);
  rightElbow.rotation.set(-0.18, 0, 0);
  leftLeg.rotation.set(0, 0, 0);
  rightLeg.rotation.set(0, 0, 0);
  leftKnee.rotation.set(0, 0, 0);
  rightKnee.rotation.set(0, 0, 0);
  heldStretcher.visible = false;
  liftedRubble.visible = false;

  // Live arterial pulse spurt animation if leg_arterial is active & NOT yet tourniqueted!
  if (thighArterial && thighArterial.visible && !lsi.has('tourniquet')) {
    const pulse = 0.65 + 0.55 * Math.pow(Math.max(0, Math.sin(t * 7.5)), 2);
    thighArterial.userData.spurt1.scale.set(pulse, pulse * 1.25, pulse);
    thighArterial.userData.spurt2.position.z = 0.19 + pulse * 0.07;
  }

  // ---- RESPONDER & GENERAL ACTIONS ----
  if (mode === 'idle') {
    const breath = Math.sin(t * 2.4);
    pelvis.position.y = 0.72 + breath * 0.012;
    torsoPivot.scale.set(1 + breath * 0.012, 1, 1 + breath * 0.015);
    headGroup.rotation.y = Math.sin(t * 0.85) * 0.15;
    headGroup.rotation.z = Math.sin(t * 1.25) * 0.03;
    leftArm.rotation.x = Math.sin(t * 2.4) * 0.04;
    rightArm.rotation.x = -Math.sin(t * 2.4) * 0.04;
    leftElbow.rotation.x = -0.22;
    rightElbow.rotation.x = -0.22;
  } else if (mode === 'walk' || mode === 'run' || mode === 'stretcher') {
    const isRun = mode === 'run';
    const speed = isRun ? 11.5 : (mode === 'stretcher' ? 6.5 : 8.2);
    const cyc = t * speed;
    const swing = Math.sin(cyc);
    const bounce = Math.abs(Math.cos(cyc));
    const amp = isRun ? 0.92 : 0.62;

    pelvis.position.y = 0.72 + bounce * (isRun ? 0.11 : 0.075);
    pelvis.rotation.z = swing * (isRun ? 0.065 : 0.045);
    torsoPivot.rotation.x = isRun ? 0.28 : 0.10;
    headGroup.rotation.x = isRun ? -0.18 : 0;
    headGroup.rotation.z = -swing * 0.04;

    leftLeg.rotation.x = swing * amp;
    rightLeg.rotation.x = -swing * amp;
    leftKnee.rotation.x = Math.max(0, -swing) * (isRun ? 1.05 : 0.65) + 0.10;
    rightKnee.rotation.x = Math.max(0, swing) * (isRun ? 1.05 : 0.65) + 0.10;

    if (mode === 'stretcher') {
      heldStretcher.visible = true;
      leftArm.rotation.set(-0.78, 0.08, 0.06);
      rightArm.rotation.set(-0.78, -0.08, -0.06);
      leftElbow.rotation.set(-0.62, 0, 0);
      rightElbow.rotation.set(-0.62, 0, 0);
    } else {
      leftArm.rotation.x = -swing * (isRun ? 0.85 : 0.56);
      rightArm.rotation.x = swing * (isRun ? 0.85 : 0.56);
      leftElbow.rotation.x = (isRun ? -0.95 : -0.35) - Math.max(0, swing) * 0.35;
      rightElbow.rotation.x = (isRun ? -0.95 : -0.35) - Math.max(0, -swing) * 0.35;
    }
    if (headGroup.userData.ponytail) {
      headGroup.userData.ponytail.rotation.x = (isRun ? 0.45 : 0.22) + bounce * 0.34;
    }
  } else if (mode === 'kneel') {
    const act = Math.sin(t * 5.0);
    pelvis.position.y = 0.42;
    torsoPivot.rotation.x = 0.28 + act * 0.05;
    headGroup.rotation.x = -0.16;
    leftLeg.rotation.set(-1.35, 0.08, 0.06);
    leftKnee.rotation.set(1.42, 0, 0);
    rightLeg.rotation.set(0.32, -0.05, -0.04);
    rightKnee.rotation.set(1.45, 0, 0);
    leftArm.rotation.set(-0.85 + act * 0.14, 0.18, 0.12);
    leftElbow.rotation.set(-0.55 - act * 0.12, 0, 0);
    rightArm.rotation.set(-0.85 - act * 0.14, -0.18, -0.12);
    rightElbow.rotation.set(-0.55 + act * 0.12, 0, 0);
  } else if (mode === 'squat') {
    // Deep full medic crouch (matching image_(7).jpg!)
    const act = Math.sin(t * 3.8);
    pelvis.position.y = 0.34 + act * 0.015;
    torsoPivot.rotation.x = 0.26;
    headGroup.rotation.x = -0.15;
    headGroup.rotation.y = Math.sin(t * 1.4) * 0.12;
    leftLeg.rotation.set(-1.62, 0.28, 0.18);
    leftKnee.rotation.set(1.92, 0, 0);
    rightLeg.rotation.set(-1.62, -0.28, -0.18);
    rightKnee.rotation.set(1.92, 0, 0);
    leftArm.rotation.set(-0.62, 0.16, 0.14);
    leftElbow.rotation.set(-0.58 + act * 0.12, 0, 0);
    rightArm.rotation.set(-0.74, -0.16, -0.14);
    rightElbow.rotation.set(-0.48 - act * 0.12, 0, 0);
  } else if (mode === 'action_cpr') {
    // Rhythmic 110 BPM clinical chest compressions / needle decompression thrust!
    const push = Math.pow(Math.max(0, Math.sin(t * 10.5)), 2);
    pelvis.position.y = 0.38 - push * 0.04;
    torsoPivot.rotation.x = 0.56 + push * 0.18;
    headGroup.rotation.x = -0.28;
    leftLeg.rotation.set(-1.42, 0.12, 0.08);
    leftKnee.rotation.set(1.52, 0, 0);
    rightLeg.rotation.set(0.38, -0.08, -0.06);
    rightKnee.rotation.set(1.52, 0, 0);
    leftArm.rotation.set(-1.05 - push * 0.12, 0.24, -0.16);
    rightArm.rotation.set(-1.05 - push * 0.12, -0.24, 0.16);
    leftElbow.rotation.set(-0.18, 0, 0);
    rightElbow.rotation.set(-0.18, 0, 0);
  } else if (mode === 'action_triage') {
    // Standing clinical assessment with clipboard & writing/tagging motion (image_(13).jpg!)
    const write = Math.sin(t * 6.0);
    pelvis.position.y = 0.72 + Math.sin(t * 2.2) * 0.01;
    headGroup.rotation.x = 0.16;
    headGroup.rotation.y = -0.12 + Math.sin(t * 1.1) * 0.08;
    leftArm.rotation.set(-0.75, 0.22, 0.05);
    leftElbow.rotation.set(-0.75, 0, 0);
    rightArm.rotation.set(-0.82, -0.26, -0.08);
    rightElbow.rotation.set(-0.85 + write * 0.14, 0, 0);
  } else if (mode === 'sar_extract') {
    // Heavy lifting earthquake concrete slab off trapped victim!
    const heave = Math.sin(t * 3.2);
    liftedRubble.visible = true;
    liftedRubble.position.y = 0.42 + heave * 0.08;
    pelvis.position.y = 0.60 + heave * 0.06;
    torsoPivot.rotation.x = 0.12 - heave * 0.08;
    leftLeg.rotation.set(-0.55 + heave * 0.18, 0.16, 0.10);
    leftKnee.rotation.set(0.85 - heave * 0.22, 0, 0);
    rightLeg.rotation.set(-0.55 + heave * 0.18, -0.16, -0.10);
    rightKnee.rotation.set(0.85 - heave * 0.22, 0, 0);
    leftArm.rotation.set(-1.35 - heave * 0.15, 0.14, 0.05);
    rightArm.rotation.set(-1.35 - heave * 0.15, -0.14, -0.05);
    leftElbow.rotation.set(-0.55, 0, 0);
    rightElbow.rotation.set(-0.55, 0, 0);

  // ---- VICTIM TRAUMA & CLINICAL POSES ----
  } else if (mode === 'limp_walk') {
    // Asymmetric limping gait clutching injured arm/abdomen!
    const cyc = t * 5.2;
    const step = Math.sin(cyc);
    const hitch = Math.max(0, Math.sin(cyc));
    pelvis.position.y = 0.66 - hitch * 0.08;
    pelvis.rotation.z = -0.10 - hitch * 0.08;
    torsoPivot.rotation.x = 0.24;
    torsoPivot.rotation.z = 0.08;
    headGroup.rotation.x = 0.16;
    leftLeg.rotation.x = step * 0.58;
    leftKnee.rotation.x = Math.max(0, -step) * 0.55 + 0.15;
    rightLeg.rotation.x = -step * 0.28 + 0.12;
    rightKnee.rotation.x = 0.35;
    leftArm.rotation.set(-0.35, 0.12, 0.20);
    leftElbow.rotation.set(-0.45, 0, 0);
    // Clutching chest/belly/injured right arm
    rightArm.rotation.set(-0.58, -0.35, -0.12);
    rightElbow.rotation.set(-1.05, 0, 0);
  } else if (mode === 'crawl') {
    // Hands-and-knees slow crawling out of rubble (matching content_(3).png bottom row!)
    const cyc = t * 4.4;
    const reach = Math.sin(cyc);
    rig.position.set(0, 0.02, 0);
    pelvis.position.set(0, 0.36, -0.12);
    torsoPivot.rotation.x = 1.28;
    headGroup.rotation.x = -0.92 + Math.sin(t * 2.2) * 0.06;
    leftArm.rotation.set(-1.25 + reach * 0.35, 0, 0.10);
    leftElbow.rotation.set(-0.18, 0, 0);
    rightArm.rotation.set(-1.25 - reach * 0.35, 0, -0.10);
    rightElbow.rotation.set(-0.18, 0, 0);
    leftLeg.rotation.set(-0.45 - reach * 0.28, 0, 0.08);
    leftKnee.rotation.set(1.55, 0, 0);
    rightLeg.rotation.set(-0.45 + reach * 0.28, 0, -0.08);
    rightKnee.rotation.set(1.55, 0, 0);
  } else if (mode === 'seated' || mode === 'sit_wince' || mode === 'sit_headache' || mode === 'sit_abdomen') {
    const breath = Math.sin(t * 3.0);
    pelvis.position.y = 0.18;
    leftLeg.rotation.set(-1.42, 0.16, 0.08);
    leftKnee.rotation.set(0.28, 0, 0);
    rightLeg.rotation.set(-1.36, -0.16, -0.08);
    rightKnee.rotation.set(0.45, 0, 0);

    if (mode === 'sit_headache') {
      // Clutching bandaged head with right hand (matching content_(1).png!)
      torsoPivot.rotation.x = 0.22 + breath * 0.04;
      headGroup.rotation.set(0.24, 0.08, -0.16 + Math.sin(t * 1.8) * 0.05);
      leftArm.rotation.set(-0.15, 0, 0.28);
      leftElbow.rotation.set(-0.22, 0, 0);
      rightArm.rotation.set(-1.48, -0.25, -0.12);
      rightElbow.rotation.set(-1.38 + breath * 0.06, 0, 0);
    } else if (mode === 'sit_abdomen') {
      // Hunched forward guarding abdomen tightly with both arms (matching image.jpg row 2!)
      torsoPivot.rotation.x = 0.42 + breath * 0.07;
      headGroup.rotation.set(0.22, 0, Math.sin(t * 2.2) * 0.05);
      leftLeg.rotation.set(-1.68, 0.12, 0.05);
      leftKnee.rotation.set(1.25, 0, 0);
      rightLeg.rotation.set(-1.68, -0.12, -0.05);
      rightKnee.rotation.set(1.25, 0, 0);
      leftArm.rotation.set(-0.78, 0.45, 0.05);
      leftElbow.rotation.set(-1.05, 0, 0);
      rightArm.rotation.set(-0.82, -0.45, -0.05);
      rightElbow.rotation.set(-1.05, 0, 0);
    } else {
      torsoPivot.rotation.x = 0.14 + breath * 0.05;
      headGroup.rotation.x = 0.14 + breath * 0.04;
      headGroup.rotation.z = Math.sin(t * 1.4) * 0.05;
      leftArm.rotation.set(-0.22, 0, 0.24);
      leftElbow.rotation.set(-0.35, 0, 0);
      rightArm.rotation.set(-0.68 + breath * 0.05, -0.25, -0.10);
      rightElbow.rotation.set(-0.65, 0, 0);
    }
  } else if (mode === 'lying_fetal') {
    // Curled on side cleanly centered over base ring & blood puddle!
    const rate = rr > 30 ? 7.0 : (rr === 0 ? 0 : 3.2);
    const heave = rate > 0 ? Math.sin(t * rate) : 0;
    rig.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - 0.16);
    rig.position.set(0.68, 0.24, 0.08);
    torsoPivot.rotation.x = 0.35;
    torsoPivot.scale.set(1 + heave * 0.04, 1, 1 + heave * 0.08);
    headGroup.rotation.set(0.22, -0.28, 0.18);
    leftLeg.rotation.set(-1.15, 0.08, 0.05);
    leftKnee.rotation.set(1.28, 0, 0);
    rightLeg.rotation.set(-0.92, -0.08, -0.05);
    rightKnee.rotation.set(1.12, 0, 0);
    leftArm.rotation.set(-0.95, 0.25, 0.12);
    leftElbow.rotation.set(-0.85, 0, 0);
    rightArm.rotation.set(-0.78, -0.35, -0.10);
    rightElbow.rotation.set(-0.98, 0, 0);
  } else if (mode === 'supine_critical') {
    const rate = rr > 30 ? 7.5 : (rr === 0 ? 0 : 3.2);
    const heave = rate > 0 ? Math.sin(t * rate) : 0;
    rig.rotation.x = -Math.PI / 2;
    rig.position.set(0, 0.22, 0.68);
    torsoPivot.scale.set(1 + heave * 0.045, 1, 1 + heave * 0.095);
    headGroup.rotation.y = rate > 0 ? Math.sin(t * 1.7) * 0.11 : 0.22;

    leftArm.rotation.set(-0.18, 0, 0.34);
    leftElbow.rotation.set(-0.35, 0, 0);
    rightArm.rotation.set(-0.78 + heave * 0.08, -0.30, -0.16);
    rightElbow.rotation.set(-0.68, 0, 0);

    // Clinical external leg rotation cue when pelvic fracture is present (unbindered)!
    const pelvicRot = (inj.has('pelvis_trauma') && !lsi.has('pelvic_binder')) ? 0.32 : 0.08;
    leftLeg.rotation.set(0.08, -pelvicRot * 0.6, pelvicRot);
    leftKnee.rotation.set(0.18, 0, 0);
    rightLeg.rotation.set(0.12, pelvicRot * 0.6, -pelvicRot);
    rightKnee.rotation.set(0.24, 0, 0);
  } else if (mode === 'deceased') {
    rig.rotation.x = -Math.PI / 2;
    rig.position.set(0, 0.20, 0.68);
    headGroup.rotation.z = 0.26;
    leftArm.rotation.set(0.08, 0, 0.42);
    rightArm.rotation.set(0.05, 0, -0.38);
    leftLeg.rotation.set(0, 0, 0.12);
    rightLeg.rotation.set(0, 0, -0.12);
  }

  // Auto-hide handheld single-hand responder props during two-handed actions to prevent clipping!
  const twoHanded = (mode === 'stretcher' || mode === 'sar_extract' || mode === 'action_cpr' || mode === 'crawl');
  const tool = charRoot.userData.responderTool;
  if (p.propClipboard) p.propClipboard.visible = !twoHanded && tool === 'clipboard';
  if (p.propMedbag) p.propMedbag.visible = !twoHanded && tool === 'medbag';
  if (p.propRadio) p.propRadio.visible = !twoHanded && tool === 'radio';

  // Override right arm into cradled chest-sling angle whenever arm_sling LSI is active!
  if (lsi.has('arm_sling') && mode !== 'deceased' && mode !== 'crawl') {
    rightArm.rotation.set(-0.42, -0.32, -0.05);
    rightElbow.rotation.set(-1.32, 0.25, 0);
  }
  // Visual angulation deformity on open shin fracture (before leg_splint is applied!)
  if (inj.has('leg_fracture') && !lsi.has('leg_splint') && mode !== 'run') {
    rightKnee.rotation.z = -0.24;
  }
}

// ============================================================================
// 9. HIGH-DETAIL CHIBI 3D EMT PROPS (AMBULANCE, POS TRIAGE TENT, VELBED)
// ============================================================================
export function createVelbedProp(compact = false) {
  const g = new THREE.Group();
  const metal = mat('#94a3b8', 0.35, 0.72);
  const canvasMat = mat('#3f6212', 0.85, 0.02);
  const pillowMat = mat('#f8fafc', 0.75, 0.02);

  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 1.92), canvasMat);
  bed.position.y = compact ? 0.04 : 0.32;
  bed.castShadow = true;
  bed.receiveShadow = true;
  g.add(bed);

  [-0.44, 0.44].forEach(sx => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.12, 8), metal);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx, compact ? 0.04 : 0.32, 0);
    g.add(rail);
  });

  if (!compact) {
    [-0.68, 0, 0.68].forEach(sz => {
      [-0.36, 0.36].forEach(sx => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 6), metal);
        leg.position.set(sx, 0.16, sz);
        g.add(leg);
      });
    });
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.085, 0.30), pillowMat);
    pillow.position.set(0, 0.385, -0.70);
    g.add(pillow);
  }
  return g;
}

export function createChibiAmbulance() {
  const g = new THREE.Group();
  const white = mat('#f8fafc', 0.35, 0.10);
  const blue = mat('#1d4ed8', 0.35, 0.18);
  const darkTrim = mat('#1e293b', 0.6, 0.2);
  const glass = mat('#0ea5e9', 0.10, 0.75, { emissive: '#0369a1', emissiveIntensity: 0.25 });
  const red = mat('#ef4444', 0.35, 0.1);
  const tire = mat('#111827', 0.88, 0.05);
  const rim = mat('#cbd5e1', 0.28, 0.82);

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.14, 2.25), white);
  box.position.set(0, 0.86, -0.25);
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.10, 2.12), white);
  roofCap.position.set(0, 1.46, -0.25);
  g.add(roofCap);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.88, 0.98), white);
  cab.position.set(0, 0.73, 1.28);
  cab.castShadow = true;
  g.add(cab);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.18, 0.16), darkTrim);
  bumper.position.set(0, 0.34, 1.78);
  g.add(bumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.05), darkTrim);
  grille.position.set(0, 0.56, 1.76);
  g.add(grille);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.17, 2.27), blue);
  stripe.position.set(0, 0.56, -0.25);
  g.add(stripe);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.44, 0.10), glass);
  windshield.position.set(0, 1.05, 1.30);
  windshield.rotation.x = -0.24;
  g.add(windshield);

  [-0.84, 0.84].forEach(mx => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.10), darkTrim);
    mirror.position.set(mx, 0.96, 1.36);
    g.add(mirror);
  });

  [-0.82, 0.82].forEach(sx => {
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 0.14), red);
    cv.position.set(sx, 0.98, -0.32);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.48), red);
    ch.position.set(sx, 0.98, -0.32);
    g.add(cv, ch);
  });

  const headLightMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 2.2 });
  [-0.52, 0.52].forEach(sx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), headLightMat);
    hl.position.set(sx, 0.56, 1.77);
    g.add(hl);
  });

  const barBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.24), darkTrim);
  barBase.position.set(0, 1.54, 0.56);
  g.add(barBase);

  const redLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.14, 0.20),
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 2.5 })
  );
  redLamp.position.set(-0.25, 1.60, 0.56);
  const blueLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.14, 0.20),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 2.5 })
  );
  blueLamp.position.set(0.25, 1.60, 0.56);
  g.add(redLamp, blueLamp);

  [[-0.78, 0.98], [0.78, 0.98], [-0.78, -0.82], [0.78, -0.82]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 18), tire);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.31, wz);
    w.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 12), rim);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.31, wz);
    g.add(w, hub);
  });

  g.userData.redLamp = redLamp;
  g.userData.blueLamp = blueLamp;
  return g;
}

export function createEmtTent() {
  const g = new THREE.Group();
  const canvasMat = mat('#ece5d5', 0.86, 0.02);
  const roofMat = mat('#f5f0e6', 0.84, 0.02);
  const trimMat = mat('#1d4ed8', 0.55, 0.08);
  const red = mat('#dc2626', 0.45, 0.05);
  const poleMat = mat('#64748b', 0.4, 0.65);
  const warmGlow = new THREE.MeshStandardMaterial({
    color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.65, roughness: 0.9
  });

  const walls = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.18, 2.3), canvasMat);
  walls.position.y = 0.59;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.92, 0.12), warmGlow);
  door.position.set(0, 0.47, 1.11);
  g.add(door);

  [-0.68, 0.68].forEach(fx => {
    const flap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.96, 10), roofMat);
    flap.position.set(fx, 0.49, 1.16);
    g.add(flap);
  });

  const gable = new THREE.Shape();
  gable.moveTo(-1.50, 0);
  gable.lineTo(1.50, 0);
  gable.lineTo(0, 0.98);
  gable.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: 2.48, bevelEnabled: false });
  roofGeo.translate(0, 0, -1.24);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 1.16;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.16, 2.36), trimMat);
  trim.position.y = 0.08;
  const eave = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 2.50), trimMat);
  eave.position.y = 1.16;
  g.add(trim, eave);

  [[-1.34, 1.14], [1.34, 1.14], [-1.34, -1.14], [1.34, -1.14]].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.20, 8), poleMat);
    pole.position.set(px, 0.60, pz);
    g.add(pole);
  });

  const signMat = new THREE.MeshStandardMaterial({
    map: createPlateTexture('POS TRIAGE', '#ffffff', '#1e293b', '#1d4ed8'),
    roughness: 0.5
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.27, 0.04), signMat);
  sign.position.set(0.22, 1.45, 1.26);
  g.add(sign);

  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.28, 0.04), red);
  cv.position.set(-0.58, 1.45, 1.26);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.095, 0.04), red);
  ch.position.set(-0.58, 1.45, 1.26);
  g.add(cv, ch);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.44), mat('#2563eb', 0.55));
  crate.position.set(-1.72, 0.21, 0.65);
  crate.castShadow = true;
  const crateLid = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.08, 0.48), mat('#f8fafc', 0.5));
  crateLid.position.set(-1.72, 0.44, 0.65);
  g.add(crate, crateLid);

  return g;
}

// ============================================================================
// 10. EXPANDED DIVERSE ROSTER CATALOG (18 MODELS COVERING ALL ANATOMICAL INJURIES!)
// ============================================================================
export const CHIBI_CATALOG = [
  // ---- RESPONDERS (4) ----
  {
    id: 'nakes_male', category: 'RESPONDER', label: 'Nakes Pria (Triage)', sub: 'Rompi Medis · Clipboard · Stetoskop',
    defaultPose: 'action_triage', role: 'nakes', defaultTool: 'clipboard',
    skin: '#f0be96', shirt: '#1d4ed8', innerShirt: '#f8fafc', sleeveColor: '#f8fafc',
    pants: '#1e3a5f', shoes: '#1e293b', shoeSole: '#0f172a',
    hairStyle: 'short_spiky', hairColor: '#231b18', expression: 'focused',
    medicalVest: true, stethoscope: true, idBadge: true, latexGloves: true
  },
  {
    id: 'nakes_female', category: 'RESPONDER', label: 'Nakes Wanita (Ponytail)', sub: 'Rompi Medis · Tas Medis · Lari Cepat',
    defaultPose: 'run', role: 'nakes', defaultTool: 'medbag',
    skin: '#f2c4a0', shirt: '#2563eb', innerShirt: '#f8fafc', sleeveColor: '#f8fafc',
    pants: '#1e3a5f', shoes: '#1e293b', shoeSole: '#0f172a',
    hairStyle: 'ponytail', hairColor: '#3f271e', expression: 'calm', eyelashes: true,
    medicalVest: true, stethoscope: true, idBadge: true, latexGloves: true
  },
  {
    id: 'nakes_hijab', category: 'RESPONDER', label: 'Nakes Wanita (Hijab)', sub: 'Hijab Lipat Putih · Rompi Biru · Jongkok Rawat',
    defaultPose: 'squat', role: 'nakes',
    skin: '#eab68e', shirt: '#2563eb', innerShirt: '#ffffff', sleeveColor: '#f8fafc',
    pants: '#f1f5f9', shoes: '#f8fafc', shoeSole: '#1e293b',
    hairStyle: 'hijab', hairColor: '#f8fafc', expression: 'calm', eyelashes: true,
    medicalVest: true, stethoscope: true, idBadge: true
  },
  {
    id: 'sar_orange', category: 'RESPONDER', label: 'Tim SAR (Basarnas)', sub: 'Helm SAR + Goggles · Radio · Tandu / Puing',
    defaultPose: 'stretcher', role: 'sar', defaultTool: 'radio',
    skin: '#e7b38a', shirt: '#ea580c', sleeveColor: '#ea580c',
    pants: '#c2410c', shoes: '#1e293b', shoeSole: '#090d16',
    hairStyle: 'sar_helmet', hairColor: '#f97316', expression: 'focused',
    sarGear: true
  },

  // ---- GREEN WALKING WOUNDED & KIDS (4) ----
  {
    id: 'vic_green_budi', category: 'HIJAU (MINOR)', label: 'Tn. Budi (Arm Sling)', sub: 'Pakaian Robek · Arm Sling · Jalan Pincang',
    defaultPose: 'limp_walk', role: 'victim', defaultInjuries: ['arm_fracture'], defaultLsiSet: ['arm_sling'], defaultTag: 'green',
    skin: '#f0be96', shirt: '#64748b', innerShirt: '#cbd5e1',
    pants: '#3f4a3c', shoes: '#475569', shoeSole: '#1e293b',
    hairStyle: 'short_spiky', hairColor: '#231c18', expression: 'worried',
    torn: true, soot: true, bruise: true
  },
  {
    id: 'vic_green_sari', category: 'HIJAU (MINOR)', label: 'Ny. Sari (Hijab Kuning)', sub: 'Walking Wounded · Tunik Plum · Perban Lengan',
    defaultPose: 'walk', role: 'victim', defaultInjuries: ['arm_fracture'], defaultTag: 'green',
    skin: '#ebb790', shirt: '#7e3a62', pants: '#27272a', shoes: '#475569', shoeSole: '#1e293b',
    hairStyle: 'hijab', hairColor: '#eab308', expression: 'worried', eyelashes: true,
    modestTunic: true, armBandage: true
  },
  {
    id: 'vic_green_kevin', category: 'HIJAU (MINOR)', label: 'Sdr. Kevin (Kacamata)', sub: 'Kacamata 3D · Jaket Ungu · Perban Kepala',
    defaultPose: 'walk', role: 'victim', defaultInjuries: ['head_bleed'], defaultTag: 'green',
    skin: '#f3c6a2', shirt: '#7c3aed', innerShirt: '#f1f5f9',
    pants: '#1e293b', shoes: '#334155', shoeSole: '#f8fafc',
    hairStyle: 'short_spiky', hairColor: '#18181b', glasses: true, expression: 'worried',
    openJacket: true, bruise: true
  },
  {
    id: 'vic_green_rafa', category: 'ANAK (JumpSTART)', label: 'An. Rafa (8 th · Topi)', sub: 'Chibi Anak (0.74x) · Topi Hijau · Menangis',
    defaultPose: 'limp_walk', role: 'victim', scale: 0.74, defaultInjuries: ['arm_fracture'], defaultTag: 'green',
    skin: '#f4c8a4', shirt: '#d97706', innerShirt: '#fef3c7', pants: '#1d4ed8', shoes: '#38bdf8', shoeSole: '#f8fafc',
    hairStyle: 'cap', hairColor: '#3b2418', capColor: '#16a34a', expression: 'worried',
    openJacket: true, armBandage: true, tears: true
  },

  // ---- YELLOW DELAYED — ANATOMICAL TRAUMA SHOWCASE (4) ----
  {
    id: 'vic_yellow_hendra', category: 'KUNING (DELAYED)', label: 'Tn. Hendra (Fraktur Kaki)', sub: 'Fraktur Terbuka Tungkai · Perban Kepala',
    defaultPose: 'sit_headache', role: 'victim', defaultInjuries: ['head_bleed', 'leg_fracture'], defaultTag: 'yellow',
    skin: '#eab68d', shirt: '#475569', pants: '#334155', shoes: '#3f2e21', shoeSole: '#1c1917',
    hairStyle: 'short_spiky', hairColor: '#231c18', expression: 'pain',
    headBandage: true, soot: true, bruise: true
  },
  {
    id: 'vic_yellow_maya', category: 'KUNING (DELAYED)', label: 'Nn. Maya (Trauma Abdomen)', sub: 'Rambut Bob · Guarding Perut · Jejas Abdomen',
    defaultPose: 'sit_abdomen', role: 'victim', defaultInjuries: ['abdomen_trauma'], defaultTag: 'yellow',
    skin: '#f1c29e', shirt: '#16a34a', pants: '#4c1d95', shoes: '#57534e', shoeSole: '#1c1917',
    hairStyle: 'bob', hairColor: '#451a03', expression: 'pain', eyelashes: true,
    soot: true, bruise: true
  },
  {
    id: 'vic_yellow_roni', category: 'KUNING (DELAYED)', label: 'Sdr. Roni (Hoodie Merah)', sub: 'Hoodie Tertutup · Merangkak dari Puing',
    defaultPose: 'crawl', role: 'victim', defaultInjuries: ['burn_soot', 'arm_fracture'], defaultTag: 'yellow',
    skin: '#c68b59', shirt: '#b91c1c', pants: '#27272a', shoes: '#3f2e21', shoeSole: '#0f172a',
    hairStyle: 'hood_up', hairColor: '#b91c1c', expression: 'pain',
    hoodie: true, soot: true, torn: true
  },
  {
    id: 'vic_yellow_dodi', category: 'KUNING (DELAYED)', label: 'Tn. Dodi (Lansia · C-Spine)', sub: 'Jenggot Perak · C-Collar · Gips Kaki',
    defaultPose: 'sit_wince', role: 'victim', defaultInjuries: ['c_spine'], defaultLsiSet: ['c_collar', 'leg_splint'], defaultTag: 'yellow',
    skin: '#e5b28b', shirt: '#2563eb', innerShirt: '#f1f5f9',
    pants: '#475569', shoes: '#3f2e21', shoeSole: '#1c1917',
    hairStyle: 'elder', hairColor: '#cbd5e1', expression: 'pain',
    openJacket: true, beard: true, legSplint: true, soot: true
  },

  // ---- RED IMMEDIATE — LIFE-THREATENING TRAUMA & LSI (5) ----
  {
    id: 'vic_red_wahyu', category: 'MERAH (IMMEDIATE)', label: 'Tn. Wahyu (Arteri Femoral)', sub: 'Perdarahan Arteri Aktif · Butuh Tourniquet!',
    defaultPose: 'supine_critical', role: 'victim', defaultInjuries: ['head_bleed', 'leg_arterial'], defaultTag: 'red',
    skin: '#e9b794', shirt: '#3f6212', pants: '#1e3a5f', shoes: '#3f2e21', shoeSole: '#1c1917',
    hairStyle: 'short_spiky', hairColor: '#1f1d24', expression: 'gasping',
    headBandage: true, bloodStain: true, soot: true, bruise: true, torn: true
  },
  {
    id: 'vic_red_lina', category: 'MERAH (IMMEDIATE)', label: 'Ny. Lina (Tension PTX)', sub: 'Open Chest Wound · Takipnea RR 38 · Dekompresi',
    defaultPose: 'supine_critical', role: 'victim', defaultInjuries: ['chest_trauma', 'head_bleed'], defaultLsiSet: ['chest_decomp', 'o2_mask'], defaultTag: 'red',
    skin: '#efd0b6', shirt: '#6d28d9', pants: '#334155', shoes: '#3f2e21', shoeSole: '#1c1917',
    hairStyle: 'ponytail', hairColor: '#3b2418', expression: 'gasping', eyelashes: true,
    headBandage: true, soot: true, bruise: true
  },
  {
    id: 'vic_red_bima', category: 'MERAH (IMMEDIATE)', label: 'Tn. Bima (Tertimpa Puing!)', sub: 'Rambut Keriting · Crush Beton · Ekstraksi SAR',
    defaultPose: 'supine_critical', role: 'victim', defaultInjuries: ['trapped_rubble', 'pelvis_trauma', 'burn_soot'], defaultTag: 'red',
    skin: '#9c6644', shirt: '#047857', pants: '#78716c', shoes: '#1c1917', shoeSole: '#090d16',
    hairStyle: 'afro_curly', hairColor: '#18181b', expression: 'pain',
    soot: true, torn: true, bruise: true
  },
  {
    id: 'vic_red_aisyah', category: 'MERAH (IMMEDIATE)', label: 'Ny. Aisyah (Crush Pelvis)', sub: 'Hijab Kuning · Miring Meringkuk · Pelvic Binder',
    defaultPose: 'lying_fetal', role: 'victim', defaultInjuries: ['pelvis_trauma', 'abdomen_trauma'], defaultLsiSet: ['pelvic_binder', 'iv_fluid'], defaultTag: 'red',
    skin: '#e8b691', shirt: '#1e293b', pants: '#0f172a', shoes: '#1e293b', shoeSole: '#090d16',
    hairStyle: 'hijab', hairColor: '#eab308', expression: 'gasping', eyelashes: true,
    modestTunic: true, bloodStain: true, armBandage: true, soot: true
  },
  {
    id: 'vic_red_nisa', category: 'ANAK (JumpSTART)', label: 'An. Nisa (6 th · Apnea)', sub: 'Pediatric Chibi (0.70x) · 5 Napas Buatan · O2',
    defaultPose: 'supine_critical', role: 'victim', scale: 0.70, defaultInjuries: ['head_bleed'], defaultLsiSet: ['o2_mask'], defaultTag: 'red',
    skin: '#f2c7a4', shirt: '#facc15', pants: '#2563eb', shoes: '#e2e8f0', shoeSole: '#475569',
    hairStyle: 'child_messy', hairColor: '#382218', expression: 'unconscious', eyelashes: true,
    soot: true
  },

  // ---- BLACK EXPECTANT (1) ----
  {
    id: 'vic_black_karto', category: 'HITAM (EXPECTANT)', label: 'Tn. Karto (Expectant)', sub: 'Pucat Tidak Bergerak · Apnea · Tag Hitam',
    defaultPose: 'deceased', role: 'victim', defaultTag: 'black',
    skin: '#9ca3af', shirt: '#4b5563', pants: '#1f2937', shoes: '#111827', shoeSole: '#030712',
    hairStyle: 'elder', hairColor: '#9ca3af', expression: 'deceased',
    beard: false, soot: true, torn: true
  }
];
