/* ==========================================================================
   EMT Post Triage HD — Core Clinical Engine + Right Quick Rail + Auto-Hide
   Features:
   - Wide 1540x720 battlefield with spacious 4 EMT zones
   - Permanent Right Quick-Action Rail (1-click Survey, LSI, Tags, Rujuk, Time)
   - Intuitive Hover Auto-Hide on Right Clinical Monitor Drawer (glides away
     automatically when mouse moves back to the battlefield; Pin option included!)
   - Live animated LSI clinical procedures (Pneumo, Pelvic Binder, TQ, Airway)
   ========================================================================== */
(function () {
  const AUDIO = window.TACTICAL_AUDIO;
  const RENDERER = window.TACTICAL_RENDERER;

  const state = {
    scenarioIdx: 0,
    scenario: null,
    started: false,
    timeMode: 'turn',
    examMode: false,
    protocol: 'SALT',
    minute: 0,
    accumMs: 0,
    supplies: window.INITIAL_LSI_SUPPLIES,
    globalSorted: false,
    sarDeployed: false,
    sarTimer: 0,
    hazardTriggered: false,
    selectedId: 7,
    hoveredId: null,
    ended: false,
    lastReportHtml: '',
    logs: [],
    hospitals: [],
    ambulances: [],
    responders: [],
    victims: [],
    leftDrawerOpen: false,
    rightDrawerOpen: false,
    rightPinned: false, // Default false = Auto-Hide when mouse moves to battlefield!
    leftTab: 'roster'
  };

  // Interactive Camera State (wide logical center 770, 360 at 1.0x)
  const cam = {
    zoom: 1.0,
    targetZoom: 1.0,
    cx: 770,
    cy: 360,
    targetCx: 770,
    targetCy: 360,
    preset: 'all'
  };

  const CAMERA_PRESETS = {
    all:    { zoom: 1.0,  cx: 770,  cy: 360 },
    impact: { zoom: 1.65, cx: 245,  cy: 430 },
    triage: { zoom: 1.65, cx: 593,  cy: 385 },
    bay:    { zoom: 1.50, cx: 998,  cy: 365 },
    evac:   { zoom: 1.65, cx: 1385, cy: 365 }
  };

  function computeTruthTag(v) {
    if (v.canWalk) return 'green';
    if (v.isChild) {
      if (!v.breathing) return v.rescueBreathsWork ? 'red' : 'black';
      if (v.rr < 15 || v.rr > 45) return 'red';
      if (!v.pulse) return 'red';
      if (v.mental === 'pain' || v.mental === 'unresponsive') return 'red';
      return 'yellow';
    } else {
      if (!v.breathing) return v.obstructed ? 'red' : 'black';
      if (v.rr > 30 || v.rr < 10) return 'red';
      if (!v.pulse || v.crt > 2.0) return 'red';
      if (v.mental === 'pain' || v.mental === 'unresponsive') return 'red';
      return 'yellow';
    }
  }

  function detectLsiKind(v) {
    if (!v.lsiNeeded) return null;
    if (v.lsiNeeded === 'chest') return 'chest';
    if (v.lsiNeeded === 'airway') return 'airway';
    const lbl = (v.lsiLabel || '').toLowerCase();
    if (lbl.includes('pelvis') || lbl.includes('pelvic')) return 'pelvic';
    if (lbl.includes('kepala') || lbl.includes('collar')) return 'head';
    return 'tourniquet';
  }

  function initScenario(idx = 0) {
    const sc = window.SCENARIOS[idx] || window.SCENARIOS[0];
    state.scenarioIdx = idx;
    state.scenario = sc;
    state.minute = 0;
    state.accumMs = 0;
    state.supplies = window.INITIAL_LSI_SUPPLIES;
    state.globalSorted = false;
    state.sarDeployed = false;
    state.sarTimer = 0;
    state.hazardTriggered = false;
    state.selectedId = 7;
    state.hoveredId = null;
    state.ended = false;
    state.lastReportHtml = '';
    state.logs = [];

    state.hospitals = sc.hospitals.map(h => ({ ...h, used: 0 }));
    state.ambulances = [
      { id: 1, name: 'Ambulans EMT-1', status: 'ready', destName: '', returnIn: 0, animX: 1402 },
      { id: 2, name: 'Ambulans Bantuan', status: 'ready', destName: '', returnIn: 0, animX: 1402 }
    ];

    state.responders = [
      { id: 'nakes_h', role: 'NAKES', variant: 'hijab',    x: 495,  y: 430, targetX: 495,  targetY: 430, kneeling: false, facing: 1, animOffset: 0.2 },
      { id: 'nakes_f', role: 'NAKES', variant: 'ponytail', x: 695,  y: 500, targetX: 695,  targetY: 500, kneeling: false, facing: -1, animOffset: 0.7 },
      { id: 'nakes_m', role: 'NAKES', variant: 'male',     x: 886,  y: 270, targetX: 886,  targetY: 270, kneeling: false, facing: 1, animOffset: 1.1 },
      { id: 'sar_1',   role: 'SAR',   variant: 'sar',      x: 404,  y: 400, targetX: 404,  targetY: 400, kneeling: false, facing: -1, carryingStretcher: false, animOffset: 0.4 },
      { id: 'sar_2',   role: 'SAR',   variant: 'sar',      x: 1344, y: 184, targetX: 1344, targetY: 184, kneeling: false, facing: -1, carryingStretcher: true, animOffset: 0.9 }
    ];

    // Spread victims smoothly across the wider 426px Zone 1 (x * 1.16)
    state.victims = sc.victims.map((v, i) => {
      const wx = Math.min(410, Math.max(55, Math.round(v.x * 1.16) + Math.round((Math.random() - 0.5) * 10)));
      const wy = v.y + Math.round((Math.random() - 0.5) * 8);
      return {
        ...v,
        x: wx,
        y: wy,
        targetX: wx,
        targetY: wy,
        facing: (i % 2 === 0) ? 1 : -1,
        breathPhase: Math.random() * Math.PI * 2,
        stage: 'impact',
        truthTag: computeTruthTag(v),
        lsiKind: detectLsiKind(v),
        playerTag: null,
        sarGuessTag: null,
        assessed: { walk: false, resp: false, perf: false, mental: false },
        lsiDone: false,
        currentBreathing: v.breathing,
        evacuated: false,
        evacDest: null,
        dead: false,
        elapsedInState: 0,
        escalated: false
      };
    });

    ['btn-global-sort', 'btn-global-sort-drawer', 'btn-sar-sweep', 'btn-sar-sweep-drawer'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.disabled = false;
    });
    document.getElementById('btn-reopen-report').style.display = 'none';

    const shortNames = { earthquake: 'Gempa', tollroad: 'Jalan Tol', chemplant: 'Pabrik Kimia' };
    const sn = document.getElementById('hud-scen-short');
    if (sn) sn.textContent = shortNames[sc.id] || sc.title;

    setCameraPreset('all', true);
    closeLeftDrawer();
    closeRightDrawer();

    addLog(`Skenario aktif: ${sc.title}. Klik korban atau gunakan Quick Rail di kanan — pop-up otomatis menyingkir saat mouse kembali ke peta!`, 'info');
    renderAll();
  }

  function getSelected() {
    return state.victims.find(v => v.id === state.selectedId);
  }

  function addLog(msg, type = 'info') {
    const mStr = String(state.minute).padStart(2, '0');
    state.logs.push({ time: mStr, msg, type });
    if (state.logs.length > 60) state.logs.shift();

    const ticker = document.getElementById('radio-ticker');
    const rtTxt = document.getElementById('rt-latest');
    if (ticker && rtTxt) {
      ticker.className = type === 'info' ? '' : type;
      rtTxt.textContent = `[${mStr}'] ${msg}`;
    }
    renderLogs();
  }

  function getStageLabel(v) {
    if (v.evacuated) return '✓ Selesai Disposisi';
    if (v.dead) return '☠ Meninggal';
    if (v.stage === 'impact') return `📍 ${v.sector}`;
    if (v.stage === 'gate') return '⛺ Di Tenda Pos Triage';
    const bayNames = {
      red: '🏥 Bay I · Merah',
      yellow: '🏥 Bay II · Kuning',
      green: '🏥 Bay III · Hijau',
      black: '⬛ Area 0 · Hitam'
    };
    return bayNames[v.playerTag] || '🏥 Bay Perawatan';
  }

  // ==========================================================================
  // DRAWERS, AUTO-HIDE HOVER BEHAVIOR & CAMERA PRESETS
  // ==========================================================================
  let autoHideTimer = null;
  let pointerInRightZone = false;

  function cancelAutoHide() {
    if (autoHideTimer) {
      clearTimeout(autoHideTimer);
      autoHideTimer = null;
    }
  }

  function scheduleAutoHide(delayMs = 340) {
    cancelAutoHide();
    if (state.rightPinned || !state.rightDrawerOpen) return;
    autoHideTimer = setTimeout(() => {
      if (!pointerInRightZone && !state.rightPinned && state.rightDrawerOpen) {
        closeRightDrawer();
      }
    }, delayMs);
  }

  function syncDrawerUI() {
    document.getElementById('drawer-left').classList.toggle('open', state.leftDrawerOpen);
    document.getElementById('drawer-right').classList.toggle('open', state.rightDrawerOpen);
    const bRos = document.getElementById('btn-toggle-roster');
    if (bRos) bRos.classList.toggle('open', state.leftDrawerOpen);
    const bIns = document.getElementById('btn-toggle-inspector');
    if (bIns) bIns.classList.toggle('open', state.rightDrawerOpen);
    const bPin = document.getElementById('btn-pin-right');
    if (bPin) {
      bPin.classList.toggle('pinned', state.rightPinned);
      bPin.textContent = state.rightPinned ? '📌 Pinned' : '📌 Auto';
    }
  }

  function toggleRightPin() {
    AUDIO.click();
    state.rightPinned = !state.rightPinned;
    if (state.rightPinned) cancelAutoHide();
    syncDrawerUI();
  }

  function toggleLeftDrawer() {
    AUDIO.click();
    state.leftDrawerOpen = !state.leftDrawerOpen;
    if (state.leftDrawerOpen && window.innerWidth <= 820) state.rightDrawerOpen = false;
    syncDrawerUI();
  }
  function closeLeftDrawer() {
    state.leftDrawerOpen = false;
    syncDrawerUI();
  }

  function toggleRightDrawer() {
    AUDIO.click();
    state.rightDrawerOpen = !state.rightDrawerOpen;
    if (state.rightDrawerOpen && window.innerWidth <= 820) state.leftDrawerOpen = false;
    cancelAutoHide();
    syncDrawerUI();
  }
  function openRightDrawer() {
    state.rightDrawerOpen = true;
    if (window.innerWidth <= 820) state.leftDrawerOpen = false;
    cancelAutoHide();
    syncDrawerUI();
  }
  function closeRightDrawer() {
    cancelAutoHide();
    state.rightDrawerOpen = false;
    syncDrawerUI();
  }

  // Intuitive mouse hover auto-hide: move mouse back to battlefield -> pop-up smoothly glides away!
  const rightDrawerEl = document.getElementById('drawer-right');
  const quickRailEl = document.getElementById('quick-rail');
  const railMonitorBtn = document.getElementById('btn-toggle-inspector');
  const railSelBadge = document.getElementById('rail-sel-badge');
  const canvasStageHover = document.getElementById('canvas-stage');

  [rightDrawerEl, quickRailEl].forEach(el => {
    if (!el) return;
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointerInRightZone = true;
      cancelAutoHide();
    });
    el.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointerInRightZone = false;
      scheduleAutoHide(320);
    });
  });

  // Hovering over the Monitor button or Patient Badge on Right Rail glides open the inspector!
  [railMonitorBtn, railSelBadge].forEach(el => {
    if (!el) return;
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointerInRightZone = true;
      cancelAutoHide();
      if (!state.rightDrawerOpen && state.started) {
        openRightDrawer();
      }
    });
  });

  // Moving mouse directly onto the battlefield canvas immediately cues smooth auto-hide!
  if (canvasStageHover) {
    canvasStageHover.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointerInRightZone = false;
      if (state.rightDrawerOpen && !state.rightPinned) {
        scheduleAutoHide(240);
      }
    });
  }

  function switchLeftTab(tab) {
    AUDIO.click();
    state.leftTab = tab;
    document.getElementById('ltab-roster').classList.toggle('active', tab === 'roster');
    document.getElementById('ltab-hosp').classList.toggle('active', tab === 'hosp');
    document.getElementById('left-tab-roster').classList.toggle('hidden', tab !== 'roster');
    document.getElementById('left-tab-hosp').classList.toggle('hidden', tab !== 'hosp');
  }

  function setCameraPreset(name, silent = false) {
    const p = CAMERA_PRESETS[name];
    if (!p) return;
    if (!silent) AUDIO.click();
    cam.preset = name;
    cam.targetZoom = p.zoom;
    cam.targetCx = p.cx;
    cam.targetCy = p.cy;
    updateCamBarUI();
  }

  function adjustZoom(delta) {
    AUDIO.click();
    cam.preset = 'custom';
    cam.targetZoom = Math.max(1.0, Math.min(2.25, +(cam.targetZoom + delta).toFixed(2)));
    if (cam.targetZoom <= 1.01) {
      cam.targetCx = 770;
      cam.targetCy = 360;
      cam.preset = 'all';
    }
    updateCamBarUI();
  }

  function updateCamBarUI() {
    ['all', 'impact', 'triage', 'bay', 'evac'].forEach(k => {
      const btn = document.getElementById(`cam-${k}`);
      if (btn) btn.classList.toggle('active', cam.preset === k);
    });
    const lbl = document.getElementById('cam-zoom-lbl');
    if (lbl) lbl.textContent = `${Math.round(cam.targetZoom * 100)}%`;
  }

  function selectPrevNext(dir) {
    const active = state.victims.filter(v => !v.evacuated && !v.dead);
    if (active.length === 0) return;
    const idx = active.findIndex(v => v.id === state.selectedId);
    const next = active[(idx + dir + active.length) % active.length];
    if (next) selectVictim(next.id, true);
  }

  function quickEvacPrompt() {
    const v = getSelected();
    if (!v || v.evacuated || v.dead) return;
    openRightDrawer();
    setTimeout(() => {
      const box = document.getElementById('inspector-scroll');
      if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
    }, 60);
  }

  // ==========================================================================
  // PHYSICAL MOVEMENT ACROSS 4 WIDE EMT ZONES
  // ==========================================================================
  function bringVictimToTriageGate(v) {
    if (!v || v.evacuated || v.dead || v.stage !== 'impact') return;
    v.stage = 'gate';
    const gateCount = state.victims.filter(x => x.stage === 'gate' && !x.evacuated && !x.dead).length;
    const slot = window.GATE_SLOTS[(gateCount - 1) % window.GATE_SLOTS.length];
    v.targetX = slot.x + ((gateCount > 6) ? 16 : 0);
    v.targetY = slot.y + ((gateCount > 6) ? 12 : 0);

    const sar = state.responders[3];
    sar.carryingStretcher = !v.canWalk;
    sar.targetX = v.targetX - 50;
    sar.targetY = v.targetY + 8;
    sar.kneeling = false;
  }

  function moveVictimToTreatmentBay(v, color) {
    v.stage = 'bay';
    const slots = window.BAY_SLOTS[color] || window.BAY_SLOTS.yellow;
    const peers = state.victims.filter(x => x.id !== v.id && x.stage === 'bay' && x.playerTag === color && !x.evacuated && !x.dead);
    const slot = slots[peers.length % slots.length];
    v.targetX = slot.x;
    v.targetY = slot.y;

    const bayMedic = state.responders[2];
    bayMedic.targetX = slot.x - 46;
    bayMedic.targetY = slot.y + 8;
    bayMedic.kneeling = (color === 'red' || color === 'yellow');
  }

  // ==========================================================================
  // PLAYER CLINICAL ACTIONS
  // ==========================================================================
  function setTimeMode(mode) {
    AUDIO.click();
    state.timeMode = mode;
    state.accumMs = 0;
    document.getElementById('btn-mode-tb').classList.toggle('active', mode === 'turn');
    document.getElementById('btn-mode-rt').classList.toggle('active', mode === 'realtime');
  }

  function waitNextEvent() {
    if (state.ended) return;
    AUDIO.click();
    const busyAmbs = state.ambulances.filter(a => a.status === 'busy').map(a => a.returnIn);
    const sarWait = (state.sarDeployed && state.sarTimer > 0) ? [state.sarTimer] : [];
    const waits = [...busyAmbs, ...sarWait];

    if (waits.length === 0) {
      addLog('Tidak ada ambulans/SAR yang sedang bergerak. Waktu maju +1 menit.', 'info');
      advanceMinute(1);
      return;
    }
    const jump = Math.min(...waits);
    addLog(`⏭ Menunggu ${jump} menit hingga unit lapangan berikutnya tiba...`, 'info');
    advanceMinute(jump);
  }

  function doGlobalSort() {
    if (state.globalSorted || state.ended) return;
    AUDIO.scan();
    state.globalSorted = true;
    ['btn-global-sort', 'btn-global-sort-drawer'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.disabled = true;
    });

    let walkers = 0;
    state.victims.forEach(v => {
      if (v.evacuated || v.dead) return;
      v.assessed.walk = true;
      if (v.canWalk) {
        walkers++;
        if (state.protocol === 'START') {
          v.playerTag = 'green';
          moveVictimToTreatmentBay(v, 'green');
          RENDERER.spawnPopup(v.x, v.y - 55, 'HIJAU · JALAN', '#4ade80');
        } else {
          bringVictimToTriageGate(v);
          RENDERER.spawnPopup(v.x, v.y - 55, 'MELAPOR GATE', '#38bdf8');
        }
      }
    });

    addLog(
      state.protocol === 'SALT'
        ? `Global Sort SALT (1'): ${walkers} korban berjalan melapor ke Pos Triage (dinilai terakhir sesuai SALT).`
        : `Pilah Jalan START (1'): ${walkers} korban berjalan mandiri langsung masuk Bay Hijau EMT.`,
      'good'
    );
    advanceMinute(1);
    renderAll();
  }

  function deploySarSweep() {
    if (state.sarDeployed || state.ended) return;
    AUDIO.scan();
    state.sarDeployed = true;
    state.sarTimer = 3;
    ['btn-sar-sweep', 'btn-sar-sweep-drawer'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.disabled = true;
    });

    const sar = state.responders[3];
    sar.carryingStretcher = false;
    sar.targetX = 195;
    sar.targetY = 480;
    sar.kneeling = true;

    addLog('🦺 Tim SAR menyisir Hot Zone mengevakuasi korban ke Pos Triage (selesai +3 mnt)...', 'info');
    RENDERER.spawnPopup(sar.x, sar.y - 68, 'SAR SWEEP (3m)', '#fb923c');
    renderAll();
  }

  function completeSarSweep() {
    const order = ['green', 'yellow', 'red', 'black'];
    let count = 0;
    const sc = state.scenario;
    state.victims.forEach(v => {
      if (v.evacuated || v.dead || v.playerTag) return;
      count++;
      if (v.stage === 'impact') bringVictimToTriageGate(v);
      let guessIdx = order.indexOf(v.truthTag);
      if (v.id === sc.sarTrapUnderId) guessIdx = 0;
      else if (v.id === sc.sarTrapOverId) guessIdx = 2;
      v.sarGuessTag = order[guessIdx];
    });
    const sar = state.responders[3];
    sar.carryingStretcher = true;
    sar.targetX = 475;
    sar.targetY = 435;
    sar.kneeling = false;
    AUDIO.warn();
    addLog(`🦺 Tim SAR membawa ${count} korban ke Pos Triage (label estimasi SAR terpasang — WAJIB verifikasi Nakes!).`, 'warn');
  }

  function selectVictim(id, openPanel = true) {
    AUDIO.click();
    state.selectedId = id;
    const v = state.victims.find(x => x.id === id);
    if (v && !v.evacuated && !v.dead) {
      if (v.stage === 'impact') {
        bringVictimToTriageGate(v);
        addLog(`#${v.id} ${v.name} diekstrikasi ke velbed Tenda Pos Triage.`, 'info');
        RENDERER.spawnPopup(v.x, v.y - 54, '➔ POS TRIAGE', '#38bdf8');
      }
      if (v.stage === 'gate') {
        const medH = state.responders[0];
        medH.targetX = v.targetX - 48;
        medH.targetY = v.targetY + 6;
        medH.kneeling = !v.canWalk;
        medH.facing = 1;
      } else if (v.stage === 'bay') {
        const medM = state.responders[2];
        medM.targetX = v.targetX - 46;
        medM.targetY = v.targetY + 6;
        medM.kneeling = !v.canWalk;
        medM.facing = 1;
      }
    }
    if (openPanel) openRightDrawer();
    renderAll();
  }

  function assessStep(step) {
    const v = getSelected();
    if (!v || v.evacuated || v.dead || state.ended) return;
    if (v.stage === 'impact') bringVictimToTriageGate(v);
    AUDIO.scan();

    if (step === 'walk') {
      v.assessed.walk = true;
      addLog(`#${v.id} ${v.name}: ${v.canWalk ? 'Bisa berjalan mandiri.' : 'Tidak mampu berjalan.'}`, 'info');
    } else if (step === 'resp') {
      v.assessed.walk = true;
      v.assessed.resp = true;
      advanceMinute(1);
      addLog(`#${v.id}: Cek napas → ${v.currentBreathing ? `Bernapas (RR ${v.rr}/mnt, SpO2 ${v.spo2}%)` : 'APNEA / TIDAK BERNAPAS!'}.`, v.currentBreathing ? 'info' : 'danger');
    } else if (step === 'perf') {
      v.assessed.perf = true;
      advanceMinute(1);
      addLog(`#${v.id}: Perfusi → ${v.pulse ? 'Nadi radial +' : 'NADI RADIAL -'}, CRT ${v.crt} dtk (HR ${v.hr}).`, (!v.pulse || v.crt > 2) ? 'danger' : 'info');
    } else if (step === 'mental') {
      v.assessed.mental = true;
      advanceMinute(1);
      addLog(`#${v.id}: Kesadaran → ${v.mental.toUpperCase()}.`, (v.mental === 'pain' || v.mental === 'unresponsive') ? 'danger' : 'info');
    }
    RENDERER.spawnSparkle(v.x, v.y - 24, '#38bdf8', 5);
    renderAll();
  }

  function assessFullSurvey() {
    const v = getSelected();
    if (!v || v.evacuated || v.dead || state.ended) return;
    if (v.stage === 'impact') bringVictimToTriageGate(v);
    AUDIO.scan();

    v.assessed.walk = true;
    if (!v.canWalk) {
      v.assessed.resp = true;
      if (v.currentBreathing) {
        v.assessed.perf = true;
        v.assessed.mental = true;
      }
    }
    const cost = v.canWalk ? 0 : 1;
    if (cost > 0) advanceMinute(cost);
    addLog(`#${v.id} ${v.name}: Primary Survey lengkap di Pos Triage (${cost} mnt).`, 'info');
    RENDERER.spawnSparkle(v.x, v.y - 24, '#38bdf8', 8);
    RENDERER.spawnPopup(v.x, v.y - 62, 'SURVEY OK', '#38bdf8');
    renderAll();
  }

  function performLSI() {
    const v = getSelected();
    if (!v || !v.lsiNeeded || v.lsiDone || v.evacuated || v.dead || state.ended) return;

    if (v.lsiNeeded !== 'airway' && state.supplies <= 0) {
      AUDIO.warn();
      addLog('Stok Medic Kit LSI habis! Fokus pada airway manual atau evakuasi segera.', 'danger');
      return;
    }

    if (v.stage === 'impact') bringVictimToTriageGate(v);
    // Send Nakes right beside the patient kneeling to perform the animated LSI!
    const medic = v.stage === 'bay' ? state.responders[2] : state.responders[0];
    medic.targetX = v.targetX - 46;
    medic.targetY = v.targetY + 6;
    medic.kneeling = true;
    medic.facing = 1;

    v.lsiDone = true;
    if (v.lsiNeeded !== 'airway') state.supplies--;

    const kind = v.lsiKind || detectLsiKind(v);

    if (v.lsiNeeded === 'airway') {
      v.assessed.resp = true;
      const ok = !!(v.obstructed || v.rescueBreathsWork);
      RENDERER.startProcedureAnim(v.id, 'airway', v.lsiLabel, ok);
      if (ok) {
        v.currentBreathing = true;
        v.rr = v.isChild ? 26 : 22;
        v.spo2 = 95;
        v.redTimer += 10;
        AUDIO.lsiOk();
        addLog(`LSI #${v.id}: Jalan napas dibuka${v.isChild ? ' + 5 napas buatan (JumpSTART)' : ''} → KEMBALI BERNAPAS! (+10 mnt)`, 'good');
        RENDERER.spawnPopup(v.x, v.y - 108, 'NAPAS KEMBALI! +10m', '#4ade80');
        RENDERER.spawnSparkle(v.x, v.y - 24, '#4ade80', 14);
      } else {
        AUDIO.warn();
        addLog(`LSI #${v.id}: Jalan napas dibuka, tetap apnea tanpa nadi (0 DECEASED / HITAM).`, 'danger');
        RENDERER.spawnPopup(v.x, v.y - 108, 'TETAP APNEA (HITAM)', '#94a3b8');
      }
    } else if (v.lsiNeeded === 'hemorrhage') {
      v.redTimer += 10;
      v.pulse = true;
      v.crt = 2.0;
      v.spo2 = Math.min(97, v.spo2 + 5);
      AUDIO.lsiOk();
      RENDERER.startProcedureAnim(v.id, kind, v.lsiLabel, true);
      addLog(`LSI #${v.id}: ${v.lsiLabel} berhasil — perdarahan terkontrol (+10 mnt waktu bertahan).`, 'good');
      RENDERER.spawnPopup(v.x, v.y - 108, 'LSI OK! +10m', '#4ade80');
      RENDERER.spawnSparkle(v.x, v.y - 24, '#facc15', 14);
    } else if (v.lsiNeeded === 'chest') {
      v.rr = 24;
      v.spo2 = 96;
      v.redTimer += 10;
      AUDIO.lsiOk();
      RENDERER.startProcedureAnim(v.id, 'chest', v.lsiLabel, true);
      addLog(`LSI #${v.id}: ${v.lsiLabel} berhasil — desis udara keluar, distres napas mereda (+10 mnt).`, 'good');
      RENDERER.spawnPopup(v.x, v.y - 108, 'DEKOMPRESI OK! +10m', '#38bdf8');
      RENDERER.spawnSparkle(v.x, v.y - 24, '#38bdf8', 14);
    }

    advanceMinute(1);
    renderAll();
  }

  function applyTag(color) {
    const v = getSelected();
    if (!v || v.evacuated || v.dead || state.ended) return;
    AUDIO.tag();
    v.playerTag = color;
    moveVictimToTreatmentBay(v, color);
    const bayNames = { red: 'BAY I · MERAH', yellow: 'BAY II · KUNING', green: 'BAY III · HIJAU', black: 'AREA 0 · HITAM' };
    const colHex = { red: '#f87171', yellow: '#fde047', green: '#4ade80', black: '#cbd5e1' };
    addLog(`#${v.id} ${v.name} ditetapkan tag ${color.toUpperCase()} → dipindahkan ke ${bayNames[color]}.`, 'good');
    RENDERER.spawnPopup(v.x, v.y - 68, `TAG ${color.toUpperCase()}`, colHex[color]);
    renderAll();
  }

  function evacuateVictim(destId) {
    const v = getSelected();
    if (!v || v.evacuated || v.dead || !v.playerTag || state.ended) return;

    const dest = state.hospitals.find(h => h.id === destId);
    if (!dest) return;

    if (dest.used >= dest.maxCap) {
      AUDIO.warn();
      addLog(`${dest.short} PENUH (Surge)! Pilih fasilitas rujukan lain.`, 'danger');
      return;
    }

    if (v.playerTag === 'green' && v.canWalk && destId === 'pos') {
      AUDIO.tag();
      v.evacuated = true;
      v.stage = 'evacuated';
      v.evacDest = destId;
      dest.used++;
      addLog(`#${v.id} dari Bay Hijau didisposisi rawat jalan / ${dest.short} (0 ambulans).`, 'good');
      RENDERER.spawnPopup(v.x, v.y - 64, 'DISPOSISI JALAN ✓', '#4ade80');
      selectNextActiveVictim();
      checkEndCondition();
      renderAll();
      return;
    }

    const amb = state.ambulances.find(a => a.status === 'ready');
    if (!amb) {
      AUDIO.warn();
      addLog('Semua ambulans sedang bertugas! Klik "⏭ Event" atau stabilisasi pasien lain dulu.', 'warn');
      return;
    }

    if (v.lsiNeeded && !v.lsiDone && v.truthTag === 'red') {
      addLog(`⚠ PERINGATAN: #${v.id} dirujuk dari Bay Merah tanpa tindakan penyelamat nyawa (LSI)!`, 'warn');
    }

    AUDIO.siren();
    v.evacuated = true;
    v.stage = 'evacuated';
    v.evacDest = destId;
    dest.used++;

    amb.status = 'busy';
    amb.destName = dest.short.slice(0, 12);
    amb.returnIn = dest.travelMin;

    addLog(`🚑 ${amb.name} berangkat membawa #${v.id} → ${dest.short} (kembali ${dest.travelMin} mnt).`, 'info');
    RENDERER.spawnPopup(1402, amb.id === 1 ? 215 : 355, `🚑 #${v.id} EVAK!`, '#38bdf8');
    selectNextActiveVictim();
    checkEndCondition();
    renderAll();
  }

  function selectNextActiveVictim() {
    const next = state.victims.find(x => !x.evacuated && !x.dead && x.truthTag !== 'black');
    if (next) state.selectedId = next.id;
  }

  // ==========================================================================
  // TIME & CLINICAL DETERIORATION
  // ==========================================================================
  function advanceMinute(mins = 1) {
    for (let m = 0; m < mins; m++) {
      if (state.ended) return;
      state.minute++;

      state.ambulances.forEach(a => {
        if (a.status === 'busy') {
          a.returnIn--;
          if (a.returnIn <= 0) {
            a.status = 'ready';
            a.destName = '';
            AUDIO.tag();
            addLog(`🚑 ${a.name} kembali siap di Evacuation Point.`, 'good');
            RENDERER.spawnPopup(1402, a.id === 1 ? 225 : 365, 'AMBULANS SIAP!', '#4ade80');
          }
        }
      });

      if (state.sarDeployed && state.sarTimer > 0) {
        state.sarTimer--;
        if (state.sarTimer === 0) completeSarSweep();
      }

      if (state.minute === state.scenario.hazardMinute && !state.hazardTriggered) {
        state.hazardTriggered = true;
        AUDIO.hazard();
        RENDERER.triggerShake(state.scenario.effectType === 'earthquake' ? 1.6 : 0.9, state.scenario.effectType === 'earthquake' ? 8 : 4);
        addLog(state.scenario.hazardTitle, 'danger');
        state.victims.forEach(v => {
          if (!v.evacuated && !v.dead && v.stage === 'impact') {
            v.redTimer = Math.max(1, v.redTimer - 3);
            RENDERER.spawnPopup(v.x, v.y - 60, 'HAZARD -3m!', '#ef4444');
          }
        });
      }

      state.victims.forEach(v => {
        if (v.evacuated || v.dead) return;
        v.elapsedInState++;

        if (v.truthTag === 'yellow' && !v.escalated && v.yellowTimer > 0 && v.elapsedInState >= v.yellowTimer) {
          v.escalated = true;
          v.truthTag = 'red';
          v.rr = 34;
          v.hr = 136;
          v.spo2 = 88;
          v.crt = 2.9;
          v.elapsedInState = 0;
          AUDIO.warn();
          addLog(`🚨 RE-TRIASE: #${v.id} (${v.name}) memburuk KUNING → MERAH (RR 34, CRT 2.9s)!`, 'danger');
          RENDERER.spawnPopup(v.x, v.y - 68, '🚨 RE-TRIASE MERAH!', '#ef4444');
        } else if (v.truthTag === 'red' && v.redTimer > 0 && v.elapsedInState >= v.redTimer) {
          v.dead = true;
          v.truthTag = 'black';
          v.hr = 0;
          v.rr = 0;
          v.spo2 = 0;
          v.currentBreathing = false;
          if (v.playerTag) moveVictimToTreatmentBay(v, 'black');
          AUDIO.warn();
          addLog(`☠ #${v.id} (${v.name}) meninggal sebelum sempat dirujuk ke RS.`, 'danger');
          RENDERER.spawnPopup(v.x, v.y - 66, '☠ MENINGGAL', '#ef4444');
        }
      });

      if (state.minute >= window.MAX_MINUTES) {
        finishScenario('Waktu 30 menit gelombang awal habis.');
        return;
      }
      checkEndCondition();
    }
    renderAll();
  }

  function checkEndCondition() {
    if (state.ended) return;
    const remaining = state.victims.filter(v => !v.evacuated && !v.dead && v.truthTag !== 'black');
    if (remaining.length === 0) {
      finishScenario('Seluruh korban selamat telah ditriase, masuk bay perawatan, dan didisposisi!');
    }
  }

  // ==========================================================================
  // WHO EMT AFTER-ACTION REPORT
  // ==========================================================================
  function finishScenario(reason) {
    state.ended = true;
    setTimeMode('turn');
    AUDIO.fanfare();
    document.getElementById('btn-reopen-report').style.display = 'inline-block';

    const order = { green: 0, yellow: 1, red: 2, black: 3 };
    let exactTag = 0, overTriage = 0, underTriage = 0, untagged = 0;
    let preventableDeaths = 0, evacuated = 0, wrongHospital = 0, lsiMissed = 0;

    state.victims.forEach(v => {
      if (v.evacuated) {
        evacuated++;
        const dest = state.hospitals.find(h => h.id === v.evacDest);
        if (dest && !dest.idealFor.includes(v.truthTag)) wrongHospital++;
      }
      if (v.dead && v.id !== 10) preventableDeaths++;
      if (v.lsiNeeded && !v.lsiDone && v.id !== 10) lsiMissed++;

      if (!v.playerTag) untagged++;
      else if (v.playerTag === v.truthTag) exactTag++;
      else if (order[v.playerTag] > order[v.truthTag]) overTriage++;
      else underTriage++;
    });

    const safeCare = Math.max(10, 100 - (preventableDeaths * 25) - (lsiMissed * 12) - (underTriage * 15));
    const equitableCare = Math.max(20, 100 - (untagged * 12) - (state.victims.filter(v => v.isChild && !v.evacuated).length * 25));
    const ethicalCare = Math.max(30, 100 - (underTriage * 15) - (preventableDeaths * 15));
    const appropriateResp = Math.max(20, 100 - (overTriage * 12) - (wrongHospital * 15));
    const coordinatedResp = Math.min(100, Math.max(25, 100 - (wrongHospital * 18) + (state.sarDeployed ? 10 : 0) + (state.globalSorted ? 10 : 0)));

    const rowsHtml = state.victims.map(v => {
      const ok = v.playerTag === v.truthTag;
      const dest = state.hospitals.find(h => h.id === v.evacDest);
      const lsiTxt = !v.lsiNeeded ? '—' : (v.lsiDone ? '<span style="color:#4ade80">✓ OK</span>' : (v.id === 10 ? 'Konfirmasi' : '<span style="color:#f87171">✗ Terlewat</span>'));
      const statusTxt = v.dead ? '<span style="color:#f87171">Meninggal</span>' : (v.evacuated ? (dest ? dest.short : 'Evakuasi') : (v.truthTag === 'black' ? 'Area Hitam' : 'Belum Evak'));
      return `
        <tr>
          <td><strong>#${v.id} ${v.name}</strong>${v.isChild ? ' <span class="child-pill">ANAK</span>' : ''}</td>
          <td><span class="tag-chip c-${v.playerTag || 'none'}">${(v.playerTag || 'NONE').toUpperCase()}</span></td>
          <td><span class="tag-chip c-${v.truthTag}">${v.truthTag.toUpperCase()}</span> ${ok ? '✓' : '✗'}</td>
          <td>${lsiTxt}</td>
          <td>${statusTxt}</td>
        </tr>`;
    }).join('');

    const nextIdx = (state.scenarioIdx + 1) % window.SCENARIOS.length;
    const nextScen = window.SCENARIOS[nextIdx];

    state.lastReportHtml = `
      <button class="btn-modal-close" title="Tutup" onclick="closeModal()">✕</button>
      <h2>📊 Rapor Operasi WHO EMT — ${state.scenario.title}</h2>
      <p>${reason} Durasi: <strong>${state.minute}/${window.MAX_MINUTES} menit</strong> | Protokol: <strong>${state.protocol} + JumpSTART</strong> | Mode: <strong>${state.examMode ? 'Ujian' : 'Latihan'}</strong></p>
      <div class="score-grid">
        <div class="score-box"><div class="lbl">Akurasi Tag Triase</div><div class="val" style="color:#4ade80">${exactTag} / ${state.victims.length}</div></div>
        <div class="score-box"><div class="lbl">Disposisi Selesai</div><div class="val" style="color:#38bdf8">${evacuated} / 11</div></div>
        <div class="score-box"><div class="lbl">Over / Under-Triage</div><div class="val" style="color:${underTriage>0?'#f87171':'#facc15'}">${overTriage} Over · ${underTriage} Under</div></div>
        <div class="score-box"><div class="lbl">Kematian Dicegah</div><div class="val" style="color:${preventableDeaths>0?'#f87171':'#4ade80'}">${preventableDeaths} korban</div></div>
      </div>

      <h3>Evaluasi 5 Prinsip Panduan EMT WHO</h3>
      ${renderWhoBar('1. Safe Care (Stabilisasi Bay Merah & LSI)', safeCare)}
      ${renderWhoBar('2. Equitable Care (Akses Anak JumpSTART & Seluruh Sektor)', equitableCare)}
      ${renderWhoBar('3. Ethical Care (Ketepatan Triase & Prioritas Nyawa)', ethicalCare)}
      ${renderWhoBar('4. Appropriate Response (Efisiensi Ambulans & Surge RS)', appropriateResp)}
      ${renderWhoBar('5. Coordinated Response (Alur Pos Triage → Bay → Medevac)', coordinatedResp)}

      <h3>Audit Klinis Per Korban</h3>
      <div style="overflow-x:auto">
        <table class="aar-table">
          <thead><tr><th>Korban</th><th>Tag Anda</th><th>Ideal</th><th>LSI</th><th>Disposisi</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>

      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn-hud" style="flex:1;padding:10px" onclick="closeModal()">Lihat Peta</button>
        <button class="btn-hud" style="flex:1;padding:10px" onclick="restartCurrentScenario()">↺ Ulangi</button>
        <button class="btn-primary-wide" style="flex:2;margin-top:0" onclick="startScenarioDirectly(${nextIdx})">➔ Lanjut: ${nextScen.title}</button>
      </div>
    `;
    reopenReportModal();
  }

  function renderWhoBar(label, val) {
    const color = val >= 80 ? '#22c55e' : (val >= 55 ? '#eab308' : '#ef4444');
    return `
      <div class="who-bar-row">
        <div class="who-bar-head"><span>${label}</span><strong style="color:${color}">${val}%</strong></div>
        <div class="who-bar-bg"><div class="who-bar-fill" style="width:${val}%;background:${color}"></div></div>
      </div>`;
  }

  // ==========================================================================
  // UI RENDERERS (HUD, QUICK RAIL, BOTTOM STRIP, LEFT & RIGHT DRAWERS)
  // ==========================================================================
  function renderAll() {
    document.getElementById('hud-proto').innerHTML = `<span>${state.protocol}</span>`;
    document.getElementById('hud-time').innerHTML = `⏱ <span>${String(state.minute).padStart(2, '0')}</span>/${window.MAX_MINUTES}m`;

    const readyAmb = state.ambulances.filter(a => a.status === 'ready').length;
    const ambEl = document.getElementById('hud-amb');
    ambEl.innerHTML = `🚑 <span>${readyAmb}</span>/${state.ambulances.length}`;
    ambEl.className = 'pill' + (readyAmb === 0 ? ' danger' : '');

    const stokEl = document.getElementById('hud-stok');
    stokEl.innerHTML = `🧰 <span>${state.supplies}</span>`;
    stokEl.className = 'pill' + (state.supplies <= 1 ? ' danger' : '');

    const evacCnt = state.victims.filter(v => v.evacuated).length;
    const evacEl = document.getElementById('hud-evac');
    evacEl.innerHTML = `✓ <span>${evacCnt}</span>/${state.victims.length}`;
    evacEl.className = 'pill' + (evacCnt >= 11 ? ' ok' : '');

    const remCnt = state.victims.filter(v => !v.evacuated && !v.dead).length;
    document.getElementById('rem-counter').textContent = `${remCnt} aktif`;

    renderQuickRail();
    renderBottomStrip();
    renderLeftDrawer();
    renderRightInspector();
  }

  function renderQuickRail() {
    const v = getSelected();
    const badge = document.getElementById('rail-sel-badge');
    const idEl = document.getElementById('rail-sel-id');
    const tagEl = document.getElementById('rail-sel-tag');
    const survBtn = document.getElementById('rail-btn-survey');
    const lsiBtn = document.getElementById('rail-btn-lsi');
    const evacBtn = document.getElementById('rail-btn-evac');

    if (!v) return;
    const isActive = !v.evacuated && !v.dead && !state.ended;
    idEl.textContent = `#${v.id}${v.isChild ? 'A' : ''}`;
    tagEl.textContent = v.evacuated ? 'EVAK ✓' : (v.dead ? 'MATI' : (v.playerTag ? v.playerTag.toUpperCase() : 'BELUM'));
    badge.className = 'rail-sel-badge' + (v.playerTag ? ` tag-${v.playerTag}` : '');

    const allAssessed = v.assessed.walk && (v.canWalk || (v.assessed.resp && (!v.currentBreathing || (v.assessed.perf && v.assessed.mental))));
    survBtn.disabled = !isActive || allAssessed;

    const canLsi = isActive && !!v.lsiNeeded && !v.lsiDone && (v.assessed.resp || state.protocol === 'SALT');
    lsiBtn.disabled = !canLsi;
    lsiBtn.classList.toggle('ready', canLsi);
    lsiBtn.title = canLsi ? `LSI: ${v.lsiLabel}` : 'Tidak ada LSI aktif untuk pasien ini';

    ['red', 'yellow', 'green', 'black'].forEach(c => {
      const b = document.getElementById(`rtag-${c}`);
      if (b) {
        b.disabled = !isActive;
        b.classList.toggle('active', v.playerTag === c);
      }
    });

    evacBtn.disabled = !isActive || !v.playerTag;
  }

  function renderBottomStrip() {
    const el = document.getElementById('victim-pills');
    if (!el) return;
    el.innerHTML = state.victims.map(v => {
      const isDone = v.evacuated || v.dead;
      const isSel = v.id === state.selectedId;
      const tagCls = v.playerTag ? `tag-${v.playerTag}` : (v.sarGuessTag ? `tag-${v.sarGuessTag}` : '');
      const urgent = !isDone && ((v.lsiNeeded && !v.lsiDone && v.assessed.resp) || (v.escalated && v.playerTag !== 'red'));
      const shortName = v.name.replace(/\s*\(.*\)/, '');
      const statusTxt = v.evacuated ? '✓ EVAK' : (v.dead ? '☠ MATI' : (v.playerTag ? v.playerTag.toUpperCase() : (v.sarGuessTag ? `SAR:${v.sarGuessTag[0].toUpperCase()}?` : 'BELUM')));
      return `
        <button class="vpill ${isSel ? 'selected' : ''} ${isDone ? 'done' : ''} ${tagCls}" onclick="selectVictim(${v.id}, true)">
          <div class="vpill-top">
            <span>#${v.id}${v.isChild ? ' 👶' : ''}${urgent ? ' ⚡' : ''}</span>
            <span style="font-size:9px;opacity:0.85">${statusTxt}</span>
          </div>
          <div class="vpill-sub">${shortName}</div>
        </button>`;
    }).join('');
  }

  function renderLeftDrawer() {
    const rosterEl = document.getElementById('roster-scroll');
    rosterEl.innerHTML = state.victims.map(v => {
      const isDone = v.evacuated || v.dead;
      const isSel = v.id === state.selectedId;
      let chip = `<span class="tag-chip c-none">BELUM TAG</span>`;
      if (v.playerTag) chip = `<span class="tag-chip c-${v.playerTag}">${v.playerTag.toUpperCase()}</span>`;
      else if (v.sarGuessTag) chip = `<span class="tag-chip c-${v.sarGuessTag}">SAR:${v.sarGuessTag.toUpperCase()}?</span>`;

      const urgent = !isDone && ((v.lsiNeeded && !v.lsiDone && v.assessed.resp) || (v.escalated && v.playerTag !== 'red'));
      return `
        <div class="roster-item ${isSel ? 'selected' : ''} ${isDone ? 'done' : ''} ${urgent ? 'urgent-pulse' : ''}" onclick="selectVictim(${v.id}, true)">
          <div>
            <div class="roster-name">#${v.id} ${v.name} ${v.isChild ? '<span class="child-pill">ANAK</span>' : ''}</div>
            <div class="roster-sub">${getStageLabel(v)}</div>
          </div>
          ${chip}
        </div>`;
    }).join('');

    const hospEl = document.getElementById('hosp-dock');
    const ambLine = state.ambulances.map(a =>
      `<span style="color:${a.status==='ready'?'#4ade80':'#facc15'};font-weight:800">A${a.id}:${a.status==='ready'?'Siap':a.returnIn+'m'}</span>`
    ).join(' · ');

    hospEl.innerHTML = `
      <div style="font-weight:800;color:#38bdf8;margin-bottom:6px;display:flex;justify-content:space-between;font-size:11px">
        <span>🏥 KAPASITAS RS RUJUKAN</span>
        <span>${ambLine}</span>
      </div>
      ${state.hospitals.map(h => `
        <div class="mini-row">
          <span style="color:#e2e8f0">${h.short} <small style="color:#64748b">(${h.travelMin}')</small></span>
          <strong style="color:${h.used>=h.maxCap?'#f87171':'#4ade80'}">${h.used}/${h.maxCap} Bed</strong>
        </div>`).join('')}
    `;
  }

  function renderRightInspector() {
    const el = document.getElementById('inspector-scroll');
    const subEl = document.getElementById('insp-sub');
    const v = getSelected();

    const algoCard = `
      <details class="algo-cheat" style="margin-top:8px">
        <summary>📖 Referensi Cepat (${state.protocol} + JumpSTART) ▾</summary>
        <ul>
          <li><strong>[III] Bisa berjalan</strong> → <span style="color:#4ade80">HIJAU</span> → Rawat Jalan.</li>
          <li><strong>[0 / I] Apnea</strong> → Buka jalan napas (Anak: +5 napas buatan). Bernapas = <span style="color:#f87171">MERAH</span>, tetap apnea = <span style="color:#94a3b8">HITAM</span>.</li>
          <li><strong>[I] RR &gt; 30 / &lt; 10</strong> (Anak &lt;15 atau &gt;45) → <span style="color:#f87171">MERAH</span>.</li>
          <li><strong>[I] Perfusi buruk</strong> (Nadi radial - / CRT &gt; 2s) → <span style="color:#f87171">MERAH</span>.</li>
          <li><strong>[I] Mental</strong> (Pain / Unresponsive) → <span style="color:#f87171">MERAH</span>.</li>
          <li><strong>[II] Lainnya</strong> → <span style="color:#facc15">KUNING</span> → RS Tipe C/D.</li>
        </ul>
      </details>`;

    if (!v) {
      if (subEl) subEl.textContent = 'Klik korban pada peta';
      el.innerHTML = `<div class="hint-strip">Tap korban pada peta untuk memeriksa & menentukan triase.</div>${algoCard}`;
      return;
    }

    if (subEl) subEl.textContent = `#${v.id} ${v.name} · ${getStageLabel(v)}`;

    const activeTag = v.playerTag || v.sarGuessTag || '';
    let badge = `<span class="tag-chip c-none">BELUM TAG</span>`;
    if (v.playerTag) badge = `<span class="tag-chip c-${v.playerTag}">TAG: ${v.playerTag.toUpperCase()}</span>`;
    else if (v.sarGuessTag) badge = `<span class="tag-chip c-${v.sarGuessTag}">SAR: ${v.sarGuessTag.toUpperCase()}?</span>`;

    const hrDisp = (v.assessed.perf || v.dead) ? (v.dead ? '0' : `${v.lsiDone ? Math.max(82, v.hr - 24) : v.hr}`) : '---';
    const spoDisp = (v.assessed.resp || v.dead) ? (v.dead ? '0%' : `${v.spo2}%`) : '---';

    let html = `
      <div class="patient-banner">
        <div class="portrait-frame ${activeTag ? 'tag-' + activeTag : ''}">
          <canvas id="portraitCanvas" width="96" height="96"></canvas>
        </div>
        <div class="banner-body">
          <div class="banner-top">
            <div class="banner-title">#${v.id} ${v.name} ${v.isChild ? '<span class="child-pill">JumpSTART</span>' : ''}</div>
            ${badge}
          </div>
          <div class="banner-injury">${v.injury}</div>
        </div>
      </div>

      <div class="ecg-strip">
        <canvas id="ecgCanvas" width="170" height="52"></canvas>
        <div class="ecg-readout">
          <div class="ecg-num"><small>HR (bpm)</small><strong class="${hrDisp==='---'?'unk':(v.hr>125||v.dead?'crit':'')}">${hrDisp}</strong></div>
          <div class="ecg-num"><small>SpO2</small><strong class="${spoDisp==='---'?'unk':(v.spo2<92||v.dead?'crit':'')}">${spoDisp}</strong></div>
        </div>
      </div>`;

    if (v.evacuated) {
      const dest = state.hospitals.find(h => h.id === v.evacDest);
      html += `<div class="hint-strip" style="border-color:#22c55e;color:#86efac">✓ Pasien sudah didisposisi ke <strong>${dest ? dest.name : 'RS Rujukan'}</strong>.</div>${algoCard}`;
      el.innerHTML = html;
      return;
    }
    if (v.dead) {
      html += `<div class="hint-strip" style="border-color:#ef4444;color:#fca5a5">☠ Korban meninggal sebelum sempat didisposisi.</div>${algoCard}`;
      el.innerHTML = html;
      return;
    }

    const rrCrit = v.assessed.resp && (!v.currentBreathing || (v.isChild ? (v.rr < 15 || v.rr > 45) : (v.rr > 30 || v.rr < 10)));
    html += `
      <div class="vitals-2x2">
        <div class="v-box">
          <div class="v-lbl">1. Jalan (Walk)</div>
          <div class="v-val ${v.assessed.walk ? (v.canWalk ? 'ok' : '') : ''}">${v.assessed.walk ? (v.canWalk ? 'Bisa Jalan' : 'Non-Ambulatory') : '—'}</div>
        </div>
        <div class="v-box">
          <div class="v-lbl">2. Napas (Resp)</div>
          <div class="v-val ${v.assessed.resp ? (rrCrit ? 'crit' : 'ok') : ''}">
            ${v.assessed.resp ? (v.currentBreathing ? `RR ${v.rr}/mnt` : 'APNEA!') : '—'}
          </div>
        </div>
        <div class="v-box">
          <div class="v-lbl">3. Perfusi (Circ)</div>
          <div class="v-val ${v.assessed.perf ? (!v.pulse || v.crt > 2 ? 'crit' : 'ok') : ''}">
            ${v.assessed.perf ? `${v.pulse ? 'Nadi +' : 'NADI -'} · ${v.crt}s` : '—'}
          </div>
        </div>
        <div class="v-box">
          <div class="v-lbl">4. Mental (AVPU)</div>
          <div class="v-val ${v.assessed.mental ? (v.mental === 'pain' || v.mental === 'unresponsive' ? 'crit' : 'ok') : ''}">
            ${v.assessed.mental ? v.mental.toUpperCase() : '—'}
          </div>
        </div>
      </div>`;

    const allAssessed = v.assessed.walk && (v.canWalk || (v.assessed.resp && (!v.currentBreathing || (v.assessed.perf && v.assessed.mental))));
    html += `<div class="btn-group-col">`;
    if (!allAssessed) {
      html += `<button class="btn-act quick-all" onclick="assessFullSurvey()">⚡ Primary Survey Lengkap (${v.canWalk ? '0' : '1'} mnt)</button>`;
      html += `<div class="btn-grid-2">`;
      if (!v.assessed.walk) html += `<button class="btn-act" onclick="assessStep('walk')">Cek Jalan (0')</button>`;
      if (!v.canWalk && !v.assessed.resp) html += `<button class="btn-act" onclick="assessStep('resp')">Cek Napas (1')</button>`;
      if (!v.canWalk && v.assessed.resp && v.currentBreathing && !v.assessed.perf) html += `<button class="btn-act" onclick="assessStep('perf')">Cek Perfusi (1')</button>`;
      if (!v.canWalk && v.assessed.resp && v.currentBreathing && !v.assessed.mental) html += `<button class="btn-act" onclick="assessStep('mental')">Cek Mental (1')</button>`;
      html += `</div>`;
    }
    if (v.lsiNeeded && !v.lsiDone && (v.assessed.resp || state.protocol === 'SALT')) {
      const costTxt = v.lsiNeeded === 'airway' ? "0 kit, 1'" : "1 kit, 1'";
      html += `<button class="btn-act lsi" onclick="performLSI()">🧰 ${v.lsiLabel} (${costTxt})</button>`;
    }
    html += `</div>`;

    if (state.examMode) {
      html += `<div class="hint-strip exam-mode">🎓 <strong>Mode Ujian:</strong> Tentukan tag triase & rujukan secara mandiri.</div>`;
    } else {
      html += `<div class="hint-strip">${buildGuidance(v)}</div>`;
    }

    html += `<div class="step-label">Langkah 1 — Tetapkan Tag Pos Triage → Masuk Bay</div>`;
    html += `
      <div class="tag-grid">
        <button class="btn-tag red ${v.playerTag==='red'?'active':''}" onclick="applyTag('red')">[I] MERAH</button>
        <button class="btn-tag yellow ${v.playerTag==='yellow'?'active':''}" onclick="applyTag('yellow')">[II] KUNING</button>
        <button class="btn-tag green ${v.playerTag==='green'?'active':''}" onclick="applyTag('green')">[III] HIJAU</button>
        <button class="btn-tag black ${v.playerTag==='black'?'active':''}" onclick="applyTag('black')">[0] HITAM</button>
      </div>`;

    if (v.playerTag) {
      const ambReady = state.ambulances.filter(a => a.status === 'ready').length;
      html += `
        <div class="evac-panel">
          <div class="evac-title">Langkah 2 — Disposisi Medevac (Amb Siap: ${ambReady}/2)</div>
          ${state.hospitals.map(h => {
            const isSelf = (v.playerTag === 'green' && v.canWalk && h.id === 'pos');
            const disabled = (h.used >= h.maxCap) || (!isSelf && ambReady === 0);
            return `
              <button class="btn-evac" onclick="evacuateVictim('${h.id}')" ${disabled ? 'disabled' : ''}>
                <span>${h.short}</span>
                <span class="meta">${isSelf ? 'Jalan (0 Amb)' : h.travelMin + ' mnt'} · Bed ${h.used}/${h.maxCap}</span>
              </button>`;
          }).join('')}
        </div>`;
    }

    html += algoCard;
    el.innerHTML = html;
  }

  function buildGuidance(v) {
    if (!v.assessed.walk) return `Lakukan <strong>Primary Survey</strong> sebelum memindahkan ke Bay Perawatan.`;
    if (v.canWalk) return `Mampu berjalan mandiri → tag <strong>[III] HIJAU</strong> → disposisi rawat jalan.`;
    if (!v.assessed.resp) return `Non-ambulatory → evaluasi jalan napas & RR.`;
    if (!v.currentBreathing) {
      return !v.lsiDone
        ? `Apnea! Buka jalan napas${v.isChild ? ' + 5 napas buatan (JumpSTART)' : ''} sebelum menetapkan [0] HITAM.`
        : `Tetap apnea setelah manuver airway → tag <strong>[0] HITAM</strong>.`;
    }
    if ((v.isChild && (v.rr < 15 || v.rr > 45)) || (!v.isChild && (v.rr > 30 || v.rr < 10))) {
      return `Distres napas (RR ${v.rr}/mnt) → tag <strong>[I] MERAH</strong>, kerjakan LSI, rujuk RS Tipe A/B.`;
    }
    if (v.assessed.perf && (!v.pulse || v.crt > 2)) {
      return `Syok / perfusi buruk → tag <strong>[I] MERAH</strong> → LSI → RS Tipe A/B.`;
    }
    if (v.assessed.mental && (v.mental === 'pain' || v.mental === 'unresponsive')) {
      return `Penurunan kesadaran (P/U) → tag <strong>[I] MERAH</strong>.`;
    }
    if (v.assessed.perf && v.assessed.mental) {
      return `Tanda vital stabil namun non-ambulatory → tag <strong>[II] KUNING</strong> → RS Tipe C/D.`;
    }
    return `Lengkapi pemeriksaan perfusi & kesadaran.`;
  }

  function renderLogs() {
    const box = document.getElementById('log-overlay');
    if (!box) return;
    if (state.logs.length === 0) {
      box.innerHTML = `<div class="log-line">Unit Kedokteran Bencana Indonesia siap menerima korban...</div>`;
      return;
    }
    box.innerHTML = state.logs.slice().reverse().map(l =>
      `<div class="log-line ${l.type}">[${l.time}'] ${l.msg}</div>`
    ).join('');
  }

  // ==========================================================================
  // MODALS (BRIEFING, SPRITE GALLERY, REPORT)
  // ==========================================================================
  function openBriefingModal() {
    window._galleryCards = null;
    const scCards = window.SCENARIOS.map((sc, i) => `
      <div class="scen-card ${state.scenarioIdx === i ? 'selected' : ''}" id="sc-card-${i}" onclick="pickScenarioInModal(${i})">
        <img class="scen-thumb" src="${sc.bg}" alt="${sc.title}">
        <div class="scen-info">
          <strong>${sc.title}</strong>
          <span>12 Korban · 2 Anak JumpSTART · 3 Level RS</span>
          <span class="scen-tag">⚠ ${sc.shortTag}</span>
        </div>
      </div>`).join('');

    const curSc = window.SCENARIOS[state.scenarioIdx];
    document.getElementById('modal-card').innerHTML = `
      ${state.started ? '<button class="btn-modal-close" title="Tutup" onclick="closeModal()">✕</button>' : ''}
      <h2>🏥 EMT POST TRIAGE — HD 16-Bit Remastered Edition</h2>
      <p id="modal-scen-brief" style="margin-top:4px">${curSc.briefing}</p>

      <h3>1. Pilih Skenario Bencana (3 Medan Operasional)</h3>
      <div class="scen-grid">${scCards}</div>

      <h3>2. Pilih Protokol Triase & Mode Latihan</h3>
      <div class="proto-grid">
        <div class="proto-card ${state.protocol==='SALT'?'selected':''}" id="pc-SALT" onclick="pickProtocol('SALT')">
          <strong>SALT + JumpSTART (Rekomendasi EMT)</strong>
          <span>Global Sort memanggil korban berjalan ke Pos Triage (dinilai terakhir) + LSI dini sebelum tag.</span>
        </div>
        <div class="proto-card ${state.protocol==='START'?'selected':''}" id="pc-START" onclick="pickProtocol('START')">
          <strong>START + JumpSTART (Klasik)</strong>
          <span>Korban berjalan otomatis masuk Bay Hijau. Triase cepat berurutan: RR → Perfusi → Mental.</span>
        </div>
      </div>

      <div class="proto-grid">
        <div class="proto-card ${!state.examMode?'selected':''}" id="em-train" onclick="pickExamMode(false)">
          <strong>🩺 Mode Latihan (Dengan Panduan)</strong>
          <span>Menampilkan strip panduan klinis di panel monitor untuk belajar alur triase & LSI.</span>
        </div>
        <div class="proto-card ${state.examMode?'selected':''}" id="em-exam" onclick="pickExamMode(true)">
          <strong>🎓 Mode Ujian (Tanpa Petunjuk)</strong>
          <span>Panduan klinis disembunyikan — murni keputusan mandiri dengan rapor WHO di akhir.</span>
        </div>
      </div>

      <button class="btn-primary-wide" onclick="launchSelectedScenario()">
        🚑 Mulai Operasi EMT — ${curSc.title}
      </button>
    `;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function pickScenarioInModal(i) {
    AUDIO.click();
    state.scenarioIdx = i;
    window.SCENARIOS.forEach((_, idx) => {
      const el = document.getElementById(`sc-card-${idx}`);
      if (el) el.classList.toggle('selected', idx === i);
    });
    const sc = window.SCENARIOS[i];
    const br = document.getElementById('modal-scen-brief');
    if (br) br.textContent = sc.briefing;
    const btn = document.querySelector('#modal-card .btn-primary-wide');
    if (btn) btn.textContent = `🚑 Mulai Operasi EMT — ${sc.title}`;
  }

  function pickProtocol(p) {
    AUDIO.click();
    state.protocol = p;
    document.getElementById('pc-SALT').classList.toggle('selected', p === 'SALT');
    document.getElementById('pc-START').classList.toggle('selected', p === 'START');
  }

  function pickExamMode(isExam) {
    AUDIO.click();
    state.examMode = isExam;
    document.getElementById('em-train').classList.toggle('selected', !isExam);
    document.getElementById('em-exam').classList.toggle('selected', isExam);
  }

  function launchSelectedScenario() {
    AUDIO.lsiOk();
    state.started = true;
    initScenario(state.scenarioIdx);
    closeModal();
  }

  function startScenarioDirectly(idx) {
    AUDIO.lsiOk();
    state.started = true;
    initScenario(idx);
    closeModal();
  }

  function restartCurrentScenario() {
    AUDIO.click();
    initScenario(state.scenarioIdx);
    closeModal();
  }

  function openSpriteGallery() {
    AUDIO.scan();
    const groups = [
      {
        title: 'Tim Medis (NAKES) & Search and Rescue (SAR) — Multi-Frame Animasi',
        items: [
          { id: 'gal-nm', title: 'Nakes Pria', sub: 'Walk + Kneel', frames: ['nakes_m_walk_0','nakes_m_walk_1','nakes_m_walk_2','nakes_m_walk_1','nakes_m_kneel_0','nakes_m_kneel_1'], fps: 4.5 },
          { id: 'gal-nf', title: 'Nakes Ponytail', sub: 'Walk + Kneel', frames: ['nakes_f_walk_0','nakes_f_walk_1','nakes_f_walk_2','nakes_f_walk_1','nakes_f_kneel_0','nakes_f_kneel_1'], fps: 4.5 },
          { id: 'gal-nh', title: 'Nakes Hijab', sub: 'Walk + Kneel', frames: ['nakes_h_walk_0','nakes_h_walk_1','nakes_h_walk_2','nakes_h_walk_1','nakes_h_kneel_0','nakes_h_kneel_1'], fps: 4.5 },
          { id: 'gal-sar', title: 'Tim SAR', sub: 'Walk + Ekstrikasi', frames: ['sar_walk_0','sar_walk_1','sar_walk_2','sar_walk_1','sar_kneel_0','sar_kneel_1'], fps: 4.5 },
          { id: 'gal-sars', title: 'SAR + Tandu', sub: 'Stretcher Carry', frames: ['sar_stretcher','sar_walk_1'], fps: 3.5 }
        ]
      },
      {
        title: 'Korban Bencana — Hijau (Jalan), Kuning (Duduk), Merah (Kritis) & Hitam',
        items: [
          { id: 'gal-vh', title: 'Hijau: Hoodie', sub: 'Walking Wounded', frames: ['vic_walk_hoodie_0','vic_walk_hoodie_1','vic_walk_hoodie_2','vic_walk_hoodie_1'], fps: 5 },
          { id: 'gal-vj', title: 'Hijau: Hijab', sub: 'Walking Wounded', frames: ['vic_walk_hijab_0','vic_walk_hijab_1','vic_walk_hijab_2','vic_walk_hijab_1'], fps: 5 },
          { id: 'gal-vc', title: 'Hijau: Anak', sub: 'Pediatric Walk', frames: ['vic_walk_child_0','vic_walk_child_1','vic_walk_child_2','vic_walk_child_1'], fps: 5 },
          { id: 'gal-sg', title: 'Kuning: Duduk', sub: 'Breathing / Wince', frames: ['vic_sit_green_0','vic_sit_green_1'], fps: 2 },
          { id: 'gal-sp', title: 'Kuning: Wanita', sub: 'Head Bandage', frames: ['vic_sit_purple_0','vic_sit_purple_1'], fps: 2 },
          { id: 'gal-se', title: 'Kuning: Lansia', sub: 'Leg Splint', frames: ['vic_sit_elder_0','vic_sit_elder_1'], fps: 2 },
          { id: 'gal-rg', title: 'Merah: Hemoragi', sub: 'Gasping Supine', frames: ['vic_red_green_0','vic_red_green_1'], fps: 3 },
          { id: 'gal-rp', title: 'Merah: Pneumo', sub: 'Chest Distress', frames: ['vic_red_purple_0','vic_red_purple_1'], fps: 3.5 },
          { id: 'gal-rc', title: 'Merah: Anak 6th', sub: 'JumpSTART Apnea', frames: ['vic_red_child_0','vic_red_child_1'], fps: 2.5 },
          { id: 'gal-bk', title: 'Hitam: Expectant', sub: 'Unmoving', frames: ['vic_dead_flat','vic_dead_curl'], fps: 0.7 }
        ]
      },
      {
        title: 'Sarana & Prasarana Pos Medis EMT Tipe 1',
        items: [
          { id: 'gal-tnt', title: 'Tenda Pos Triage', sub: 'EMT Canvas Tent', frames: ['prop_tent'], fps: 1 },
          { id: 'gal-amb', title: 'Ambulans EMT', sub: 'Animated Medevac', frames: ['prop_ambulance'], fps: 1 },
          { id: 'gal-str', title: 'Velbed Lapangan', sub: 'Folding Stretcher', frames: ['prop_stretcher'], fps: 1 },
          { id: 'gal-kit', title: 'Medic Kit & IV', sub: 'LSI Trauma Gear', frames: ['prop_medkit_iv'], fps: 1 }
        ]
      }
    ];

    window._galleryCards = [];
    let html = `<button class="btn-modal-close" title="Tutup" onclick="closeModal()">✕</button>
      <h2>🎨 Galeri Animasi 16-Bit HD & Aset EMT</h2>
      <p>Saat kamu klik <strong>🧰 LSI</strong> pada pasien kritis, animasi prosedur klinis (Needle Thoracostomy, Pelvic Binder, CAT Tourniquet, C-Collar, & 5 Napas Buatan JumpSTART) akan tampil langsung di atas pasien pada medan bencana!</p>`;

    groups.forEach(gr => {
      html += `<h3>${gr.title}</h3><div class="gal-grid">`;
      gr.items.forEach(it => {
        window._galleryCards.push({ canvasId: it.id, frames: it.frames, fps: it.fps });
        html += `
          <div class="gal-card">
            <canvas id="${it.id}" width="84" height="84"></canvas>
            <div class="g-title">${it.title}</div>
            <div class="g-sub">${it.sub}</div>
          </div>`;
      });
      html += `</div>`;
    });

    document.getElementById('modal-card').innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function reopenReportModal() {
    window._galleryCards = null;
    document.getElementById('modal-card').innerHTML = state.lastReportHtml;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    window._galleryCards = null;
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  function toggleAudioMute() {
    const muted = AUDIO.toggleMute();
    const btn = document.getElementById('btn-audio');
    if (btn) btn.textContent = muted ? '🔇' : '🔊';
  }

  // ==========================================================================
  // CANVAS INPUT (CLICK TO INSPECT, WHEEL TO ZOOM, DRAG TO PAN)
  // ==========================================================================
  const canvas = document.getElementById('mapCanvas');
  const ctx = canvas.getContext('2d');
  const canvasStageEl = document.getElementById('canvas-stage');

  const resizeObserver = new ResizeObserver(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(canvasStageEl.clientWidth * dpr));
    canvas.height = Math.max(1, Math.floor(canvasStageEl.clientHeight * dpr));
  });
  resizeObserver.observe(canvasStageEl);

  let dragging = false;
  let dragMoved = false;
  let dragStartX = 0, dragStartY = 0;
  let dragStartCx = 770, dragStartCy = 360;

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartCx = cam.targetCx;
    dragStartCy = cam.targetCy;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (dragging) {
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 6) {
        dragMoved = true;
        if (cam.targetZoom > 1.02) {
          const rect = canvas.getBoundingClientRect();
          const tf = RENDERER.getCameraTransform(canvas.width, canvas.height, cam);
          const cssScale = tf.scale / (canvas.width / Math.max(1, rect.width));
          cam.targetCx = dragStartCx - dx / cssScale;
          cam.targetCy = dragStartCy - dy / cssScale;
          cam.preset = 'custom';
          updateCamBarUI();
        }
      }
      return;
    }

    const pt = RENDERER.screenToLogical(e.clientX, e.clientY, canvas, cam);
    let nearest = null, minDist = 56;
    state.victims.forEach(v => {
      if (v.evacuated) return;
      const d = Math.hypot(v.x - pt.x, (v.y - 24) - pt.y);
      if (d < minDist) { minDist = d; nearest = v; }
    });
    state.hoveredId = nearest ? nearest.id : null;
    canvas.style.cursor = nearest ? 'pointer' : (cam.targetZoom > 1.02 ? 'grab' : 'default');
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    if (dragMoved || state.ended) return;

    const pt = RENDERER.screenToLogical(e.clientX, e.clientY, canvas, cam);
    let nearest = null, minDist = 60;
    state.victims.forEach(v => {
      if (v.evacuated) return;
      const d = Math.hypot(v.x - pt.x, (v.y - 24) - pt.y);
      if (d < minDist) { minDist = d; nearest = v; }
    });

    if (nearest) {
      selectVictim(nearest.id, true);
    } else if (state.rightDrawerOpen || state.leftDrawerOpen) {
      closeRightDrawer();
      closeLeftDrawer();
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.18 : -0.18;
    const before = RENDERER.screenToLogical(e.clientX, e.clientY, canvas, cam);
    cam.targetZoom = Math.max(1.0, Math.min(2.25, +(cam.targetZoom + step).toFixed(2)));
    if (cam.targetZoom <= 1.01) {
      cam.targetCx = 770;
      cam.targetCy = 360;
      cam.preset = 'all';
    } else {
      cam.targetCx += (before.x - cam.targetCx) * 0.28;
      cam.targetCy += (before.y - cam.targetCy) * 0.28;
      cam.preset = 'custom';
    }
    updateCamBarUI();
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!document.getElementById('modal-backdrop').classList.contains('hidden') && state.started) {
        closeModal();
      } else {
        closeRightDrawer();
        closeLeftDrawer();
      }
    }
  });

  let lastTs = performance.now();
  function mainLoop(ts) {
    const dt = Math.min(0.08, (ts - lastTs) / 1000);
    const rawDeltaMs = ts - lastTs;
    lastTs = ts;
    const nowSec = ts * 0.001;

    if (state.started && !state.ended && state.timeMode === 'realtime') {
      state.accumMs += rawDeltaMs;
      if (state.accumMs >= 10000) {
        state.accumMs -= 10000;
        advanceMinute(1);
      }
    }

    RENDERER.renderMainMap(canvas, ctx, state, cam, dt, nowSec);

    const sel = getSelected();
    if (sel && state.rightDrawerOpen) {
      RENDERER.renderPortrait(sel, nowSec);
      RENDERER.renderEcg(sel, nowSec);
    }

    if (window._galleryCards) {
      RENDERER.renderGalleryAnimations(nowSec);
    }

    requestAnimationFrame(mainLoop);
  }

  Object.assign(window, {
    setTimeMode,
    advanceMinute,
    waitNextEvent,
    doGlobalSort,
    deploySarSweep,
    selectVictim,
    selectPrevNext,
    assessStep,
    assessFullSurvey,
    performLSI,
    applyTag,
    evacuateVictim,
    openBriefingModal,
    pickScenarioInModal,
    pickProtocol,
    pickExamMode,
    launchSelectedScenario,
    startScenarioDirectly,
    restartCurrentScenario,
    openSpriteGallery,
    reopenReportModal,
    closeModal,
    toggleAudioMute,
    toggleLeftDrawer,
    closeLeftDrawer,
    toggleRightDrawer,
    openRightDrawer,
    closeRightDrawer,
    toggleRightPin,
    quickEvacPrompt,
    switchLeftTab,
    setCameraPreset,
    adjustZoom
  });

  initScenario(0);
  openBriefingModal();
  requestAnimationFrame(mainLoop);
})();
