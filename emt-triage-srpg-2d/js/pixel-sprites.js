/* ==========================================================================
   EMT Tactical RPG — Pure 2D High-Fidelity GBA / NDS Chibi Pixel Art Engine
   Zero 3D! 100% crisp nearest-neighbor pixel art:
   - 24x24 Terrain Tiles with crisp GBA bevels, cracks, animated fire & beacons
   - 36x36 High-Fidelity Chibi Overworld Sprites (rounded silhouettes, 3-tone
     shading ramps, expressive eyes w/ catchlights, stethoscopes, ponytails,
     hijab folds, SAR visors & tools, detailed supine/seated/trapped victims)
   - 64x64 Expressive NDS-Style Bust Portraits (tapered chin, layered hair
     sheen, collar lapels, glasses, bandages, helmet visor reflections)
   - Enhanced GBA Side-View 2D Action Cut-In Stage (dynamic speedlines & SFX)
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

// Helper to shade hex colors for automatic crisp 3-tone GBA pixel ramps!
function shadeHex(hex, amt) {
  if (!hex || hex[0] !== '#') return hex || '#888888';
  let h = hex.slice(1);
  if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
  const n = parseInt(h, 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// Pixel-art rounded pill helper (avoids boxy rectangle corners!)
function roundedPx(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (w <= 2 || h <= 2) { ctx.fillRect(x, y, w, h); return; }
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
}

// Draw a 1px crisp dark pixel outline around any non-transparent sprite silhouette!
function applyPixelOutline(ctx, w, h, outlineRGB = [11, 15, 28]) {
  const src = ctx.getImageData(0, 0, w, h);
  const d = src.data;
  const out = new Uint8ClampedArray(d);
  const idx = (x, y) => (y * w + x) * 4;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = idx(x, y);
      if (d[i + 3] > 20) continue; // already filled
      // Skip shadow pixels (low alpha < 140) from triggering outline
      let touchesOpaque = false;
      if (x > 0 && d[idx(x - 1, y) + 3] >= 200) touchesOpaque = true;
      else if (x < w - 1 && d[idx(x + 1, y) + 3] >= 200) touchesOpaque = true;
      else if (y > 0 && d[idx(x, y - 1) + 3] >= 200) touchesOpaque = true;
      else if (y < h - 1 && d[idx(x, y + 1) + 3] >= 200) touchesOpaque = true;
      if (touchesOpaque) {
        out[i] = outlineRGB[0];
        out[i + 1] = outlineRGB[1];
        out[i + 2] = outlineRGB[2];
        out[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(new ImageData(out, w, h), 0, 0);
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
    px(ctx, 2 + v * 3, 4, 2, 1, '#2f3a4f');
    px(ctx, 14 - v * 2, 16, 2, 1, '#1b2230');
    px(ctx, 18, 7 + v, 1, 2, '#2f3a4f');
    if (v === 1) {
      px(ctx, 6, 8, 5, 1, '#111622');
      px(ctx, 10, 9, 4, 1, '#111622');
      px(ctx, 13, 10, 3, 1, '#111622');
    } else if (v === 2) {
      px(ctx, 11, 2, 2, 7, '#eab308');
      px(ctx, 11, 15, 2, 7, '#eab308');
    }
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
    px(ctx, 0, 0, 24, 24, '#4a433b');
    px(ctx, 1, 1, 10, 10, '#5a5247');
    px(ctx, 13, 1, 10, 10, '#554d43');
    px(ctx, 1, 13, 10, 10, '#554d43');
    px(ctx, 13, 13, 10, 10, '#5d554a');
    if (v === 1) { px(ctx, 3, 4, 2, 2, '#78716c'); px(ctx, 16, 17, 3, 1, '#3b342d'); }
  } else if (type === 'rubble') {
    px(ctx, 0, 0, 24, 24, '#303642');
    px(ctx, 2, 13, 8, 7, '#64748b'); px(ctx, 3, 13, 6, 2, '#94a3b8'); px(ctx, 2, 19, 8, 2, '#1e293b');
    px(ctx, 12, 6, 9, 8, '#525e70'); px(ctx, 13, 6, 7, 2, '#7c8ba1'); px(ctx, 12, 13, 9, 2, '#1e293b');
    px(ctx, 4, 4, 5, 5, '#475569');  px(ctx, 5, 4, 3, 1, '#94a3b8');
    px(ctx, 14, 16, 6, 5, '#64748b'); px(ctx, 15, 16, 4, 1, '#cbd5e1');
    if (v % 2 === 0) {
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
    px(ctx, 1, 1, 22, 12, topC);
    px(ctx, 1, 1, 22, 2, hiC);
    px(ctx, 1, 13, 22, 10, face);
    px(ctx, 4, 15, 5, 5, '#090d16'); px(ctx, 5, 15, 3, 1, '#1e293b');
    px(ctx, 14, 15, 5, 5, '#090d16'); px(ctx, 15, 15, 3, 1, '#1e293b');
    px(ctx, 6, 0, 1, 4, '#9a3412');
    px(ctx, 17, 0, 1, 5, '#9a3412');
    if (v === 1) { px(ctx, 9, 4, 6, 4, '#1e293b'); }
  } else if (type === 'breach') {
    px(ctx, 0, 0, 24, 24, '#242c3c');
    px(ctx, 2, 3, 20, 17, '#78716c');
    px(ctx, 3, 3, 18, 3, '#a8a29e');
    px(ctx, 2, 18, 20, 3, '#292524');
    px(ctx, 10, 4, 2, 5, '#1c1917');
    px(ctx, 11, 8, 2, 5, '#f97316');
    px(ctx, 9, 12, 3, 5, '#1c1917');
    px(ctx, 6, 9, 5, 1, '#fb923c');
    px(ctx, 13, 13, 5, 1, '#fb923c');
  } else if (type === 'car') {
    px(ctx, 0, 0, 24, 24, '#242c3c');
    roundedPx(ctx, 2, 6, 20, 12, '#991b1b');
    px(ctx, 4, 7, 16, 4, '#ef4444');
    px(ctx, 6, 8, 5, 4, '#38bdf8');
    px(ctx, 13, 8, 4, 4, '#1e293b');
    px(ctx, 4, 17, 4, 3, '#0f172a');
    px(ctx, 16, 17, 4, 3, '#0f172a');
    px(ctx, 18, 5, 3, 3, '#fb923c');
  } else if (type === 'fire') {
    px(ctx, 0, 0, 24, 24, '#2b1d1c');
    px(ctx, 3, 15, 18, 6, '#451a03');
    const shift = (animF % 2 === 0) ? 0 : 1;
    const hBoost = (animF === 1 || animF === 2) ? 2 : 0;
    px(ctx, 4, 10 - hBoost, 16, 10 + hBoost, '#dc2626');
    px(ctx, 6 + shift, 6 - hBoost, 12, 8 + hBoost, '#ea580c');
    px(ctx, 8 - shift, 9 - hBoost, 8, 9 + hBoost, '#f97316');
    px(ctx, 9 + shift, 12, 6, 6, '#facc15');
    px(ctx, 11, 14, 2, 3, '#fef9c3');
    px(ctx, 5 + animF * 2, 3 + (animF % 2), 2, 2, '#fde047');
    px(ctx, 18 - animF * 2, 2 + ((animF + 1) % 2), 1, 2, '#fb923c');
  } else if (type === 'depot') {
    px(ctx, 0, 0, 24, 24, '#364152');
    px(ctx, 2, 2, 20, 14, '#e7e2d4');
    px(ctx, 4, 1, 16, 3, '#f8fafc');
    px(ctx, 2, 15, 20, 2, '#1d4ed8');
    px(ctx, 10, 4, 4, 10, '#dc2626');
    px(ctx, 7, 7, 10, 4, '#dc2626');
    px(ctx, 8, 17, 8, 6, '#f59e0b');
    px(ctx, 9, 18, 6, 5, '#fef3c7');
    px(ctx, 1, 18, 6, 5, '#2563eb');
    px(ctx, 2, 19, 4, 1, '#f8fafc');
  } else if (type === 'velbed') {
    px(ctx, 0, 0, 24, 24, '#293548');
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1;
    ctx.strokeRect(1.5, 1.5, 21, 21);
    px(ctx, 4, 6, 16, 12, '#3f6212');
    px(ctx, 4, 6, 16, 2, '#65a30d');
    px(ctx, 5, 8, 4, 8, '#f8fafc');
    px(ctx, 3, 5, 18, 1, '#94a3b8');
    px(ctx, 3, 18, 18, 1, '#94a3b8');
  } else if (type === 'staging_green') {
    px(ctx, 0, 0, 24, 24, '#143824');
    ctx.strokeStyle = '#22c55e';
    ctx.strokeRect(1.5, 1.5, 21, 21);
    px(ctx, 10, 7, 4, 10, '#22c55e');
    px(ctx, 7, 10, 10, 4, '#22c55e');
  } else if (type === 'ambulance') {
    px(ctx, 0, 0, 24, 24, '#1f2937');
    px(ctx, 3, 2, 18, 20, '#f8fafc');
    px(ctx, 3, 2, 18, 5, '#bae6fd');
    px(ctx, 4, 3, 16, 3, '#0284c7');
    px(ctx, 3, 19, 18, 2, '#1d4ed8');
    px(ctx, 10, 10, 4, 8, '#dc2626');
    px(ctx, 8, 12, 8, 4, '#dc2626');
    const flash = animF < 2;
    px(ctx, 5, 7, 5, 2, flash ? '#ef4444' : '#7f1d1d');
    px(ctx, 14, 7, 5, 2, flash ? '#1e3a8a' : '#38bdf8');
  }

  tileCache.set(key, c);
  return c;
}

// ============================================================================
// 2. HIGH-FIDELITY 36x36 CHIBI PIXEL OVERWORLD UNIT SPRITES (NON-BOXY!)
// ============================================================================
const spriteCache = new Map();

export function getUnitMapSprite(unitVisual, frame = 0, acted = false, carrying = false) {
  const f = frame % 2;
  const key = `u36_${unitVisual}_${f}_${acted ? 1 : 0}_${carrying ? 1 : 0}`;
  if (spriteCache.has(key)) return spriteCache.get(key);

  const W = 36, H = 36;
  const { c, ctx } = makeOffscreen(W, H);
  const bob = f === 1 ? -1 : 0;
  const armSwing = f === 1 ? 1 : 0;

  const palettes = {
    nakes_male: {
      skin: '#f2c19b', hair: '#211c29', hairHi: '#423a52', vest: '#2563eb', vestHi: '#60a5fa', vestLo: '#1e3a8a',
      sleeve: '#f1f5f9', pants: '#1e3a5f', boot: '#1e293b', coat: true, steth: true, style: 'spiky'
    },
    nakes_female: {
      skin: '#f5c9a6', hair: '#5c3322', hairHi: '#8a5038', vest: '#2563eb', vestHi: '#60a5fa', vestLo: '#1d4ed8',
      sleeve: '#f8fafc', pants: '#1e3a5f', boot: '#1e293b', pony: true, radio: true, blush: true, style: 'bangs'
    },
    nakes_hijab: {
      skin: '#edb993', hair: '#f8fafc', hairHi: '#ffffff', vest: '#2563eb', vestHi: '#60a5fa', vestLo: '#1e40af',
      sleeve: '#f8fafc', pants: '#cbd5e1', boot: '#334155', hijab: true, steth: true, blush: true, style: 'hijab'
    },
    surgeon_teal: {
      skin: '#eac09a', hair: '#1d2432', hairHi: '#3d4c68', vest: '#0d9488', vestHi: '#2dd4bf', vestLo: '#115e59',
      sleeve: '#ccfbf1', pants: '#134e4a', boot: '#0f172a', glasses: true, steth: true, satchel: '#dc2626', style: 'neat'
    },
    scout_medic: {
      skin: '#f3c7a2', hair: '#883426', hairHi: '#bd533d', vest: '#0284c7', vestHi: '#38bdf8', vestLo: '#075985',
      sleeve: '#e0f2fe', pants: '#1e293b', boot: '#0f172a', bobcut: true, radio: true, blush: true, clipboard: true, style: 'bob'
    },
    sar_orange: {
      skin: '#e5b189', hair: '#f97316', hairHi: '#fdba74', vest: '#ea580c', vestHi: '#fb923c', vestLo: '#9a3412',
      sleeve: '#ea580c', pants: '#c2410c', boot: '#1c1917', helmet: true, sarTool: true, style: 'helmet'
    },
    sar_hazmat: {
      skin: '#dcb08d', hair: '#eab308', hairHi: '#fef08a', vest: '#dc2626', vestHi: '#f87171', vestLo: '#7f1d1d',
      sleeve: '#dc2626', pants: '#7f1d1d', boot: '#1c1917', helmet: true, helmetColor: '#facc15', sarExting: true, style: 'helmet'
    },
    logistics: {
      skin: '#ecc09a', hair: '#2b221e', hairHi: '#52423a', vest: '#0284c7', vestHi: '#38bdf8', vestLo: '#0369a1',
      sleeve: '#e2e8f0', pants: '#334155', boot: '#0f172a', cap: true, backpack: true, style: 'cap'
    }
  };
  const p = palettes[unitVisual] || palettes.nakes_male;
  const skinLo = shadeHex(p.skin, -24);
  const skinHi = shadeHex(p.skin, 16);

  // Back accessories rendered behind body (backpack / ponytail / hydraulic tool)
  if (p.backpack) {
    roundedPx(ctx, 23, 17 + bob, 7, 10, '#ca8a04');
    px(ctx, 24, 18 + bob, 5, 3, '#facc15');
    px(ctx, 25, 22 + bob, 3, 4, '#2563eb');
    px(ctx, 26, 23 + bob, 1, 2, '#ffffff');
  }
  if (p.sarTool) {
    // Diagonal crowbar / rescue spreader behind SAR shoulder
    px(ctx, 24, 13 + bob, 2, 11, '#94a3b8');
    px(ctx, 25, 11 + bob, 3, 3, '#cbd5e1');
  }
  if (p.sarExting) {
    // Compact red/silver fire extinguisher tank on back
    roundedPx(ctx, 24, 17 + bob, 6, 9, '#b91c1c');
    px(ctx, 25, 18 + bob, 2, 6, '#f87171');
    px(ctx, 25, 15 + bob, 4, 2, '#cbd5e1');
  }
  if (p.pony) {
    // Bouncing chibi side ponytail!
    const py = 10 + bob + (f === 1 ? 1 : 0);
    roundedPx(ctx, 24, py, 6, 7, p.hair);
    px(ctx, 25, py + 1, 3, 2, p.hairHi);
    px(ctx, 24, py + 1, 2, 2, '#ef4444'); // hair tie
  }

  // ---- LEGS & ANGLED BOOTS (Tapered chibi stance, never boxy!) ----
  const lStep = f === 1 ? -1 : 0;
  const rStep = f === 1 ? 0 : -1;
  // Left leg
  px(ctx, 12, 26 + bob, 4, 4, p.pants);
  px(ctx, 13, 26 + bob, 1, 3, shadeHex(p.pants, 22));
  roundedPx(ctx, 11, 29 + bob + lStep, 5, 4, p.boot);
  px(ctx, 12, 30 + bob + lStep, 2, 1, '#64748b'); // boot specular
  // Right leg
  px(ctx, 20, 26 + bob, 4, 4, p.pants);
  px(ctx, 21, 26 + bob, 1, 3, shadeHex(p.pants, 22));
  roundedPx(ctx, 20, 29 + bob + rStep, 5, 4, p.boot);
  px(ctx, 21, 30 + bob + rStep, 2, 1, '#64748b');

  // ---- TORSO / ROUNDED CHIBI JACKET / LAB COAT / SAR SUIT ----
  if (p.coat) {
    // Flowing white doctor coat skirt flaring slightly
    roundedPx(ctx, 10, 18 + bob, 16, 10, '#e2e8f0');
    px(ctx, 11, 18 + bob, 14, 8, '#f8fafc');
    px(ctx, 15, 19 + bob, 6, 8, p.vest); // inner blue scrubs
    px(ctx, 16, 19 + bob, 4, 2, p.vestHi);
    px(ctx, 10, 24 + bob, 5, 3, '#cbd5e1'); // coat hem shade
    px(ctx, 21, 24 + bob, 5, 3, '#cbd5e1');
  } else {
    roundedPx(ctx, 11, 18 + bob, 14, 9, p.vestLo);
    roundedPx(ctx, 12, 18 + bob, 12, 7, p.vest);
    px(ctx, 13, 18 + bob, 10, 2, p.vestHi); // shoulder top highlight
    // Belt / utility waist
    px(ctx, 11, 25 + bob, 14, 2, '#1e293b');
    px(ctx, 16, 25 + bob, 4, 2, '#eab308'); // belt buckle
  }

  // Chest Gear Details
  if (p.helmet) {
    // High-vis silver reflective stripes + SAR badge
    px(ctx, 12, 22 + bob, 12, 2, '#e2e8f0');
    px(ctx, 13, 22 + bob, 10, 1, '#ffffff');
    px(ctx, 15, 19 + bob, 6, 2, '#111827');
    px(ctx, 16, 19 + bob, 4, 1, '#fef08a');
  } else if (!p.coat) {
    // Center zip + white medical cross + ID badge
    px(ctx, 17, 19 + bob, 2, 6, p.vestLo);
    px(ctx, 13, 20 + bob, 3, 1, '#ffffff');
    px(ctx, 14, 19 + bob, 1, 3, '#ffffff');
    px(ctx, 20, 20 + bob, 3, 2, '#f8fafc');
    px(ctx, 20, 21 + bob, 3, 1, '#38bdf8');
  }
  if (p.steth) {
    // Draped silver stethoscope around collar!
    px(ctx, 14, 18 + bob, 1, 4, '#334155');
    px(ctx, 21, 18 + bob, 1, 4, '#334155');
    px(ctx, 15, 22 + bob, 6, 1, '#475569');
    px(ctx, 17, 23 + bob, 2, 2, '#cbd5e1');
  }
  if (p.radio) {
    // Shoulder tactical radio & thin antenna!
    px(ctx, 10, 17 + bob, 2, 3, '#1e293b');
    px(ctx, 10, 13 + bob, 1, 4, '#64748b');
    px(ctx, 10, 12 + bob, 1, 1, '#38bdf8');
  }
  if (p.satchel) {
    roundedPx(ctx, 22, 21 + bob, 5, 5, p.satchel);
    px(ctx, 24, 22 + bob, 1, 3, '#ffffff');
    px(ctx, 23, 23 + bob, 3, 1, '#ffffff');
  }

  // ---- CURVED ARMS & HANDS ----
  // Left arm
  roundedPx(ctx, 8, 19 + bob + armSwing, 4, 6, p.sleeve);
  px(ctx, 9, 19 + bob + armSwing, 2, 2, shadeHex(p.sleeve, 15));
  px(ctx, 9, 24 + bob + armSwing, 2, 2, p.skin); // hand
  if (p.clipboard) {
    px(ctx, 6, 22 + bob + armSwing, 4, 4, '#92400e');
    px(ctx, 7, 23 + bob + armSwing, 2, 2, '#f8fafc');
  }
  // Right arm
  roundedPx(ctx, 24, 19 + bob - armSwing, 4, 6, p.sleeve);
  px(ctx, 25, 19 + bob - armSwing, 2, 2, shadeHex(p.sleeve, 15));
  px(ctx, 25, 24 + bob - armSwing, 2, 2, p.skin);

  // ---- ROUNDED CHIBI HEAD (Generous 15x14 sculpted proportions, NOT boxy!) ----
  const hy = 4 + bob;
  // Soft rounded chibi skull + tapered chin!
  px(ctx, 13, hy, 10, 1, p.skin);       // crown
  px(ctx, 11, hy + 1, 14, 10, p.skin); // upper/mid head
  px(ctx, 12, hy + 11, 12, 2, p.skin); // cheek curve
  px(ctx, 14, hy + 13, 8, 1, skinLo);  // soft tapered chin shadow
  // Ears
  px(ctx, 10, hy + 7, 1, 3, skinLo);
  px(ctx, 25, hy + 7, 1, 3, skinLo);
  // Subtle forehead & cheek highlight + chin shading
  px(ctx, 13, hy + 6, 4, 2, skinHi);
  px(ctx, 12, hy + 11, 12, 1, skinLo);

  // Expressive GBA/NDS Chibi Anime Eyes (3px tall w/ crisp catchlight!)
  px(ctx, 13, hy + 8, 3, 3, '#111827');
  px(ctx, 13, hy + 8, 1, 1, '#ffffff');
  px(ctx, 15, hy + 10, 1, 1, '#38bdf8'); // iris glint
  px(ctx, 20, hy + 8, 3, 3, '#111827');
  px(ctx, 20, hy + 8, 1, 1, '#ffffff');
  px(ctx, 22, hy + 10, 1, 1, '#38bdf8');
  if (p.blush) {
    px(ctx, 12, hy + 10, 2, 1, '#f472b6');
    px(ctx, 22, hy + 10, 2, 1, '#f472b6');
  }
  if (p.glasses) {
    px(ctx, 12, hy + 7, 5, 1, '#94a3b8');
    px(ctx, 19, hy + 7, 5, 1, '#94a3b8');
    px(ctx, 17, hy + 8, 2, 1, '#94a3b8');
  }
  // Tiny confident chibi smile
  px(ctx, 17, hy + 12, 2, 1, '#8c5346');

  // ---- SCULPTED HAIR / HIJAB / CAP / SAR HELMET ----
  if (p.hijab) {
    // Rounded sculpted hijab hood + flowing drape over shoulders!
    px(ctx, 12, hy - 1, 12, 2, '#f8fafc');
    px(ctx, 10, hy + 1, 16, 4, '#f8fafc');
    px(ctx, 12, hy + 1, 10, 2, '#ffffff'); // top silk highlight
    px(ctx, 10, hy + 5, 3, 10, '#e2e8f0'); // left side drape
    px(ctx, 23, hy + 5, 3, 10, '#e2e8f0'); // right side drape
    px(ctx, 11, hy + 13, 14, 4, '#f8fafc'); // chest wrap
    px(ctx, 12, hy + 15, 12, 2, '#cbd5e1'); // fold shadow
    px(ctx, 13, hy + 5, 10, 1, '#94a3b8'); // inner underscarf line
  } else if (p.helmet) {
    const hc = p.helmetColor || '#f97316';
    const hcHi = shadeHex(hc, 42);
    const hcLo = shadeHex(hc, -38);
    // Dome curve (not a flat box!)
    px(ctx, 13, hy - 2, 10, 2, hcHi);
    px(ctx, 11, hy, 14, 4, hc);
    px(ctx, 10, hy + 3, 16, 3, hcLo);
    // Brim ridge
    px(ctx, 9, hy + 5, 18, 2, hc);
    // Glossy cyan tactical goggles across brow
    px(ctx, 12, hy + 3, 12, 3, '#1e293b');
    px(ctx, 13, hy + 4, 4, 2, '#38bdf8');
    px(ctx, 14, hy + 4, 2, 1, '#e0f2fe');
    px(ctx, 19, hy + 4, 4, 2, '#38bdf8');
    px(ctx, 20, hy + 4, 2, 1, '#e0f2fe');
    // Headlamp LED
    px(ctx, 17, hy + 1, 2, 2, '#fef08a');
  } else if (p.cap) {
    // Peaked logistics baseball/EMT cap!
    px(ctx, 13, hy - 1, 10, 2, '#38bdf8');
    px(ctx, 11, hy + 1, 14, 4, '#0284c7');
    px(ctx, 9, hy + 4, 17, 2, '#0369a1'); // front visor peak
    px(ctx, 16, hy + 1, 4, 2, '#facc15'); // EMT emblem
    // Side hair tufts below cap
    px(ctx, 11, hy + 6, 2, 3, p.hair);
    px(ctx, 23, hy + 6, 2, 3, p.hair);
  } else {
    // Layered anime chibi hair dome + stepped bangs + specular sheen!
    px(ctx, 13, hy - 1, 10, 2, p.hair);
    px(ctx, 11, hy + 1, 14, 5, p.hair);
    px(ctx, 10, hy + 3, 16, 4, p.hair);
    // Curved GBA hair sheen band
    px(ctx, 13, hy + 1, 4, 2, p.hairHi);
    px(ctx, 19, hy + 2, 4, 1, p.hairHi);
    // Stepped jagged anime bangs framing forehead
    px(ctx, 11, hy + 6, 2, 3, p.hair);
    px(ctx, 14, hy + 6, 3, 2, p.hair);
    px(ctx, 19, hy + 6, 3, 2, p.hair);
    px(ctx, 23, hy + 6, 2, 3, p.hair);
    if (p.style === 'spiky') {
      px(ctx, 12, hy - 2, 3, 2, p.hair);
      px(ctx, 17, hy - 2, 4, 2, p.hair);
    } else if (p.bobcut) {
      px(ctx, 10, hy + 7, 2, 6, p.hair);
      px(ctx, 24, hy + 7, 2, 6, p.hair);
      px(ctx, 23, hy + 6, 2, 1, '#fef08a'); // golden hairclip
    }
  }

  // Carrying Stretcher visual overlay on SAR!
  if (carrying) {
    roundedPx(ctx, 3, 20 + bob, 30, 6, '#3f6212');
    px(ctx, 4, 21 + bob, 28, 3, '#65a30d');
    px(ctx, 2, 22 + bob, 32, 1, '#cbd5e1'); // stretcher poles
    roundedPx(ctx, 12, 18 + bob, 7, 5, '#f0be96'); // carried victim chibi head
    px(ctx, 12, 18 + bob, 6, 2, '#334155');
  }

  // Apply crisp 1px GBA pixel outline around whole sculpted chibi silhouette!
  applyPixelOutline(ctx, W, H, [9, 13, 24]);

  // Soft translucent ground shadow drawn cleanly UNDER outline
  ctx.globalCompositeOperation = 'destination-over';
  roundedPx(ctx, 9, 31, 18, 4, 'rgba(0,0,0,0.44)');
  ctx.globalCompositeOperation = 'source-over';

  // Classic Fire Emblem "Acted / Waited" Desaturated Cool-Grey Dim Effect!
  if (acted) {
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 160) continue;
      const lum = Math.round(d[i] * 0.34 + d[i + 1] * 0.46 + d[i + 2] * 0.20) * 0.72;
      d[i] = lum; d[i + 1] = lum; d[i + 2] = Math.min(255, lum + 16);
    }
    ctx.putImageData(img, 0, 0);
  }

  spriteCache.set(key, c);
  return c;
}

// ============================================================================
// 2B. HIGH-FIDELITY 36x36 CHIBI PIXEL VICTIM SPRITES (ALL POSES & INJURIES!)
// ============================================================================
export function getVictimMapSprite(v, frame = 0) {
  const f = frame % 2;
  const pose = v.trapped ? 'trapped' : (v.died ? 'deceased' : v.pose);
  const bleed = v.injuries.has('leg_arterial') && !v.appliedLsi.has('tourniquet');
  const key = `v36_${v.id}_${pose}_${f}_${bleed ? 1 : 0}_${v.stabilized ? 1 : 0}`;
  if (spriteCache.has(key)) return spriteCache.get(key);

  const W = 36, H = 36;
  const { c, ctx } = makeOffscreen(W, H);
  const skin = v.died ? '#9ca3af' : (v.skin || '#eebc94');
  const skinLo = shadeHex(skin, -24);
  const shirt = v.shirt || '#475569';
  const shirtHi = shadeHex(shirt, 28);
  const shirtLo = shadeHex(shirt, -26);
  const pants = v.pants || '#1e293b';
  const hair = v.hair || '#1e1b24';
  const hairHi = shadeHex(hair, 30);

  if (pose === 'supine' || pose === 'trapped' || pose === 'deceased') {
    const heave = (pose === 'supine' && f === 1 && !v.died) ? -1 : 0;

    // Horizontal sculpted chibi supine body!
    // Legs & Boots (right side)
    roundedPx(ctx, 22, 19, 10, 4, pants);
    roundedPx(ctx, 22, 23, 9, 4, shadeHex(pants, -16));
    px(ctx, 30, 19, 3, 4, '#1e293b');
    px(ctx, 29, 23, 3, 4, '#1e293b');

    // Torso (breathing chest heave!)
    roundedPx(ctx, 13, 18 + heave, 10, 9, shirtLo);
    roundedPx(ctx, 14, 18 + heave, 9, 7, shirt);
    px(ctx, 15, 19 + heave, 6, 2, shirtHi);
    // Arms resting / clutching chest or abdomen
    roundedPx(ctx, 15, 22 + heave, 5, 3, skin);
    if (v.injuries.has('chest_trauma') || v.injuries.has('abdomen_trauma')) {
      px(ctx, 17, 20 + heave, 3, 3, '#991b1b');
    }

    // Rounded Chibi Head lying on left side
    roundedPx(ctx, 4, 16, 10, 10, skin);
    px(ctx, 5, 24, 8, 2, skinLo);
    if (v.hijab) {
      roundedPx(ctx, 3, 15, 9, 11, '#f8fafc');
      roundedPx(ctx, 6, 17, 7, 8, skin);
    } else {
      roundedPx(ctx, 3, 15, 6, 10, hair);
      px(ctx, 4, 16, 3, 3, hairHi);
    }
    // Head bandage w/ crimson soak
    if (v.injuries.has('head_bleed')) {
      px(ctx, 6, 16, 4, 9, '#f8fafc');
      px(ctx, 7, 19, 2, 3, '#dc2626');
    }
    // Lying face eye (closed X/line if deceased, pained/gasping otherwise)
    if (v.died) {
      px(ctx, 10, 19, 2, 1, '#334155');
      px(ctx, 10, 22, 2, 1, '#334155');
    } else {
      px(ctx, 10, 19, 2, 2, '#111827');
      px(ctx, 10, 22, 2, 2, '#111827');
    }

    // Concrete slab pinning victim if trapped!
    if (pose === 'trapped') {
      roundedPx(ctx, 18, 12, 15, 16, '#475569');
      px(ctx, 19, 13, 13, 4, '#94a3b8');
      px(ctx, 19, 17, 13, 8, '#64748b');
      px(ctx, 19, 24, 13, 3, '#334155');
      // Jagged crack + protruding rusty rebar!
      px(ctx, 24, 14, 1, 8, '#1e293b');
      px(ctx, 29, 15, 5, 1, '#b45309');
      px(ctx, 30, 18, 4, 1, '#9a3412');
    }

    // Apply crisp 1px pixel outline around body & slab
    applyPixelOutline(ctx, W, H, [9, 13, 24]);

    // Blood pool & pulsing arterial droplets underneath/above
    ctx.globalCompositeOperation = 'destination-over';
    if (bleed || v.injuries.has('abdomen_trauma') || v.injuries.has('pelvis_trauma')) {
      roundedPx(ctx, 10, 22, 18, 8, 'rgba(127, 29, 29, 0.85)');
      roundedPx(ctx, 13, 24, 12, 5, 'rgba(185, 28, 28, 0.75)');
    }
    roundedPx(ctx, 4, 24, 28, 5, 'rgba(0,0,0,0.38)');
    ctx.globalCompositeOperation = 'source-over';

    if (bleed && f === 1) {
      px(ctx, 23, 15, 2, 2, '#ef4444');
      px(ctx, 26, 13, 2, 2, '#fca5a5');
    }
    if (v.stabilized && !v.died) {
      // Crisp cyan O2/stabilized IV badge sparkle
      px(ctx, 12, 14, 4, 2, '#38bdf8');
      px(ctx, 13, 13, 2, 4, '#e0f2fe');
    }
  } else if (pose === 'seated' || pose === 'crawl') {
    const bob = f === 1 ? 1 : 0;
    // Bent legs seated on rubble
    roundedPx(ctx, 8, 25, 9, 5, pants);
    roundedPx(ctx, 19, 25, 9, 5, pants);
    px(ctx, 7, 27, 4, 3, '#1e293b');
    px(ctx, 25, 27, 4, 3, '#1e293b');

    // Hunched chibi torso
    roundedPx(ctx, 11, 18 + bob, 14, 9, shirtLo);
    roundedPx(ctx, 12, 18 + bob, 12, 7, shirt);
    px(ctx, 13, 18 + bob, 9, 2, shirtHi);
    // Arms clutching knee / abdomen
    roundedPx(ctx, 9, 20 + bob, 4, 5, shirt);
    px(ctx, 11, 23 + bob, 3, 2, skin);
    roundedPx(ctx, 23, 20 + bob, 4, 5, shirt);
    px(ctx, 22, 23 + bob, 3, 2, skin);

    // Rounded Chibi Head
    const hy = 6 + bob;
    px(ctx, 13, hy, 10, 1, skin);
    px(ctx, 11, hy + 1, 14, 10, skin);
    px(ctx, 12, hy + 11, 12, 2, skinLo);
    if (v.hijab) {
      px(ctx, 10, hy - 1, 16, 6, hair);
      px(ctx, 10, hy + 5, 3, 9, shadeHex(hair, -18));
      px(ctx, 23, hy + 5, 3, 9, shadeHex(hair, -18));
      px(ctx, 12, hy + 12, 12, 4, hair);
    } else {
      px(ctx, 12, hy - 1, 12, 2, hair);
      px(ctx, 10, hy + 1, 16, 5, hair);
      px(ctx, 13, hy + 1, 5, 2, hairHi);
      px(ctx, 11, hy + 6, 3, 2, hair);
      px(ctx, 22, hy + 6, 3, 2, hair);
    }
    if (v.injuries.has('head_bleed')) {
      px(ctx, 11, hy + 4, 14, 3, '#f8fafc');
      px(ctx, 20, hy + 5, 3, 2, '#dc2626');
    }
    // Worried / pained chibi eyes
    px(ctx, 13, hy + 8, 3, 2, '#111827'); px(ctx, 13, hy + 8, 1, 1, '#ffffff');
    px(ctx, 20, hy + 8, 3, 2, '#111827'); px(ctx, 20, hy + 8, 1, 1, '#ffffff');
    px(ctx, 16, hy + 11, 4, 1, '#7f1d1d');

    applyPixelOutline(ctx, W, H, [9, 13, 24]);
    ctx.globalCompositeOperation = 'destination-over';
    roundedPx(ctx, 7, 28, 22, 4, 'rgba(0,0,0,0.42)');
    ctx.globalCompositeOperation = 'source-over';
  } else {
    // Standing / Walking Wounded (pediatric visibly shorter with cute chibi ratio!)
    const isKid = !!v.isPediatric;
    const dy = isKid ? 4 : 0;
    const bob = f === 1 ? -1 : 0;
    const step = f === 1 ? -1 : 0;

    // Legs
    px(ctx, 13, 26 + bob + Math.floor(dy * 0.3), 4, 5 - Math.floor(dy * 0.3), pants);
    px(ctx, 19, 26 + bob + Math.floor(dy * 0.3), 4, 5 - Math.floor(dy * 0.3), pants);
    roundedPx(ctx, 12, 30 + bob + step, 5, 3, '#1e293b');
    roundedPx(ctx, 19, 30 + bob - step, 5, 3, '#1e293b');

    // Torso
    const ty = 18 + bob + dy;
    const th = isKid ? 7 : 9;
    roundedPx(ctx, 11, ty, 14, th, shirtLo);
    roundedPx(ctx, 12, ty, 12, th - 2, shirt);
    px(ctx, 13, ty, 9, 2, shirtHi);
    // Arms (one arm in white sling if arm_fracture!)
    roundedPx(ctx, 8, ty + 1, 4, 5, shirt);
    px(ctx, 9, ty + 5, 2, 2, skin);
    roundedPx(ctx, 24, ty + 1, 4, 5, shirt);
    px(ctx, 25, ty + 5, 2, 2, skin);
    if (v.injuries.has('arm_fracture')) {
      px(ctx, 11, ty + 3, 10, 2, '#f8fafc');
    }

    // Rounded Chibi Head
    const hy = 5 + bob + dy;
    px(ctx, 13, hy, 10, 1, skin);
    px(ctx, 11, hy + 1, 14, 10, skin);
    px(ctx, 12, hy + 11, 12, 2, skinLo);
    if (v.hijab) {
      px(ctx, 10, hy - 1, 16, 6, hair);
      px(ctx, 10, hy + 5, 3, 9, shadeHex(hair, -18));
      px(ctx, 23, hy + 5, 3, 9, shadeHex(hair, -18));
      px(ctx, 12, hy + 12, 12, 3, hair);
    } else {
      px(ctx, 12, hy - 1, 12, 2, hair);
      px(ctx, 10, hy + 1, 16, 5, hair);
      px(ctx, 13, hy + 1, 5, 2, hairHi);
      px(ctx, 11, hy + 6, 3, 2, hair);
      px(ctx, 22, hy + 6, 3, 2, hair);
    }
    if (v.injuries.has('head_bleed')) {
      px(ctx, 11, hy + 4, 14, 3, '#f8fafc');
      px(ctx, 20, hy + 5, 3, 2, '#dc2626');
    }
    // Expressive chibi eyes + glasses
    px(ctx, 13, hy + 8, 3, 3, '#111827'); px(ctx, 13, hy + 8, 1, 1, '#ffffff');
    px(ctx, 20, hy + 8, 3, 3, '#111827'); px(ctx, 20, hy + 8, 1, 1, '#ffffff');
    if (v.glasses) {
      px(ctx, 12, hy + 7, 5, 1, '#e2e8f0');
      px(ctx, 19, hy + 7, 5, 1, '#e2e8f0');
      px(ctx, 17, hy + 8, 2, 1, '#e2e8f0');
    }
    if (isKid) {
      px(ctx, 12, hy + 10, 2, 1, '#f472b6');
      px(ctx, 22, hy + 10, 2, 1, '#f472b6');
    }

    applyPixelOutline(ctx, W, H, [9, 13, 24]);
    ctx.globalCompositeOperation = 'destination-over';
    roundedPx(ctx, 10, 31, 16, 4, 'rgba(0,0,0,0.40)');
    ctx.globalCompositeOperation = 'source-over';
  }

  spriteCache.set(key, c);
  return c;
}

// ============================================================================
// 3. EXPRESSIVE 64x64 NDS-STYLE FIRE EMBLEM PIXEL BUST PORTRAITS!
// ============================================================================
const portraitCache = new Map();

export function getPixelPortraitDataURL(opts = {}) {
  const key = JSON.stringify(opts);
  if (portraitCache.has(key)) return portraitCache.get(key);

  const W = 64, H = 64;
  const { c, ctx } = makeOffscreen(W, H);
  const {
    bg = '#15223b',
    skin = '#f0be96',
    hair = '#1e1b24',
    shirt = '#2563eb',
    expression = 'focused', // 'focused' | 'calm' | 'worried' | 'pain' | 'gasping' | 'deceased'
    hijab = false,
    helmet = false,
    helmetColor = '#f97316',
    cap = false,
    headBandage = false,
    glasses = false,
    steth = false,
    isPediatric = false
  } = opts;

  const skinLo = shadeHex(skin, -26);
  const skinHi = shadeHex(skin, 18);
  const hairHi = shadeHex(hair, 38);
  const hairLo = shadeHex(hair, -28);
  const shirtHi = shadeHex(shirt, 28);
  const shirtLo = shadeHex(shirt, -30);

  // Subtle NDS dialogue portrait backdrop w/ radial vignette stripes
  px(ctx, 0, 0, W, H, bg);
  px(ctx, 0, 0, W, 10, 'rgba(255,255,255,0.05)');
  px(ctx, 0, 52, W, 12, 'rgba(0,0,0,0.22)');

  // ---- SCULPTED SHOULDERS, COLLAR LAPELS & UNIFORM ----
  roundedPx(ctx, 9, 44, 46, 22, '#0a0f1d');
  roundedPx(ctx, 11, 45, 42, 20, shirtLo);
  roundedPx(ctx, 13, 45, 38, 18, shirt);
  px(ctx, 15, 45, 34, 4, shirtHi);
  // Crisp V-collar & undershirt
  px(ctx, 25, 45, 14, 7, '#f8fafc');
  px(ctx, 27, 47, 10, 6, '#e2e8f0');
  px(ctx, 29, 52, 6, 4, '#cbd5e1');

  if (helmet) {
    // High-vis SAR chest harness & reflective strip
    px(ctx, 14, 55, 36, 3, '#e2e8f0');
    px(ctx, 16, 55, 32, 1, '#ffffff');
    px(ctx, 23, 49, 18, 5, '#111827');
    px(ctx, 26, 51, 12, 2, '#fb923c');
  } else {
    // Medical vest badge & cross
    px(ctx, 16, 51, 7, 7, '#ffffff');
    px(ctx, 18, 52, 3, 5, '#dc2626');
    px(ctx, 17, 53, 5, 3, '#dc2626');
    px(ctx, 41, 51, 7, 5, '#f8fafc');
    px(ctx, 42, 54, 5, 1, '#38bdf8');
  }
  if (steth) {
    px(ctx, 22, 45, 2, 11, '#334155');
    px(ctx, 40, 45, 2, 11, '#334155');
    px(ctx, 24, 55, 16, 2, '#475569');
    px(ctx, 30, 56, 4, 4, '#cbd5e1');
  }

  // Neck + Chin Cast Shadow
  px(ctx, 26, 39, 12, 8, skin);
  px(ctx, 26, 39, 12, 3, skinLo);

  // ---- SCULPTED OVAL CHIBI FACE (Tapered cheeks & chin, ZERO boxiness!) ----
  const hy = isPediatric ? 14 : 10;
  // Back hair silhouette behind ears (for non-helmet/hijab)
  if (!hijab && !helmet) {
    roundedPx(ctx, 14, hy + 2, 36, 26, '#0a0f1d');
    roundedPx(ctx, 16, hy + 4, 32, 23, hairLo);
  }

  // Face dark outline + soft rounded stepped oval!
  px(ctx, 21, hy + 1, 22, 2, '#0a0f1d');
  px(ctx, 17, hy + 3, 30, 24, '#0a0f1d');
  px(ctx, 19, hy + 27, 26, 4, '#0a0f1d');
  px(ctx, 23, hy + 31, 18, 2, '#0a0f1d');

  // Face skin fill (tapered chin!)
  px(ctx, 19, hy + 5, 26, 21, skin);
  px(ctx, 21, hy + 26, 22, 4, skin);
  px(ctx, 25, hy + 30, 14, 2, skinLo);
  // Ears
  px(ctx, 16, hy + 16, 3, 6, skinLo);
  px(ctx, 45, hy + 16, 3, 6, skinLo);
  // Forehead & nose/cheek pixel highlights
  px(ctx, 21, hy + 11, 7, 3, skinHi);
  px(ctx, 30, hy + 20, 2, 2, skinLo); // delicate anime nose dot!

  // ---- SCULPTED HAIR / HIJAB / HELMET / CAP ----
  if (hijab) {
    roundedPx(ctx, 13, hy - 2, 38, 16, '#0a0f1d');
    roundedPx(ctx, 15, hy - 1, 34, 13, '#f8fafc');
    px(ctx, 20, hy, 20, 4, '#ffffff');
    // Draped sides
    px(ctx, 13, hy + 10, 7, 28, '#e2e8f0');
    px(ctx, 44, hy + 10, 7, 28, '#e2e8f0');
    px(ctx, 14, hy + 14, 2, 22, '#cbd5e1');
    px(ctx, 48, hy + 14, 2, 22, '#cbd5e1');
    // Chin wrap
    roundedPx(ctx, 16, hy + 30, 32, 12, '#f8fafc');
    px(ctx, 19, hy + 36, 26, 4, '#cbd5e1');
    px(ctx, 19, hy + 11, 26, 2, '#94a3b8'); // underscarf shadow
  } else if (helmet) {
    const hc = helmetColor || '#f97316';
    const hcHi = shadeHex(hc, 44);
    const hcLo = shadeHex(hc, -34);
    roundedPx(ctx, 13, hy - 4, 38, 18, '#0a0f1d');
    roundedPx(ctx, 15, hy - 3, 34, 15, hc);
    px(ctx, 20, hy - 2, 24, 4, hcHi);
    px(ctx, 13, hy + 9, 38, 4, hcLo);
    // Curved brow goggles with crisp cyan glass reflections
    roundedPx(ctx, 18, hy + 4, 28, 7, '#1e293b');
    px(ctx, 20, hy + 5, 10, 5, '#38bdf8'); px(ctx, 21, hy + 6, 4, 2, '#e0f2fe');
    px(ctx, 34, hy + 5, 10, 5, '#38bdf8'); px(ctx, 35, hy + 6, 4, 2, '#e0f2fe');
    px(ctx, 30, hy, 4, 3, '#fef08a'); // headlamp
  } else if (cap) {
    roundedPx(ctx, 14, hy - 3, 36, 15, '#0a0f1d');
    roundedPx(ctx, 16, hy - 2, 32, 12, '#0284c7');
    px(ctx, 20, hy - 1, 22, 3, '#38bdf8');
    px(ctx, 13, hy + 8, 38, 4, '#0369a1');
    px(ctx, 28, hy + 1, 8, 4, '#facc15');
    px(ctx, 18, hy + 12, 3, 6, hair);
    px(ctx, 43, hy + 12, 3, 6, hair);
  } else {
    // Multi-layered GBA/NDS anime hair crown + sheen band + sculpted bangs!
    roundedPx(ctx, 15, hy - 2, 34, 15, '#0a0f1d');
    roundedPx(ctx, 17, hy - 1, 30, 13, hair);
    // Specular curved hair highlight
    px(ctx, 21, hy + 1, 9, 3, hairHi);
    px(ctx, 34, hy + 2, 8, 2, hairHi);
    // Layered tapered bangs across forehead
    px(ctx, 18, hy + 10, 5, 6, hair);
    px(ctx, 24, hy + 10, 6, 4, hair);
    px(ctx, 32, hy + 10, 5, 5, hair);
    px(ctx, 40, hy + 10, 6, 6, hair);
    px(ctx, 25, hy + 13, 3, 2, skinLo); // subtle bang shadow
  }

  if (headBandage) {
    px(ctx, 19, hy + 9, 26, 5, '#f8fafc');
    px(ctx, 19, hy + 13, 26, 1, '#cbd5e1');
    px(ctx, 36, hy + 10, 5, 3, '#dc2626');
  }

  // ---- EXPRESSIVE ANIME NDS EYES, EYEBROWS & MOUTH ----
  const ey = hy + 16;
  if (expression === 'deceased') {
    px(ctx, 22, ey + 3, 6, 2, '#334155');
    px(ctx, 36, ey + 3, 6, 2, '#334155');
    px(ctx, 28, ey + 11, 8, 1, '#475569');
  } else if (expression === 'pain') {
    // Tightly wincing > < eyes + gritted mouth
    px(ctx, 21, ey + 1, 6, 2, '#111827'); px(ctx, 24, ey + 3, 4, 2, '#111827');
    px(ctx, 37, ey + 1, 6, 2, '#111827'); px(ctx, 36, ey + 3, 4, 2, '#111827');
    px(ctx, 21, ey - 2, 7, 1, hairLo);
    px(ctx, 36, ey - 2, 7, 1, hairLo);
    px(ctx, 27, ey + 10, 10, 4, '#7f1d1d');
    px(ctx, 28, ey + 11, 8, 1, '#ffffff');
  } else {
    // Eyebrows angled by expression!
    if (expression === 'focused') {
      px(ctx, 21, ey - 3, 6, 1, hairLo); px(ctx, 25, ey - 2, 3, 1, hairLo);
      px(ctx, 37, ey - 3, 6, 1, hairLo); px(ctx, 36, ey - 2, 3, 1, hairLo);
    } else if (expression === 'worried' || expression === 'gasping') {
      px(ctx, 21, ey - 1, 4, 1, hairLo); px(ctx, 24, ey - 3, 4, 1, hairLo);
      px(ctx, 39, ey - 1, 4, 1, hairLo); px(ctx, 36, ey - 3, 4, 1, hairLo);
    } else {
      px(ctx, 21, ey - 2, 7, 1, hairLo);
      px(ctx, 36, ey - 2, 7, 1, hairLo);
    }

    // Crisp white sclera + dark anime iris + dual catchlights!
    px(ctx, 21, ey, 7, 6, '#ffffff');
    px(ctx, 22, ey, 5, 6, '#111827');
    px(ctx, 23, ey + 3, 3, 2, '#1d4ed8');
    px(ctx, 22, ey + 1, 2, 2, '#ffffff');

    px(ctx, 36, ey, 7, 6, '#ffffff');
    px(ctx, 37, ey, 5, 6, '#111827');
    px(ctx, 38, ey + 3, 3, 2, '#1d4ed8');
    px(ctx, 37, ey + 1, 2, 2, '#ffffff');

    // Subtle cheek blush for pediatric/calm
    if (isPediatric || expression === 'calm') {
      px(ctx, 20, ey + 6, 4, 2, 'rgba(244,114,182,0.45)');
      px(ctx, 40, ey + 6, 4, 2, 'rgba(244,114,182,0.45)');
    }

    if (glasses) {
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
      ctx.strokeRect(19.5, ey - 1.5, 9, 8);
      ctx.strokeRect(35.5, ey - 1.5, 9, 8);
      px(ctx, 29, ey + 2, 6, 1, '#cbd5e1');
    }

    if (expression === 'gasping') {
      roundedPx(ctx, 28, ey + 9, 8, 5, '#7f1d1d');
      px(ctx, 30, ey + 10, 4, 2, '#450a0a');
    } else if (expression === 'worried') {
      px(ctx, 28, ey + 11, 8, 2, '#7c3a2d');
      px(ctx, 27, ey + 12, 2, 1, '#7c3a2d');
      px(ctx, 35, ey + 12, 2, 1, '#7c3a2d');
    } else {
      px(ctx, 28, ey + 10, 8, 2, '#7c3a2d');
      px(ctx, 27, ey + 9, 2, 1, '#7c3a2d');
      px(ctx, 35, ey + 9, 2, 1, '#7c3a2d');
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
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#091126');
  sky.addColorStop(0.55, '#1d2b4e');
  sky.addColorStop(0.56, '#2b3446');
  sky.addColorStop(1, '#121826');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle anime GBA speedlines behind action
  ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
  for (let i = 0; i < 6; i++) {
    const lx = ((i * 80 + progress * 240) % (w + 80)) - 40;
    ctx.fillRect(lx, 12 + i * 16, 48, 2);
  }

  // Ruined silhouette skyline
  ctx.fillStyle = '#0f172a';
  [[16, 30, 46, 64], [70, 46, 38, 48], [234, 24, 54, 70], [298, 42, 48, 52]].forEach(([x, y, rw, rh]) => {
    ctx.fillRect(x, y, rw, rh);
  });

  // Pixel concrete ground platform
  ctx.fillStyle = '#334155';
  ctx.fillRect(20, h * 0.56, w - 40, h * 0.34);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(20, h * 0.56, w - 40, 4);

  // High-fidelity 36x36 chibi Actor (Left) & Patient (Right) upscaled crisp 2.5x (90x90)!
  const actBounce = Math.sin(progress * Math.PI * 6) * 4;
  const lunge = progress < 0.5 ? (progress * 2) * 34 : (1 - (progress - 0.5) * 2) * 16;
  const actorSpr = getUnitMapSprite(cutIn.unit.visual, Math.floor(progress * 8), false, false);
  ctx.drawImage(actorSpr, Math.round(70 + lunge), Math.round(h * 0.25 + actBounce), 90, 90);

  if (cutIn.patient) {
    const patSpr = getVictimMapSprite(cutIn.patient, Math.floor(progress * 6));
    ctx.drawImage(patSpr, Math.round(w - 166), Math.round(h * 0.29), 90, 90);
  }

  // Sparkling GBA Medical / SAR Action Pixel Burst!
  if (progress > 0.28 && progress < 0.88) {
    const bp = (progress - 0.28) / 0.60;
    const cx = w - 120, cy = h * 0.52;
    const col = cutIn.color || '#38bdf8';
    ctx.fillStyle = col;
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + bp * 2.4;
      const dist = 10 + bp * 46;
      const sx = Math.round(cx + Math.cos(ang) * dist);
      const sy = Math.round(cy + Math.sin(ang) * dist * 0.72);
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 4, cy - 15, 8, 30);
    ctx.fillRect(cx - 15, cy - 4, 30, 8);
  }

  // GBA Action Result Footer Banner
  ctx.fillStyle = 'rgba(7, 11, 20, 0.90)';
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
