/* ==========================================================================
   EMT Triage Chibi 3D — Scenario 1: Urban Earthquake Collapsed Building World
   Semi-Dark Dramatic Twilight 3D Diorama (~44 x 28 world units):
   - Zone 1 (West, x=-15..-4): Collapsed multi-story reinforced concrete ruins,
     tilted floor slabs, shattered columns, rebar cages, flickering fire embers,
     rising smoke/dust plumes, cracked street & hazard cones.
   - Zone 2 (Center-North, x=-2..6, z=-8..-2): + POS TRIAGE EMT Field Tent,
     portable halogen floodlight towers, medical crates, triage desk.
   - Zone 3 (Center-South, x=-2..7, z=2..8): 4-Color Triage Staging Mats
     (Green, Yellow, Red, Black) + 4 Field Velbeds with IV stands.
   - Zone 4 (East, x=11..18): Medevac Access Road + 2 animated Chibi 3D
     Ambulances with rotating red/blue emergency beacons.
   ========================================================================== */
import * as THREE from '../vendor/three.module.min.js';
import { createChibiAmbulance, createEmtTent, createVelbedProp } from './chibi-factory.js';

function mat(color, roughness = 0.78, metalness = 0.06, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

// Canvas-painted cracked twilight asphalt & tactical zone markings
function createGroundTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 768;
  const ctx = c.getContext('2d');

  // Deep twilight wet asphalt base
  ctx.fillStyle = '#182030';
  ctx.fillRect(0, 0, 1024, 768);

  // Subtle concrete/asphalt grit noise
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 768;
    const v = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.09)';
    ctx.fillStyle = v;
    ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }

  // Impact rubble dust apron on West side (x = 0..380)
  const dustGrad = ctx.createRadialGradient(180, 384, 40, 210, 384, 340);
  dustGrad.addColorStop(0, 'rgba(100, 92, 82, 0.52)');
  dustGrad.addColorStop(0.7, 'rgba(65, 62, 58, 0.25)');
  dustGrad.addColorStop(1, 'rgba(24, 32, 48, 0)');
  ctx.fillStyle = dustGrad;
  ctx.fillRect(0, 0, 600, 768);

  // Cracked asphalt fissures radiating from collapsed building
  ctx.strokeStyle = 'rgba(8, 12, 20, 0.78)';
  ctx.lineWidth = 3;
  const cracks = [
    [[140, 280], [230, 310], [295, 290], [380, 345], [450, 335]],
    [[180, 480], [260, 465], [335, 510], [410, 495], [470, 540]],
    [[210, 380], [310, 400], [360, 370], [440, 415]],
    [[160, 180], [260, 210], [340, 185]]
  ];
  cracks.forEach(pts => {
    ctx.beginPath();
    pts.forEach(([x, y], idx) => idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
    ctx.stroke();
  });

  // Medevac Road lane markings on East side (x = 760..980)
  ctx.fillStyle = '#111827';
  ctx.fillRect(765, 0, 235, 768);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 5;
  ctx.setLineDash([28, 22]);
  ctx.beginPath(); ctx.moveTo(882, 0); ctx.lineTo(882, 768); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(772, 0); ctx.lineTo(772, 768);
  ctx.moveTo(992, 0); ctx.lineTo(992, 768);
  ctx.stroke();

  // Subtle tactical grid overlay in Pos Triage area
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = 400; gx < 760; gx += 32) {
    ctx.beginPath(); ctx.moveTo(gx, 40); ctx.lineTo(gx, 728); ctx.stroke();
  }
  for (let gy = 40; gy < 728; gy += 32) {
    ctx.beginPath(); ctx.moveTo(400, gy); ctx.lineTo(760, gy); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Create crisp painted floor triage zone pad decal
function createTriageMat(label, colorHex, width = 3.2, depth = 2.6) {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = colorHex + '33';
  ctx.fillRect(8, 8, 240, 176);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 176);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 128, 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.05 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.025;
  pad.receiveShadow = true;
  g.add(pad);
  return g;
}

