/* ==========================================================================
   EMT Triage Chibi 3D — High-Detail Stylized Tactical Chibi & Prop Factory
   Reference-calibrated ~2.85-head tactical chibi proportions:
   - Sculpted oval-jaw chibi head (tapered chin, soft cheeks, defined neck)
   - Crisp anime/JRPG facial decals (expressive vertical eyes, sharp brows,
     subtle nose shadow, bandages/bruises/soot/tears)
   - Multi-layered sculpted hair locks, folded Indonesian medical hijab with
     inner ciput & diagonal shoulder drape, and detailed SAR rescue helmet
     with ridge crest, brow goggles, glowing headlamp, "SAR" plate & chinstrap
   - Canvas-painted 512x512 outfit textures + 3D layered vests, pockets, belts,
     pouches, stethoscopes, ID lanyards, open hoodies, and lug-sole boots
   - Two-segment articulated limbs (shoulder+elbow, hip+knee) for realistic
     walking, SAR one-knee kneeling, medic crouching/squatting, seated wince,
     and supine critical RR breathing animations.
   ========================================================================== */
import * as THREE from '../vendor/three.module.min.js';

// Shared matte-satin vinyl/diorama material helper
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
  // Base sphere; in Three.js SphereGeometry u=0.5 (front face center) is +X,
  // left/right width is Z, vertical is Y (then head mesh rotates Y by -PI/2 so +X -> +Z)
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

    // 1. Gently elongate vertical head silhouette slightly (~1.02) & round cranium
    y *= 1.02;

    // 2. Sculpt soft chibi cheeks and gently tapered anime jawline below equator
    if (ny < 0) {
      const t = Math.min(1, -ny);
      // Taper jaw width smoothly toward chin
      const jawTaper = 1.0 - 0.18 * (t * t);
      z *= jawTaper;
      // Softly round cheeks around ny = -0.25 on the front face
      if (nx > 0.15) {
        const cheekBell = Math.exp(-Math.pow((ny + 0.24) / 0.24, 2)) * Math.exp(-Math.pow((Math.abs(nz) - 0.52) / 0.35, 2));
        x += cheekBell * 0.018;
        z += Math.sign(nz) * cheekBell * 0.014;
      }
      // Subtle chin point forward slightly
      const chinBell = Math.exp(-Math.pow((ny + 0.85) / 0.25, 2)) * Math.max(0, nx);
      x += chinBell * 0.014;
      y -= chinBell * 0.010;
    }

    // 3. Slightly flatten extreme front face curvature so facial decals read cleanly
    if (nx > 0.35) {
      const flat = (nx - 0.35) * 0.09;
      x *= (1.0 - flat);
    }

    // 4. Slightly wider side-to-side for appealing stylized chibi head fullness
    z *= 1.03;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  cachedHeadGeo = geo;
  return geo;
}

