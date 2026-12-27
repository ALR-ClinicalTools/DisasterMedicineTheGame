/* ==========================================================================
   EMT Post Triage HD — 60 FPS Wide 1540x720 16-Bit Tactical Renderer (v3)
   Upgrades:
   - Edge-to-edge 1540x720 wide battlefield (zero black pillarboxes!)
   - Live 16-Bit Animated Clinical LSI Procedures:
     * Tension Pneumothorax: Needle Thoracostomy + pressurized air-hiss jet
     * Pelvic Instability: Tactical Pelvic Binder cinch arrows + IV drip stand
     * Arterial Hemorrhage: CAT Tourniquet windlass cinch + bleeding halt + IV
     * Head Trauma: C-Collar lock + pressure dressing + O2
     * Apnea / JumpSTART: Jaw-Thrust + 5 rhythmic Rescue Breath waves (1/5..5/5)
   - Persistent medical gear overlays + smooth spring camera zoom/pan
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

  const popups = [];
  const particles = [];
  const activeProcedures = []; // Live 2.6s clinical procedure animations on victims!
  let shakeTimer = 0;
  let shakeIntensity = 0;

  function spawnPopup(x, y, text, color = '#4ade80') {
    popups.push({ x, y, text, color, life: 2.0, maxLife: 2.0 });
  }

  function triggerShake(duration = 1.4, intensity = 7) {
    shakeTimer = duration;
    shakeIntensity = intensity;
  }

  function spawnDust(x, y, count = 4, color = 'rgba(203,213,225,0.45)') {
    for (let i = 0; i < count; i++) {
      particles.push({
        type: 'dust',
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 7,
        vx: (Math.random() - 0.5) * 26,
        vy: -10 - Math.random() * 18,
        size: 3 + Math.random() * 4,
        color,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9
      });
    }
  }

  function spawnSparkle(x, y, color = '#38bdf8', count = 9) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 28 + Math.random() * 36;
      particles.push({
        type: 'spark',
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        size: 3.5 + Math.random() * 2,
        color,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85
      });
    }
  }

  function startProcedureAnim(victimId, kind, label, success = true) {
    // Remove older popups briefly so the live clinical procedure text is 100% clean
    popups.length = 0;
    activeProcedures.push({
      victimId,
      kind,
      label,
      success,
      elapsed: 0,
      duration: 2.6
    });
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
    if (v.dead) return grp === 'dead_curl' ? 'vic_dead_curl' : 'vic_dead_flat';
    if (grp === 'dead_flat' || grp === 'dead_curl') {
      return grp === 'dead_curl' ? 'vic_dead_curl' : 'vic_dead_flat';
    }

    if (grp.startsWith('walk_')) {
      const base = 'vic_' + grp;
      if (isMoving) {
        const seq = [0, 1, 2, 1];
        const f = seq[Math.floor(nowSec * 7.5 + v.breathPhase) % 4];
        return `${base}_${f}`;
      }
      const idleF = Math.floor(nowSec * 1.1 + v.breathPhase) % 2 === 0 ? 1 : 0;
      return `${base}_${idleF}`;
    }

    if (grp.startsWith('sit_')) {
      const base = 'vic_' + grp;
      const rate = v.escalated ? 3.4 : 1.15;
      const f = Math.sin(nowSec * rate * Math.PI + v.breathPhase) > 0.2 ? 1 : 0;
      return `${base}_${f}`;
    }

    if (grp.startsWith('red_')) {
      if (grp === 'red_worker') return 'vic_red_worker_0';
      if (grp === 'red_elder') return 'vic_red_elder_0';
      const base = 'vic_' + grp;
      if (!v.currentBreathing) return `${base}_0`;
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
        const f = Math.floor(nowSec * 2.8 + (r.animOffset || 0)) % 2;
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
      const f = Math.floor(nowSec * 3.4 + (r.animOffset || 0)) % 2;
      return `${prefix}_kneel_${f}`;
    }
    return `${prefix}_idle`;
  }

  function getCameraTransform(canvasW, canvasH, cam) {
    const baseScale = Math.min(canvasW / window.LOGICAL_W, canvasH / window.LOGICAL_H);
    const scale = baseScale * cam.zoom;
    const viewW = canvasW / scale;
    const viewH = canvasH / scale;
    let cx = cam.cx;
    let cy = cam.cy;

    if (viewW >= window.LOGICAL_W) cx = window.LOGICAL_W / 2;
    else cx = Math.max(viewW / 2, Math.min(window.LOGICAL_W - viewW / 2, cx));

    if (viewH >= window.LOGICAL_H) cy = window.LOGICAL_H / 2;
    else cy = Math.max(viewH / 2, Math.min(window.LOGICAL_H - viewH / 2, cy));

    return {
      scale,
      offsetX: canvasW / 2 - cx * scale,
      offsetY: canvasH / 2 - cy * scale,
      clampedCx: cx,
      clampedCy: cy
    };
  }

  function screenToLogical(clientX, clientY, canvas, cam) {
    const rect = canvas.getBoundingClientRect();
    const dprX = canvas.width / Math.max(1, rect.width);
    const dprY = canvas.height / Math.max(1, rect.height);
    const px = (clientX - rect.left) * dprX;
    const py = (clientY - rect.top) * dprY;
    const tf = getCameraTransform(canvas.width, canvas.height, cam);
    return {
      x: (px - tf.offsetX) / tf.scale,
      y: (py - tf.offsetY) / tf.scale
    };
  }

  function drawTriageSignBoard(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 22, 0.94)';
    ctx.fillRect(x, y, 162, 96);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 162, 96);

    const rows = [
      ['I', 'IMMEDIATE', '#ef4444', '#ffffff'],
      ['II', 'DELAYED', '#eab308', '#000000'],
      ['III', 'MINOR', '#22c55e', '#000000'],
      ['0', 'DECEASED', '#64748b', '#ffffff']
    ];
    rows.forEach(([num, lbl, bg, fg], i) => {
      const ry = y + 7 + i * 21;
      ctx.fillStyle = bg;
      ctx.fillRect(x + 8, ry, 28, 17);
      ctx.fillStyle = fg;
      ctx.font = '800 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(num, x + 22, ry + 9);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, x + 44, ry + 9);
    });
    ctx.restore();
  }

  function drawScenarioAtmosphere(ctx, sc, state, nowSec) {
    if (!sc) return;

    if (sc.effectType === 'earthquake') {
      ctx.save();
      for (let i = 0; i < 32; i++) {
        const dx = ((nowSec * (14 + (i % 5) * 4) + i * 73) % 520);
        const dy = 130 + ((i * 59) % 520) + Math.sin(nowSec * 1.8 + i) * 14;
        const alpha = state.hazardTriggered ? 0.55 : 0.28;
        ctx.fillStyle = `rgba(214, 211, 209, ${alpha})`;
        ctx.fillRect(Math.round(dx), Math.round(dy), i % 3 === 0 ? 4 : 2, i % 3 === 0 ? 4 : 2);
      }
      if (state.hazardTriggered) {
        const pulse = 0.14 + Math.sin(nowSec * 3) * 0.04;
        ctx.fillStyle = `rgba(217, 119, 6, ${pulse})`;
        ctx.fillRect(14, 46, 426, 658);
      }
      ctx.restore();
    } else if (sc.effectType === 'tollroad') {
      ctx.save();
      const ledGlow = 0.12 + Math.sin(nowSec * 6) * 0.08;
      ctx.fillStyle = `rgba(251, 146, 60, ${ledGlow})`;
      ctx.fillRect(14, 215, 205, 125);

      const blink = Math.floor(nowSec * 3.2) % 2 === 0;
      if (blink) {
        const blinkPts = [[295, 345], [445, 295], [555, 260], [590, 340]];
        blinkPts.forEach(([bx, by]) => {
          const gr = ctx.createRadialGradient(bx, by, 1, bx, by, 14);
          gr.addColorStop(0, 'rgba(250, 204, 21, 0.95)');
          gr.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(bx, by, 14, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      for (let i = 0; i < 12; i++) {
        const prog = ((nowSec * 0.35 + i * 0.19) % 1);
        const sx = 350 + (i % 3) * 52 + Math.sin(nowSec * 2 + i) * 14 + prog * 30;
        const sy = 310 - prog * 115;
        const rad = 8 + prog * 22;
        ctx.fillStyle = `rgba(30, 41, 59, ${(1 - prog) * (state.hazardTriggered ? 0.55 : 0.25)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      if (state.hazardTriggered) {
        const fx = 550, fy = 228;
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
      const flicker = 0.22 + Math.sin(nowSec * 11) * 0.05 + Math.cos(nowSec * 17) * 0.03;
      const fireGrad = ctx.createRadialGradient(565, 200, 20, 565, 220, 310);
      fireGrad.addColorStop(0, `rgba(254, 240, 138, ${flicker + 0.1})`);
      fireGrad.addColorStop(0.45, `rgba(249, 115, 22, ${flicker})`);
      fireGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = fireGrad;
      ctx.fillRect(160, 0, 760, 480);

      for (let i = 0; i < 24; i++) {
        const p = (nowSec * (1.2 + (i % 4) * 0.35) + i * 0.17) % 1;
        const ex = 465 + ((i * 41) % 180) + Math.sin(nowSec * 4 + i) * 18;
        const ey = 265 - p * 185;
        const sz = i % 3 === 0 ? 5 : 3;
        ctx.fillStyle = p < 0.35 ? '#fef08a' : (p < 0.75 ? '#fb923c' : '#ef4444');
        ctx.fillRect(Math.round(ex), Math.round(ey), sz, sz);
      }

      for (let i = 0; i < 14; i++) {
        const p = (nowSec * 0.28 + i * 0.13) % 1;
        const sx = 505 + (i % 4) * 38 + p * 65;
        const sy = 155 - p * 145;
        const r = 18 + p * 36;
        ctx.fillStyle = `rgba(15, 23, 42, ${(1 - p) * 0.42})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (state.hazardTriggered) {
        const wave = 0.16 + Math.sin(nowSec * 2.5) * 0.05;
        const toxGrad = ctx.createLinearGradient(0, 260, 460, 680);
        toxGrad.addColorStop(0, `rgba(163, 230, 53, ${wave})`);
        toxGrad.addColorStop(0.5, `rgba(234, 179, 8, ${wave * 0.85})`);
        toxGrad.addColorStop(1, 'rgba(234, 179, 8, 0)');
        ctx.fillStyle = toxGrad;
        ctx.fillRect(14, 46, 428, 658);
      }
      ctx.restore();
    }
  }

  function drawTacticalZones(ctx, sc, state, nowSec) {
    ctx.save();

    // ------------------------------------------------------------------------
    // ZONE 1: IMPACT ZONE (Left: x 14..440)
    // ------------------------------------------------------------------------
    ctx.strokeStyle = state.hazardTriggered ? 'rgba(239, 68, 68, 0.9)' : 'rgba(249, 115, 22, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 6]);
    ctx.strokeRect(14, 46, 426, 658);
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(7, 11, 20, 0.92)';
    ctx.fillRect(22, 54, 290, 28);
    ctx.strokeStyle = state.hazardTriggered ? '#ef4444' : '#f97316';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(22, 54, 290, 28);
    ctx.fillStyle = state.hazardTriggered ? '#fecaca' : '#fdba74';
    ctx.font = '800 13.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(sc ? sc.impactLabel : '1. IMPACT ZONE', 32, 68);

    // ------------------------------------------------------------------------
    // ZONE 2: POS TRIAGE GATE & FIELD TENT (x 456..730 — 274px wide!)
    // ------------------------------------------------------------------------
    ctx.fillStyle = 'rgba(13, 25, 48, 0.30)';
    ctx.fillRect(456, 46, 274, 658);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(456, 46, 274, 658);

    ctx.fillStyle = 'rgba(7, 12, 24, 0.94)';
    ctx.fillRect(466, 54, 254, 28);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(466, 54, 254, 28);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 13.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('2. POS TRIAGE (EMT GATE)', 593, 68);

    // Ground shadow + High-detail EMT Triage Tent
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.ellipse(593, 212, 98, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    drawAtlasSprite(ctx, 'prop_tent', 593, 222, 0.88, false, 'bottom');

    // Crisp Readable Triage Classification Board
    drawTriageSignBoard(ctx, 512, 228);

    // Medic Kit + IV Stand prop at bottom-left of Triage Zone
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(518, 682, 36, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    drawAtlasSprite(ctx, 'prop_medkit_iv', 518, 688, 0.82, false, 'bottom');

    // Indonesian EMT Banner badge at bottom-right
    ctx.fillStyle = 'rgba(9, 15, 28, 0.94)';
    ctx.fillRect(612, 634, 106, 52);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(612, 634, 106, 52);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(618, 670, 94, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(618, 676, 94, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 11.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMT TIPE 1', 665, 648);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
    ctx.fillText('INDONESIA', 665, 661);

    // ------------------------------------------------------------------------
    // ZONE 3: WIDE EMT TREATMENT BAYS (x 746..1250 — 504px wide!)
    // ------------------------------------------------------------------------
    ctx.fillStyle = 'rgba(8, 13, 24, 0.54)';
    ctx.fillRect(746, 46, 504, 658);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.82)';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(746, 46, 504, 658);

    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(758, 54, 480, 28);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(758, 54, 480, 28);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('3. POS MEDIS EMT — BAY PERAWATAN & INTERVENSI LSI', 998, 68);

    const bayDefs = [
      { key: 'red',    x: 760,  y: 92,  w: 234, h: 332, fill: 'rgba(239,68,68,0.16)',   stroke: '#ef4444', hdr: '#7f1d1d', txt: '#fecaca', title: '[I] BAY MERAH · IMMEDIATE' },
      { key: 'yellow', x: 1004, y: 92,  w: 234, h: 332, fill: 'rgba(234,179,8,0.14)',   stroke: '#eab308', hdr: '#713f12', txt: '#fef08a', title: '[II] BAY KUNING · DELAYED' },
      { key: 'green',  x: 760,  y: 434, w: 234, h: 258, fill: 'rgba(34,197,94,0.14)',   stroke: '#22c55e', hdr: '#14532d', txt: '#bbf7d0', title: '[III] BAY HIJAU · MINOR' },
      { key: 'black',  x: 1004, y: 434, w: 234, h: 258, fill: 'rgba(148,163,184,0.14)', stroke: '#94a3b8', hdr: '#334155', txt: '#e2e8f0', title: '[0] AREA HITAM · DECEASED' }
    ];

    bayDefs.forEach(b => {
      const count = state.victims.filter(v => v.stage === 'bay' && !v.evacuated && v.playerTag === b.key).length;
      ctx.fillStyle = b.fill;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = b.stroke;
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      ctx.fillStyle = b.hdr;
      ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 24);
      ctx.fillStyle = b.txt;
      ctx.font = '800 12.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(b.title, b.x + 9, b.y + 14);

      ctx.textAlign = 'right';
      ctx.fillText(`${count}`, b.x + b.w - 9, b.y + 14);

      if (b.key === 'red' || b.key === 'yellow') {
        const slots = window.BAY_SLOTS[b.key].slice(0, 4);
        slots.forEach(sl => {
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(sl.x - 42, sl.y - 18, 84, 36);
          ctx.setLineDash([]);
        });
      }
    });

    // ------------------------------------------------------------------------
    // ZONE 4: EVACUATION POINT (Far Right: x 1266..1526 — 260px wide!)
    // ------------------------------------------------------------------------
    ctx.fillStyle = 'rgba(8, 13, 24, 0.62)';
    ctx.fillRect(1266, 46, 260, 658);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(1266, 46, 260, 658);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(1276, 54, 240, 28);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(1276, 54, 240, 28);
    ctx.fillStyle = '#fb923c';
    ctx.font = '800 13.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('4. EVACUATION POINT', 1396, 68);

    // Waving Medical Cross Flag
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(1288, 96, 4, 46);
    const wave = Math.sin(nowSec * 5.5) * 2.5;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(1292, 98 + wave, 28, 19);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(1303, 101 + wave, 6, 13);
    ctx.fillRect(1300, 104 + wave, 12, 6);

    // Dashed Evac Loading Lane
    ctx.fillStyle = 'rgba(20, 83, 45, 0.30)';
    ctx.fillRect(1278, 146, 236, 312);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(1278, 146, 236, 312);
    ctx.setLineDash([]);

    ctx.fillStyle = '#14532d';
    ctx.fillRect(1396, 154, 108, 24);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(1396, 154, 108, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MEDEVAC ➔', 1450, 166);

    // 2 Animated High-Detail 16-Bit Ambulances
    state.ambulances.forEach((amb, idx) => {
      const restX = 1402;
      const targetAx = amb.status === 'ready' ? restX : 1680;
      if (typeof amb.animX !== 'number') amb.animX = restX;
      amb.animX += (targetAx - amb.animX) * 0.08;
      const ay = 282 + idx * 140;

      if (amb.animX < 1640) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.beginPath();
        ctx.ellipse(amb.animX, ay - 5, 70, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        drawAtlasSprite(ctx, 'prop_ambulance', amb.animX, ay, 0.76, false, 'bottom');

        const flash = Math.floor(nowSec * 8 + idx) % 2 === 0;
        const lx = amb.animX + (flash ? 9 : 21);
        const ly = ay - 84;
        const lcol = flash ? 'rgba(239, 68, 68, 0.88)' : 'rgba(56, 189, 248, 0.88)';
        const gr = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
        gr.addColorStop(0, lcol);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(lx, ly, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(7, 11, 22, 0.95)';
      ctx.fillRect(1288, ay + 4, 216, 24);
      ctx.strokeStyle = amb.status === 'ready' ? '#22c55e' : '#eab308';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1288, ay + 4, 216, 24);
      ctx.fillStyle = amb.status === 'ready' ? '#86efac' : '#fde047';
      ctx.font = '800 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        amb.status === 'ready' ? `AMB ${amb.id}: SIAP BERTUGAS` : `AMB ${amb.id} → ${amb.destName} (${amb.returnIn}m)`,
        1396, ay + 16
      );
    });

    // Clean, Bold Hospital Surge Capacity Card
    ctx.fillStyle = 'rgba(7, 11, 22, 0.92)';
    ctx.fillRect(1278, 468, 236, 224);
    ctx.strokeStyle = '#3b4f73';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(1278, 468, 236, 224);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 12.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('KAPASITAS BED RS RUJUKAN', 1292, 488);

    state.hospitals.forEach((h, i) => {
      const hy = 516 + i * 58;
      const pct = h.used / h.maxCap;
      const barCol = pct >= 1 ? '#ef4444' : (pct >= 0.7 ? '#eab308' : '#22c55e');

      ctx.fillStyle = '#f1f5f9';
      ctx.font = '800 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(h.short, 1292, hy, 168);

      ctx.fillStyle = barCol;
      ctx.font = '800 12.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${h.used}/${h.maxCap}`, 1502, hy);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Waktu tempuh: ${h.travelMin} menit`, 1292, hy + 16);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(1292, hy + 27, 210, 10);
      ctx.fillStyle = barCol;
      ctx.fillRect(1292, hy + 27, Math.round(210 * Math.min(1, pct)), 10);
    });

    // Flow Arrows
    [[441, 360], [731, 250], [731, 540], [1251, 360]].forEach(([ax, ay]) => {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(ax, ay - 9);
      ctx.lineTo(ax + 13, ay);
      ctx.lineTo(ax, ay + 9);
      ctx.closePath();
      ctx.fill();
    });

    ctx.restore();
  }

  // ==========================================================================
  // PERSISTENT CLINICAL GEAR + LIVE 2.6s ANIMATED LSI PROCEDURES!
  // ==========================================================================
  function drawPersistentLsiGear(ctx, v, nowSec) {
    if (!v.lsiDone || v.dead) return;
    const kind = v.lsiKind || v.lsiNeeded;

    if (kind === 'chest') {
      // 1-Way Chest Decompression Valve + Gentle O2 Mask Mist
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-13, -30, 13, 13);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-11, -28, 9, 9);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-9, -26, 5, 5);
      // Gentle pulsing O2 mask mist at mouth
      const mist = (nowSec * 1.4) % 1;
      ctx.fillStyle = `rgba(125, 211, 252, ${(1 - mist) * 0.7})`;
      ctx.beginPath();
      ctx.arc(-28 - mist * 12, -24 - mist * 12, 4 + mist * 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'pelvic') {
      // Wide Tactical Blue-White Pelvic Binder Wrap + Animated IV Drip Stand!
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-4, -22, 18, 20);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-2, -20, 14, 16);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(2, -20, 6, 16);
      drawMiniIvStand(ctx, 36, -6, nowSec);
    } else if (kind === 'tourniquet') {
      // Black/Red CAT Tourniquet Windlass on Limb + Animated IV Drip Stand!
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(12, -18, 14, 14);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(13, -17, 12, 12);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(16, -18, 5, 14);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(14, -12, 10, 3);
      drawMiniIvStand(ctx, 38, -6, nowSec);
    } else if (kind === 'head') {
      // Rigid Cervical Collar + Clean Gauze + O2 Mist
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-22, -22, 9, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-20, -20, 5, 8);
      const mist = (nowSec * 1.3) % 1;
      ctx.fillStyle = `rgba(125, 211, 252, ${(1 - mist) * 0.65})`;
      ctx.beginPath();
      ctx.arc(-30 - mist * 10, -24 - mist * 10, 3.5 + mist * 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'airway' && v.currentBreathing) {
      // Patent Airway + Glowing Cyan O2 Breath Puffs
      const p = (nowSec * 1.6) % 1;
      ctx.fillStyle = `rgba(56, 189, 248, ${(1 - p) * 0.8})`;
      ctx.beginPath();
      ctx.arc(-26 - p * 10, -22 - p * 14, 4 + p * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMiniIvStand(ctx, ox, oy, nowSec) {
    // Silver IV pole + glowing cyan RL fluid bag + falling drip droplet
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(ox, oy - 48, 3, 50);
    ctx.fillRect(ox - 7, oy - 48, 17, 3);
    ctx.fillRect(ox - 6, oy, 15, 3);
    // Fluid bag
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox - 10, oy - 45, 10, 15);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(ox - 9, oy - 43, 8, 11);
    // Drip line & falling droplet
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ox - 5, oy - 30);
    ctx.lineTo(ox - 18, oy - 10);
    ctx.stroke();
    const dropT = (nowSec * 2.2) % 1;
    const dx = (ox - 5) + ((ox - 18) - (ox - 5)) * dropT;
    const dy = (oy - 30) + ((oy - 10) - (oy - 30)) * dropT;
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawActiveProcedureOverlay(ctx, state, nowSec) {
    activeProcedures.forEach(proc => {
      const v = state.victims.find(x => x.id === proc.victimId && !x.evacuated);
      if (!v) return;
      const t = Math.min(1, proc.elapsed / proc.duration); // 0..1

      ctx.save();
      ctx.translate(Math.round(v.x), Math.round(v.y));

      if (proc.kind === 'chest') {
        // 1. NEEDLE THORACOSTOMY (Tension Pneumothorax Decompression!)
        // Needle plunges into chest (t: 0..0.35), then pressurized air-hiss shoots upward (t: 0.3..1.0)!
        const plunge = Math.min(1, t / 0.3);
        const ny = -58 + plunge * 32;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-10, ny - 16, 6, 18);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-9, ny - 15, 4, 10);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-8, ny - 5, 2, 12);

        if (t > 0.25) {
          // Pressurized hiss jet ("PSSSSSHH!") shooting out of ICS 2 MCL
          const jetT = (t - 0.25) / 0.75;
          for (let i = 0; i < 10; i++) {
            const p = (jetT * 3 + i * 0.14) % 1;
            const jx = -7 + Math.sin(nowSec * 18 + i) * (4 + p * 12);
            const jy = -30 - p * 54;
            ctx.fillStyle = `rgba(186, 230, 253, ${(1 - p) * 0.92})`;
            ctx.fillRect(Math.round(jx), Math.round(jy), 4, 4);
          }
          // Expanding lung-reexpansion cyan ring
          ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - jetT) * 0.9})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(-7, -20, 12 + jetT * 34, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (proc.kind === 'pelvic') {
        // 2. PELVIC BINDER (Inward compression arrows + tactical pelvic cinch wrap!)
        const squeeze = Math.sin(t * Math.PI * 3) * 5;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.fillRect(-8, -26, 26, 26);
        ctx.fillStyle = '#38bdf8';
        ctx.font = '900 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('➔', -24 + squeeze, -10);
        ctx.fillText('⬅', 34 - squeeze, -10);
      } else if (proc.kind === 'tourniquet') {
        // 3. CAT TOURNIQUET (Rotating windlass rod + halting hemorrhage!)
        const ang = t * Math.PI * 6;
        ctx.save();
        ctx.translate(18, -12);
        ctx.rotate(ang);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-12, -2.5, 24, 5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-4, -4, 8, 8);
        ctx.restore();

        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(18, -12, 26 * (1 - t * 0.6), 0, Math.PI * 2);
        ctx.stroke();
      } else if (proc.kind === 'head') {
        // 4. C-COLLAR + HEAD PRESSURE DRESSING
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-20, -18, 14 + Math.sin(t * Math.PI * 4) * 5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (proc.kind === 'airway') {
        // 5. JAW-THRUST + 5 RHYTHMIC RESCUE BREATHS (JumpSTART!)
        const sub = (t * 5) % 1;
        ctx.strokeStyle = proc.success ? `rgba(56, 189, 248, ${1 - sub})` : `rgba(248, 113, 113, ${1 - sub})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(-22, -18, 8 + sub * 28, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp callout pill & Live Progress Bar above victim during active procedure
      let calloutTxt = '';
      let calloutCol = '#7dd3fc';
      if (proc.kind === 'chest' && t > 0.25) {
        calloutTxt = '💨 PSSSSSHH! UDARA KELUAR!';
        calloutCol = '#7dd3fc';
      } else if (proc.kind === 'pelvic') {
        calloutTxt = '🪢 FIKSASI PELVIS + IV RL';
        calloutCol = '#fde047';
      } else if (proc.kind === 'tourniquet') {
        calloutTxt = '🪢 TOURNIQUET CAT TERPASANG';
        calloutCol = '#4ade80';
      } else if (proc.kind === 'head') {
        calloutTxt = '🦴 C-COLLAR + BALUT TEKAN';
        calloutCol = '#bae6fd';
      } else if (proc.kind === 'airway') {
        const bIdx = Math.min(5, Math.floor(t * 5) + 1);
        calloutTxt = v.isChild ? `🫁 NAPAS BUATAN ${bIdx}/5 (JumpSTART)` : '🫁 BUKA JALAN NAPAS (JAW-THRUST)';
        calloutCol = proc.success ? '#7dd3fc' : '#fca5a5';
      }

      if (calloutTxt) {
        ctx.font = '800 11.5px system-ui, -apple-system, sans-serif';
        const tw = Math.max(150, ctx.measureText(calloutTxt).width + 18);
        ctx.fillStyle = 'rgba(7, 11, 20, 0.94)';
        ctx.fillRect(-tw / 2, -112, tw, 22);
        ctx.strokeStyle = calloutCol;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(-tw / 2, -112, tw, 22);
        ctx.fillStyle = calloutCol;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(calloutTxt, 0, -101);
      }

      const bw = 144, bh = 18;
      ctx.fillStyle = 'rgba(7, 11, 20, 0.94)';
      ctx.fillRect(-bw / 2, -86, bw, bh);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-bw / 2, -86, bw, bh);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-bw / 2 + 2, -84, Math.round((bw - 4) * t), bh - 4);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`INTERVENSI ${Math.round(t * 100)}%`, 0, -77);

      ctx.restore();
    });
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

    // 1. Folding Stretcher under non-ambulatory victims in Gate/Bay
    if ((v.stage === 'gate' || v.stage === 'bay') && !v.canWalk) {
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 52, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      drawAtlasSprite(ctx, 'prop_stretcher', 0, 20, 0.92, false, 'bottom');
    }

    // 2. Pulsing Arterial Blood Pool before Hemorrhage LSI
    if (v.lsiNeeded === 'hemorrhage' && !v.lsiDone && !v.dead) {
      const pulse = Math.sin(nowSec * 5.2 + v.id) * 3.5;
      ctx.fillStyle = 'rgba(127, 29, 29, 0.8)';
      ctx.beginPath();
      ctx.ellipse(2, 5, 28 + pulse, 10 + pulse * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(220, 38, 38, 0.76)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 18 + pulse * 0.6, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Tactical Selection / Hover / Tag Reticle
    if (isSelected) {
      const ringPulse = 1 + Math.sin(nowSec * 6) * 0.08;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 5, (isSupine ? 50 : 30) * ringPulse, (isSupine ? 20 : 12) * ringPulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (isHovered) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 5, isSupine ? 48 : 28, isSupine ? 18 : 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tColor) {
      ctx.strokeStyle = tColor;
      ctx.lineWidth = 2.4;
      if (isSarGuessOnly) ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.ellipse(0, 5, isSupine ? 46 : 27, isSupine ? 17 : 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 4. Soft Ground Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 5, isSupine ? 42 : (isSeated ? 28 : 20), isSupine ? 11 : 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 5. Crisp 16-Bit Victim Sprite
    const sprKey = pickVictimSpriteKey(v, nowSec, isMoving);
    const baseScale = isSupine ? 0.78 : (isSeated ? 0.80 : 0.76);
    const bobY = (v.canWalk && isMoving)
      ? Math.abs(Math.sin(nowSec * 15 + v.breathPhase)) * -5
      : (!v.dead && v.currentBreathing && isSupine ? Math.sin(nowSec * (v.rr > 30 ? 7 : 3) + v.breathPhase) * 1.4 : 0);

    const flipX = (!isSupine && v.facing < 0);
    drawAtlasSprite(ctx, sprKey, 0, (isSupine ? 10 : 6) + bobY, baseScale, flipX, 'bottom');

    // 6. Persistent Applied Clinical LSI Gear (Tourniquet / Pelvic Binder / Valve / IV Stand / O2)
    drawPersistentLsiGear(ctx, v, nowSec);

    // 7. Bold Victim Number & Tag Badge
    const badgeY = isSupine ? -52 : (isSeated ? -72 : (v.isChild ? -74 : -90));
    const labelTxt = `#${v.id}${v.isChild ? 'A' : ''}`;
    const badgeW = v.isChild ? 44 : 36;
    const badgeBg = tColor || '#0b1222';
    const badgeFg = (activeTag === 'yellow' || activeTag === 'green') ? '#000000' : '#ffffff';

    ctx.fillStyle = badgeBg;
    ctx.fillRect(-badgeW / 2, badgeY - 10, badgeW, 19);
    ctx.strokeStyle = isSelected ? '#38bdf8' : '#ffffff';
    ctx.lineWidth = isSelected ? 2.4 : 1.3;
    if (isSarGuessOnly) ctx.setLineDash([3, 2]);
    ctx.strokeRect(-badgeW / 2, badgeY - 10, badgeW, 19);
    ctx.setLineDash([]);

    ctx.fillStyle = badgeFg;
    ctx.font = '800 12.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelTxt, 0, badgeY);

    // 8. Urgent LSI Bolt or Re-Triage Alert
    if (!v.dead && v.lsiNeeded && !v.lsiDone && v.assessed.resp) {
      const bob = Math.sin(nowSec * 7) * 3;
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('⚡', badgeW / 2 + 12, badgeY + bob);
    } else if (!v.dead && v.escalated && v.playerTag !== 'red') {
      const bob = Math.sin(nowSec * 9) * 3;
      ctx.fillStyle = '#ef4444';
      ctx.font = '900 17px system-ui, sans-serif';
      ctx.fillText('!', badgeW / 2 + 11, badgeY + bob);
    }

    if (v.dead) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-16, -22); ctx.lineTo(16, 4);
      ctx.moveTo(16, -22); ctx.lineTo(-16, 4);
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

    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const sprKey = pickResponderSpriteKey(r, nowSec, isMoving);
    const scale = r.kneeling ? 0.76 : 0.78;
    const bob = isMoving ? Math.abs(Math.sin(nowSec * 17)) * -4.5 : 0;

    drawAtlasSprite(ctx, sprKey, 0, 6 + bob, scale, r.facing < 0, 'bottom');

    const tagBg = r.role === 'NAKES' ? '#1d4ed8' : '#ea580c';
    const labelY = r.kneeling ? -74 : -92;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(-25, labelY - 8, 50, 16);
    ctx.fillStyle = tagBg;
    ctx.fillRect(-24, labelY - 7, 48, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.role, 0, labelY);

    ctx.restore();
  }

  function renderMainMap(canvas, ctx, state, cam, dt, nowSec) {
    if (!canvas.width || !canvas.height) return;

    const camLerp = Math.min(1, dt * 8.5);
    cam.zoom += (cam.targetZoom - cam.zoom) * camLerp;
    cam.cx += (cam.targetCx - cam.cx) * camLerp;
    cam.cy += (cam.targetCy - cam.cy) * camLerp;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.y -= 26 * dt;
      p.life -= dt;
      if (p.life <= 0) popups.splice(i, 1);
    }
    for (let i = activeProcedures.length - 1; i >= 0; i--) {
      activeProcedures[i].elapsed += dt;
      if (activeProcedures[i].elapsed >= activeProcedures[i].duration) {
        activeProcedures.splice(i, 1);
      }
    }
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    ctx.save();
    ctx.fillStyle = '#06090f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const tf = getCameraTransform(canvas.width, canvas.height, cam);
    cam.cx = tf.clampedCx;
    cam.cy = tf.clampedCy;

    let shX = 0, shY = 0;
    if (shakeTimer > 0) {
      const mag = shakeIntensity * (shakeTimer / 1.4);
      shX = (Math.random() - 0.5) * mag * 2;
      shY = (Math.random() - 0.5) * mag * 2;
    }

    ctx.translate(tf.offsetX + shX * tf.scale, tf.offsetY + shY * tf.scale);
    ctx.scale(tf.scale, tf.scale);

    // 1. Bespoke 16-Bit Disaster Environment (Edge-to-Edge Cover across 1540x720!)
    const sc = state.scenario;
    const bg = sc ? bgImages[sc.id] : null;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      const coverScale = Math.max(window.LOGICAL_W / bg.naturalWidth, window.LOGICAL_H / bg.naturalHeight);
      const dw = bg.naturalWidth * coverScale;
      const dh = bg.naturalHeight * coverScale;
      const dx = (window.LOGICAL_W - dw) / 2;
      const dy = window.LOGICAL_H - dh; // Anchor ground cleanly at bottom!
      ctx.drawImage(bg, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = '#1b1f2a';
      ctx.fillRect(0, 0, window.LOGICAL_W, window.LOGICAL_H);
    }

    ctx.fillStyle = 'rgba(5, 8, 15, 0.16)';
    ctx.fillRect(0, 0, window.LOGICAL_W, window.LOGICAL_H);

    // 2. Dynamic Scenario Atmosphere
    drawScenarioAtmosphere(ctx, sc, state, nowSec);

    // 3. Wide Tactical 4-Zone Overlays, EMT Tent, Bays & Animated Ambulances
    drawTacticalZones(ctx, sc, state, nowSec);

    // 4. Smooth Kinematic Interpolation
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

    // 5. Y-Sorted Characters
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

    // 6. Live Animated LSI Clinical Procedures Overlay!
    drawActiveProcedureOverlay(ctx, state, nowSec);

    // 7. Particles & Floating Popups
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), Math.round(p.size), Math.round(p.size));
      ctx.restore();
    });

    popups.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.4);
      ctx.font = '800 14px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#070a10';
      ctx.fillText(p.text, Math.round(p.x) + 1.5, Math.round(p.y) + 1.5);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
      ctx.restore();
    });

    // 8. Hover Tooltip on Map
    if (state.hoveredId !== null) {
      const hv = state.victims.find(x => x.id === state.hoveredId && !x.evacuated);
      if (hv) {
        const tw = 232, th = 48;
        const tx = Math.min(window.LOGICAL_W - tw - 12, Math.max(12, hv.x + 32));
        const ty = Math.max(54, hv.y - 98);
        ctx.fillStyle = 'rgba(7, 11, 20, 0.94)';
        ctx.fillRect(tx, ty, tw, th);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(tx, ty, tw, th);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 12.5px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`#${hv.id} ${hv.name}`, tx + 10, ty + 18);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 11px system-ui, -apple-system, sans-serif';
        const stTxt = hv.playerTag
          ? `Tag: ${hv.playerTag.toUpperCase()}`
          : (hv.sarGuessTag ? `Estimasi SAR: ${hv.sarGuessTag.toUpperCase()}?` : 'Klik untuk periksa & buka Monitor');
        ctx.fillText(stTxt, tx + 10, ty + 36);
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

    g.fillStyle = '#0b1829';
    for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);

    const isAssessed = v.assessed.perf || v.assessed.resp || v.dead;
    if (!isAssessed) {
      g.fillStyle = '#475569';
      g.font = 'bold 10px monospace';
      g.textAlign = 'center';
      g.fillText('PASANG SENSOR / SURVEY', w / 2, h / 2 + 3);
      return;
    }

    const asystole = v.dead || (!v.pulse && !v.currentBreathing && v.hr === 0);
    const col = asystole ? '#ef4444' : (v.truthTag === 'red' && !v.lsiDone ? '#facc15' : '#22c55e');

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
      const y = 23 + dy;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    if (!asystole && v.currentBreathing) {
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 1.2;
      g.beginPath();
      const amp = v.spo2 < 88 ? 3.5 : 6;
      for (let x = 0; x < w; x++) {
        const s = Math.max(0, Math.sin((x + nowSec * speed * 0.85) * 0.22));
        const y = 44 - s * amp;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }

    g.fillStyle = col;
    g.font = 'bold 9.5px monospace';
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
    screenToLogical,
    getCameraTransform,
    startProcedureAnim,
    spawnPopup,
    spawnDust,
    spawnSparkle,
    triggerShake
  };
})();
