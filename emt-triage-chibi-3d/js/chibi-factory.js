/* ==========================================================================
   EMT Triage Chibi 3D — Stylized Articulated Character & Prop Factory
   Built with Three.js (ES Modules) — designed for crisp vinyl-toy / diorama
   chibi proportions (~2.25 heads tall), canvas-painted expressive anime/chibi
   faces, layered sculpted hair/hijab/helmets, and smooth 60 FPS procedural
   animations (walk, kneel/treat, carry stretcher, seated wince, supine RR
   chest-heave, and 3D clinical LSI equipment).
   ========================================================================== */
import * as THREE from '../vendor/three.module.min.js';

// Shared material helper for soft matte vinyl-toy / diorama shading
function mat(color, roughness = 0.62, metalness = 0.05, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra
  });
}

// ============================================================================
// 1. CANVAS-PAINTED EXPRESSIVE CHIBI FACE TEXTURE GENERATOR
// ============================================================================
const faceTextureCache = new Map();

function createChibiFaceTexture(opts = {}) {
  const {
    skin = '#f2c19b',
    expression = 'calm', // 'calm' | 'focused' | 'pain' | 'gasping' | 'unconscious' | 'deceased'
    blush = true,
    beard = false,
    soot = false,
    goggles = false,
    headBandage = false
  } = opts;

  const key = JSON.stringify(opts);
  if (faceTextureCache.has(key)) return faceTextureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Base skin fill across full UV sphere (front center is u=0.5 -> x=256, v=0.5 -> y=128)
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle warm shading gradient around chin/sides
  const rad = ctx.createRadialGradient(256, 126, 20, 256, 128, 120);
  rad.addColorStop(0, 'rgba(255,255,255,0.08)');
  rad.addColorStop(1, 'rgba(80,35,15,0.12)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 256);

  const cx = 256;
  const eyeY = 136;
  const eyeSpan = 29;

  // Optional dust/soot smudges for disaster victims
  if (soot) {
    ctx.fillStyle = 'rgba(42, 36, 32, 0.35)';
    ctx.beginPath(); ctx.ellipse(cx - 34, eyeY + 18, 14, 7, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 30, eyeY + 24, 11, 6, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(42, 36, 32, 0.25)';
    ctx.beginPath(); ctx.ellipse(cx + 18, eyeY - 22, 13, 6, 0.1, 0, Math.PI * 2); ctx.fill();
  }

  // Soft rosy cheeks (not for deceased)
  if (blush && expression !== 'deceased' && !goggles) {
    ctx.fillStyle = expression === 'pain' || expression === 'gasping'
      ? 'rgba(239, 100, 100, 0.24)'
      : 'rgba(244, 128, 138, 0.36)';
    ctx.beginPath(); ctx.ellipse(cx - 39, eyeY + 18, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 39, eyeY + 18, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Eyes & Eyebrows
  if (!goggles) {
    if (expression === 'unconscious' || expression === 'deceased') {
      // Closed peaceful/unresponsive eyes
      ctx.strokeStyle = '#1e1b24';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.arc(cx + s * eyeSpan, eyeY + 2, 12, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        // Worried/flat brows
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(cx + s * (eyeSpan - 11), eyeY - 15);
        ctx.lineTo(cx + s * (eyeSpan + 11), eyeY - 18);
        ctx.stroke();
        ctx.lineWidth = 5;
      });
    } else if (expression === 'pain') {
      // Tightly wincing > < distressed eyes
      ctx.strokeStyle = '#1e1b24';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      // Left eye >
      ctx.beginPath();
      ctx.moveTo(cx - eyeSpan - 11, eyeY - 8);
      ctx.lineTo(cx - eyeSpan + 9, eyeY + 1);
      ctx.lineTo(cx - eyeSpan - 11, eyeY + 9);
      ctx.stroke();
      // Right eye <
      ctx.beginPath();
      ctx.moveTo(cx + eyeSpan + 11, eyeY - 8);
      ctx.lineTo(cx + eyeSpan - 9, eyeY + 1);
      ctx.lineTo(cx + eyeSpan + 11, eyeY + 9);
      ctx.stroke();
      // Furrowed brows
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(cx - eyeSpan - 11, eyeY - 17); ctx.lineTo(cx - eyeSpan + 11, eyeY - 23);
      ctx.moveTo(cx + eyeSpan + 11, eyeY - 17); ctx.lineTo(cx + eyeSpan - 11, eyeY - 23);
      ctx.stroke();
      // Sweat drop
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(cx + 48, eyeY - 24);
      ctx.quadraticCurveTo(cx + 55, eyeY - 11, cx + 48, eyeY - 9);
      ctx.quadraticCurveTo(cx + 41, eyeY - 11, cx + 48, eyeY - 24);
      ctx.fill();
    } else {
      // Large glossy stylized chibi eyes (calm / focused / gasping)
      [-1, 1].forEach(s => {
        const ex = cx + s * eyeSpan;
        // White sclera base
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY + 1, 13.5, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dark expressive iris
        ctx.fillStyle = '#141422';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY + 1, 11, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        // Warm glowing lower iris crescent
        ctx.fillStyle = '#473659';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY + 6, 7.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp anime/chibi white specular catchlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex - 4, eyeY - 5, 4.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ex + 3.8, eyeY + 5.5, 2.2, 0, Math.PI * 2); ctx.fill();

        // Upper eyelash arc
        ctx.strokeStyle = '#0d0e16';
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, eyeY + 2, 14.2, 1.15 * Math.PI, 1.85 * Math.PI);
        ctx.stroke();

        // Eyebrows
        ctx.strokeStyle = beard ? '#94a3b8' : '#241b18';
        ctx.lineWidth = 4.0;
        ctx.beginPath();
        if (expression === 'focused') {
          ctx.moveTo(ex - s * 11, eyeY - 21);
          ctx.lineTo(ex + s * 11, eyeY - 25);
        } else if (expression === 'gasping') {
          ctx.moveTo(ex - s * 11, eyeY - 26);
          ctx.lineTo(ex + s * 11, eyeY - 20);
        } else {
          ctx.moveTo(ex - 10, eyeY - 23);
          ctx.quadraticCurveTo(ex, eyeY - 26, ex + 10, eyeY - 23);
        }
        ctx.stroke();
      });
    }
  }

  // Cute tiny nose highlight
  ctx.fillStyle = 'rgba(130, 68, 42, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, eyeY + 14, 3.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Elderly silver beard/mustache (before mouth so mouth shows cleanly)
  if (beard) {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(cx, eyeY + 35, 34, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(cx, eyeY + 24, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth expression
  ctx.strokeStyle = '#5c2b29';
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  if (expression === 'calm') {
    ctx.beginPath();
    ctx.arc(cx, eyeY + 22, 8.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (expression === 'focused') {
    ctx.beginPath();
    ctx.moveTo(cx - 8.5, eyeY + 27);
    ctx.lineTo(cx + 8.5, eyeY + 26);
    ctx.stroke();
  } else if (expression === 'pain') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.roundRect(cx - 10, eyeY + 22, 20, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 8, eyeY + 23, 16, 4);
  } else if (expression === 'gasping') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(cx, eyeY + 28, 9.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else {
    // unconscious / deceased slightly parted neutral line
    ctx.beginPath();
    ctx.moveTo(cx - 7.5, eyeY + 28);
    ctx.lineTo(cx + 7.5, eyeY + 28);
    ctx.stroke();
  }

  // Optional crisp white bandage strip painted on upper forehead (clear of brows)
  if (headBandage) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 62, 512, 22);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 82, 512, 4);
    // Small crimson wound spot on bandage
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(cx + 22, 73, 9, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  faceTextureCache.set(key, tex);
  return tex;
}

// ============================================================================
// 2. HAIR, HIJAB & SAR HELMET BUILDERS
// ============================================================================
function addHairStyle(headGroup, style, colorHex) {
  const hairMat = mat(colorHex, 0.72, 0.04);

  if (style === 'short_spiky' || style === 'child_messy') {
    // Back & crown cap tilted back so front hairline sits high above eyebrows (y ~ +0.21)
    // while back hair wraps neatly down to the nape (y ~ -0.26)
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.428, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat
    );
    cap.rotation.x = -0.58;
    cap.castShadow = true;
    headGroup.add(cap);

    // Sculpted high chibi bangs tufts along upper forehead (clear of eyes & brows)
    const tuftAngles = [-0.58, -0.29, 0.0, 0.29, 0.58];
    tuftAngles.forEach((ang, i) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 8), hairMat);
      tuft.position.set(Math.sin(ang) * 0.32, 0.28 + (i % 2) * 0.02, Math.cos(ang) * 0.31);
      tuft.rotation.x = Math.PI + 0.42;
      tuft.rotation.z = -ang * 0.7;
      headGroup.add(tuft);
    });

    // Sideburns framing cheeks above ears
    [-1, 1].forEach(s => {
      const sideburn = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.11, 5, 8), hairMat);
      sideburn.position.set(s * 0.36, 0.07, 0.12);
      sideburn.rotation.z = s * 0.15;
      headGroup.add(sideburn);
    });

    // Cute cowlick on top for kids
    if (style === 'child_messy') {
      const ahoge = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 7), hairMat);
      ahoge.position.set(0.04, 0.46, 0.02);
      ahoge.rotation.z = -0.45;
      headGroup.add(ahoge);
    }
  } else if (style === 'ponytail') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.428, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
      hairMat
    );
    cap.rotation.x = -0.54;
    cap.castShadow = true;
    headGroup.add(cap);

    // High swept forehead bangs + delicate temple locks framing face cleanly
    [-1, 1].forEach(s => {
      const topBang = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.13, 6, 10), hairMat);
      topBang.position.set(s * 0.16, 0.28, 0.29);
      topBang.rotation.z = s * 0.72;
      topBang.rotation.x = 0.28;
      headGroup.add(topBang);

      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.16, 6, 10), hairMat);
      sideLock.position.set(s * 0.34, 0.02, 0.17);
      sideLock.rotation.z = s * 0.12;
      headGroup.add(sideLock);
    });

    // Articulated bouncy ponytail pivot!
    const ponyPivot = new THREE.Group();
    ponyPivot.position.set(0, 0.06, -0.40);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 8, 16), mat('#e2e8f0', 0.4));
    tie.rotation.x = Math.PI / 2;
    ponyPivot.add(tie);

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 8, 12), hairMat);
    tail.position.set(0, -0.17, -0.09);
    tail.rotation.x = 0.45;
    tail.castShadow = true;
    ponyPivot.add(tail);

    headGroup.add(ponyPivot);
    headGroup.userData.ponytail = ponyPivot;
  } else if (style === 'hijab') {
    // Open-front spherical hood rotated so the circular face cutout points directly along +Z!
    const hijabMat = mat(colorHex, 0.70, 0.03, { side: THREE.DoubleSide });
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.442, 28, 22, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.68),
      hijabMat
    );
    hood.rotation.x = Math.PI / 2;
    hood.position.set(0, 0.01, -0.015);
    hood.castShadow = true;
    headGroup.add(hood);

    // Soft face-framing front hijab rim torus around the cutout (zero eye/face occlusion!)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.052, 12, 28), hijabMat);
    rim.position.set(0, 0.005, 0.215);
    rim.scale.set(1.0, 1.02, 0.78);
    headGroup.add(rim);

    // Neat flowing neck & upper-shoulder shawl (stays tucked clear of chest stethoscope/badge)
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.34, 0.22, 20), hijabMat);
    drape.position.set(0, -0.35, -0.05);
    drape.scale.set(1.05, 1.0, 0.85);
    drape.castShadow = true;
    headGroup.add(drape);
  } else if (style === 'elder') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.422, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.50),
      hairMat
    );
    cap.rotation.x = -0.62;
    headGroup.add(cap);
    // Side tufts for grandfather look
    [-1, 1].forEach(s => {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), hairMat);
      tuft.position.set(s * 0.36, 0.02, 0.03);
      headGroup.add(tuft);
    });
    // 3D Chin Beard puff
    const beardMesh = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), hairMat);
    beardMesh.scale.set(1.1, 0.58, 0.65);
    beardMesh.position.set(0, -0.27, 0.22);
    headGroup.add(beardMesh);
  } else if (style === 'cap') {
    const capMat = mat('#2563eb', 0.6);
    const hairUnder = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.50),
      hairMat
    );
    hairUnder.rotation.x = -0.58;
    headGroup.add(hairUnder);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.435, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
      capMat
    );
    dome.position.y = 0.08;
    dome.castShadow = true;
    headGroup.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.045, 20, 1, false, -Math.PI * 0.4, Math.PI * 0.8), capMat);
    brim.position.set(0, 0.13, 0.16);
    brim.rotation.x = 0.15;
    headGroup.add(brim);
  } else if (style === 'sar_helmet') {
    const helmMat = mat('#f97316', 0.35, 0.15);
    const darkMat = mat('#1e293b', 0.45, 0.25);

    // Sculpted SAR Safety Helmet
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.455, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
      helmMat
    );
    dome.position.y = 0.05;
    dome.castShadow = true;
    headGroup.add(dome);

    // Helmet rim + ridge
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 8, 24), helmMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.07;
    headGroup.add(rim);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.22), helmMat);
    visor.position.set(0, 0.09, 0.39);
    visor.rotation.x = 0.18;
    headGroup.add(visor);

    // Headlamp housing + Glowing LED Emitter
    const lampBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.10), darkMat);
    lampBox.position.set(0, 0.22, 0.42);
    headGroup.add(lampBox);

    const led = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.03, 12),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 2.2, roughness: 0.2 })
    );
    led.rotation.x = Math.PI / 2;
    led.position.set(0, 0.22, 0.475);
    headGroup.add(led);

    // Safety Goggles over eyes!
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.03, 8, 24), darkMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.y = -0.01;
    headGroup.add(strap);

    const gogFrame = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.12), darkMat);
    gogFrame.position.set(0, 0.0, 0.37);
    headGroup.add(gogFrame);

    const lensMat = mat('#0ea5e9', 0.12, 0.65, { emissive: '#0284c7', emissiveIntensity: 0.35 });
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.105, 0.04), lensMat);
    lens.position.set(0, 0.0, 0.425);
    headGroup.add(lens);
  }
}

