/* ==========================================================================
   EMT Tactical RPG — Pure 2D Classic Late GBA / NDS Pixel Art Renderer
   Zero 3D! 100% crisp nearest-neighbor pixel art (24x24 / 32x32 / 48x48):
   - Procedural GBA/NDS 2D terrain tiles (Road, Pavement, Rubble, Ruins Wall,
     School Ruins, Overpass, Wrecked Cars, Breachable Slab, Animated Fire,
     Pos Triage Tent + Supply Crate, Velbeds, Staging Mats, Animated Ambulance)
   - Animated 2D Overworld Map Sprites (2-frame idle bounce, directional walk,
     greyed-out "acted" state, SAR Carry badge, trauma/trapped/crawling/supine
     victims, arterial pulse droplets, and glowing '?' Soft-Fog markers)
   - Expressive NDS-style Pixel Bust Portraits (48x48 upscaled crisp)
   - GBA-Style Side-View 2D Action Cut-In Stage renderer (Needle Decomp,
     CAT Tourniquet, 5 Rescue Breaths, Pelvic Binder, SAR Rubble Breach!)
   ========================================================================== */

function makeOffscreen(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// ============================================================================
// 1. GBA/NDS 2D PIXEL TERRAIN TILE CACHE (24x24 native pixels -> drawn @ 48px)
// ============================================================================
const tileCache = new Map();

export function getTerrainTile(type, variant = 0, frame = 0) {
  const animF = (type === 'fire' || type === 'ambulance') ? (frame % 4) : 0;
  const key = `${type}_${variant % 4}_${animF}`;
  if (tileCache.has(key)) return tileCache.get(key);

  const { c, ctx } = makeOffscreen(24, 24);
  const v = variant % 4;

  if (type === 'road') {
    px(ctx, 0, 0, 24, 24, '#242c3c');
    // Subtle asphalt pixel dither
    px(ctx, 2 + v * 3, 4, 2, 1, '#2f3a4f');
    px(ctx, 14 - v * 2, 16, 2, 1, '#1b2230');
    px(ctx, 18, 7 + v, 1, 2, '#2f3a4f');
    // Cracked earthquake fissure on variant 1/3
    if (v === 1) {
      px(ctx, 6, 8, 5, 1, '#111622');
      px(ctx, 10, 9, 4, 1, '#111622');
      px(ctx, 13, 10, 3, 1, '#111622');
    } else if (v === 2) {
      // Road lane dash
      px(ctx, 11, 2, 2, 7, '#eab308');
      px(ctx, 11, 15, 2, 7, '#eab308');
    }
    // Subtle GBA grid edge
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.strokeRect(0.5, 0.5, 23, 23);
  } else if (type === 'pavement') {
    px(ctx, 0, 0, 24, 24, '#364152');
    px(ctx, 0, 0, 24, 1, '#475569');
    px(ctx, 0, 0, 1, 24, '#475569');
    px(ctx, 0, 12, 24, 1, '#283140');
    px(ctx, 12, 0, 1, 24, '#283140');
    if (v === 1) { px(ctx, 4, 5, 3, 2, '#525f73'); }
    if (v === 2) { px(ctx, 15, 16, 4, 1, '#1e2533'); }
  } else if (type === 'schoolyard') {
    // Warm GBA courtyard brick/tile for Elementary School sector
    px(ctx, 0, 0, 24, 24, '#4a433b');
    px(ctx, 1, 1, 10, 10, '#5a5247');
    px(ctx, 13, 1, 10, 10, '#554d43');
    px(ctx, 1, 13, 10, 10, '#554d43');
    px(ctx, 13, 13, 10, 10, '#5d554a');
    if (v === 1) { px(ctx, 3, 4, 2, 2, '#78716c'); px(ctx, 16, 17, 3, 1, '#3b342d'); }
  } else if (type === 'rubble') {
    px(ctx, 0, 0, 24, 24, '#303642');
    // Layered concrete rubble chunks + dust highlights
    px(ctx, 2, 13, 8, 7, '#64748b'); px(ctx, 3, 13, 6, 2, '#94a3b8'); px(ctx, 2, 19, 8, 2, '#1e293b');
    px(ctx, 12, 6, 9, 8, '#525e70'); px(ctx, 13, 6, 7, 2, '#7c8ba1'); px(ctx, 12, 13, 9, 2, '#1e293b');
    px(ctx, 4, 4, 5, 5, '#475569');  px(ctx, 5, 4, 3, 1, '#94a3b8');
    px(ctx, 14, 16, 6, 5, '#64748b'); px(ctx, 15, 16, 4, 1, '#cbd5e1');
    if (v % 2 === 0) {
      // Exposed rebar pixel line
      px(ctx, 8, 10, 6, 1, '#9a3412');
      px(ctx, 10, 9, 2, 1, '#c2410c');
    }
  } else if (type === 'wall' || type === 'school_wall') {
    const isSchool = type === 'school_wall';
    const topC = isSchool ? '#8c5346' : '#64748b';
    const hiC  = isSchool ? '#b56e5c' : '#94a3b8';
    const face = isSchool ? '#5c3b34' : '#334155';
    const dark = '#111827';
    px(ctx, 0, 0, 24, 24, dark);
    // Shattered concrete rooftop block
    px(ctx, 1, 1, 22, 12, topC);
    px(ctx, 1, 1, 22, 2, hiC);
    // Broken jagged wall front
    px(ctx, 1, 13, 22, 10, face);
    // Dark smashed windows
    px(ctx, 4, 15, 5, 5, '#090d16'); px(ctx, 5, 15, 3, 1, '#1e293b');
    px(ctx, 14, 15, 5, 5, '#090d16'); px(ctx, 15, 15, 3, 1, '#1e293b');
    // Rebar spikes on roof
    px(ctx, 6, 0, 1, 4, '#9a3412');
    px(ctx, 17, 0, 1, 5, '#9a3412');
    if (v === 1) { px(ctx, 9, 4, 6, 4, '#1e293b'); }
  } else if (type === 'breach') {
    // Cracked concrete blockade that SAR can smash open!
    px(ctx, 0, 0, 24, 24, '#242c3c');
    px(ctx, 2, 3, 20, 17, '#78716c');
    px(ctx, 3, 3, 18, 3, '#a8a29e');
    px(ctx, 2, 18, 20, 3, '#292524');
    // Glowing orange/yellow fault crack hinting SAR Breachable!
    px(ctx, 10, 4, 2, 5, '#1c1917');
    px(ctx, 11, 8, 2, 5, '#f97316');
    px(ctx, 9, 12, 3, 5, '#1c1917');
    px(ctx, 6, 9, 5, 1, '#fb923c');
    px(ctx, 13, 13, 5, 1, '#fb923c');
  } else if (type === 'car') {
    // Overturned pixel-art sedan blocking overpass
    px(ctx, 0, 0, 24, 24, '#242c3c');
    px(ctx, 2, 6, 20, 12, '#991b1b');
    px(ctx, 4, 7, 16, 4, '#ef4444');
    px(ctx, 6, 8, 5, 4, '#38bdf8'); // cracked windshield
    px(ctx, 13, 8, 4, 4, '#1e293b');
    px(ctx, 4, 17, 4, 3, '#0f172a'); // wheels
    px(ctx, 16, 17, 4, 3, '#0f172a');
    px(ctx, 18, 5, 3, 3, '#fb923c'); // engine smoke spark
  } else if (type === 'fire') {
    // Animated 4-frame GBA pixel fire hazard!
    px(ctx, 0, 0, 24, 24, '#2b1d1c');
    px(ctx, 3, 15, 18, 6, '#451a03');
    const shift = (animF % 2 === 0) ? 0 : 1;
    const hBoost = (animF === 1 || animF === 2) ? 2 : 0;
    // Outer crimson flames
    px(ctx, 4, 10 - hBoost, 16, 10 + hBoost, '#dc2626');
    px(ctx, 6 + shift, 6 - hBoost, 12, 8 + hBoost, '#ea580c');
    // Inner orange-gold core
    px(ctx, 8 - shift, 9 - hBoost, 8, 9 + hBoost, '#f97316');
    px(ctx, 9 + shift, 12, 6, 6, '#facc15');
    px(ctx, 11, 14, 2, 3, '#fef9c3');
    // Rising embers
    px(ctx, 5 + animF * 2, 3 + (animF % 2), 2, 2, '#fde047');
    px(ctx, 18 - animF * 2, 2 + ((animF + 1) % 2), 1, 2, '#fb923c');
  } else if (type === 'depot') {
    // EMT Pos Triage Tent & Blue Medical Supply Crate (Resupply Tile!)
    px(ctx, 0, 0, 24, 24, '#364152');
    // Canvas tent roof gable
    px(ctx, 2, 2, 20, 14, '#e7e2d4');
    px(ctx, 4, 1, 16, 3, '#f8fafc');
    px(ctx, 2, 15, 20, 2, '#1d4ed8');
    // Crisp Red Cross
    px(ctx, 10, 4, 4, 10, '#dc2626');
    px(ctx, 7, 7, 10, 4, '#dc2626');
    // Warm tent doorway + supply crate
    px(ctx, 8, 17, 8, 6, '#f59e0b');
    px(ctx, 9, 18, 6, 5, '#fef3c7');
    px(ctx, 1, 18, 6, 5, '#2563eb');
    px(ctx, 2, 19, 4, 1, '#f8fafc');
  } else if (type === 'velbed') {
    // Treatment Bay Velbed Cot Tile
    px(ctx, 0, 0, 24, 24, '#293548');
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1;
    ctx.strokeRect(1.5, 1.5, 21, 21);
    px(ctx, 4, 6, 16, 12, '#3f6212');
    px(ctx, 4, 6, 16, 2, '#65a30d');
    px(ctx, 5, 8, 4, 8, '#f8fafc'); // pillow
    px(ctx, 3, 5, 18, 1, '#94a3b8');
    px(ctx, 3, 18, 18, 1, '#94a3b8');
  } else if (type === 'staging_green') {
    px(ctx, 0, 0, 24, 24, '#143824');
    ctx.strokeStyle = '#22c55e';
    ctx.strokeRect(1.5, 1.5, 21, 21);
    px(ctx, 10, 7, 4, 10, '#22c55e');
    px(ctx, 7, 10, 10, 4, '#22c55e');
  } else if (type === 'ambulance') {
    // Animated Pixel-Art EMT Ambulance Extraction Tile!
    px(ctx, 0, 0, 24, 24, '#1f2937');
    px(ctx, 3, 2, 18, 20, '#f8fafc');
    px(ctx, 3, 2, 18, 5, '#bae6fd'); // windshield
    px(ctx, 4, 3, 16, 3, '#0284c7');
    // Blue stripe & red cross on roof
    px(ctx, 3, 19, 18, 2, '#1d4ed8');
    px(ctx, 10, 10, 4, 8, '#dc2626');
    px(ctx, 8, 12, 8, 4, '#dc2626');
    // Flashing Red/Blue Beacons!
    const flash = animF < 2;
    px(ctx, 5, 7, 5, 2, flash ? '#ef4444' : '#7f1d1d');
    px(ctx, 14, 7, 5, 2, flash ? '#1e3a8a' : '#38bdf8');
  }

  tileCache.set(key, c);
  return c;
}

// ============================================================================
// 2. GBA/NDS 2D OVERWORLD PIXEL MAP SPRITES (24x24 crisp sprites!)
// ============================================================================
const spriteCache = new Map();

export function getUnitMapSprite(unitVisual, frame = 0, acted = false, carrying = false) {
  const f = frame % 2;
  const key = `u_${unitVisual}_${f}_${acted ? 1 : 0}_${carrying ? 1 : 0}`;
  if (spriteCache.has(key)) return spriteCache.get(key);

  const { c, ctx } = makeOffscreen(24, 24);
  const bob = f === 1 ? -1 : 0;

  // Ground shadow
  px(ctx, 6, 20, 12, 3, 'rgba(0,0,0,0.45)');

  const palettes = {
    nakes_male:   { skin: '#f0be96', hair: '#1e1b24', vest: '#2563eb', sleeve: '#f8fafc', pants: '#1e3a5f', boot: '#0f172a', cross: '#ffffff' },
    nakes_female: { skin: '#f2c4a0', hair: '#4a2c20', vest: '#2563eb', sleeve: '#f8fafc', pants: '#1e3a5f', boot: '#0f172a', cross: '#ffffff', pony: true },
    nakes_hijab:  { skin: '#eab68e', hair: '#f8fafc', vest: '#2563eb', sleeve: '#f8fafc', pants: '#e2e8f0', boot: '#1e293b', cross: '#ffffff', hijab: true },
    sar_orange:   { skin: '#e7b38a', hair: '#f97316', vest: '#ea580c', sleeve: '#ea580c', pants: '#c2410c', boot: '#0f172a', cross: '#e2e8f0', helmet: true },
    logistics:    { skin: '#ecc09a', hair: '#27201c', vest: '#0284c7', sleeve: '#e2e8f0', pants: '#334155', boot: '#0f172a', cross: '#fde047', bag: true }
  };
  const p = palettes[unitVisual] || palettes.nakes_male;

  // Outline silhouette (dark navy GBA sprite outline!)
  const out = '#090d16';

  // Legs & Boots
  px(ctx, 7, 16 + bob, 4, 5, out); px(ctx, 8, 16 + bob, 2, 3, p.pants); px(ctx, 8, 19 + bob, 2, 2, p.boot);
  px(ctx, 13, 16 + bob, 4, 5, out); px(ctx, 14, 16 + bob, 2, 3, p.pants); px(ctx, 14, 19 + bob, 2, 2, p.boot);

  // Torso / Medical Vest / SAR Jumpsuit
  px(ctx, 6, 10 + bob, 12, 7, out);
  px(ctx, 7, 11 + bob, 10, 5, p.vest);
  // Arms
  px(ctx, 4, 11 + bob, 3, 5, out); px(ctx, 5, 11 + bob, 2, 4, p.sleeve);
  px(ctx, 17, 11 + bob, 3, 5, out); px(ctx, 17, 11 + bob, 2, 4, p.sleeve);
  // Emblem / Reflective Stripe
  if (p.helmet) {
    px(ctx, 7, 13 + bob, 10, 1, '#e2e8f0');
    px(ctx, 9, 11 + bob, 6, 2, '#111827'); // SAR chest patch
  } else {
    px(ctx, 11, 11 + bob, 2, 5, '#1e3a8a'); // vest zip
    px(ctx, 8, 12 + bob, 2, 2, p.cross);    // medical cross
    px(ctx, 14, 12 + bob, 2, 2, '#f8fafc'); // ID card
  }
  if (p.bag) {
    // Blue/yellow medbag at side
    px(ctx, 18, 13 + bob, 4, 5, out);
    px(ctx, 19, 14 + bob, 2, 3, '#facc15');
  }

  // Head + Face
  px(ctx, 7, 2 + bob, 10, 9, out);
  px(ctx, 8, 5 + bob, 8, 5, p.skin);
  // Crisp GBA pixel eyes
  px(ctx, 9, 7 + bob, 2, 2, '#0f172a');
  px(ctx, 13, 7 + bob, 2, 2, '#0f172a');

  // Hair / Hijab / SAR Helmet
  if (p.hijab) {
    px(ctx, 7, 2 + bob, 10, 4, '#f8fafc');
    px(ctx, 7, 5 + bob, 2, 6, '#e2e8f0');
    px(ctx, 15, 5 + bob, 2, 6, '#e2e8f0');
    px(ctx, 8, 10 + bob, 8, 2, '#f8fafc');
  } else if (p.helmet) {
    px(ctx, 6, 1 + bob, 12, 5, out);
    px(ctx, 7, 2 + bob, 10, 4, '#f97316');
    px(ctx, 8, 2 + bob, 8, 1, '#fdba74');
    px(ctx, 9, 4 + bob, 6, 2, '#38bdf8'); // tactical brow goggles
    px(ctx, 15, 3 + bob, 2, 2, '#fef08a'); // headlamp LED
  } else {
    px(ctx, 7, 2 + bob, 10, 4, p.hair);
    px(ctx, 8, 5 + bob, 2, 1, p.hair);
    px(ctx, 14, 5 + bob, 2, 1, p.hair);
    if (p.pony) {
      px(ctx, 17, 4 + bob, 3, 4, p.hair);
    }
  }

  // Carrying Stretcher indicator overlay on SAR!
  if (carrying) {
    px(ctx, 2, 14 + bob, 20, 4, '#090d16');
    px(ctx, 3, 15 + bob, 18, 2, '#65a30d');
    px(ctx, 9, 13 + bob, 6, 3, '#f0be96'); // carried victim head
  }

  // Classic Fire Emblem "Acted / Waited" Desaturated Dim Effect!
  if (acted) {
    const img = ctx.getImageData(0, 0, 24, 24);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const lum = Math.round(d[i] * 0.35 + d[i + 1] * 0.45 + d[i + 2] * 0.20) * 0.72;
      d[i] = lum; d[i + 1] = lum; d[i + 2] = Math.min(255, lum + 12);
    }
    ctx.putImageData(img, 0, 0);
  }

  spriteCache.set(key, c);
  return c;
}