// Portable Emergency Halogen Floodlight Tower
function createFloodlightTower() {
  const g = new THREE.Group();
  const darkMetal = mat('#1e293b', 0.45, 0.7);
  const yellow = mat('#eab308', 0.45, 0.2);

  // Tripod legs
  [0, 2.1, 4.2].forEach(ang => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.35, 6), darkMetal);
    leg.position.set(Math.cos(ang) * 0.32, 0.58, Math.sin(ang) * 0.32);
    leg.rotation.z = Math.cos(ang) * 0.38;
    leg.rotation.x = -Math.sin(ang) * 0.38;
    g.add(leg);
  });

  // Mast pole
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 3.6, 8), darkMetal);
  mast.position.y = 1.9;
  mast.castShadow = true;
  g.add(mast);

  // Dual floodlight lamp head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.22), yellow);
  head.position.set(0, 3.72, 0.08);
  head.rotation.x = 0.35;
  g.add(head);

  const glow = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.22, 0.04),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fef08a', emissiveIntensity: 3.0 })
  );
  glow.position.set(0, 3.68, 0.19);
  glow.rotation.x = 0.35;
  g.add(glow);

  return g;
}

// Collapsed Multi-Story Concrete Earthquake Building Ruins (Hero Landmark!)
function createCollapsedBuilding() {
  const g = new THREE.Group();
  const concLight = mat('#7c8594', 0.92, 0.04);
  const concMid   = mat('#5a6270', 0.94, 0.04);
  const concDark  = mat('#374151', 0.95, 0.05);
  const windowDark = mat('#0b1120', 0.4, 0.2);
  const rebarMat  = mat('#7c2d12', 0.65, 0.65);

  // Tilted 3-Story Main Collapsed Concrete Core (matching image_(10).jpg!)
  const towerA = new THREE.Group();
  towerA.position.set(-14.2, 2.2, -3.5);
  towerA.rotation.set(0.14, 0.22, -0.24);

  const coreA = new THREE.Mesh(new THREE.BoxGeometry(5.6, 6.2, 5.2), concMid);
  coreA.castShadow = true;
  coreA.receiveShadow = true;
  towerA.add(coreA);

  // Floor slab ledges + broken dark windows
  [-1.6, 0.4, 2.4].forEach(fy => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.36, 5.6), concLight);
    slab.position.y = fy;
    slab.castShadow = true;
    towerA.add(slab);
    [-1.4, 0.2, 1.8].forEach(wx => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, 0.16), windowDark);
      win.position.set(wx, fy - 0.9, 2.58);
      towerA.add(win);
      const winSide = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.92), windowDark);
      winSide.position.set(2.78, fy - 0.9, wx * 0.8);
      towerA.add(winSide);
    });
  });

  // Exposed bent steel rebar rods jutting from top fractured roof
  for (let i = 0; i < 10; i++) {
    const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.6 + (i % 3) * 0.5, 6), rebarMat);
    rb.position.set(-2.2 + i * 0.48, 3.6, -1.5 + (i % 4) * 1.1);
    rb.rotation.set((i % 3 - 1) * 0.4, 0, (i % 2 ? 0.35 : -0.3));
    towerA.add(rb);
  }
  g.add(towerA);

  // Pancaked Secondary Wing (South-West, collapsed sharply forward!)
  const towerB = new THREE.Group();
  towerB.position.set(-13.4, 1.25, 4.2);
  towerB.rotation.set(-0.22, -0.35, -0.46);
  const coreB = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 4.6), concDark);
  coreB.castShadow = true;
  coreB.receiveShadow = true;
  towerB.add(coreB);
  const slabB = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.38, 5.1), concLight);
  slabB.position.y = 1.65;
  towerB.add(slabB);
  g.add(towerB);

  // Massive Sprawling Concrete Rubble Field & Slabs across the Impact Zone
  const slabs = [
    { x: -10.5, y: 0.7, z: -2.2, sx: 3.4, sy: 0.42, sz: 2.5, rx: 0.18, ry: 0.4, rz: -0.32 },
    { x: -9.8,  y: 0.5, z:  2.8, sx: 3.2, sy: 0.38, sz: 2.2, rx: -0.15, ry: -0.3, rz: -0.26 },
    { x: -11.4, y: 1.2, z:  0.4, sx: 2.8, sy: 0.48, sz: 3.1, rx: 0.12, ry: 0.15, rz: -0.38 },
    { x: -8.6,  y: 0.32, z: -5.4, sx: 2.6, sy: 0.34, sz: 2.1, rx: 0.2, ry: 0.6, rz: -0.18 },
    { x: -8.8,  y: 0.28, z:  6.2, sx: 2.8, sy: 0.32, sz: 2.0, rx: -0.12, ry: -0.4, rz: -0.15 }
  ];
  slabs.forEach(s => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s.sx, s.sy, s.sz), concMid);
    m.position.set(s.x, s.y, s.z);
    m.rotation.set(s.rx, s.ry, s.rz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });

  // Scattered deterministic angular concrete rubble rocks (kept strictly outside patient spawn clearings!)
  for (let i = 0; i < 44; i++) {
    const t = i * 1.618;
    const rx = -15.6 + (i % 7) * 0.82 + Math.sin(t) * 0.35;
    const rz = -9.5 + Math.floor(i / 7) * 3.1 + Math.cos(t * 2) * 0.85;
    // Guarantee zero overlap with any Wave 1 / Wave 2 patient coordinates!
    if (rx > -10.5 && Math.abs(rz) < 7.2) continue;
    const rad = 0.28 + (i % 5) * 0.14;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), i % 2 ? concLight : concDark);
    rock.position.set(rx, rad * 0.52, rz);
    rock.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    rock.scale.set(1.25, 0.65, 1.0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    g.add(rock);
  }

  // Smoldering Earthquake Fire Embers + Glowing Debris Spot (dramatic orange contrast!)
  const emberMat = new THREE.MeshStandardMaterial({
    color: '#fb923c', emissive: '#ea580c', emissiveIntensity: 2.8, roughness: 0.4
  });
  const fireCoords = [[-11.0, 0.9, -4.6], [-10.2, 0.65, 5.1]];
  const flameMeshes = [];
  fireCoords.forEach(([fx, fy, fz]) => {
    const glow = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), emberMat);
    glow.position.set(fx, fy, fz);
    glow.scale.set(1.3, 0.55, 1.1);
    g.add(glow);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.85, 7),
      new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.82 })
    );
    flame.position.set(fx, fy + 0.42, fz);
    g.add(flame);
    flameMeshes.push(flame);
  });

  g.userData.flames = flameMeshes;
  return g;
}