// ============================================================================
// 3. CORE ARTICULATED CHIBI 3D CHARACTER BUILDER
// ============================================================================
export function createChibiCharacter(spec) {
  const {
    id = 'char',
    name = 'Chibi',
    role = 'victim',        // 'nakes' | 'sar' | 'victim'
    scale = 1.0,            // e.g. 0.72 for pediatric JumpSTART child!
    skin = '#f2c19b',
    shirt = '#2563eb',
    pants = '#1e3a5f',
    shoes = '#f1f5f9',
    hairStyle = 'short_spiky',
    hairColor = '#1f1d24',
    expression = 'calm',
    headBandage = false,
    armBandage = false,
    legSplint = false,
    bloodStain = false,
    soot = false,
    beard = false,
    stethoscope = false,
    idBadge = false,
    sarGear = false,
    modestTunic = false,
    hoodie = false
  } = spec;

  const root = new THREE.Group();
  root.userData = { id, name, role, spec, pose: 'idle', lsiGear: null };

  // Main body rig pivot (allows full supine rotation / kneeling drop smoothly!)
  const rig = new THREE.Group();
  root.add(rig);

  const skinMat = mat(skin, 0.68, 0.02);
  const shirtMat = mat(shirt, 0.65, 0.04);
  const pantsMat = mat(pants, 0.72, 0.04);
  const shoeMat = mat(shoes, 0.5, 0.08);
  const whiteMat = mat('#f8fafc', 0.55, 0.02);
  const redCrossMat = mat('#ef4444', 0.45, 0.05);

  // ---- HIPS / PELVIS ----
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.56;
  rig.add(pelvis);

  // Solid rounded hip/pelvis connector (eliminates any hollow gap under shirts/tunics)
  const hipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 12), pantsMat);
  hipMesh.scale.set(1.06, 0.68, 0.94);
  hipMesh.position.y = 0.02;
  pelvis.add(hipMesh);

  // ---- TORSO (Chunky tapered chibi body) ----
  const torsoPivot = new THREE.Group();
  pelvis.add(torsoPivot);

  const torsoGeo = modestTunic
    ? new THREE.CylinderGeometry(0.24, 0.34, 0.66, 18)
    : new THREE.CylinderGeometry(0.23, 0.27, 0.52, 18);
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
  torsoMesh.position.y = modestTunic ? 0.22 : 0.27;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoPivot.add(torsoMesh);

  // Rounded shoulders cap
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), shirtMat);
  shoulderCap.scale.set(1.12, 0.52, 0.92);
  shoulderCap.position.y = 0.50;
  torsoPivot.add(shoulderCap);

  // Hoodie collar + front pocket
  if (hoodie) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 16), shirtMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.54, -0.02);
    torsoPivot.add(collar);
  }

  // Nakes ID Badge + Stethoscope + Shoulder Cross
  if (idBadge) {
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.02), whiteMat);
    badge.position.set(0.12, 0.35, 0.245);
    torsoPivot.add(badge);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.025), mat('#0284c7', 0.4));
    clip.position.set(0.12, 0.39, 0.25);
    torsoPivot.add(clip);
  }
  if (stethoscope) {
    const stethMat = mat('#1e293b', 0.4, 0.3);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 8, 18, Math.PI * 1.15), stethMat);
    arc.rotation.x = Math.PI / 2 + 0.32;
    arc.rotation.z = -0.08;
    arc.position.set(0, 0.49, 0.05);
    torsoPivot.add(arc);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 12), mat('#cbd5e1', 0.25, 0.8));
    bell.rotation.x = Math.PI / 2;
    bell.position.set(-0.11, 0.32, 0.25);
    torsoPivot.add(bell);
  }

  // SAR Reflective Stripes, Belt & Tactical Rescue Backpack
  if (sarGear) {
    const reflMat = mat('#e2e8f0', 0.25, 0.65, { emissive: '#94a3b8', emissiveIntensity: 0.25 });
    const beltMat = mat('#1e293b', 0.55, 0.2);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.262, 0.07, 18), reflMat);
    stripe.position.y = 0.34;
    torsoPivot.add(stripe);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.278, 0.085, 18), beltMat);
    belt.position.y = 0.08;
    torsoPivot.add(belt);

    // Tactical Backpack with crisp white cross
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.22), beltMat);
    pack.position.set(0, 0.30, -0.28);
    pack.castShadow = true;
    torsoPivot.add(pack);

    const crV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.17, 0.02), whiteMat);
    crV.position.set(0, 0.31, -0.395);
    const crH = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.055, 0.02), whiteMat);
    crH.position.set(0, 0.31, -0.395);
    torsoPivot.add(crV, crH);

    // Radio antenna on pack
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.28, 6), beltMat);
    ant.position.set(0.12, 0.60, -0.26);
    torsoPivot.add(ant);
  }

  // Blood stain patch on torso/abdomen for critical trauma victims
  if (bloodStain) {
    const bMat = mat('#991b1b', 0.35, 0.05);
    const bPatch = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), bMat);
    bPatch.scale.set(1.1, 0.85, 0.35);
    bPatch.position.set(0.04, 0.18, 0.22);
    torsoPivot.add(bPatch);
  }

  // ---- HEAD (Big Expressive Chibi Head!) ----
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.90;
  torsoPivot.add(headGroup);

  const faceTex = createChibiFaceTexture({
    skin, expression, beard, soot, headBandage,
    goggles: hairStyle === 'sar_helmet'
  });
  const headMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.58,
    metalness: 0.02
  });
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.40, 28, 24), headMat);
  // Rotate sphere so UV center u=0.5 faces +Z (front)!
  headSphere.rotation.y = -Math.PI / 2;
  headSphere.scale.set(1.02, 0.96, 0.98);
  headSphere.castShadow = true;
  headSphere.receiveShadow = true;
  headGroup.add(headSphere);

  // Cute Chibi Ears (hidden under hijab/helmet)
  if (hairStyle !== 'hijab' && hairStyle !== 'sar_helmet') {
    [-1, 1].forEach(s => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
      ear.scale.set(0.65, 1.0, 0.75);
      ear.position.set(s * 0.39, -0.02, -0.02);
      headGroup.add(ear);
    });
  }

  // Sculpted Hair / Hijab / Helmet
  addHairStyle(headGroup, hairStyle, hairColor);

  // Optional 3D raised white forehead bandage wrap ring (high on forehead, clear of eyes)
  if (headBandage) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.362, 0.036, 8, 24), whiteMat);
    band.rotation.x = Math.PI / 2 - 0.14;
    band.position.set(0, 0.185, 0.01);
    headGroup.add(band);
  }

  // ---- ARMS (Articulated Left & Right Shoulder Pivots) ----
  function makeArm(side) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.31, 0.46, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.16, 6, 12), shirtMat);
    sleeve.position.y = -0.10;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const forearmMat = (sarGear || modestTunic || hoodie) ? shirtMat : skinMat;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.15, 6, 12), forearmMat);
    forearm.position.y = -0.26;
    forearm.castShadow = true;
    armPivot.add(forearm);

    if (armBandage && side === 1) {
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.12, 12), whiteMat);
      wrap.position.y = -0.25;
      armPivot.add(wrap);
    }

    if (sarGear) {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.045, 12), mat('#e2e8f0', 0.25, 0.6));
      cuff.position.y = -0.24;
      armPivot.add(cuff);
    }

    // Medical Cross Patch on Nakes sleeve
    if (role === 'nakes' && side === 1) {
      const cr1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.03), redCrossMat);
      cr1.position.set(0.085, -0.09, 0);
      const cr2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.08), redCrossMat);
      cr2.position.set(0.085, -0.09, 0);
      armPivot.add(cr1, cr2);
    }

    const handMat = sarGear ? mat('#1e293b', 0.55) : skinMat;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), handMat);
    hand.position.y = -0.38;
    hand.castShadow = true;
    armPivot.add(hand);

    return armPivot;
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torsoPivot.add(leftArm, rightArm);

  // ---- LEGS (Articulated Left & Right Hip Pivots) ----
  function makeLeg(side) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.135, 0.04, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 6, 12), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legPivot.add(thigh);

    if (sarGear) {
      const legStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.05, 12), mat('#e2e8f0', 0.25, 0.6));
      legStripe.position.y = -0.32;
      legPivot.add(legStripe);
    }

    if (legSplint && side === 1) {
      const spl = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.108, 0.22, 14), whiteMat);
      spl.position.y = -0.30;
      legPivot.add(spl);
    }

    // Chunky rounded chibi sneaker/boot
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.11, 6, 12), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.49, 0.055);
    shoe.castShadow = true;
    legPivot.add(shoe);

    return legPivot;
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  pelvis.add(leftLeg, rightLeg);

  // ---- OPTIONAL ATTACHABLE 3D CLINICAL LSI GEAR GROUP (HIDDEN BY DEFAULT) ----
  const lsiGroup = new THREE.Group();
  lsiGroup.visible = false;
  torsoPivot.add(lsiGroup);

  // 1) CAT Tourniquet (red/black band around right thigh)
  const tqMesh = new THREE.Group();
  const tqStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.09, 14), mat('#0f172a', 0.5));
  const tqRed = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.04), mat('#ef4444', 0.4));
  tqStrap.position.set(0.135, -0.14, 0);
  tqRed.position.set(0.135, -0.14, 0.08);
  tqMesh.add(tqStrap, tqRed);
  tqMesh.visible = false;
  lsiGroup.add(tqMesh);

  // 2) Pelvic Binder (wide tactical blue-white compression wrap around pelvis)
  const binderMesh = new THREE.Group();
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.305, 0.20, 18), whiteMat);
  const bBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.308, 0.312, 0.07, 18), mat('#2563eb', 0.4));
  bBase.position.y = 0.08;
  bBelt.position.y = 0.08;
  binderMesh.add(bBase, bBelt);
  binderMesh.visible = false;
  lsiGroup.add(binderMesh);

  // 3) Chest Decompression Valve + Cyan Oxygen Mask
  const chestMesh = new THREE.Group();
  const valve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.7, roughness: 0.3 })
  );
  valve.rotation.x = Math.PI / 2;
  valve.position.set(-0.11, 0.34, 0.26);
  const o2Mask = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.75, roughness: 0.2 })
  );
  o2Mask.rotation.x = -Math.PI / 2;
  o2Mask.position.set(0, 0.80, 0.42);
  chestMesh.add(valve, o2Mask);
  chestMesh.visible = false;
  lsiGroup.add(chestMesh);

  // ---- OPTIONAL SAR HANDHELD FOLDING STRETCHER (carried horizontally in front, zero torso clipping) ----
  const heldStretcher = createVelbedProp(true);
  heldStretcher.scale.setScalar(0.62);
  heldStretcher.rotation.set(0.18, Math.PI / 2, 0);
  heldStretcher.position.set(0, 0.16, 0.54);
  heldStretcher.visible = false;
  torsoPivot.add(heldStretcher);

  // Apply overall scale (pediatric vs adult)
  rig.scale.setScalar(scale);

  // Store rig references for smooth 60 FPS animation updates
  root.userData.parts = {
    rig, pelvis, torsoPivot, headGroup, leftArm, rightArm, leftLeg, rightLeg,
    lsiGroup, tqMesh, binderMesh, chestMesh, heldStretcher
  };

  return root;
}