export function getVictimMapSprite(v, frame = 0) {
  const f = frame % 2;
  const pose = v.trapped ? 'trapped' : (v.died ? 'deceased' : v.pose);
  const bleed = v.injuries.has('leg_arterial') && !v.appliedLsi.has('tourniquet');
  const key = `v_${v.id}_${pose}_${f}_${bleed ? 1 : 0}_${v.stabilized ? 1 : 0}`;
  if (spriteCache.has(key)) return spriteCache.get(key);

  const { c, ctx } = makeOffscreen(24, 24);
  const out = '#090d16';
  const skin = v.died ? '#9ca3af' : (v.skin || '#eebc94');
  const shirt = v.shirt || '#475569';
  const pants = v.pants || '#1e293b';
  const hair = v.hair || '#1e1b24';

  if (pose === 'supine' || pose === 'trapped' || pose === 'deceased') {
    // Lying victim sprite across tile!
    if (bleed || v.injuries.has('abdomen_trauma') || v.injuries.has('pelvis_trauma')) {
      px(ctx, 5, 13, 14, 7, '#7f1d1d');
      if (bleed && f === 1) px(ctx, 14, 11, 3, 2, '#ef4444'); // pulsing arterial spurt!
    }
    // Horizontal body
    px(ctx, 3, 11, 18, 7, out);
    px(ctx, 4, 12, 5, 5, skin);  // head
    px(ctx, 4, 11, 4, 2, hair);
    if (v.injuries.has('head_bleed')) px(ctx, 5, 12, 3, 1, '#f8fafc');
    const heave = (pose === 'supine' && f === 1 && !v.died) ? -1 : 0;
    px(ctx, 9, 12 + heave, 6, 5, shirt);
    px(ctx, 15, 13, 5, 4, pants);

    // Concrete rubble slab pinning victim if trapped!
    if (pose === 'trapped') {
      px(ctx, 11, 8, 11, 10, '#1e293b');
      px(ctx, 12, 9, 9, 7, '#64748b');
      px(ctx, 12, 9, 9, 2, '#94a3b8');
      px(ctx, 19, 10, 4, 1, '#9a3412'); // rebar
    }
    // Stabilized cyan O2/LSI shimmer
    if (v.stabilized && !v.died) {
      px(ctx, 8, 10, 3, 2, '#38bdf8');
    }
  } else if (pose === 'seated' || pose === 'crawl') {
    const bob = f === 1 ? 1 : 0;
    px(ctx, 6, 19, 12, 3, 'rgba(0,0,0,0.45)');
    px(ctx, 7, 13 + bob, 10, 7, out);
    px(ctx, 8, 14 + bob, 8, 4, shirt);
    px(ctx, 6, 17, 12, 3, pants);
    px(ctx, 8, 6 + bob, 8, 8, out);
    px(ctx, 9, 9 + bob, 6, 4, skin);
    px(ctx, 9, 6 + bob, 6, 3, hair);
    if (v.injuries.has('head_bleed')) px(ctx, 9, 8 + bob, 6, 1, '#f8fafc');
    px(ctx, 10, 10 + bob, 1, 1, '#111827');
    px(ctx, 13, 10 + bob, 1, 1, '#111827');
  } else {
    // Standing / Walking Wounded (pediatric slightly shorter!)
    const dy = v.isPediatric ? 3 : 0;
    const bob = f === 1 ? -1 : 0;
    px(ctx, 7, 20, 10, 2, 'rgba(0,0,0,0.42)');
    px(ctx, 8, 15 + bob + dy, 3, 5 - dy * 0.4, pants);
    px(ctx, 13, 15 + bob + dy, 3, 5 - dy * 0.4, pants);
    px(ctx, 7, 10 + bob + dy, 10, 6, out);
    px(ctx, 8, 11 + bob + dy, 8, 4, shirt);
    px(ctx, 8, 3 + bob + dy, 8, 8, out);
    px(ctx, 9, 6 + bob + dy, 6, 4, skin);
    px(ctx, 9, 3 + bob + dy, 6, 3, hair);
    px(ctx, 10, 7 + bob + dy, 1, 2, '#111827');
    px(ctx, 13, 7 + bob + dy, 1, 2, '#111827');
  }

  spriteCache.set(key, c);
  return c;
}

