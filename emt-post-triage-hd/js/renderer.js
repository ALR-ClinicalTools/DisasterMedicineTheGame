/* ==========================================================================
   EMT Post Triage HD — 60 FPS 16-Bit Pixel Art Battlefield Renderer
   Features:
   - 3 bespoke 1280x720 16-bit disaster environments
   - Multi-frame animated Nakes (Male, Female, Hijab) & SAR responders
   - Multi-frame animated victims (walk strides, seated wince, supine chest heave)
   - Animated driving ambulances with flashing lightbars & exhaust
   - Dynamic scenario particles (dust, aftershock shake, car fire, plant flames/smoke)
   - Live animated inspector portrait & real-time ECG/SpO2 waveform monitor
   ========================================================================== */
(function () {
  const atlasImg = new Image();
  let atlasLoaded = false;
  atlasImg.onload = () => { atlasLoaded = true; };
  atlasImg.src = 'assets/sprites_atlas.png';

  const bgImages = {};
  (window.SCENARIOS || []).forEach(sc => {
    const img = new Image();
    img.src = sc.bg;
    bgImages[sc.id] = img;
  });

  // Floating text popups & ambient particles
  const popups = [];
  const particles = [];
  let shakeTimer = 0;
  let shakeIntensity = 0;

  function spawnPopup(x, y, text, color = '#4ade80') {
    popups.push({ x, y, text, color, life: 1.8, maxLife: 1.8 });
  }

  function triggerShake(duration = 1.4, intensity = 7) {
    shakeTimer = duration;
    shakeIntensity = intensity;
  }

  function spawnDust(x, y, count = 4, color = 'rgba(203,213,225,0.45)') {
    for (let i = 0; i < count; i++) {
      particles.push({
        type: 'dust',
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 24,
        vy: -10 - Math.random() * 18,
        size: 3 + Math.random() * 4,
        color,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9
      });
    }
  }

  function spawnSparkle(x, y, color = '#38bdf8', count = 8) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 24 + Math.random() * 34;
      particles.push({
        type: 'spark',
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        size: 3 + Math.random() * 2,
        color,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8
      });
    }
  }

  function drawAtlasSprite(ctx, key, cx, cy, scale = 1, flipX = false, anchor = 'bottom') {
    if (!atlasLoaded || !window.SPRITE_ATLAS_META) return false;
    const rect = window.SPRITE_ATLAS_META[key];
    if (!rect) return false;
    const [sx, sy, sw, sh] = rect;
    const dw = sw * scale;
    const dh = sh * scale;
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    if (flipX) ctx.scale(-1, 1);
    const drawY = anchor === 'bottom' ? -dh : -dh / 2;
    ctx.drawImage(atlasImg, sx, sy, sw, sh, Math.round(-dw / 2), Math.round(drawY), Math.round(dw), Math.round(dh));
    ctx.restore();
    return true;
  }

  function pickVictimSpriteKey(v, nowSec, isMoving) {
    const grp = v.animGroup;
    if (v.dead) {
      return grp === 'dead_curl' ? 'vic_dead_curl' : 'vic_dead_flat';
    }
    if (grp === 'dead_flat' || grp === 'dead_curl') {
      return grp === 'dead_curl' ? 'vic_dead_curl' : 'vic_dead_flat';
    }

    // Walking wounded (3-frame stride cycle)
    if (grp.startsWith('walk_')) {
      const base = 'vic_' + grp;
      if (isMoving) {
        const seq = [0, 1, 2, 1];
        const f = seq[Math.floor(nowSec * 7.5 + v.breathPhase) % 4];
        return `${base}_${f}`;
      }
      // Subtle idle weight shift
      const idleF = Math.floor(nowSec * 1.1 + v.breathPhase) % 2 === 0 ? 1 : 0;
      return `${base}_${idleF}`;
    }

    // Seated delayed (expressive 2-frame breathing/wincing)
    if (grp.startsWith('sit_')) {
      const base = 'vic_' + grp;
      const rate = v.escalated ? 3.4 : 1.15;
      const f = Math.sin(nowSec * rate * Math.PI + v.breathPhase) > 0.2 ? 1 : 0;
      return `${base}_${f}`;
    }

    // Critical supine (chest heave synced to actual RR / breathing state)
    if (grp.startsWith('red_')) {
      if (grp === 'red_worker') return 'vic_red_worker_0';
      if (grp === 'red_elder') return 'vic_red_elder_0';
      const base = 'vic_' + grp;
      if (!v.currentBreathing) return `${base}_0`; // apneic = frozen still!
      const rate = v.rr > 30 ? 3.8 : (v.rr < 15 ? 1.0 : 2.1);
      const f = Math.sin(nowSec * rate * Math.PI + v.breathPhase) > 0.1 ? 1 : 0;
      return `${base}_${f}`;
    }

    return 'vic_sit_green_0';
  }

  function pickResponderSpriteKey(r, nowSec, isMoving) {
    if (r.role === 'SAR') {
      if (r.carryingStretcher && isMoving) return 'sar_stretcher';
      if (isMoving) {
        const seq = [0, 1, 2, 1];
        return `sar_walk_${seq[Math.floor(nowSec * 8.5) % 4]}`;
      }
      if (r.kneeling) {
        const f = Math.floor(nowSec * 2.6 + (r.animOffset || 0)) % 2;
        return `sar_kneel_${f}`;
      }
      return r.carryingStretcher ? 'sar_stretcher' : 'sar_idle';
    }

    const prefix = r.variant === 'hijab' ? 'nakes_h' : (r.variant === 'ponytail' ? 'nakes_f' : 'nakes_m');
    if (isMoving) {
      const seq = [0, 1, 2, 1];
      return `${prefix}_walk_${seq[Math.floor(nowSec * 9) % 4]}`;
    }
    if (r.kneeling) {
      const f = Math.floor(nowSec * 2.8 + (r.animOffset || 0)) % 2;
      return `${prefix}_kneel_${f}`;
    }
    return `${prefix}_idle`;
  }

  function drawTriageSignBoard(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 12, 22, 0.92)';
    ctx.fillRect(x, y, 124, 78);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, 124, 78);

    const rows = [
      ['I', 'IMMEDIATE', '#ef4444', '#ffffff'],
      ['II', 'DELAYED', '#eab308', '#000000'],
      ['III', 'MINOR', '#22c55e', '#000000'],
      ['0', 'DECEASED', '#64748b', '#ffffff']
    ];
    rows.forEach(([num, lbl, bg, fg], i) => {
      const ry = y + 6 + i * 17;
      ctx.fillStyle = bg;
      ctx.fillRect(x + 6, ry, 22, 13);
      ctx.fillStyle = fg;
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(num, x + 17, ry + 7);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, x + 34, ry + 7);
    });
    ctx.restore();
  }

  function drawScenarioAtmosphere(ctx, sc, state, nowSec) {
    if (!sc) return;

    if (sc.effectType === 'earthquake') {
      // Drifting concrete dust motes over rubble
      ctx.save();
      for (let i = 0; i < 28; i++) {
        const dx = ((nowSec * (14 + (i % 5) * 4) + i * 73) % 460);
        const dy = 130 + ((i * 59) % 520) + Math.sin(nowSec * 1.8 + i) * 14;
        const alpha = state.hazardTriggered ? 0.55 : 0.28;
        ctx.fillStyle = `rgba(214, 211, 209, ${alpha})`;
        ctx.fillRect(Math.round(dx), Math.round(dy), i % 3 === 0 ? 4 : 2, i % 3 === 0 ? 4 : 2);
      }
      if (state.hazardTriggered) {
        // Warm dusty aftershock veil on Impact sector
        const pulse = 0.14 + Math.sin(nowSec * 3) * 0.04;
        ctx.fillStyle = `rgba(217, 119, 6, ${pulse})`;
        ctx.fillRect(16, 48, 355, 652);
      }
      ctx.restore();
    } else if (sc.effectType === 'tollroad') {
      ctx.save();
      // Pulsing orange LED glow over the "SLOW DOWN" sign on the left
      const ledGlow = 0.12 + Math.sin(nowSec * 6) * 0.08;
      ctx.fillStyle = `rgba(251, 146, 60, ${ledGlow})`;
      ctx.fillRect(14, 215, 180, 125);

      // Vehicle hazard blinkers on wrecked sedans
      const blink = Math.floor(nowSec * 3.2) % 2 === 0;
      if (blink) {
        const blinkPts = [[245, 345], [375, 295], [472, 260], [505, 340]];
        blinkPts.forEach(([bx, by]) => {
          const gr = ctx.createRadialGradient(bx, by, 1, bx, by, 12);
          gr.addColorStop(0, 'rgba(250, 204, 21, 0.95)');
          gr.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(bx, by, 12, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Rising subtle smoke wisps from wrecked blue/red engines
      for (let i = 0; i < 12; i++) {
        const prog = ((nowSec * 0.35 + i * 0.19) % 1);
        const sx = 300 + (i % 3) * 45 + Math.sin(nowSec * 2 + i) * 14 + prog * 28;
        const sy = 310 - prog * 115;
        const rad = 8 + prog * 22;
        ctx.fillStyle = `rgba(30, 41, 59, ${(1 - prog) * (state.hazardTriggered ? 0.55 : 0.25)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Minute 18 Secondary Fuel Fire on the overturned yellow SUV!
      if (state.hazardTriggered) {
        const fx = 465, fy = 228;
        const gr = ctx.createRadialGradient(fx, fy, 8, fx, fy, 115);
        gr.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
        gr.addColorStop(0.45, 'rgba(249, 115, 22, 0.35)');
        gr.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(fx, fy, 115, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 14; i++) {
          const p = (nowSec * 2.5 + i * 0.27) % 1;
          const x = fx + Math.sin(nowSec * 7 + i * 2) * 26 * (1 - p * 0.4);
          const y = fy - p * 54;
          const sz = Math.round((1 - p) * 14 + 3);
          ctx.fillStyle = p < 0.35 ? '#fef08a' : (p < 0.7 ? '#f97316' : '#dc2626');
          ctx.fillRect(Math.round(x - sz / 2), Math.round(y - sz / 2), sz, sz);
        }
      }
      ctx.restore();
    } else if (sc.effectType === 'chemplant') {
      ctx.save();
      // Pulsing warm orange firelight over the plant explosion area
      const flicker = 0.22 + Math.sin(nowSec * 11) * 0.05 + Math.cos(nowSec * 17) * 0.03;
      const fireGrad = ctx.createRadialGradient(475, 200, 20, 475, 220, 290);
      fireGrad.addColorStop(0, `rgba(254, 240, 138, ${flicker + 0.1})`);
      fireGrad.addColorStop(0.45, `rgba(249, 115, 22, ${flicker})`);
      fireGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = fireGrad;
      ctx.fillRect(140, 0, 680, 480);

      // Animated rising 16-bit pixel flame blocks + floating embers
      for (let i = 0; i < 22; i++) {
        const p = (nowSec * (1.2 + (i % 4) * 0.35) + i * 0.17) % 1;
        const ex = 395 + ((i * 37) % 155) + Math.sin(nowSec * 4 + i) * 18;
        const ey = 265 - p * 185;
        const sz = i % 3 === 0 ? 5 : 3;
        ctx.fillStyle = p < 0.35 ? '#fef08a' : (p < 0.75 ? '#fb923c' : '#ef4444');
        ctx.fillRect(Math.round(ex), Math.round(ey), sz, sz);
      }

      // Rising dark smoke puffs from smokestack & fireball
      for (let i = 0; i < 14; i++) {
        const p = (nowSec * 0.28 + i * 0.13) % 1;
        const sx = 430 + (i % 4) * 35 + p * 65;
        const sy = 155 - p * 145;
        const r = 18 + p * 36;
        ctx.fillStyle = `rgba(15, 23, 42, ${(1 - p) * 0.42})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Minute 18 Toxic Chemical Smoke Wave across Hot Zone
      if (state.hazardTriggered) {
        const wave = 0.16 + Math.sin(nowSec * 2.5) * 0.05;
        const toxGrad = ctx.createLinearGradient(0, 260, 420, 680);
        toxGrad.addColorStop(0, `rgba(163, 230, 53, ${wave})`);
        toxGrad.addColorStop(0.5, `rgba(234, 179, 8, ${wave * 0.85})`);
        toxGrad.addColorStop(1, 'rgba(234, 179, 8, 0)');
        ctx.fillStyle = toxGrad;
        ctx.fillRect(14, 48, 370, 656);
      }
      ctx.restore();
    }
  }

  function drawTacticalZones(ctx, sc, state, nowSec) {
    ctx.save();

    // ------------------------------------------------------------------------
    // ZONE 1: IMPACT ZONE (Left: x 16..372)
    // ------------------------------------------------------------------------
    ctx.strokeStyle = state.hazardTriggered ? 'rgba(239, 68, 68, 0.85)' : 'rgba(249, 115, 22, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(16, 48, 356, 654);
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(10, 14, 22, 0.84)';
    ctx.fillRect(22, 54, 238, 22);
    ctx.strokeStyle = state.hazardTriggered ? '#ef4444' : '#f97316';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(22, 54, 238, 22);
    ctx.fillStyle = state.hazardTriggered ? '#fca5a5' : '#fdba74';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(sc ? sc.impactLabel : '1. IMPACT ZONE', 30, 65);

    // ------------------------------------------------------------------------
    // ZONE 2: POS TRIAGE GATE & FIELD TENT (Center-Left: x 386..610)
    // ------------------------------------------------------------------------
    ctx.fillStyle = 'rgba(15, 28, 54, 0.34)';
    ctx.fillRect(386, 48, 224, 654);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(386, 48, 224, 654);

    ctx.fillStyle = 'rgba(8, 14, 28, 0.9)';
    ctx.fillRect(398, 56, 200, 24);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(398, 56, 200, 24);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('2. POS TRIAGE (EMT GATE)', 498, 68);

    // Ground shadow under Field Triage Tent
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(498, 226, 98, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // High-detail 16-bit EMT Triage Tent sprite
    drawAtlasSprite(ctx, 'prop_tent', 498, 238, 0.92, false, 'bottom');

    // Triage Classification Board next to tent
    drawTriageSignBoard(ctx, 436, 246);

    // Medic Kit + IV Stand prop at bottom of Triage Zone
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(455, 682, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    drawAtlasSprite(ctx, 'prop_medkit_iv', 455, 686, 0.76, false, 'bottom');

    // Indonesian EMT Banner badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(512, 636, 86, 48);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(512, 636, 86, 48);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(516, 670, 78, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(516, 675, 78, 5);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EMT TIPE 1', 555, 649);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 8.5px monospace';
    ctx.fillText('INDONESIA', 555, 661);

    // ------------------------------------------------------------------------
    // ZONE 3: EMT TREATMENT BAYS (Center-Right: x 624..1034)
    // ------------------------------------------------------------------------
    ctx.fillStyle = 'rgba(9, 14, 24, 0.56)';
    ctx.fillRect(624, 48, 410, 654);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.78)';
    ctx.lineWidth = 2;
    ctx.strokeRect(624, 48, 410, 654);

    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(634, 56, 390, 24);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(634, 56, 390, 24);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('3. POS MEDIS EMT — BAY PERAWATAN & STABILISASI', 829, 68);

    const bayDefs = [
      { key: 'red',    x: 636, y: 90,  w: 190, h: 332, fill: 'rgba(239,68,68,0.16)',   stroke: '#ef4444', hdr: '#7f1d1d', txt: '#fecaca', title: '[I] BAY MERAH · IMMEDIATE' },
      { key: 'yellow', x: 834, y: 90,  w: 190, h: 332, fill: 'rgba(234,179,8,0.14)',   stroke: '#eab308', hdr: '#713f12', txt: '#fef08a', title: '[II] BAY KUNING · DELAYED' },
      { key: 'green',  x: 636, y: 432, w: 190, h: 258, fill: 'rgba(34,197,94,0.14)',   stroke: '#22c55e', hdr: '#14532d', txt: '#bbf7d0', title: '[III] BAY HIJAU · MINOR' },
      { key: 'black',  x: 834, y: 432, w: 190, h: 258, fill: 'rgba(148,163,184,0.14)', stroke: '#94a3b8', hdr: '#334155', txt: '#e2e8f0', title: '[0] AREA HITAM · DECEASED' }
    ];

    bayDefs.forEach(b => {
      const count = state.victims.filter(v => v.stage === 'bay' && !v.evacuated && v.playerTag === b.key).length;
      ctx.fillStyle = b.fill;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = b.stroke;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      ctx.fillStyle = b.hdr;
      ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 20);
      ctx.fillStyle = b.txt;
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(b.title, b.x + 8, b.y + 12);

      // Live occupancy counter
      ctx.textAlign = 'right';
      ctx.fillText(`${count}`, b.x + b.w - 8, b.y + 12);

      // Draw empty subtle stretcher outline markers in Red & Yellow bays
      if (b.key === 'red' || b.key === 'yellow') {
        const slots = window.BAY_SLOTS[b.key].slice(0, 4);
        slots.forEach(sl => {
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(sl.x - 36, sl.y - 18, 72, 34);
          ctx.setLineDash([]);
        });
      }
    });

    // ------------------------------------------------------------------------
    // ZONE 4: EVACUATION POINT (Far Right: x 1048..1264)
    // ------------------------------------------------------------------------
    ctx.fillStyle = 'rgba(10, 15, 26, 0.62)';
    ctx.fillRect(1048, 48, 216, 654);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.strokeRect(1048, 48, 216, 654);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(1058, 56, 196, 24);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1058, 56, 196, 24);
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 11.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('4. EVACUATION POINT', 1156, 68);

    // Waving Medical Cross Flag
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(1068, 92, 4, 46);
    const wave = Math.sin(nowSec * 5.5) * 2.5;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(1072, 94 + wave, 26, 18);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(1082, 97 + wave, 6, 12);
    ctx.fillRect(1079, 100 + wave, 12, 6);

    // Dashed Evac Loading Lane
    ctx.fillStyle = 'rgba(20, 83, 45, 0.30)';
    ctx.fillRect(1060, 144, 192, 310);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(1060, 144, 192, 310);
    ctx.setLineDash([]);

    ctx.fillStyle = '#14532d';
    ctx.fillRect(1148, 152, 96, 22);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(1148, 152, 96, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MEDEVAC ➔', 1196, 163);

    // 2 Animated High-Detail 16-Bit Ambulances cleanly spaced!
    state.ambulances.forEach((amb, idx) => {
      const restX = 1164;
      const targetAx = amb.status === 'ready' ? restX : 1405;
      if (typeof amb.animX !== 'number') amb.animX = restX;
      amb.animX += (targetAx - amb.animX) * 0.08;
      const ay = 278 + idx * 140;

      if (amb.animX < 1375) {
        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(amb.animX, ay - 5, 62, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        drawAtlasSprite(ctx, 'prop_ambulance', amb.animX, ay, 0.68, false, 'bottom');

        // Animated Flashing Red/Blue Emergency Lightbar Glow
        const flash = Math.floor(nowSec * 8 + idx) % 2 === 0;
        const lx = amb.animX + (flash ? 8 : 18);
        const ly = ay - 76;
        const lcol = flash ? 'rgba(239, 68, 68, 0.85)' : 'rgba(56, 189, 248, 0.85)';
        const gr = ctx.createRadialGradient(lx, ly, 2, lx, ly, 20);
        gr.addColorStop(0, lcol);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(lx, ly, 20, 0, Math.PI * 2);
        ctx.fill();
      }

      // Status Pill cleanly positioned below each ambulance
      ctx.fillStyle = 'rgba(9, 14, 24, 0.94)';
      ctx.fillRect(1068, ay + 4, 176, 20);
      ctx.strokeStyle = amb.status === 'ready' ? '#22c55e' : '#eab308';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(1068, ay + 4, 176, 20);
      ctx.fillStyle = amb.status === 'ready' ? '#86efac' : '#fde047';
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        amb.status === 'ready' ? `Amb ${amb.id}: SIAP BERTUGAS` : `Amb ${amb.id} → ${amb.destName} (${amb.returnIn}m)`,
        1156, ay + 14
      );
    });

    // Referral Hospital Surge Status Box inside Zone 4 bottom
    ctx.fillStyle = 'rgba(9, 14, 24, 0.90)';
    ctx.fillRect(1060, 468, 192, 220);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1060, 468, 192, 220);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 10.5px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SURGE KAPASITAS RS', 1070, 482);

    state.hospitals.forEach((h, i) => {
      const hy = 504 + i * 56;
      const pct = h.used / h.maxCap;
      const barCol = pct >= 1 ? '#ef4444' : (pct >= 0.7 ? '#eab308' : '#22c55e');

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(h.short.slice(0, 21), 1070, hy);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9.5px monospace';
      ctx.fillText(`Jarak: ${h.travelMin} mnt`, 1070, hy + 15);

      ctx.fillStyle = barCol;
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`Bed ${h.used}/${h.maxCap}`, 1242, hy + 15);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1070, hy + 25, 172, 8);
      ctx.fillStyle = barCol;
      ctx.fillRect(1070, hy + 25, Math.round(172 * Math.min(1, pct)), 8);
    });

    // Flow Arrows between the 4 zones
    const arrows = [
      [373, 360], [611, 250], [611, 540], [1035, 360]
    ];
    arrows.forEach(([ax, ay]) => {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.beginPath();
      ctx.moveTo(ax, ay - 7);
      ctx.lineTo(ax + 12, ay);
      ctx.lineTo(ax, ay + 7);
      ctx.closePath();
      ctx.fill();
    });

    ctx.restore();
  }

  function drawVictim(ctx, v, isSelected, isHovered, nowSec) {
    const tagColors = { red: '#ef4444', yellow: '#eab308', green: '#22c55e', black: '#94a3b8' };
    const activeTag = v.playerTag || v.sarGuessTag || null;
    const tColor = activeTag ? tagColors[activeTag] : null;
    const isSarGuessOnly = !v.playerTag && !!v.sarGuessTag;

    const dx = v.targetX - v.x;
    const dy = v.targetY - v.y;
    const isMoving = Math.hypot(dx, dy) > 2.5;
    if (isMoving && Math.abs(dx) > 1) v.facing = dx > 0 ? 1 : -1;

    ctx.save();
    ctx.translate(Math.round(v.x), Math.round(v.y));
    if (v.dead) ctx.globalAlpha = 0.62;

    const isSupine = v.animGroup.startsWith('red_') || v.animGroup.startsWith('dead_');
    const isSeated = v.animGroup.startsWith('sit_');

    // 1. High-detail Olive Folding Stretcher (Velbed) under non-ambulatory patients in Gate or Bay
    if ((v.stage === 'gate' || v.stage === 'bay') && !v.canWalk) {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 46, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      drawAtlasSprite(ctx, 'prop_stretcher', 0, 18, 0.82, false, 'bottom');
    }

    // 2. Pulsing Active Arterial Blood Pool before Hemorrhage LSI
    if (v.lsiNeeded === 'hemorrhage' && !v.lsiDone && !v.dead) {
      const pulse = Math.sin(nowSec * 5.2 + v.id) * 3;
      ctx.fillStyle = 'rgba(127, 29, 29, 0.78)';
      ctx.beginPath();
      ctx.ellipse(2, 4, 24 + pulse, 8 + pulse * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(220, 38, 38, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, 3, 15 + pulse * 0.6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Tactical Selection / Hover / Tag Reticle on Ground
    if (isSelected) {
      const ringPulse = 1 + Math.sin(nowSec * 6) * 0.08;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 4, (isSupine ? 44 : 26) * ringPulse, (isSupine ? 17 : 11) * ringPulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (isHovered) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 4, isSupine ? 42 : 24, isSupine ? 16 : 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tColor) {
      ctx.strokeStyle = tColor;
      ctx.lineWidth = 2;
      if (isSarGuessOnly) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(0, 4, isSupine ? 40 : 23, isSupine ? 15 : 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 4. Soft Ground Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 4, isSupine ? 36 : (isSeated ? 24 : 17), isSupine ? 10 : 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 5. Render Multi-Frame 16-Bit Victim Sprite
    const sprKey = pickVictimSpriteKey(v, nowSec, isMoving);
    const baseScale = isSupine ? 0.66 : (isSeated ? 0.68 : 0.64);
    const bobY = (v.canWalk && isMoving)
      ? Math.abs(Math.sin(nowSec * 15 + v.breathPhase)) * -4
      : (!v.dead && v.currentBreathing && isSupine ? Math.sin(nowSec * (v.rr > 30 ? 7 : 3) + v.breathPhase) * 1.2 : 0);

    const flipX = (!isSupine && v.facing < 0);
    drawAtlasSprite(ctx, sprKey, 0, (isSupine ? 8 : 5) + bobY, baseScale, flipX, 'bottom');

    // 6. Visual Clinical LSI Gear Overlays after Stabilization
    if (v.lsiDone && !v.dead) {
      if (v.lsiNeeded === 'hemorrhage') {
        // Tourniquet + IV bag icon
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(10, -14, 14, 7);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(11, -13, 12, 5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(15, -13, 4, 5);
      } else if (v.lsiNeeded === 'chest') {
        // Needle decompression cyan valve + O2 mist
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-10, -24, 9, 9);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(-8, -22, 5, 5);
      } else if (v.lsiNeeded === 'airway' && v.currentBreathing) {
        // Patency O2 breath puff
        const ox = Math.sin(nowSec * 5) * 3;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
        ctx.beginPath();
        ctx.arc(-26 + ox, -20, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 7. Crisp Floating Victim Number & Triage Tag Badge
    const badgeY = isSupine ? -44 : (isSeated ? -60 : (v.isChild ? -62 : -76));
    const labelTxt = `#${v.id}${v.isChild ? 'A' : ''}`;
    const badgeW = v.isChild ? 38 : 30;
    const badgeBg = tColor || '#0f172a';
    const badgeFg = (activeTag === 'yellow' || activeTag === 'green') ? '#000000' : '#ffffff';

    ctx.fillStyle = badgeBg;
    ctx.fillRect(-badgeW / 2, badgeY - 9, badgeW, 16);
    ctx.strokeStyle = isSelected ? '#38bdf8' : '#ffffff';
    ctx.lineWidth = isSelected ? 2 : 1.1;
    if (isSarGuessOnly) ctx.setLineDash([3, 2]);
    ctx.strokeRect(-badgeW / 2, badgeY - 9, badgeW, 16);
    ctx.setLineDash([]);

    ctx.fillStyle = badgeFg;
    ctx.font = 'bold 10.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelTxt, 0, badgeY - 1);

    // 8. Urgent LSI Lightning Bolt or Re-Triage Exclamation Alert
    if (!v.dead && v.lsiNeeded && !v.lsiDone && v.assessed.resp) {
      const bob = Math.sin(nowSec * 7) * 3;
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('⚡', badgeW / 2 + 10, badgeY - 1 + bob);
    } else if (!v.dead && v.escalated && v.playerTag !== 'red') {
      const bob = Math.sin(nowSec * 9) * 3;
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('!', badgeW / 2 + 9, badgeY - 1 + bob);
    }

    // 9. Preventable Death Cross Marker
    if (v.dead) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, -18); ctx.lineTo(14, 2);
      ctx.moveTo(14, -18); ctx.lineTo(-14, 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawResponder(ctx, r, nowSec) {
    const dx = r.targetX - r.x;
    const dy = r.targetY - r.y;
    const isMoving = Math.hypot(dx, dy) > 3;
    if (Math.abs(dx) > 1.5) r.facing = dx > 0 ? 1 : -1;

    ctx.save();
    ctx.translate(Math.round(r.x), Math.round(r.y));

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const sprKey = pickResponderSpriteKey(r, nowSec, isMoving);
    const scale = r.kneeling ? 0.64 : 0.65;
    const bob = isMoving ? Math.abs(Math.sin(nowSec * 17)) * -4 : 0;

    drawAtlasSprite(ctx, sprKey, 0, 5 + bob, scale, r.facing < 0, 'bottom');

    // Role Label Pill
    const tagBg = r.role === 'NAKES' ? '#1d4ed8' : '#ea580c';
    const labelY = r.kneeling ? -62 : -76;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(-20, labelY - 7, 40, 13);
    ctx.fillStyle = tagBg;
    ctx.fillRect(-19, labelY - 6, 38, 11);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.role, 0, labelY);

    ctx.restore();
  }

  function renderMainMap(canvas, ctx, state, dt, nowSec) {
    if (!canvas.width || !canvas.height) return;

    // Update particles & popups
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.y -= 24 * dt;
      p.life -= dt;
      if (p.life <= 0) popups.splice(i, 1);
    }
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    ctx.save();
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const scale = Math.min(canvas.width / window.LOGICAL_W, canvas.height / window.LOGICAL_H);
    const offsetX = (canvas.width - window.LOGICAL_W * scale) / 2;
    const offsetY = (canvas.height - window.LOGICAL_H * scale) / 2;

    let shX = 0, shY = 0;
    if (shakeTimer > 0) {
      const mag = shakeIntensity * (shakeTimer / 1.4);
      shX = (Math.random() - 0.5) * mag * 2;
      shY = (Math.random() - 0.5) * mag * 2;
    }

    ctx.translate(offsetX + shX * scale, offsetY + shY * scale);
    ctx.scale(scale, scale);

    // 1. Bespoke High-Fidelity 16-Bit Disaster Environment
    const sc = state.scenario;
    const bg = sc ? bgImages[sc.id] : null;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, window.LOGICAL_W, window.LOGICAL_H);
    } else {
      ctx.fillStyle = '#1b1f2a';
      ctx.fillRect(0, 0, window.LOGICAL_W, window.LOGICAL_H);
    }

    // Subtle dark vignette around edges for high readability
    ctx.fillStyle = 'rgba(5, 8, 15, 0.20)';
    ctx.fillRect(0, 0, window.LOGICAL_W, window.LOGICAL_H);

    // 2. Dynamic Scenario Atmospheric Effects
    drawScenarioAtmosphere(ctx, sc, state, nowSec);

    // 3. Tactical 4-Zone Overlays, EMT Tent, Bays & Animated Ambulances
    drawTacticalZones(ctx, sc, state, nowSec);

    // 4. Smooth Kinematic Interpolation for Victims & Responders
    const moveStep = Math.min(1, dt * 4.5);
    state.victims.forEach(v => {
      if (v.evacuated) return;
      const dx = v.targetX - v.x;
      const dy = v.targetY - v.y;
      if (Math.hypot(dx, dy) > 1.5) {
        v.x += dx * moveStep;
        v.y += dy * moveStep;
        if (Math.random() < 0.14) spawnDust(v.x, v.y + 4, 1);
      } else {
        v.x = v.targetX;
        v.y = v.targetY;
      }
    });

    const respStep = Math.min(1, dt * 5.2);
    state.responders.forEach(r => {
      const dx = r.targetX - r.x;
      const dy = r.targetY - r.y;
      if (Math.hypot(dx, dy) > 2) {
        r.x += dx * respStep;
        r.y += dy * respStep;
        if (Math.random() < 0.18) spawnDust(r.x, r.y + 4, 1);
      } else {
        r.x = r.targetX;
        r.y = r.targetY;
      }
    });

    // 5. Y-Sorted Render of All Characters (Victims + Responders)
    const drawList = [];
    state.victims.forEach(v => {
      if (!v.evacuated) drawList.push({ kind: 'victim', y: v.y, obj: v });
    });
    state.responders.forEach(r => {
      drawList.push({ kind: 'responder', y: r.y + 2, obj: r });
    });
    drawList.sort((a, b) => a.y - b.y);

    drawList.forEach(item => {
      if (item.kind === 'victim') {
        const v = item.obj;
        drawVictim(ctx, v, v.id === state.selectedId, v.id === state.hoveredId, nowSec);
      } else {
        drawResponder(ctx, item.obj, nowSec);
      }
    });

    // 6. Active Particles (dust puffs, clinical LSI sparkles)
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), Math.round(p.size), Math.round(p.size));
      ctx.restore();
    });

    // 7. Floating Tactical Text Popups
    popups.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.4);
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#070a10';
      ctx.fillText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
      ctx.restore();
    });

    // 8. Hover Tooltip on Map
    if (state.hoveredId !== null) {
      const hv = state.victims.find(x => x.id === state.hoveredId && !x.evacuated);
      if (hv) {
        const tw = 196, th = 40;
        const tx = Math.min(window.LOGICAL_W - tw - 12, Math.max(12, hv.x + 28));
        const ty = Math.max(54, hv.y - 78);
        ctx.fillStyle = 'rgba(7, 11, 20, 0.92)';
        ctx.fillRect(tx, ty, tw, th);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(tx, ty, tw, th);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10.5px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`#${hv.id} ${hv.name}`, tx + 8, ty + 14);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '9.5px monospace';
        const stTxt = hv.playerTag ? `Tag: ${hv.playerTag.toUpperCase()}` : (hv.sarGuessTag ? `Estimasi SAR: ${hv.sarGuessTag.toUpperCase()}?` : 'Klik untuk periksa');
        ctx.fillText(stTxt, tx + 8, ty + 30);
      }
    }

    ctx.restore();
  }

  function renderPortrait(v, nowSec) {
    const pCanvas = document.getElementById('portraitCanvas');
    if (!pCanvas || !v) return;
    const pctx = pCanvas.getContext('2d');
    const w = pCanvas.width, h = pCanvas.height;
    pctx.clearRect(0, 0, w, h);

    // Subtle cot/ground floor in portrait
    pctx.fillStyle = (v.stage === 'gate' || v.stage === 'bay') ? '#14532d' : '#25211c';
    pctx.fillRect(0, h - 24, w, 24);
    pctx.fillStyle = 'rgba(0,0,0,0.45)';
    pctx.beginPath();
    pctx.ellipse(w / 2, h - 14, 28, 7, 0, 0, Math.PI * 2);
    pctx.fill();

    const sprKey = pickVictimSpriteKey(v, nowSec, false);
    const meta = window.SPRITE_ATLAS_META && window.SPRITE_ATLAS_META[sprKey];
    if (atlasLoaded && meta) {
      const [, , sw, sh] = meta;
      const fitScale = Math.min((w - 10) / sw, (h - 14) / sh);
      drawAtlasSprite(pctx, sprKey, w / 2, h - 12, fitScale, false, 'bottom');
    }
  }

  function renderEcg(v, nowSec) {
    const ecgC = document.getElementById('ecgCanvas');
    if (!ecgC || !v) return;
    const g = ecgC.getContext('2d');
    const w = ecgC.width, h = ecgC.height;
    g.clearRect(0, 0, w, h);

    // Subtle oscilloscope grid
    g.fillStyle = '#0b1829';
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);

    const isAssessed = v.assessed.perf || v.assessed.resp || v.dead;
    if (!isAssessed) {
      g.fillStyle = '#334155';
      g.font = 'bold 9.5px monospace';
      g.textAlign = 'center';
      g.fillText('PASANG SENSOR / SURVEY', w / 2, h / 2 + 3);
      return;
    }

    const asystole = v.dead || (!v.pulse && !v.currentBreathing && v.hr === 0);
    const col = asystole ? '#ef4444' : (v.truthTag === 'red' && !v.lsiDone ? '#facc15' : '#22c55e');

    // ECG Lead II trace
    g.strokeStyle = col;
    g.lineWidth = 1.6;
    g.beginPath();
    const hrVal = asystole ? 0 : (v.lsiDone ? Math.max(82, v.hr - 24) : v.hr);
    const speed = asystole ? 0 : Math.max(24, hrVal * 0.42);
    const period = asystole ? 40 : Math.max(18, 42 - (hrVal - 70) * 0.2);

    for (let x = 0; x < w; x++) {
      let dy = 0;
      if (!asystole) {
        const ph = (x + nowSec * speed) % period;
        if (ph > 5 && ph < 7) dy = -3;
        else if (ph >= 8 && ph < 9.5) dy = 3;
        else if (ph >= 9.5 && ph < 11.2) dy = -15;
        else if (ph >= 11.2 && ph < 12.6) dy = 6;
        else if (ph > 15 && ph < 18.5) dy = -4;
      }
      const y = 24 + dy;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    // SpO2 Pleth trace (cyan)
    if (!asystole && v.currentBreathing) {
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 1.2;
      g.beginPath();
      const amp = v.spo2 < 88 ? 3.5 : 6;
      for (let x = 0; x < w; x++) {
        const s = Math.max(0, Math.sin((x + nowSec * speed * 0.85) * 0.22));
        const y = 46 - s * amp;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }

    g.fillStyle = col;
    g.font = 'bold 9px monospace';
    g.textAlign = 'left';
    g.fillText(asystole ? 'ASYSTOLE' : `ECG · HR ${hrVal}`, 5, 10);
  }

  function renderGalleryAnimations(nowSec) {
    if (!window._galleryCards) return;
    window._galleryCards.forEach(item => {
      const c = document.getElementById(item.canvasId);
      if (!c) return;
      const g = c.getContext('2d');
      g.clearRect(0, 0, c.width, c.height);
      const key = item.frames[Math.floor(nowSec * item.fps) % item.frames.length];
      const meta = window.SPRITE_ATLAS_META && window.SPRITE_ATLAS_META[key];
      if (atlasLoaded && meta) {
        const [, , sw, sh] = meta;
        const sc = Math.min((c.width - 10) / sw, (c.height - 10) / sh);
        drawAtlasSprite(g, key, c.width / 2, c.height - 6, sc, false, 'bottom');
      }
    });
  }

  window.TACTICAL_RENDERER = {
    renderMainMap,
    renderPortrait,
    renderEcg,
    renderGalleryAnimations,
    spawnPopup,
    spawnDust,
    spawnSparkle,
    triggerShake
  };
})();