// ============================================================================
// 4. PROCEDURAL 60 FPS CHIBI ANIMATION CONTROLLER
// ============================================================================
export function animateChibi(charRoot, mode, t, opts = {}) {
  const p = charRoot.userData.parts;
  if (!p) return;

  const { rig, pelvis, torsoPivot, headGroup, leftArm, rightArm, leftLeg, rightLeg, heldStretcher } = p;
  const rr = opts.rr || 20;

  // Reset base transforms cleanly
  rig.position.set(0, 0, 0);
  rig.rotation.set(0, 0, 0);
  pelvis.position.set(0, 0.56, 0);
  pelvis.rotation.set(0, 0, 0);
  torsoPivot.rotation.set(0, 0, 0);
  headGroup.rotation.set(0, 0, 0);
  leftArm.rotation.set(0, 0, 0.14);
  rightArm.rotation.set(0, 0, -0.14);
  leftLeg.rotation.set(0, 0, 0);
  rightLeg.rotation.set(0, 0, 0);
  heldStretcher.visible = false;

  if (mode === 'idle') {
    const breath = Math.sin(t * 2.4);
    pelvis.position.y = 0.56 + breath * 0.015;
    torsoPivot.scale.set(1 + breath * 0.015, 1, 1 + breath * 0.015);
    headGroup.rotation.y = Math.sin(t * 0.9) * 0.16;
    headGroup.rotation.z = Math.sin(t * 1.3) * 0.04;
    leftArm.rotation.x = Math.sin(t * 2.4) * 0.05;
    rightArm.rotation.x = -Math.sin(t * 2.4) * 0.05;
  } else if (mode === 'walk' || mode === 'stretcher') {
    const speed = mode === 'stretcher' ? 6.5 : 8.5;
    const cyc = t * speed;
    const swing = Math.sin(cyc);
    const bounce = Math.abs(Math.cos(cyc));
    pelvis.position.y = 0.56 + bounce * 0.085;
    pelvis.rotation.z = swing * 0.06;
    torsoPivot.rotation.x = 0.1;
    headGroup.rotation.z = -swing * 0.05;
    leftLeg.rotation.x = swing * 0.72;
    rightLeg.rotation.x = -swing * 0.72;

    if (mode === 'stretcher') {
      heldStretcher.visible = true;
      leftArm.rotation.set(-1.12, 0.12, 0.08);
      rightArm.rotation.set(-1.12, -0.12, -0.08);
    } else {
      leftArm.rotation.x = -swing * 0.62;
      rightArm.rotation.x = swing * 0.62;
    }
    if (headGroup.userData.ponytail) {
      headGroup.userData.ponytail.rotation.x = 0.25 + bounce * 0.28;
    }
  } else if (mode === 'kneel') {
    // Expressive kneeling triage / clinical treatment motion!
    const act = Math.sin(t * 5.2);
    pelvis.position.y = 0.30;
    torsoPivot.rotation.x = 0.32 + act * 0.06;
    headGroup.rotation.x = -0.18;
    leftLeg.rotation.x = -1.25;
    rightLeg.rotation.x = 0.85;
    leftArm.rotation.set(-1.12 + act * 0.18, 0.18, 0.12);
    rightArm.rotation.set(-1.12 - act * 0.18, -0.18, -0.12);
  } else if (mode === 'seated') {
    // Seated delayed victim (bent knees forward, subtle breathing & wincing)
    const breath = Math.sin(t * 2.8);
    pelvis.position.y = 0.22;
    torsoPivot.rotation.x = 0.14 + breath * 0.06;
    headGroup.rotation.x = 0.12 + breath * 0.05;
    headGroup.rotation.z = Math.sin(t * 1.4) * 0.06;
    leftLeg.rotation.set(-1.38, 0.16, 0.08);
    rightLeg.rotation.set(-1.38, -0.16, -0.08);
    leftArm.rotation.set(-0.45, 0, 0.28);
    rightArm.rotation.set(-0.78 + breath * 0.06, -0.25, -0.12);
  } else if (mode === 'supine_critical') {
    // Lying flat on back on ground/velbed with live RR-synced chest heave!
    const rate = rr > 30 ? 7.5 : (rr === 0 ? 0 : 3.2);
    const heave = rate > 0 ? Math.sin(t * rate) : 0;
    rig.rotation.x = -Math.PI / 2;
    rig.position.set(0, 0.24, 0.55);
    torsoPivot.scale.set(1 + heave * 0.045, 1, 1 + heave * 0.09);
    headGroup.rotation.y = rate > 0 ? Math.sin(t * 1.8) * 0.12 : 0.22;
    leftArm.rotation.set(-0.25, 0, 0.35);
    rightArm.rotation.set(-0.85 + heave * 0.08, -0.35, -0.22); // Clutching chest!
    leftLeg.rotation.set(0.12, 0, 0.08);
    rightLeg.rotation.set(0.18, 0, -0.08);
  } else if (mode === 'deceased') {
    // Completely motionless expectant/deceased supine
    rig.rotation.x = -Math.PI / 2;
    rig.position.set(0, 0.22, 0.55);
    torsoPivot.scale.set(1, 1, 1);
    headGroup.rotation.z = 0.28;
    leftArm.rotation.set(0.1, 0, 0.45);
    rightArm.rotation.set(0.05, 0, -0.40);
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
// 5. STYLIZED CHIBI 3D EMT PROPS (AMBULANCE, TENT, VELBED STRETCHER)
// ============================================================================
export function createVelbedProp(compact = false) {
  const g = new THREE.Group();
  const metal = mat('#94a3b8', 0.35, 0.7);
  const canvasMat = mat('#3f6212', 0.85, 0.02);
  const pillowMat = mat('#f8fafc', 0.75, 0.02);

  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 1.85), canvasMat);
  bed.position.y = compact ? 0.04 : 0.32;
  bed.castShadow = true;
  bed.receiveShadow = true;
  g.add(bed);

  // Side rails
  [-0.44, 0.44].forEach(sx => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.05, 8), metal);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx, compact ? 0.04 : 0.32, 0);
    g.add(rail);
  });

  if (!compact) {
    // Folding X-legs
    [-0.65, 0, 0.65].forEach(sz => {
      [-0.36, 0.36].forEach(sx => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 6), metal);
        leg.position.set(sx, 0.16, sz);
        g.add(leg);
      });
    });
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.32), pillowMat);
    pillow.position.set(0, 0.39, -0.66);
    g.add(pillow);
  }
  return g;
}