// ============================================================================
// 3. EXPRESSIVE NDS-STYLE PIXEL BUST PORTRAITS (48x48 crisp pixel art!)
// ============================================================================
const portraitCache = new Map();

export function getPixelPortraitDataURL(opts = {}) {
  const key = JSON.stringify(opts);
  if (portraitCache.has(key)) return portraitCache.get(key);

  const { c, ctx } = makeOffscreen(48, 48);
  const {
    bg = '#17243d',
    skin = '#f0be96',
    hair = '#1e1b24',
    shirt = '#2563eb',
    expression = 'focused', // 'focused' | 'calm' | 'worried' | 'pain' | 'gasping' | 'deceased'
    hijab = false,
    helmet = false,
    headBandage = false,
    glasses = false,
    isPediatric = false
  } = opts;

  px(ctx, 0, 0, 48, 48, bg);
  // Subtle GBA dialogue diagonal sheen
  px(ctx, 0, 0, 48, 6, 'rgba(255,255,255,0.06)');

  // Shoulders & Vest/Shirt
  px(ctx, 8, 34, 32, 14, '#090d16');
  px(ctx, 10, 35, 28, 13, shirt);
  px(ctx, 20, 35, 8, 6, '#f8fafc'); // collar V
  if (helmet) {
    px(ctx, 17, 40, 14, 6, '#111827');
    px(ctx, 19, 42, 10, 2, '#fb923c');
  } else {
    px(ctx, 13, 39, 5, 5, '#ffffff');
    px(ctx, 14, 40, 3, 3, '#1d4ed8');
  }

  // Neck
  px(ctx, 20, 30, 8, 6, skin);

  // Head oval
  const hy = isPediatric ? 11 : 8;
  px(ctx, 12, hy, 24, 24, '#090d16');
  px(ctx, 14, hy + 4, 20, 18, skin);
  px(ctx, 16, hy + 21, 16, 2, skin);

  // Hair / Hijab / Helmet
  if (hijab) {
    px(ctx, 10, hy - 2, 28, 10, '#f8fafc');
    px(ctx, 10, hy + 6, 5, 22, '#e2e8f0');
    px(ctx, 33, hy + 6, 5, 22, '#e2e8f0');
    px(ctx, 12, hy + 22, 24, 9, '#f8fafc');
  } else if (helmet) {
    px(ctx, 10, hy - 3, 28, 11, '#f97316');
    px(ctx, 12, hy - 2, 24, 2, '#fdba74');
    px(ctx, 14, hy + 3, 20, 4, '#1e293b');
    px(ctx, 16, hy + 4, 6, 2, '#38bdf8');
    px(ctx, 26, hy + 4, 6, 2, '#38bdf8');
  } else {
    px(ctx, 12, hy - 1, 24, 9, hair);
    px(ctx, 14, hy + 7, 4, 3, hair);
    px(ctx, 30, hy + 7, 4, 3, hair);
    px(ctx, 20, hy + 7, 5, 2, hair);
  }

  if (headBandage) {
    px(ctx, 14, hy + 5, 20, 4, '#f8fafc');
    px(ctx, 27, hy + 6, 4, 2, '#dc2626');
  }

  // Expressive GBA Eyes & Mouth
  const ey = hy + 11;
  if (expression === 'deceased') {
    px(ctx, 16, ey + 2, 5, 2, '#1e293b');
    px(ctx, 27, ey + 2, 5, 2, '#1e293b');
    px(ctx, 21, ey + 8, 6, 1, '#334155');
  } else if (expression === 'pain') {
    px(ctx, 16, ey, 5, 2, '#111827'); px(ctx, 18, ey + 2, 3, 2, '#111827');
    px(ctx, 27, ey, 5, 2, '#111827'); px(ctx, 27, ey + 2, 3, 2, '#111827');
    px(ctx, 20, ey + 7, 8, 3, '#7f1d1d'); px(ctx, 21, ey + 7, 6, 1, '#ffffff');
  } else {
    px(ctx, 16, ey, 4, 5, '#111827'); px(ctx, 16, ey, 2, 2, '#ffffff');
    px(ctx, 28, ey, 4, 5, '#111827'); px(ctx, 28, ey, 2, 2, '#ffffff');
    if (glasses) {
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 1;
      ctx.strokeRect(14.5, ey - 1.5, 7, 7);
      ctx.strokeRect(26.5, ey - 1.5, 7, 7);
      px(ctx, 22, ey + 1, 4, 1, '#111827');
    }
    if (expression === 'gasping') {
      px(ctx, 21, ey + 7, 6, 4, '#7f1d1d');
    } else if (expression === 'worried') {
      px(ctx, 21, ey + 8, 6, 2, '#5c2b29');
    } else {
      px(ctx, 20, ey + 7, 8, 2, '#5c2b29');
    }
  }

  const url = c.toDataURL();
  portraitCache.set(key, url);
  return url;
}