// ============================================================================
// 2. HIGH-DETAIL TACTICAL CHIBI FACE TEXTURE GENERATOR (512x256)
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

  // Base warm skin fill
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle sculpted face shading (forehead warmth + soft jawline depth)
  const rad = ctx.createRadialGradient(256, 126, 22, 256, 134, 125);
  rad.addColorStop(0, 'rgba(255,248,240,0.10)');
  rad.addColorStop(0.68, 'rgba(0,0,0,0)');
  rad.addColorStop(1, 'rgba(85,38,18,0.16)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 256);

  const cx = 256;
  const eyeY = 134;
  const eyeSpan = 26;

  // Optional disaster soot, scrapes & bruise marks (matching concept art victims!)
  if (soot) {
    ctx.fillStyle = 'rgba(42, 34, 28, 0.34)';
    ctx.beginPath(); ctx.ellipse(cx - 34, eyeY + 18, 15, 7, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 30, eyeY + 23, 12, 6, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(55, 44, 36, 0.24)';
    ctx.beginPath(); ctx.ellipse(cx + 16, eyeY - 22, 13, 5, 0.12, 0, Math.PI * 2); ctx.fill();
  }
  if (bruise) {
    // Realistic stylized cheek scrape & small crimson graze like reference sheet
    ctx.fillStyle = 'rgba(136, 54, 72, 0.32)';
    ctx.beginPath(); ctx.ellipse(cx + 31, eyeY + 15, 11, 6, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 25, eyeY + 12); ctx.lineTo(cx + 35, eyeY + 16);
    ctx.moveTo(cx + 27, eyeY + 18); ctx.lineTo(cx + 34, eyeY + 20);
    ctx.stroke();
  }

  // Subtle refined cheek warmth (not exaggerated circles)
  if (blush && expression !== 'deceased') {
    ctx.fillStyle = expression === 'pain' || expression === 'gasping'
      ? 'rgba(225, 92, 92, 0.16)'
      : 'rgba(236, 118, 126, 0.22)';
    ctx.beginPath(); ctx.ellipse(cx - 36, eyeY + 17, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 36, eyeY + 17, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  }

  // ---- EXPRESSIVE TACTICAL ANIME-CHIBI EYES & BROWS ----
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
      // Tired sloped brows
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
    // Tightly wincing > < eyes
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
    // Furrowed distressed brows
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(cx - eyeSpan - 10, eyeY - 15); ctx.lineTo(cx - eyeSpan + 10, eyeY - 22);
    ctx.moveTo(cx + eyeSpan + 10, eyeY - 15); ctx.lineTo(cx + eyeSpan - 10, eyeY - 22);
    ctx.stroke();
    // Sweat drop
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(cx + 46, eyeY - 20);
    ctx.quadraticCurveTo(cx + 52, eyeY - 8, cx + 46, eyeY - 6);
    ctx.quadraticCurveTo(cx + 40, eyeY - 8, cx + 46, eyeY - 20);
    ctx.fill();
  } else {
    // Crisp JRPG / Tactical Chibi vertical oval eyes (matching reference art!)
    [-1, 1].forEach(s => {
      const ex = cx + s * eyeSpan;
      const isTired = expression === 'worried' || expression === 'gasping';

      // Clean white sclera crescent at sides/bottom
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 1, 11.2, 13.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deep expressive charcoal-brown iris (vertical oval, crisp & serious-cute)
      ctx.fillStyle = '#18141e';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 1, 8.6, 12.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle warm chestnut lower iris highlight
      ctx.fillStyle = '#473028';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 6.5, 5.8, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp anime top-left white catchlight + tiny lower glint
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex - 3.2, eyeY - 4.2, 3.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 2.8, eyeY + 4.8, 1.4, 0, Math.PI * 2); ctx.fill();

      // Upper eyelid crease / heavy dark lash line
      ctx.strokeStyle = '#0e0c14';
      ctx.lineWidth = eyelashes ? 4.8 : 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (isTired) {
        // Half-drooped worried upper lid
        ctx.moveTo(ex - 11.5, eyeY - 5 - s * 2);
        ctx.quadraticCurveTo(ex, eyeY - 10, ex + 11.5, eyeY - 5 + s * 2);
      } else {
        ctx.arc(ex, eyeY + 2, 12.4, 1.12 * Math.PI, 1.88 * Math.PI);
      }
      ctx.stroke();

      // Subtle female outer lash flick
      if (eyelashes) {
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(ex + s * 10, eyeY - 4);
        ctx.lineTo(ex + s * 14, eyeY - 7);
        ctx.stroke();
      }

      // Expressive Eyebrows (determined / worried / calm)
      ctx.strokeStyle = beard ? '#94a3b8' : '#241a15';
      ctx.lineWidth = 4.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (expression === 'focused') {
        // Confident heroic angled brows (Nakes & SAR!)
        ctx.moveTo(ex - s * 10, eyeY - 18);
        ctx.lineTo(ex + s * 10, eyeY - 22);
      } else if (expression === 'worried' || expression === 'gasping') {
        // Sloped empathetic/distressed victim brows
        ctx.moveTo(ex - s * 10, eyeY - 23);
        ctx.lineTo(ex + s * 10, eyeY - 16);
      } else {
        ctx.moveTo(ex - 9.5, eyeY - 20);
        ctx.quadraticCurveTo(ex, eyeY - 23.5, ex + 9.5, eyeY - 20);
      }
      ctx.stroke();
    });

    if (tears) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.beginPath(); ctx.ellipse(cx - eyeSpan - 4, eyeY + 13, 2.6, 5.5, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + eyeSpan + 4, eyeY + 13, 2.6, 5.5, -0.15, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Refined subtle anime nose shadow (L-tick shadow like concept art)
  ctx.strokeStyle = 'rgba(128, 70, 44, 0.55)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 1.5, eyeY + 11);
  ctx.lineTo(cx + 2.2, eyeY + 15);
  ctx.stroke();

  // Elderly silver beard/mustache (before mouth)
  if (beard) {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(cx, eyeY + 34, 30, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(cx, eyeY + 22, 16, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive Mouth
  ctx.strokeStyle = '#5c2b29';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  if (expression === 'calm') {
    ctx.beginPath();
    ctx.arc(cx, eyeY + 21, 7.5, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  } else if (expression === 'focused') {
    ctx.beginPath();
    ctx.moveTo(cx - 7.5, eyeY + 25.5);
    ctx.quadraticCurveTo(cx, eyeY + 27, cx + 7.5, eyeY + 24.5);
    ctx.stroke();
  } else if (expression === 'worried') {
    ctx.beginPath();
    ctx.arc(cx, eyeY + 31, 7.5, 1.18 * Math.PI, 1.82 * Math.PI);
    ctx.stroke();
  } else if (expression === 'pain') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.roundRect(cx - 9, eyeY + 21, 18, 9, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 7, eyeY + 22, 14, 3.5);
  } else if (expression === 'gasping') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(cx, eyeY + 26, 8.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 6.5, eyeY + 26);
    ctx.lineTo(cx + 6.5, eyeY + 26);
    ctx.stroke();
  }

  // Painted gauze strip on upper forehead for wounded victims
  if (headBandage) {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 66, 512, 22);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 86, 512, 4);
    // Crisp blood seep stain on bandage (like reference sprites)
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(cx + 22, 77, 10, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.ellipse(cx + 24, 78, 5, 3.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  faceTextureCache.set(key, tex);
  return tex;
}

// ============================================================================
// 3. CANVAS-PAINTED OUTFIT & BADGE TEXTURES (Adds Crisp Pockets, Collars, SAR)
// ============================================================================
const outfitTexCache = new Map();

function createTorsoTexture(opts = {}) {
  const {
    baseColor = '#2563eb',
    innerShirt = null,
    style = 'scrub', // 'scrub' | 'vest' | 'sar' | 'jacket' | 'casual'
    bloodStain = false,
    dirt = false
  } = opts;

  const key = JSON.stringify(opts);
  if (outfitTexCache.has(key)) return outfitTexCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Base cloth color
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle fabric weave & vertical fold shadows
  for (let x = 0; x < 512; x += 64) {
    const g = ctx.createLinearGradient(x, 0, x + 64, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.08)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.05)');
    g.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 64, 256);
  }
  // Bottom hem ambient occlusion
  const hemGrad = ctx.createLinearGradient(0, 200, 0, 256);
  hemGrad.addColorStop(0, 'rgba(0,0,0,0)');
  hemGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = hemGrad;
  ctx.fillRect(0, 200, 512, 56);

  // CylinderGeometry UV: front center (+Z) is u = 0.5 -> x = 256 (after rotation.y = 0? Wait: CylinderGeometry seam is at +Z or -Z!
  // In Three.js CylinderGeometry: theta=0 is (x=0, z=+R) -> u=0 and u=1! theta=PI is (x=0, z=-R) -> u=0.5!
  // So we rotate torsoMesh.rotation.y = Math.PI so u=0.5 (x=256) is directly at FRONT (+Z) and u=0/1 is BACK (-Z)!)
  const fx = 256; // Front center

  if (style === 'vest' || style === 'scrub') {
    // Crisp V-neck / collared shirt opening at front
    ctx.fillStyle = innerShirt || '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(fx - 40, 0);
    ctx.lineTo(fx + 40, 0);
    ctx.lineTo(fx, 68);
    ctx.closePath();
    ctx.fill();

    // Collar trim lines
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx - 40, 0); ctx.lineTo(fx, 68); ctx.lineTo(fx + 40, 0);
    ctx.stroke();

    if (style === 'vest') {
      // Front center zipper line
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(fx, 66); ctx.lineTo(fx, 256);
      ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(fx, 68); ctx.lineTo(fx, 252);
      ctx.stroke();
      ctx.setLineDash([]);

      // Back crisp white medical cross (u=0 and u=1 wrap -> drawn at x=0 and x=512)
      [0, 512].forEach(bx => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx - 12, 62, 24, 72);
        ctx.fillRect(bx - 36, 86, 72, 24);
      });
    }
  } else if (style === 'sar') {
    // Front tactical zipper + high-vis reflective stripes + dark "SAR" chest & back patches!
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(fx, 0); ctx.lineTo(fx, 256); ctx.stroke();

    // Reflective silver horizontal chest stripe
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 146, 512, 22);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 166, 512, 4);

    // Front "SAR" black tactical chest plate (like image_(6).jpg & image_(13).jpg!)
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

    // Back "SAR" label (at seam x=0 / 512)
    [0, 512].forEach(bx => {
      ctx.fillStyle = '#111827';
      ctx.fillRect(bx - 42, 66, 84, 42);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('SAR', bx, 88);
    });
  } else if (style === 'jacket') {
    // Open front zip-jacket revealing inner crew-neck tee (like image_(1).jpg!)
    ctx.fillStyle = innerShirt || '#e2e8f0';
    ctx.fillRect(fx - 36, 0, 72, 256);
    // Jacket lapels & zipper trim
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(fx - 42, 0, 8, 256);
    ctx.fillRect(fx + 34, 0, 8, 256);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(fx - 37, 20, 3, 220);
    ctx.fillRect(fx + 34, 20, 3, 220);
  } else {
    // Casual shirt / tunic collar & subtle chest seam
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.arc(fx, 0, 34, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(fx, 0, 38, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }

  // Optional disaster grime / rubble dust smudges on victim clothes
  if (dirt) {
    ctx.fillStyle = 'rgba(54, 46, 38, 0.34)';
    ctx.beginPath(); ctx.ellipse(fx - 48, 175, 28, 18, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(fx + 52, 130, 22, 15, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(fx + 10, 215, 34, 14, 0.1, 0, Math.PI * 2); ctx.fill();
  }

  // Trauma crimson blood marks on torso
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

// Small crisp canvas label texture for SAR helmet plate & Pos Triage sign (auto-fits width cleanly!)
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
// 4. MULTI-LAYERED SCULPTED HAIR, FOLDED INDONESIAN HIJAB & SAR HELMET
// ============================================================================
function addHairStyle(headGroup, style, colorHex) {
  const hairMat = mat(colorHex, 0.68, 0.05);

  if (style === 'short_spiky' || style === 'child_messy') {
    // Main sculpted cranium hair volume (cleanly above brows in front, wrapping down to nape in back)
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.368, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
      hairMat
    );
    cap.scale.set(1.03, 1.02, 1.02);
    cap.rotation.x = -0.54;
    cap.castShadow = true;
    headGroup.add(cap);

    // Back nape hair layer for fuller silhouette from side/rear
    const nape = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 14), hairMat);
    nape.scale.set(0.96, 0.84, 0.72);
    nape.position.set(0, -0.04, -0.14);
    headGroup.add(nape);

    // Multi-layered sculpted jagged front fringe (like content_(1).png & image_(7).jpg!)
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

    // Sculpted spiky crown silhouette tufts (visible from all 360°!)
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

    // Tapered cheek-framing sideburns
    [-1, 1].forEach(s => {
      const sb = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.15, 7), hairMat);
      sb.position.set(s * 0.32, 0.04, 0.11);
      sb.rotation.set(Math.PI, 0, -s * 0.18);
      headGroup.add(sb);
    });

    // Extra playful cowlick for JumpSTART pediatric kids!
    if (style === 'child_messy') {
      const ahoge = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 7), hairMat);
      ahoge.position.set(0.05, 0.42, 0.04);
      ahoge.rotation.z = -0.48;
      headGroup.add(ahoge);
    }
  } else if (style === 'ponytail') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.368, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    cap.scale.set(1.04, 1.02, 1.03);
    cap.rotation.x = -0.52;
    cap.castShadow = true;
    headGroup.add(cap);

    // Fuller rounded back hair bun base
    const backVol = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), hairMat);
    backVol.scale.set(0.98, 0.92, 0.80);
    backVol.position.set(0, -0.02, -0.12);
    headGroup.add(backVol);

    // Sleek flush-curved parted anime bangs (smoothly hugging forehead contour!)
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

    // Soft side temple strands framing cheeks cleanly
    [-1, 1].forEach(s => {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.17, 6, 10), hairMat);
      lock.position.set(s * 0.31, 0.01, 0.12);
      lock.rotation.set(0.10, 0, s * 0.12);
      headGroup.add(lock);
    });

    // Articulated bouncy teardrop ponytail pivot!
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
  } else if (style === 'hijab') {
    // Authentic Folded Indonesian Medical Hijab (matching content_(3).png!)
    const hijabMat = mat(colorHex, 0.72, 0.02, { side: THREE.DoubleSide });
    const innerCiputMat = mat(new THREE.Color(colorHex).multiplyScalar(0.84), 0.78, 0.02);

    // 1. Subtle inner underscarf (ciput) peeking neatly across upper forehead
    const ciput = new THREE.Mesh(
      new THREE.TorusGeometry(0.305, 0.032, 10, 26, Math.PI * 1.15),
      innerCiputMat
    );
    ciput.position.set(0, 0.04, 0.175);
    ciput.rotation.z = -0.08;
    headGroup.add(ciput);

    // 2. Graceful open-front sculpted hijab hood (open cutout faces +Z!)
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.388, 30, 24, 0, Math.PI * 2, Math.PI * 0.31, Math.PI * 0.69),
      hijabMat
    );
    hood.rotation.x = Math.PI / 2;
    hood.scale.set(1.03, 1.04, 1.06);
    hood.position.set(0, 0.015, -0.02);
    hood.castShadow = true;
    headGroup.add(hood);

    // 3. Soft folded hijab face-framing cowl rim (snug around cheeks & chin, 0% eye occlusion)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.048, 12, 28), hijabMat);
    rim.position.set(0, 0.005, 0.185);
    rim.scale.set(1.01, 1.04, 0.78);
    headGroup.add(rim);

    // 4. Chin-tuck fold band wrapping neatly under the jawline
    const chinWrap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.046, 10, 20, Math.PI * 1.1), hijabMat);
    chinWrap.rotation.set(Math.PI / 2 + 0.35, 0, Math.PI * 0.95);
    chinWrap.position.set(0, -0.24, 0.06);
    headGroup.add(chinWrap);

    // 5. Layered diagonal shoulder drape shawl (stays tucked neatly above vest emblems!)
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
    // High-Detail Basarnas Orange Safety Helmet (matching image_(6).jpg, image_(13).jpg, content_(3).png!)
    const helmMat = mat('#f97316', 0.32, 0.16);
    const darkMat = mat('#1e293b', 0.48, 0.25);
    const underHairMat = mat('#1e1b24', 0.72, 0.04);

    // Back-only nape hair & sideburns under helmet (NEVER crosses front face/eyes!)
    const backNape = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14), underHairMat);
    backNape.scale.set(1.02, 0.88, 0.78);
    backNape.position.set(0, -0.02, -0.13);
    headGroup.add(backNape);

    [-1, 1].forEach(s => {
      const sb = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.11, 5, 8), underHairMat);
      sb.position.set(s * 0.31, 0.04, 0.07);
      headGroup.add(sb);
    });

    // Main sculpted orange rescue helmet shell (sits cleanly above brows!)
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.398, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.49),
      helmMat
    );
    dome.position.y = 0.105;
    dome.castShadow = true;
    headGroup.add(dome);

    // Smooth rounded structural center ridge crest
    const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.46, 8, 12), helmMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.set(0, 0.465, -0.02);
    headGroup.add(ridge);

    // Beveled perimeter rim + front sun visor brim
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.388, 0.032, 8, 26), helmMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.115;
    headGroup.add(rim);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.036, 0.18), helmMat);
    visor.position.set(0, 0.12, 0.35);
    visor.rotation.x = 0.14;
    headGroup.add(visor);

    // Crisp "SAR" front helmet badge plate (positioned cleanly BELOW goggles & strap, 100% legible!)
    const sarPlateMat = new THREE.MeshStandardMaterial({
      map: createPlateTexture('SAR', '#111827', '#f8fafc', '#fb923c'),
      roughness: 0.4,
      metalness: 0.1
    });
    const sarPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.03), sarPlateMat);
    sarPlate.position.set(0, 0.21, 0.395);
    sarPlate.rotation.x = -0.15;
    headGroup.add(sarPlate);

    // Mounted black safety goggles resting cleanly on upper helmet brow (above SAR plate!)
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

    // Side tactical LED headlamp glowing bright warm-yellow!
    const lampBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.075, 0.10), darkMat);
    lampBody.position.set(0.36, 0.23, 0.12);
    const led = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 2.6, roughness: 0.15 })
    );
    led.rotation.x = Math.PI / 2;
    led.position.set(0.36, 0.23, 0.175);
    headGroup.add(lampBody, led);

    // Black helmet chin strap wrapping neatly around the jaw!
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