export function createChibiAmbulance() {
  const g = new THREE.Group();
  const white = mat('#f8fafc', 0.35, 0.1);
  const blue = mat('#2563eb', 0.35, 0.15);
  const glass = mat('#0ea5e9', 0.12, 0.7, { emissive: '#0369a1', emissiveIntensity: 0.25 });
  const red = mat('#ef4444', 0.35, 0.1);
  const tire = mat('#111827', 0.85, 0.05);
  const rim = mat('#cbd5e1', 0.3, 0.8);

  // Chunky chibi ambulance body
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.12, 2.2), white);
  box.position.set(0, 0.84, -0.25);
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  // Front cab nose (chibi rounded hood)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.86, 0.95), white);
  cab.position.set(0, 0.71, 1.25);
  cab.castShadow = true;
  g.add(cab);

  // Blue tactical racing stripe around body
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.18, 2.22), blue);
  stripe.position.set(0, 0.56, -0.25);
  g.add(stripe);

  // Windshield + Side windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.42, 0.1), glass);
  windshield.position.set(0, 1.02, 1.26);
  windshield.rotation.x = -0.24;
  g.add(windshield);

  // Crisp 3D Red Cross on both sides & hood
  [-0.785, 0.785].forEach(sx => {
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.46, 0.14), red);
    cv.position.set(sx, 0.96, -0.35);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.46), red);
    ch.position.set(sx, 0.96, -0.35);
    g.add(cv, ch);
  });

  // Glowing Headlights
  const headLightMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 2.0 });
  [-0.48, 0.48].forEach(sx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), headLightMat);
    hl.position.set(sx, 0.54, 1.73);
    g.add(hl);
  });

  // Roof Emergency Lightbar (Red & Blue Emissive Beacons!)
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.24), mat('#1e293b', 0.4));
  barBase.position.set(0, 1.44, 0.62);
  g.add(barBase);

  const redLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.14, 0.20),
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 2.4 })
  );
  redLamp.position.set(-0.24, 1.50, 0.62);
  const blueLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.14, 0.20),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 2.4 })
  );
  blueLamp.position.set(0.24, 1.50, 0.62);
  g.add(redLamp, blueLamp);

  // 4 Chunky Wheels
  [[-0.76, 0.95], [0.76, 0.95], [-0.76, -0.82], [0.76, -0.82]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.22, 16), tire);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.30, wz);
    w.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 12), rim);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.30, wz);
    g.add(w, hub);
  });

  g.userData.redLamp = redLamp;
  g.userData.blueLamp = blueLamp;
  return g;
}