// ============================================================================
// 4. CLASSIC GBA FIRE EMBLEM SIDE-VIEW 2D ACTION CUT-IN RENDERER!
// ============================================================================
export function renderGbaCutInFrame(ctx, w, h, cutIn, progress) {
  ctx.imageSmoothingEnabled = false;
  // Dramatic twilight GBA battle/clinic stage backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0b132b');
  sky.addColorStop(0.55, '#1c2541');
  sky.addColorStop(0.56, '#2b3242');
  sky.addColorStop(1, '#141926');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Silhouette ruined skyline in background
  ctx.fillStyle = '#111827';
  [[18, 32, 46, 62], [72, 48, 36, 46], [230, 28, 52, 66], [292, 44, 48, 50]].forEach(([x, y, rw, rh]) => {
    ctx.fillRect(x, y, rw, rh);
  });
  // Pixel concrete ground platform
  ctx.fillStyle = '#334155';
  ctx.fillRect(24, h * 0.56, w - 48, h * 0.34);
  ctx.fillStyle = '#475569';
  ctx.fillRect(24, h * 0.56, w - 48, 4);

  // Draw Actor (Left) & Patient (Right) upscaled crisp 3.2x!
  const actBounce = Math.sin(progress * Math.PI * 6) * 4;
  const lunge = progress < 0.5 ? (progress * 2) * 32 : (1 - (progress - 0.5) * 2) * 16;
  const actorSpr = getUnitMapSprite(cutIn.unit.visual, Math.floor(progress * 8), false, false);
  ctx.drawImage(actorSpr, Math.round(78 + lunge), Math.round(h * 0.34 + actBounce), 76, 76);

  if (cutIn.patient) {
    const patSpr = getVictimMapSprite(cutIn.patient, Math.floor(progress * 6));
    ctx.drawImage(patSpr, Math.round(w - 156), Math.round(h * 0.38), 76, 76);
  }

  // Sparkling GBA Medical / SAR Action Pixel Burst at midpoint!
  if (progress > 0.28 && progress < 0.85) {
    const bp = (progress - 0.28) / 0.57;
    const cx = w - 118, cy = h * 0.54;
    const col = cutIn.color || '#38bdf8';
    ctx.fillStyle = col;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + bp * 2.2;
      const dist = 10 + bp * 42;
      const sx = Math.round(cx + Math.cos(ang) * dist);
      const sy = Math.round(cy + Math.sin(ang) * dist * 0.7);
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
    }
    // Crisp pixel cross flash
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 4, cy - 14, 8, 28);
    ctx.fillRect(cx - 14, cy - 4, 28, 8);
  }

  // Floating GBA Action Banner + Result Popup
  ctx.fillStyle = 'rgba(7, 11, 20, 0.88)';
  ctx.fillRect(0, h - 42, w, 42);
  ctx.fillStyle = cutIn.color || '#38bdf8';
  ctx.fillRect(0, h - 42, w, 2);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(cutIn.title, w / 2, h - 22);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(cutIn.resultText, w / 2, h - 7);
}