// ============================================================================
// 5. CORE HIGH-DETAIL ARTICULATED CHIBI 3D CHARACTER BUILDER (~2.85 HEADS)
// ============================================================================
export function createChibiCharacter(spec) {
  const {
    id = 'char',
    name = 'Chibi',
    role = 'victim',        // 'nakes' | 'sar' | 'victim'
    scale = 1.0,            // 0.72–0.76 for pediatric JumpSTART kids
    skin = '#f0be96',
    shirt = '#2563eb',
    innerShirt = null,
    sleeveColor = null,
    pants = '#1e3a5f',
    shoes = '#f1f5f9',
    shoeSole = '#334155',
    hairStyle = 'short_spiky',
    hairColor = '#1f1d24',
    expression = 'calm',
    eyelashes = false,
    headBandage = false,
    armBandage = false,
    armSling = false,
    legSplint = false,
    bloodStain = false,
    soot = false,
    bruise = false,
    tears = false,
    beard = false,
    medicalVest = false,
    stethoscope = false,
    idBadge = false,
    latexGloves = false,
    sarGear = false,
    modestTunic = false,
    openJacket = false,
    hoodie = false
  } = spec;

  const root = new THREE.Group();
  root.userData = { id, name, role, spec, pose: 'idle', lsiGear: null };

  const rig = new THREE.Group();
  root.add(rig);

  const skinMat = mat(skin, 0.65, 0.02);
  const pantsMat = mat(pants, 0.74, 0.04);
  const shoeMat = mat(shoes, 0.48, 0.08);
  const soleMat = mat(shoeSole, 0.85, 0.04);
  const whiteMat = mat('#f8fafc', 0.55, 0.02);
  const darkBeltMat = mat('#1e293b', 0.52, 0.22);
  const redCrossMat = mat('#ef4444', 0.42, 0.05);
  const sleeveMat = mat(sleeveColor || shirt, 0.66, 0.04);

  // Canvas-textured torso material (with V-neck, pockets, zippers, "SAR", grime, blood!)
  const torsoTex = createTorsoTexture({
    baseColor: shirt,
    innerShirt: innerShirt || (medicalVest ? '#f1f5f9' : '#e2e8f0'),
    style: sarGear ? 'sar' : (medicalVest ? 'vest' : (openJacket ? 'jacket' : (role === 'nakes' ? 'scrub' : 'casual'))),
    bloodStain,
    dirt: soot
  });
  const torsoMat = new THREE.MeshStandardMaterial({
    map: torsoTex,
    roughness: 0.68,
    metalness: 0.04
  });

  // ---- HIPS / PELVIS (y = 0.72 so detailed boots rest cleanly on y = 0.00) ----
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.72;
  rig.add(pelvis);

  const hipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.225, 18, 12), pantsMat);
  hipMesh.scale.set(1.06, 0.62, 0.82);
  hipMesh.position.y = 0.01;
  pelvis.add(hipMesh);

  // ---- TORSO (Tapered anatomical chibi torso, flattened slightly front-to-back) ----
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.04;
  pelvis.add(torsoPivot);

  const torsoGeo = modestTunic
    ? new THREE.CylinderGeometry(0.215, 0.295, 0.62, 22)
    : new THREE.CylinderGeometry(0.225, 0.215, 0.52, 22);
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  // Rotate PI so cylinder UV center u=0.5 faces +Z (front)!
  torsoMesh.rotation.y = Math.PI;
  torsoMesh.scale.set(1.06, 1.0, 0.78);
  torsoMesh.position.y = modestTunic ? 0.22 : 0.26;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoPivot.add(torsoMesh);

  // Rounded broad-chibi shoulder yoke
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(shirt, 0.66, 0.04));
  shoulderCap.scale.set(1.18, 0.44, 0.78);
  shoulderCap.position.y = 0.49;
  torsoPivot.add(shoulderCap);

  // Defined chibi neck connecting torso to sculpted head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.098, 0.14, 14), skinMat);
  neck.position.y = 0.56;
  torsoPivot.add(neck);

  // Belt for civilian trousers / vests / SAR
  if (!modestTunic || medicalVest || sarGear) {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.224, 0.228, 0.068, 20), darkBeltMat);
    belt.scale.set(1.06, 1.0, 0.80);
    belt.position.y = 0.05;
    torsoPivot.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.058, 0.03), mat('#cbd5e1', 0.28, 0.78));
    buckle.position.set(0, 0.05, 0.185);
    torsoPivot.add(buckle);
  }

  // ---- 3D INDONESIAN MEDICAL VEST DETAILS (matching image_(13).jpg & content_(3).png!) ----
  if (medicalVest) {
    const vestTrimMat = mat(new THREE.Color(shirt).multiplyScalar(0.82), 0.62, 0.06);

    // Sculpted vest collar lapels
    [-1, 1].forEach(s => {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.13, 0.045), vestTrimMat);
      lapel.position.set(s * 0.095, 0.45, 0.155);
      lapel.rotation.z = s * 0.28;
      torsoPivot.add(lapel);
    });

    // 4 Beveled 3D Tactical Utility Pockets (2 lower hip, 2 chest)
    [-0.105, 0.105].forEach(px => {
      const lowPock = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.105, 0.042), vestTrimMat);
      lowPock.position.set(px, 0.16, 0.175);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.048), mat('#93c5fd', 0.5));
      flap.position.set(px, 0.205, 0.178);
      torsoPivot.add(lowPock, flap);
    });

    // Crisp White Medical Cross Emblem on Left Chest (just like content_(3).png & image_(13).jpg!)
    const crossBg = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.02), mat('#1d4ed8', 0.5));
    crossBg.position.set(-0.105, 0.34, 0.18);
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.068, 0.026), whiteMat);
    cv.position.set(-0.105, 0.34, 0.186);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.024, 0.026), whiteMat);
    ch.position.set(-0.105, 0.34, 0.186);
    torsoPivot.add(crossBg, cv, ch);

    // Side tactical medic hip pouch
    const hipPouch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.09), darkBeltMat);
    hipPouch.position.set(-0.23, 0.06, 0.03);
    torsoPivot.add(hipPouch);
  }

  // Laminated Nakes ID Badge + Clip
  if (idBadge) {
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.108, 0.018), whiteMat);
    badge.position.set(0.105, 0.33, 0.188);
    const photo = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.038, 0.02), mat('#38bdf8', 0.4));
    photo.position.set(0.092, 0.345, 0.191);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.022, 0.024), mat('#0284c7', 0.35));
    clip.position.set(0.105, 0.388, 0.191);
    torsoPivot.add(badge, photo, clip);
  }

  // Detailed 3D Stethoscope draped around collar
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

  // Open Jacket / Hoodie Collar & Back Hood
  if (hoodie || openJacket) {
    const hoodMat = mat(shirt, 0.72, 0.04);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.042, 8, 18), hoodMat);
    collar.rotation.x = Math.PI / 2 + 0.15;
    collar.position.set(0, 0.51, -0.02);
    torsoPivot.add(collar);
    if (hoodie) {
      const backHood = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hoodMat);
      backHood.scale.set(1.25, 0.65, 0.75);
      backHood.position.set(0, 0.46, -0.16);
      torsoPivot.add(backHood);
    }
  }

  // ---- DETAILED SAR BASARNAS TACTICAL HARNESS, POUCHES & BACKPACK ----
  if (sarGear) {
    // 3D black harness shoulder straps
    [-0.12, 0.12].forEach(sx => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.36), darkBeltMat);
      strap.position.set(sx, 0.29, -0.01);
      torsoPivot.add(strap);
    });

    // Side utility belt pouches
    [-0.21, -0.11, 0.11, 0.21].forEach(px => {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.07), darkBeltMat);
      pouch.position.set(px, 0.06, Math.abs(px) > 0.15 ? 0.06 : 0.175);
      torsoPivot.add(pouch);
    });

    // Sculpted 3D Tactical Rescue Backpack with rounded top & white medical cross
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

    // Shoulder walkie-talkie radio & whip antenna
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.10, 0.04), mat('#0f172a', 0.4, 0.3));
    radio.position.set(0.14, 0.44, 0.15);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.24, 6), darkBeltMat);
    ant.position.set(0.13, 0.59, -0.23);
    torsoPivot.add(radio, ant);
  }

  // ---- SCULPTED ANIME-CHIBI HEAD (y = 0.86 -> ~2.85 heads tall!) ----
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

  // Sculpted Chibi Ears (tucked cleanly when not covered by hijab)
  if (hairStyle !== 'hijab') {
    [-1, 1].forEach(s => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), skinMat);
      ear.scale.set(0.55, 1.05, 0.72);
      ear.position.set(s * 0.34, -0.02, -0.01);
      headGroup.add(ear);
    });
  }

  // Layered Hair / Folded Hijab / Detailed SAR Helmet
  addHairStyle(headGroup, hairStyle, hairColor);

  // 3D Raised White Forehead Bandage Wrap with rear knot tails (like content_(1).png!)
  if (headBandage) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.322, 0.032, 8, 26), whiteMat);
    band.rotation.x = Math.PI / 2 - 0.14;
    band.position.set(0, 0.16, 0.01);
    headGroup.add(band);
    // Crimson seep dot on 3D bandage
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), mat('#dc2626', 0.4));
    spot.scale.set(1.2, 0.7, 0.5);
    spot.position.set(0.11, 0.15, 0.32);
    headGroup.add(spot);
  }

  // ---- TWO-SEGMENT ARTICULATED ARMS (Shoulder Pivot -> Elbow Pivot -> Hand) ----
  function makeArm(side) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.285, 0.44, 0);

    // Shoulder puff & upper arm sleeve
    const shCap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), sleeveMat);
    shCap.castShadow = true;
    armPivot.add(shCap);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.14, 6, 12), sleeveMat);
    upperArm.position.y = -0.10;
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    // Medical Cross Patch on Nakes & SAR upper sleeves (matching image_(6).jpg & content_(3).png!)
    if ((role === 'nakes' || role === 'sar') && side === 1) {
      const badgeC = role === 'sar' ? whiteMat : whiteMat;
      const patchBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.076, 0.076, 0.075, 12, 1, false, side > 0 ? 0.8 : -2.2, 1.4),
        role === 'sar' ? darkBeltMat : mat('#1d4ed8', 0.5)
      );
      patchBase.position.y = -0.09;
      armPivot.add(patchBase);
      const cr1 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.062, 0.022), role === 'sar' ? redCrossMat : badgeC);
      cr1.position.set(side * 0.076, -0.09, 0);
      const cr2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.062), role === 'sar' ? redCrossMat : badgeC);
      cr2.position.set(side * 0.076, -0.09, 0);
      armPivot.add(cr1, cr2);
    }

    // Elbow Pivot for crisp bending in walk, kneel, crouch, carry, and sling poses!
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

    if (armBandage && side === 1) {
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.11, 12), whiteMat);
      wrap.position.y = -0.095;
      elbowPivot.add(wrap);
      const bDot = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.035, 0.025), mat('#dc2626', 0.4));
      bDot.position.set(0.055, -0.095, 0.02);
      elbowPivot.add(bDot);
    }

    // Sculpted hand with thumb nub (blue nitrile gloves for Nakes, black rescue gloves for SAR!)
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

    armPivot.userData.elbow = elbowPivot;
    return armPivot;
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torsoPivot.add(leftArm, rightArm);

  // Optional white triangular arm sling for injured victim (like image_(13).jpg!)
  if (armSling) {
    const sling = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.11), whiteMat);
    sling.position.set(0.04, 0.18, 0.22);
    sling.rotation.z = 0.18;
    torsoPivot.add(sling);
  }

  // ---- TWO-SEGMENT ARTICULATED LEGS (Hip Pivot -> Knee Pivot -> Detailed Boot) ----
  function makeLeg(side) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.125, -0.01, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.20, 6, 12), pantsMat);
    thigh.position.y = -0.15;
    thigh.castShadow = true;
    legPivot.add(thigh);

    // Tactical cargo thigh pocket for SAR / Nakes
    if (sarGear || medicalVest) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.09), mat(new THREE.Color(pants).multiplyScalar(0.85), 0.7));
      pocket.position.set(side * 0.085, -0.16, 0.01);
      legPivot.add(pocket);
    }

    // Knee Pivot for realistic kneeling, crouching, sitting & walking!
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

    if (legSplint && side === 1) {
      // Sculpted white plaster leg cast + foot wrap (like image_(1).jpg!)
      const cast = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.26, 14), whiteMat);
      cast.position.y = -0.17;
      kneePivot.add(cast);
    }

    // Detailed Chunky Tactical Boot / Sneaker (upper vamp + ankle collar + lug sole!)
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

    legPivot.userData.knee = kneePivot;
    return legPivot;
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  pelvis.add(leftLeg, rightLeg);

  // ---- ATTACHABLE 3D CLINICAL LSI GEAR GROUP ----
  const lsiGroup = new THREE.Group();
  lsiGroup.visible = false;
  torsoPivot.add(lsiGroup);

  // 1) CAT Tourniquet (black-red tactical strap + windlass rod around right thigh)
  const tqMesh = new THREE.Group();
  const tqStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.085, 14), mat('#0f172a', 0.45));
  const tqRed = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.035), mat('#ef4444', 0.35));
  tqStrap.position.set(0.125, -0.18, 0);
  tqRed.position.set(0.125, -0.18, 0.095);
  tqMesh.add(tqStrap, tqRed);
  tqMesh.visible = false;
  lsiGroup.add(tqMesh);

  // 2) Pelvic Binder (wide tactical white-blue pelvic compression wrap)
  const binderMesh = new THREE.Group();
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.275, 0.18, 20), whiteMat);
  bBase.scale.set(1.06, 1, 0.84);
  const bBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.276, 0.280, 0.065, 20), mat('#2563eb', 0.4));
  bBelt.scale.set(1.06, 1, 0.84);
  bBase.position.y = 0.04;
  bBelt.position.y = 0.04;
  binderMesh.add(bBase, bBelt);
  binderMesh.visible = false;
  lsiGroup.add(binderMesh);

  // 3) Needle Chest Decompression Valve + Translucent Cyan O2 Mask
  const chestMesh = new THREE.Group();
  const valve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.046, 0.075, 12),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.85, roughness: 0.25 })
  );
  valve.rotation.x = Math.PI / 2;
  valve.position.set(-0.095, 0.34, 0.205);
  const o2Mask = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.125, 12),
    new THREE.MeshStandardMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.72, roughness: 0.2 })
  );
  o2Mask.rotation.x = -Math.PI / 2;
  o2Mask.position.set(0, 0.78, 0.355);
  chestMesh.add(valve, o2Mask);
  chestMesh.visible = false;
  lsiGroup.add(chestMesh);

  // ---- OPTIONAL SAR HANDHELD FOLDING STRETCHER (carried cleanly in front!) ----
  const heldStretcher = createVelbedProp(true);
  heldStretcher.scale.setScalar(0.62);
  heldStretcher.rotation.set(0.18, Math.PI / 2, 0);
  heldStretcher.position.set(0, 0.14, 0.50);
  heldStretcher.visible = false;
  torsoPivot.add(heldStretcher);

  rig.scale.setScalar(scale);

  root.userData.parts = {
    rig, pelvis, torsoPivot, headGroup,
    leftArm, rightArm,
    leftElbow: leftArm.userData.elbow,
    rightElbow: rightArm.userData.elbow,
    leftLeg, rightLeg,
    leftKnee: leftLeg.userData.knee,
    rightKnee: rightLeg.userData.knee,
    lsiGroup, tqMesh, binderMesh, chestMesh, heldStretcher
  };

  return root;
}