export function createEmtTent() {
  const g = new THREE.Group();
  const canvasMat = mat('#ece5d5', 0.85, 0.02);
  const roofMat = mat('#f4efe4', 0.82, 0.02);
  const trimMat = mat('#1d4ed8', 0.55, 0.08);
  const red = mat('#dc2626', 0.45, 0.05);
  const warmGlow = new THREE.MeshStandardMaterial({
    color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.65, roughness: 0.9
  });

  // Base walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.12, 2.2), canvasMat);
  walls.position.y = 0.56;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Open front entrance with warm interior medical tent glow
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.88, 0.12), warmGlow);
  door.position.set(0, 0.45, 1.06);
  g.add(door);

  // Symmetric A-Frame Gable Roof via ExtrudeGeometry (razor-sharp triangle ridge)
  const gable = new THREE.Shape();
  gable.moveTo(-1.44, 0);
  gable.lineTo(1.44, 0);
  gable.lineTo(0, 0.92);
  gable.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: 2.38, bevelEnabled: false });
  roofGeo.translate(0, 0, -1.19);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 1.11;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Blue EMT base trim & eave stripe
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.16, 2.26), trimMat);
  trim.position.y = 0.08;
  g.add(trim);

  const eave = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.08, 2.40), trimMat);
  eave.position.y = 1.11;
  g.add(eave);

  // Crisp 3D Red Cross centered cleanly on front gable
  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.46, 0.04), red);
  cv.position.set(0, 1.48, 1.21);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.04), red);
  ch.position.set(0, 1.48, 1.21);
  g.add(cv, ch);

  return g;
}