// Hazard traffic cones separating Impact Zone from Pos Triage
function createHazardCone() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.36), mat('#1e293b', 0.8));
  base.position.y = 0.025;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 10), mat('#f97316', 0.45));
  cone.position.y = 0.26;
  cone.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.10, 0.10, 10), mat('#f8fafc', 0.3, 0.4));
  stripe.position.y = 0.28;
  g.add(base, cone, stripe);
  return g;
}

// ============================================================================
// MAIN WORLD BUILDER EXPORT
// ============================================================================
export function createEarthquakeWorld(scene) {
  const world = new THREE.Group();
  scene.add(world);

  // ---- SEMI-DARK DRAMATIC TWILIGHT ATMOSPHERE ----
  scene.background = new THREE.Color('#080d1a');
  scene.fog = new THREE.FogExp2('#080d1a', 0.017);

  const hemi = new THREE.HemisphereLight('#7dd3fc', '#1e293b', 0.82);
  scene.add(hemi);

  const moonKey = new THREE.DirectionalLight('#dbeafe', 1.45);
  moonKey.position.set(10, 20, 14);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(2048, 2048);
  moonKey.shadow.camera.near = 2;
  moonKey.shadow.camera.far = 65;
  moonKey.shadow.camera.left = -24;
  moonKey.shadow.camera.right = 24;
  moonKey.shadow.camera.top = 18;
  moonKey.shadow.camera.bottom = -18;
  moonKey.shadow.bias = -0.0005;
  scene.add(moonKey);

  // Soft frontal face fill so chibi faces remain readable across the whole map!
  const faceFill = new THREE.DirectionalLight('#e2e8f0', 0.58);
  faceFill.position.set(0, 8, 18);
  scene.add(faceFill);

  // Cool cyan dramatic rim light from NW
  const rimLight = new THREE.DirectionalLight('#38bdf8', 0.95);
  rimLight.position.set(-16, 10, -14);
  scene.add(rimLight);

  // Warm emergency halogen pools at Pos Triage & Treatment Velbeds
  const triageFlood = new THREE.PointLight('#fde68a', 3.4, 18, 1.3);
  triageFlood.position.set(1.5, 4.2, -3.5);
  scene.add(triageFlood);

  const treatmentFlood = new THREE.PointLight('#fed7aa', 2.8, 16, 1.3);
  treatmentFlood.position.set(2.5, 4.0, 4.5);
  scene.add(treatmentFlood);

  // Flickering fire glow in collapsed building ruins
  const fireLightA = new THREE.PointLight('#f97316', 3.8, 15, 1.4);
  fireLightA.position.set(-11.0, 2.2, -4.6);
  scene.add(fireLightA);

  const fireLightB = new THREE.PointLight('#ea580c', 3.0, 14, 1.4);
  fireLightB.position.set(-10.2, 1.8, 5.1);
  scene.add(fireLightB);

  // Animated Ambulance Siren Lights (East Medevac Bay)
  const sirenRed = new THREE.PointLight('#ef4444', 3.2, 14, 1.4);
  sirenRed.position.set(14.0, 2.4, -3.5);
  scene.add(sirenRed);

  const sirenBlue = new THREE.PointLight('#38bdf8', 3.2, 14, 1.4);
  sirenBlue.position.set(14.0, 2.4, 4.0);
  scene.add(sirenBlue);

  // ---- GROUND PLANE (Clickable RTS Terrain!) ----
  const groundTex = createGroundTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 30),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.84, metalness: 0.08 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'rts-ground';
  world.add(ground);

  // Subtle dark border skirt around diorama slab
  const skirt = new THREE.Mesh(
    new THREE.BoxGeometry(46.6, 1.2, 30.6),
    mat('#0b1120', 0.9, 0.05)
  );
  skirt.position.y = -0.62;
  world.add(skirt);

  // ---- ZONE 1: COLLAPSED EARTHQUAKE BUILDING RUINS (WEST) ----
  const ruins = createCollapsedBuilding();
  world.add(ruins);

  // Hazard Cones line separating Impact Zone (x=-3.2) from Pos Triage
  [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].forEach(cz => {
    const cone = createHazardCone();
    cone.position.set(-3.2, 0, cz);
    world.add(cone);
  });

  // ---- ZONE 2: + POS TRIAGE EMT FIELD TENT & FLOODLIGHTS (CENTER-NORTH) ----
  const tent = createEmtTent();
  tent.position.set(1.8, 0, -7.8);
  tent.scale.setScalar(1.32);
  world.add(tent);

  const tower1 = createFloodlightTower();
  tower1.position.set(-2.2, 0, -6.5);
  tower1.rotation.y = 0.7;
  world.add(tower1);

  const tower2 = createFloodlightTower();
  tower2.position.set(7.2, 0, 7.8);
  tower2.rotation.y = -2.4;
  world.add(tower2);

  // ---- ZONE 3: COLOR-CODED TRIAGE STAGING MATS + 4 TREATMENT VELBEDS ----
  const zoneMats = {
    green:  { pos: new THREE.Vector3(6.8, 0, -6.2), label: 'HIJAU · MINOR', color: '#22c55e' },
    yellow: { pos: new THREE.Vector3(1.2, 0,  1.2), label: 'KUNING · DELAYED', color: '#eab308' },
    red:    { pos: new THREE.Vector3(5.6, 0,  2.2), label: 'MERAH · IMMEDIATE', color: '#ef4444' },
    black:  { pos: new THREE.Vector3(1.8, 0,  7.6), label: 'HITAM · EXPECTANT', color: '#64748b' }
  };
  Object.values(zoneMats).forEach(zm => {
    const pad = createTriageMat(zm.label, zm.color, 3.8, 3.0);
    pad.position.copy(zm.pos);
    world.add(pad);
  });

  // 4 Field Velbeds neatly aligned on the Red/Yellow Stabilization Bays
  const velbedSlots = [
    { id: 'vb1', x: 4.6, z: 1.4, occupiedBy: null },
    { id: 'vb2', x: 6.6, z: 1.4, occupiedBy: null },
    { id: 'vb3', x: 4.6, z: 3.4, occupiedBy: null },
    { id: 'vb4', x: 0.2, z: 1.4, occupiedBy: null }
  ];
  velbedSlots.forEach(slot => {
    const vb = createVelbedProp(false);
    vb.position.set(slot.x, 0, slot.z);
    world.add(vb);
    slot.mesh = vb;
  });

  // ---- ZONE 4: EAST MEDEVAC BAY WITH 2 ANIMATED CHIBI 3D AMBULANCES ----
  const amb1 = createChibiAmbulance();
  amb1.position.set(13.8, 0, -3.5);
  amb1.rotation.y = Math.PI; // Facing North road exit
  amb1.scale.setScalar(1.18);
  world.add(amb1);

  const amb2 = createChibiAmbulance();
  amb2.position.set(13.8, 0, 3.8);
  amb2.rotation.y = Math.PI;
  amb2.scale.setScalar(1.18);
  world.add(amb2);

  // ---- FLOATING TWILIGHT CONCRETE DUST & FIRE EMBER PARTICLES ----
  const dustCount = 180;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 40;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 8.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 26;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: '#cbd5e1', size: 0.09, transparent: true, opacity: 0.42 })
  );
  world.add(dustPoints);

  // ---- RTS GROUND ORDER RING BEACON (animates when dispatching unit to ground!) ----
  const orderBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.46, 28),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  orderBeacon.rotation.x = -Math.PI / 2;
  orderBeacon.position.y = 0.05;
  world.add(orderBeacon);

  let beaconTimer = 0;
  function pulseOrderBeacon(x, z, color = '#38bdf8') {
    orderBeacon.position.set(x, 0.05, z);
    orderBeacon.material.color.set(color);
    orderBeacon.scale.setScalar(0.5);
    beaconTimer = 0.75;
  }

  // Per-frame environment animation update (beacons, fire flicker, dust, aftershock debris)
  function updateEnvironment(t, dt, ambState) {
    // Rotating red/blue ambulance beacons
    const flash = Math.sin(t * 9.5) > 0;
    sirenRed.intensity = flash ? 3.6 : 0.35;
    sirenBlue.intensity = flash ? 0.35 : 3.6;

    [amb1, amb2].forEach((a, idx) => {
      if (a.userData.redLamp) {
        const f = idx === 0 ? flash : !flash;
        a.userData.redLamp.material.emissiveIntensity = f ? 3.2 : 0.3;
        a.userData.blueLamp.material.emissiveIntensity = f ? 0.3 : 3.2;
      }
      // Smooth ambulance departure/return animation on Medevac!
      const st = ambState && ambState[idx];
      if (st) {
        const targetZ = st.busy ? -20 : (idx === 0 ? -3.5 : 3.8);
        a.position.z += (targetZ - a.position.z) * Math.min(1, dt * 1.8);
      }
    });

    // Flickering collapsed-building fire embers
    fireLightA.intensity = 3.4 + Math.sin(t * 14.0) * 0.65 + Math.cos(t * 23.0) * 0.35;
    fireLightB.intensity = 2.6 + Math.cos(t * 12.5) * 0.55;
    if (ruins.userData.flames) {
      ruins.userData.flames.forEach((fl, i) => {
        const s = 0.85 + Math.sin(t * 13 + i * 2) * 0.22;
        fl.scale.set(0.9 + Math.cos(t * 9 + i) * 0.12, s, 0.9);
      });
    }

    // Drifting concrete ash / dust motes
    const arr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      arr[i * 3] += 0.008;
      arr[i * 3 + 1] += 0.005;
      if (arr[i * 3] > 20) arr[i * 3] = -20;
      if (arr[i * 3 + 1] > 9.0) arr[i * 3 + 1] = 0.4;
    }
    dustGeo.attributes.position.needsUpdate = true;

    // Expanding/fading RTS move order ring
    if (beaconTimer > 0) {
      beaconTimer = Math.max(0, beaconTimer - dt);
      const p = 1 - (beaconTimer / 0.75);
      orderBeacon.scale.setScalar(0.5 + p * 1.35);
      orderBeacon.material.opacity = (1 - p) * 0.85;
    } else {
      orderBeacon.material.opacity = 0;
    }
  }

  return {
    world,
    ground,
    zoneMats,
    velbedSlots,
    ambulances: [amb1, amb2],
    pulseOrderBeacon,
    updateEnvironment
  };
}