// ============================================================================
// 6. PROCEDURAL 60 FPS TWO-SEGMENT CHIBI ANIMATION CONTROLLER
// ============================================================================
export function animateChibi(charRoot, mode, t, opts = {}) {
  const p = charRoot.userData.parts;
  if (!p) return;

  const {
    rig, pelvis, torsoPivot, headGroup,
    leftArm, rightArm, leftElbow, rightElbow,
    leftLeg, rightLeg, leftKnee, rightKnee,
    heldStretcher
  } = p;
  const rr = opts.rr || 20;

  // Cleanly reset all joints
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
  } else if (mode === 'walk' || mode === 'stretcher') {
    const speed = mode === 'stretcher' ? 6.5 : 8.2;
    const cyc = t * speed;
    const swing = Math.sin(cyc);
    const bounce = Math.abs(Math.cos(cyc));

    pelvis.position.y = 0.72 + bounce * 0.075;
    pelvis.rotation.z = swing * 0.045;
    torsoPivot.rotation.x = 0.10;
    headGroup.rotation.z = -swing * 0.04;

    // Articulated thigh swing + natural trailing knee flexion!
    leftLeg.rotation.x = swing * 0.62;
    rightLeg.rotation.x = -swing * 0.62;
    leftKnee.rotation.x = Math.max(0, -swing) * 0.65 + 0.10;
    rightKnee.rotation.x = Math.max(0, swing) * 0.65 + 0.10;

    if (mode === 'stretcher') {
      heldStretcher.visible = true;
      leftArm.rotation.set(-0.78, 0.08, 0.06);
      rightArm.rotation.set(-0.78, -0.08, -0.06);
      leftElbow.rotation.set(-0.62, 0, 0);
      rightElbow.rotation.set(-0.62, 0, 0);
    } else {
      leftArm.rotation.x = -swing * 0.56;
      rightArm.rotation.x = swing * 0.56;
      leftElbow.rotation.x = -0.35 - Math.max(0, swing) * 0.35;
      rightElbow.rotation.x = -0.35 - Math.max(0, -swing) * 0.35;
    }

    if (headGroup.userData.ponytail) {
      headGroup.userData.ponytail.rotation.x = 0.22 + bounce * 0.28;
    }
  } else if (mode === 'kneel') {
    // Realistic Heroic One-Knee Kneel / Clinical Treatment (matching image_(6).jpg & content_(3).png!)
    const act = Math.sin(t * 5.0);
    pelvis.position.y = 0.42;
    torsoPivot.rotation.x = 0.28 + act * 0.05;
    headGroup.rotation.x = -0.16;

    // Front left leg bent 90° foot planted; right knee bent down to ground!
    leftLeg.rotation.set(-1.35, 0.08, 0.06);
    leftKnee.rotation.set(1.42, 0, 0);
    rightLeg.rotation.set(0.32, -0.05, -0.04);
    rightKnee.rotation.set(1.45, 0, 0);

    // Expressive clinical examination / triage hand motion
    leftArm.rotation.set(-0.85 + act * 0.14, 0.18, 0.12);
    leftElbow.rotation.set(-0.55 - act * 0.12, 0, 0);
    rightArm.rotation.set(-0.85 - act * 0.14, -0.18, -0.12);
    rightElbow.rotation.set(-0.55 + act * 0.12, 0, 0);
  } else if (mode === 'seated') {
    // Seated delayed victim with bent knees & distressed breathing (matching image_(1).jpg & content_(1).png!)
    const breath = Math.sin(t * 2.8);
    pelvis.position.y = 0.18;
    torsoPivot.rotation.x = 0.14 + breath * 0.05;
    headGroup.rotation.x = 0.14 + breath * 0.04;
    headGroup.rotation.z = Math.sin(t * 1.4) * 0.05;

    leftLeg.rotation.set(-1.42, 0.16, 0.08);
    leftKnee.rotation.set(0.28, 0, 0);
    rightLeg.rotation.set(-1.36, -0.16, -0.08);
    rightKnee.rotation.set(0.45, 0, 0);

    leftArm.rotation.set(-0.22, 0, 0.24);
    leftElbow.rotation.set(-0.35, 0, 0);
    rightArm.rotation.set(-0.68 + breath * 0.05, -0.25, -0.10);
    rightElbow.rotation.set(-0.65, 0, 0);
  } else if (mode === 'supine_critical') {
    // Supine critical trauma on ground/velbed with live RR-synced chest heave!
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

    leftLeg.rotation.set(0.08, 0, 0.08);
    leftKnee.rotation.set(0.18, 0, 0);
    rightLeg.rotation.set(0.12, 0, -0.08);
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
}