// ============================================================================
// 6. FULL ROSTER CATALOG (MATCHING OUR HD 16-BIT GAME CHARACTERS!)
// ============================================================================
export const CHIBI_CATALOG = [
  // ---- RESPONDERS ----
  {
    id: 'nakes_male', category: 'RESPONDER', label: 'Nakes Pria', sub: 'Scrub Biru · Stetoskop · ID',
    defaultPose: 'idle', role: 'nakes',
    skin: '#f2c19b', shirt: '#2563eb', pants: '#1d4ed8', shoes: '#f8fafc',
    hairStyle: 'short_spiky', hairColor: '#1e1b24', expression: 'focused',
    stethoscope: true, idBadge: true
  },
  {
    id: 'nakes_female', category: 'RESPONDER', label: 'Nakes Wanita (Ponytail)', sub: 'Scrub Biru · Ponytail Beranimasi',
    defaultPose: 'walk', role: 'nakes',
    skin: '#f4c7a3', shirt: '#2563eb', pants: '#1d4ed8', shoes: '#f8fafc',
    hairStyle: 'ponytail', hairColor: '#4a2c20', expression: 'calm',
    stethoscope: true, idBadge: true
  },
  {
    id: 'nakes_hijab', category: 'RESPONDER', label: 'Nakes Wanita (Hijab)', sub: 'Hijab Putih · Tunik Medis Biru Muda',
    defaultPose: 'kneel', role: 'nakes',
    skin: '#eab68e', shirt: '#60a5fa', pants: '#3b82f6', shoes: '#f8fafc',
    hairStyle: 'hijab', hairColor: '#f8fafc', expression: 'calm',
    modestTunic: true, stethoscope: true, idBadge: true
  },
  {
    id: 'sar_orange', category: 'RESPONDER', label: 'Tim SAR (Basarnas)', sub: 'Jumpsuit Oranye · Helm Headlamp · Tandu',
    defaultPose: 'stretcher', role: 'sar',
    skin: '#e7b38a', shirt: '#ea580c', pants: '#c2410c', shoes: '#1e293b',
    hairStyle: 'sar_helmet', hairColor: '#f97316', expression: 'focused',
    sarGear: true
  },

  // ---- GREEN WALKING WOUNDED ----
  {
    id: 'vic_green_budi', category: 'HIJAU (MINOR)', label: 'Tn. Budi (Hoodie)', sub: 'Walking Wounded · Perban Lengan',
    defaultPose: 'walk', role: 'victim',
    skin: '#f0be96', shirt: '#4d7c0f', pants: '#1e293b', shoes: '#64748b',
    hairStyle: 'short_spiky', hairColor: '#1e1b24', expression: 'calm',
    hoodie: true, armBandage: true
  },
  {
    id: 'vic_green_sari', category: 'HIJAU (MINOR)', label: 'Ny. Sari (Hijab Kuning)', sub: 'Walking Wounded · Tunik Plum',
    defaultPose: 'walk', role: 'victim',
    skin: '#ebb790', shirt: '#7e3a62', pants: '#27272a', shoes: '#475569',
    hairStyle: 'hijab', hairColor: '#eab308', expression: 'calm',
    modestTunic: true, armBandage: true
  },
  {
    id: 'vic_green_rafa', category: 'ANAK (JumpSTART)', label: 'An. Rafa (8 th)', sub: 'Skala Chibi Anak (0.72x) · Walking',
    defaultPose: 'walk', role: 'victim', scale: 0.72,
    skin: '#f4c8a4', shirt: '#facc15', pants: '#1d4ed8', shoes: '#38bdf8',
    hairStyle: 'child_messy', hairColor: '#3b2418', expression: 'calm',
    armBandage: true
  },

  // ---- YELLOW DELAYED ----
  {
    id: 'vic_yellow_hendra', category: 'KUNING (DELAYED)', label: 'Tn. Hendra (Fraktur)', sub: 'Duduk Meringis · Bidai Tungkai',
    defaultPose: 'seated', role: 'victim',
    skin: '#eab68d', shirt: '#16a34a', pants: '#334155', shoes: '#475569',
    hairStyle: 'short_spiky', hairColor: '#272320', expression: 'pain',
    headBandage: true, legSplint: true
  },
  {
    id: 'vic_yellow_dodi', category: 'KUNING (DELAYED)', label: 'Tn. Dodi (Lansia)', sub: 'Jenggot Perak · Bidai Kaki · Re-Triase',
    defaultPose: 'seated', role: 'victim',
    skin: '#e5b28b', shirt: '#3b82f6', pants: '#475569', shoes: '#3f2e21',
    hairStyle: 'elder', hairColor: '#cbd5e1', expression: 'pain',
    beard: true, legSplint: true
  },

  // ---- RED IMMEDIATE ----
  {
    id: 'vic_red_wahyu', category: 'MERAH (IMMEDIATE)', label: 'Tn. Wahyu (Hemoragi)', sub: 'Supine Kritis · Perdarahan Arteri (TQ)',
    defaultPose: 'supine_critical', role: 'victim', defaultLsi: 'tourniquet',
    skin: '#e9b794', shirt: '#15803d', pants: '#1e3a5f', shoes: '#3f2e21',
    hairStyle: 'short_spiky', hairColor: '#1f1d24', expression: 'gasping',
    headBandage: true, bloodStain: true, soot: true
  },
  {
    id: 'vic_red_lina', category: 'MERAH (IMMEDIATE)', label: 'Ny. Lina (Pneumothorax)', sub: 'Takipnea RR 38 · Dekompresi Dada',
    defaultPose: 'supine_critical', role: 'victim', defaultLsi: 'chest',
    skin: '#efd0b6', shirt: '#7c3aed', pants: '#334155', shoes: '#3f2e21',
    hairStyle: 'ponytail', hairColor: '#3b2418', expression: 'gasping',
    headBandage: true, soot: true
  },
  {
    id: 'vic_red_nisa', category: 'ANAK (JumpSTART)', label: 'An. Nisa (6 th · Apnea)', sub: 'Pediatric Chibi (0.68x) · 5 Napas Buatan',
    defaultPose: 'supine_critical', role: 'victim', scale: 0.68, defaultLsi: 'chest',
    skin: '#f2c7a4', shirt: '#facc15', pants: '#2563eb', shoes: '#e2e8f0',
    hairStyle: 'child_messy', hairColor: '#382218', expression: 'unconscious',
    soot: true
  },
  {
    id: 'vic_red_aisyah', category: 'MERAH (IMMEDIATE)', label: 'Ny. Aisyah (Crush Pelvis)', sub: 'Hijab Kuning · Pelvic Binder',
    defaultPose: 'supine_critical', role: 'victim', defaultLsi: 'pelvic',
    skin: '#e8b691', shirt: '#1e293b', pants: '#0f172a', shoes: '#1e293b',
    hairStyle: 'hijab', hairColor: '#eab308', expression: 'gasping',
    modestTunic: true, bloodStain: true, armBandage: true
  },

  // ---- BLACK EXPECTANT ----
  {
    id: 'vic_black_karto', category: 'HITAM (EXPECTANT)', label: 'Tn. Karto (Expectant)', sub: 'Pucat Tidak Bergerak · Apnea',
    defaultPose: 'deceased', role: 'victim',
    skin: '#9ca3af', shirt: '#4b5563', pants: '#1f2937', shoes: '#111827',
    hairStyle: 'elder', hairColor: '#9ca3af', expression: 'deceased',
    beard: false, soot: true
  }
];