export function setChibiLsiVisual(charRoot, lsiType) {
  const p = charRoot.userData.parts;
  if (!p) return;
  p.lsiGroup.visible = !!lsiType;
  p.tqMesh.visible = lsiType === 'tourniquet';
  p.binderMesh.visible = lsiType === 'pelvic';
  p.chestMesh.visible = lsiType === 'chest';
}

// ============================================================================
// 7. HIGH-DETAIL CHIBI 3D EMT PROPS (AMBULANCE, POS TRIAGE TENT, VELBED)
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

  // Main rear medical box with bevel-stepped roof cap
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.14, 2.25), white);
  box.position.set(0, 0.86, -0.25);
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.10, 2.12), white);
  roofCap.position.set(0, 1.46, -0.25);
  g.add(roofCap);

  // Rounded front cab + bumper + grille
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

  // Tactical blue + red emergency side stripes
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.17, 2.27), blue);
  stripe.position.set(0, 0.56, -0.25);
  g.add(stripe);

  // Windshield + side mirrors
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.44, 0.10), glass);
  windshield.position.set(0, 1.05, 1.30);
  windshield.rotation.x = -0.24;
  g.add(windshield);

  [-0.84, 0.84].forEach(mx => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.10), darkTrim);
    mirror.position.set(mx, 0.96, 1.36);
    g.add(mirror);
  });

  // Crisp 3D Red Cross on both sides
  [-0.82, 0.82].forEach(sx => {
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 0.14), red);
    cv.position.set(sx, 0.98, -0.32);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.48), red);
    ch.position.set(sx, 0.98, -0.32);
    g.add(cv, ch);
  });

  // Glowing Headlights
  const headLightMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 2.2 });
  [-0.52, 0.52].forEach(sx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), headLightMat);
    hl.position.set(sx, 0.56, 1.77);
    g.add(hl);
  });

  // Roof Emergency Lightbar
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

  // 4 Chunky Wheels with hubs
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

  // Base canvas walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.18, 2.3), canvasMat);
  walls.position.y = 0.59;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Open entrance recess with warm interior lighting & rolled side flaps
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.92, 0.12), warmGlow);
  door.position.set(0, 0.47, 1.11);
  g.add(door);

  [-0.68, 0.68].forEach(fx => {
    const flap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.96, 10), roofMat);
    flap.position.set(fx, 0.49, 1.16);
    g.add(flap);
  });

  // Symmetric A-Frame Gable Roof via ExtrudeGeometry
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

  // Corner metal frame poles & blue base/eave trim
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

  // Crisp "POS TRIAGE" banner plate + 3D Red Cross on front gable (like image_(13).jpg!)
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

  // Side medical supply crate prop
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.44), mat('#2563eb', 0.55));
  crate.position.set(-1.72, 0.21, 0.65);
  crate.castShadow = true;
  const crateLid = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.08, 0.48), mat('#f8fafc', 0.5));
  crateLid.position.set(-1.72, 0.44, 0.65);
  g.add(crate, crateLid);

  return g;
}

// ============================================================================
// 8. FULL ROSTER CATALOG (FAITHFUL TO CONCEPT ART + HD 16-BIT CAST!)
// ============================================================================
export const CHIBI_CATALOG = [
  // ---- RESPONDERS ----
  {
    id: 'nakes_male', category: 'RESPONDER', label: 'Nakes Pria', sub: 'Rompi Medis Biru · Stetoskop · ID',
    defaultPose: 'idle', role: 'nakes',
    skin: '#f0be96', shirt: '#1d4ed8', innerShirt: '#f8fafc', sleeveColor: '#f8fafc',
    pants: '#1e3a5f', shoes: '#1e293b', shoeSole: '#0f172a',
    hairStyle: 'short_spiky', hairColor: '#231b18', expression: 'focused',
    medicalVest: true, stethoscope: true, idBadge: true, latexGloves: true
  },
  {
    id: 'nakes_female', category: 'RESPONDER', label: 'Nakes Wanita (Ponytail)', sub: 'Rompi Medis · Ponytail Beranimasi',
    defaultPose: 'walk', role: 'nakes',
    skin: '#f2c4a0', shirt: '#2563eb', innerShirt: '#f8fafc', sleeveColor: '#f8fafc',
    pants: '#1e3a5f', shoes: '#1e293b', shoeSole: '#0f172a',
    hairStyle: 'ponytail', hairColor: '#3f271e', expression: 'calm', eyelashes: true,
    medicalVest: true, stethoscope: true, idBadge: true, latexGloves: true
  },
  {
    id: 'nakes_hijab', category: 'RESPONDER', label: 'Nakes Wanita (Hijab)', sub: 'Hijab Lipat Putih · Rompi Biru · Celana Putih',
    defaultPose: 'kneel', role: 'nakes',
    skin: '#eab68e', shirt: '#2563eb', innerShirt: '#ffffff', sleeveColor: '#f8fafc',
    pants: '#f1f5f9', shoes: '#f8fafc', shoeSole: '#1e293b',
    hairStyle: 'hijab', hairColor: '#f8fafc', expression: 'calm', eyelashes: true,
    medicalVest: true, stethoscope: true, idBadge: true
  },
  {
    id: 'sar_orange', category: 'RESPONDER', label: 'Tim SAR (Basarnas)', sub: 'Jumpsuit Oranye · Helm SAR + Goggles · Tandu',
    defaultPose: 'stretcher', role: 'sar',
    skin: '#e7b38a', shirt: '#ea580c', sleeveColor: '#ea580c',
    pants: '#c2410c', shoes: '#1e293b', shoeSole: '#090d16',
    hairStyle: 'sar_helmet', hairColor: '#f97316', expression: 'focused',
    sarGear: true
  },

  // ---- GREEN WALKING WOUNDED ----
  {
    id: 'vic_green_budi', category: 'HIJAU (MINOR)', label: 'Tn. Budi (Jaket Hijau)', sub: 'Walking Wounded · Jaket Terbuka · Perban',
    defaultPose: 'walk', role: 'victim',
    skin: '#f0be96', shirt: '#3f7d20', innerShirt: '#cbd5e1',
    pants: '#283548', shoes: '#475569', shoeSole: '#e2e8f0',
    hairStyle: 'short_spiky', hairColor: '#3a2418', expression: 'worried',
    openJacket: true, hoodie: true, armBandage: true, bruise: true
  },
  {
    id: 'vic_green_sari', category: 'HIJAU (MINOR)', label: 'Ny. Sari (Hijab Kuning)', sub: 'Walking Wounded · Tunik Plum · Perban Lengan',
    defaultPose: 'walk', role: 'victim',
    skin: '#ebb790', shirt: '#7e3a62', pants: '#27272a', shoes: '#475569', shoeSole: '#1e293b',
    hairStyle: 'hijab', hairColor: '#eab308', expression: 'worried', eyelashes: true,
    modestTunic: true, armBandage: true
  },
  {
    id: 'vic_green_rafa', category: 'ANAK (JumpSTART)', label: 'An. Rafa (8 th)', sub: 'Skala Chibi Anak (0.74x) · Walking',
    defaultPose: 'walk', role: 'victim', scale: 0.74,
    skin: '#f4c8a4', shirt: '#eab308', pants: '#1d4ed8', shoes: '#38bdf8', shoeSole: '#f8fafc',
    hairStyle: 'child_messy', hairColor: '#3b2418', expression: 'worried',
    armBandage: true, tears: true
  },

  // ---- YELLOW DELAYED ----
  {
    id: 'vic_yellow_hendra', category: 'KUNING (DELAYED)', label: 'Tn. Hendra (Fraktur)', sub: 'Duduk Meringis · Perban Kepala · Gips Kaki',
    defaultPose: 'seated', role: 'victim',
    skin: '#eab68d', shirt: '#475569', pants: '#334155', shoes: '#3f2e21', shoeSole: '#1c1917',
    hairStyle: 'short_spiky', hairColor: '#231c18', expression: 'pain',
    headBandage: true, legSplint: true, soot: true, bruise: true
  },
  {
    id: 'vic_yellow_dodi', category: 'KUNING (DELAYED)', label: 'Tn. Dodi (Lansia)', sub: 'Jenggot Perak · Bidai Kaki · Re-Triase',
    defaultPose: 'seated', role: 'victim',
    skin: '#e5b28b', shirt: '#2563eb', innerShirt: '#f1f5f9',
    pants: '#475569', shoes: '#3f2e21', shoeSole: '#1c1917',
    hairStyle: 'elder', hairColor: '#cbd5e1', expression: 'pain',
    openJacket: true, beard: true, legSplint: true, soot: true
  },

  // ---- RED IMMEDIATE ----
  {
    id: 'vic_red_wahyu', category: 'MERAH (IMMEDIATE)', label: 'Tn. Wahyu (Hemoragi)', sub: 'Supine Kritis · Perdarahan Arteri (TQ)',
    defaultPose: 'supine_critical', role: 'victim', defaultLsi: 'tourniquet',
    skin: '#e9b794', shirt: '#3f6212', pants: '#1e3a5f', shoes: '#3f2e21', shoeSole: '#1c1917',
    hairStyle: 'short_spiky', hairColor: '#1f1d24', expression: 'gasping',
    headBandage: true, bloodStain: true, soot: true, bruise: true
  },
  {
    id: 'vic_red_lina', category: 'MERAH (IMMEDIATE)', label: 'Ny. Lina (Pneumothorax)', sub: 'Takipnea RR 38 · Dekompresi Dada',
    defaultPose: 'supine_critical', role: 'victim', defaultLsi: 'chest',
    skin: '#efd0b6', shirt: '#6d28d9', pants: '#334155', shoes: '#3f2e21', shoeSole: '#1c1917',
    hairStyle: 'ponytail', hairColor: '#3b2418', expression: 'gasping', eyelashes: true,
    headBandage: true, soot: true, bruise: true
  },
  {
    id: 'vic_red_nisa', category: 'ANAK (JumpSTART)', label: 'An. Nisa (6 th · Apnea)', sub: 'Pediatric Chibi (0.70x) · 5 Napas Buatan',
    defaultPose: 'supine_critical', role: 'victim', scale: 0.70, defaultLsi: 'chest',
    skin: '#f2c7a4', shirt: '#facc15', pants: '#2563eb', shoes: '#e2e8f0', shoeSole: '#475569',
    hairStyle: 'child_messy', hairColor: '#382218', expression: 'unconscious', eyelashes: true,
    soot: true
  },
  {
    id: 'vic_red_aisyah', category: 'MERAH (IMMEDIATE)', label: 'Ny. Aisyah (Crush Pelvis)', sub: 'Hijab Kuning · Pelvic Binder',
    defaultPose: 'supine_critical', role: 'victim', defaultLsi: 'pelvic',
    skin: '#e8b691', shirt: '#1e293b', pants: '#0f172a', shoes: '#1e293b', shoeSole: '#090d16',
    hairStyle: 'hijab', hairColor: '#eab308', expression: 'gasping', eyelashes: true,
    modestTunic: true, bloodStain: true, armBandage: true, soot: true
  },

  // ---- BLACK EXPECTANT ----
  {
    id: 'vic_black_karto', category: 'HITAM (EXPECTANT)', label: 'Tn. Karto (Expectant)', sub: 'Pucat Tidak Bergerak · Apnea',
    defaultPose: 'deceased', role: 'victim',
    skin: '#9ca3af', shirt: '#4b5563', pants: '#1f2937', shoes: '#111827', shoeSole: '#030712',
    hairStyle: 'elder', hairColor: '#9ca3af', expression: 'deceased',
    beard: false, soot: true
  }
];
