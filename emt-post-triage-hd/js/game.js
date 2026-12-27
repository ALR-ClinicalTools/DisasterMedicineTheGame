/* ==========================================================================
   EMT Post Triage HD — Core Clinical Simulation & Game Engine
   Preserves and expands ALL v8 WHO EMT Post-Triage mechanics across
   3 full disaster scenarios with SALT/START + JumpSTART, Turn-Based /
   Real-Time modes, Training / Exam mode, SAR Bias, LSI Supplies,
   Hospital Surge Capacity, Re-Triage, Minute-18 Hazards, and WHO AAR.
   ========================================================================== */
(function () {
  const AUDIO = window.TACTICAL_AUDIO;
  const RENDERER = window.TACTICAL_RENDERER;

  const state = {
    scenarioIdx: 0,
    scenario: null,
    started: false,
    timeMode: 'turn',      // 'turn' | 'realtime'
    examMode: false,       // false = Latihan (with hints), true = Ujian (no hints)
    protocol: 'SALT',      // 'SALT' | 'START'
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
    victims: []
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
      { id: 1, name: 'Ambulans EMT-1', status: 'ready', destName: '', returnIn: 0, animX: 1164 },
      { id: 2, name: 'Ambulans Bantuan', status: 'ready', destName: '', returnIn: 0, animX: 1164 }
    ];

    // 5 animated responders (Hijab Nakes, Ponytail Nakes, Male Nakes, SAR Patrol, SAR Stretcher)
    state.responders = [
      { id: 'nakes_h', role: 'NAKES', variant: 'hijab',    x: 424, y: 365, targetX: 424, targetY: 365, kneeling: false, facing: 1, animOffset: 0.2 },
      { id: 'nakes_f', role: 'NAKES', variant: 'ponytail', x: 560, y: 455, targetX: 560, targetY: 455, kneeling: false, facing: -1, animOffset: 0.7 },
      { id: 'nakes_m', role: 'NAKES', variant: 'male',     x: 755, y: 265, targetX: 755, targetY: 265, kneeling: false, facing: 1, animOffset: 1.1 },
      { id: 'sar_1',   role: 'SAR',   variant: 'sar',      x: 345, y: 390, targetX: 345, targetY: 390, kneeling: false, facing: -1, carryingStretcher: false, animOffset: 0.4 },
      { id: 'sar_2',   role: 'SAR',   variant: 'sar',      x: 1124, y: 170, targetX: 1124, targetY: 170, kneeling: false, facing: -1, carryingStretcher: true, animOffset: 0.9 }
    ];

    state.victims = sc.victims.map((v, i) => ({
      ...v,
      x: v.x + Math.round((Math.random() - 0.5) * 10),
      y: v.y + Math.round((Math.random() - 0.5) * 8),
      targetX: v.x,
      targetY: v.y,
      facing: (i % 2 === 0) ? 1 : -1,
      breathPhase: Math.random() * Math.PI * 2,
      stage: 'impact', // 'impact' -> 'gate' -> 'bay' -> 'evacuated'
      truthTag: computeTruthTag(v),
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
    }));
    state.victims.forEach(v => { v.targetX = v.x; v.targetY = v.y; });

    document.getElementById('btn-global-sort').disabled = false;
    document.getElementById('btn-sar-sweep').disabled = false;
    document.getElementById('btn-reopen-report').style.display = 'none';
    document.getElementById('ti-scen-label').textContent = sc.code;

    addLog(`Skenario aktif: ${sc.title}. Klik korban di zona bahaya atau kerahkan Global Sort / Sisir SAR.`, 'info');
    renderAll();
  }

  function getSelected() {
    return state.victims.find(v => v.id === state.selectedId);
  }

  function addLog(msg, type = 'info') {
    const mStr = String(state.minute).padStart(2, '0');
    state.logs.push({ time: mStr, msg, type });
    if (state.logs.length > 60) state.logs.shift();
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
  // PHYSICAL MOVEMENT ACROSS 4 EMT ZONES
  // ==========================================================================
  function bringVictimToTriageGate(v) {
    if (!v || v.evacuated || v.dead || v.stage !== 'impact') return;
    v.stage = 'gate';
    const gateCount = state.victims.filter(x => x.stage === 'gate' && !x.evacuated && !x.dead).length;
    const slot = window.GATE_SLOTS[(gateCount - 1) % window.GATE_SLOTS.length];
    v.targetX = slot.x + ((gateCount > 6) ? 14 : 0);
    v.targetY = slot.y + ((gateCount > 6) ? 12 : 0);

    // Send SAR responder to escort/extricate visually
    const sar = state.responders[3];
    sar.carryingStretcher = !v.canWalk;
    sar.targetX = v.targetX - 42;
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
    bayMedic.targetX = slot.x - 36;
    bayMedic.targetY = slot.y + 8;
    bayMedic.kneeling = (color === 'red' || color === 'yellow');
  }

  // ==========================================================================
  // PLAYER ACTIONS
  // ==========================================================================
  function setTimeMode(mode) {
    AUDIO.click();
    state.timeMode = mode;
    state.accumMs = 0;
    document.getElementById('btn-mode-tb').classList.toggle('active', mode === 'turn');
    document.getElementById('btn-mode-rt').classList.toggle('active', mode === 'realtime');

    const modePill = document.getElementById('hud-mode');
    const tiText = document.getElementById('ti-text');
    if (mode === 'turn') {
      modePill.className = 'pill mode-tb';
      modePill.innerHTML = 'Mode: <span>TURN-BASED</span>';
      tiText.textContent = '🎯 ALUR EMT: 1) Sektor Bencana → 2) Pos Triage → 3) Bay Perawatan → 4) Evacuation Point';
    } else {
      modePill.className = 'pill';
      modePill.innerHTML = 'Mode: <span>REAL-TIME (10d/m)</span>';
      tiText.textContent = '⏱ MODE REAL-TIME TAKTIS: 1 menit simulasi per 10 detik. Klik Turn-Based kapan saja untuk jeda.';
    }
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
    document.getElementById('btn-global-sort').disabled = true;

    let walkers = 0;
    state.victims.forEach(v => {
      if (v.evacuated || v.dead) return;
      v.assessed.walk = true;
      if (v.canWalk) {
        walkers++;
        if (state.protocol === 'START') {
          v.playerTag = 'green';
          moveVictimToTreatmentBay(v, 'green');
          RENDERER.spawnPopup(v.x, v.y - 50, 'HIJAU · JALAN', '#4ade80');
        } else {
          bringVictimToTriageGate(v);
          RENDERER.spawnPopup(v.x, v.y - 50, 'MELAPOR GATE', '#38bdf8');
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
    document.getElementById('btn-sar-sweep').disabled = true;

    const sar = state.responders[3];
    sar.carryingStretcher = false;
    sar.targetX = 160;
    sar.targetY = 480;
    sar.kneeling = true;

    addLog('🦺 Tim SAR menyisir Hot Zone mengevakuasi korban ke Pos Triage (selesai +3 mnt)...', 'info');
    RENDERER.spawnPopup(sar.x, sar.y - 60, 'SAR SWEEP (3m)', '#fb923c');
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
      if (v.id === sc.sarTrapUnderId) guessIdx = 0; // Realistic SAR under-triage bias
      else if (v.id === sc.sarTrapOverId) guessIdx = 2; // Realistic SAR over-triage bias
      v.sarGuessTag = order[guessIdx];
    });
    const sar = state.responders[3];
    sar.carryingStretcher = true;
    sar.targetX = 398;
    sar.targetY = 420;
    sar.kneeling = false;
    AUDIO.warn();
    addLog(`🦺 Tim SAR membawa ${count} korban ke Pos Triage (label estimasi SAR terpasang — WAJIB verifikasi Nakes!).`, 'warn');
  }

  function selectVictim(id) {
    AUDIO.click();
    state.selectedId = id;
    const v = state.victims.find(x => x.id === id);
    if (v && !v.evacuated && !v.dead) {
      if (v.stage === 'impact') {
        bringVictimToTriageGate(v);
        addLog(`#${v.id} ${v.name} diekstrikasi ke velbed Tenda Pos Triage.`, 'info');
        RENDERER.spawnPopup(v.x, v.y - 46, '➔ POS TRIAGE', '#38bdf8');
      }
      if (v.stage === 'gate') {
        const medH = state.responders[0];
        medH.targetX = v.targetX - 40;
        medH.targetY = v.targetY + 6;
        medH.kneeling = !v.canWalk;
        medH.facing = 1;
      } else if (v.stage === 'bay') {
        const medM = state.responders[2];
        medM.targetX = v.targetX - 38;
        medM.targetY = v.targetY + 6;
        medM.kneeling = !v.canWalk;
        medM.facing = 1;
      }
    }
    switchMobilePanel('right');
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
    RENDERER.spawnSparkle(v.x, v.y - 20, '#38bdf8', 5);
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
    RENDERER.spawnSparkle(v.x, v.y - 22, '#38bdf8', 7);
    RENDERER.spawnPopup(v.x, v.y - 54, 'SURVEY OK', '#38bdf8');
    renderAll();
  }

  function performLSI() {
    const v = getSelected();
    if (!v || v.lsiDone || state.ended) return;

    if (v.lsiNeeded !== 'airway' && state.supplies <= 0) {
      AUDIO.warn();
      addLog('Stok Medic Kit LSI habis! Fokus pada airway manual atau evakuasi segera.', 'danger');
      return;
    }

    v.lsiDone = true;
    if (v.lsiNeeded !== 'airway') state.supplies--;

    if (v.lsiNeeded === 'airway') {
      v.assessed.resp = true;
      if (v.obstructed || v.rescueBreathsWork) {
        v.currentBreathing = true;
        v.rr = v.isChild ? 26 : 22;
        v.spo2 = 95;
        v.redTimer += 10;
        AUDIO.lsiOk();
        addLog(`LSI #${v.id}: Jalan napas dibuka${v.isChild ? ' + 5 napas buatan (JumpSTART)' : ''} → KEMBALI BERNAPAS! (+10 mnt)`, 'good');
        RENDERER.spawnPopup(v.x, v.y - 62, 'NAPAS KEMBALI! +10m', '#4ade80');
        RENDERER.spawnSparkle(v.x, v.y - 20, '#4ade80', 12);
      } else {
        AUDIO.warn();
        addLog(`LSI #${v.id}: Jalan napas dibuka, tetap apnea tanpa nadi (0 DECEASED / HITAM).`, 'danger');
        RENDERER.spawnPopup(v.x, v.y - 62, 'TETAP APNEA (HITAM)', '#94a3b8');
      }
    } else if (v.lsiNeeded === 'hemorrhage') {
      v.redTimer += 10;
      v.pulse = true;
      v.crt = 2.0;
      v.spo2 = Math.min(97, v.spo2 + 5);
      AUDIO.lsiOk();
      addLog(`LSI #${v.id}: ${v.lsiLabel} berhasil — perdarahan terkontrol (+10 mnt waktu bertahan).`, 'good');
      RENDERER.spawnPopup(v.x, v.y - 62, 'LSI OK! +10m', '#4ade80');
      RENDERER.spawnSparkle(v.x, v.y - 20, '#facc15', 12);
    } else if (v.lsiNeeded === 'chest') {
      v.rr = 24;
      v.spo2 = 96;
      v.redTimer += 10;
      AUDIO.lsiOk();
      addLog(`LSI #${v.id}: ${v.lsiLabel} berhasil — desis udara keluar, distres napas mereda (+10 mnt).`, 'good');
      RENDERER.spawnPopup(v.x, v.y - 62, 'DEKOMPRESI OK! +10m', '#4ade80');
      RENDERER.spawnSparkle(v.x, v.y - 20, '#38bdf8', 12);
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
    RENDERER.spawnPopup(v.x, v.y - 60, `TAG ${color.toUpperCase()}`, colHex[color]);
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
      RENDERER.spawnPopup(v.x, v.y - 56, 'DISPOSISI JALAN ✓', '#4ade80');
      selectNextActiveVictim();
      checkEndCondition();
      renderAll();
      return;
    }

    const amb = state.ambulances.find(a => a.status === 'ready');
    if (!amb) {
      AUDIO.warn();
      addLog('Semua ambulans sedang bertugas! Klik "⏭ Tunggu Event" atau stabilisasi pasien lain dulu.', 'warn');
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

    // Move Evacuation SAR briefly toward ambulance
    state.responders[4].targetX = 1105;
    state.responders[4].targetY = amb.id === 1 ? 260 : 385;

    addLog(`🚑 ${amb.name} berangkat membawa #${v.id} → ${dest.short} (kembali ${dest.travelMin} mnt).`, 'info');
    RENDERER.spawnPopup(1156, amb.id === 1 ? 215 : 340, `🚑 #${v.id} EVAK!`, '#38bdf8');
    selectNextActiveVictim();
    checkEndCondition();
    renderAll();
  }

  function selectNextActiveVictim() {
    const next = state.victims.find(x => !x.evacuated && !x.dead && x.truthTag !== 'black');
    if (next) state.selectedId = next.id;
  }

  // ==========================================================================
  // SIMULATION TIME & CLINICAL DETERIORATION ENGINE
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
            RENDERER.spawnPopup(1156, a.id === 1 ? 225 : 350, 'AMBULANS SIAP!', '#4ade80');
          }
        }
      });

      if (state.sarDeployed && state.sarTimer > 0) {
        state.sarTimer--;
        if (state.sarTimer === 0) completeSarSweep();
      }

      // Minute 18 Scenario-Specific Secondary Disaster Hazard
      if (state.minute === state.scenario.hazardMinute && !state.hazardTriggered) {
        state.hazardTriggered = true;
        AUDIO.hazard();
        if (state.scenario.effectType === 'earthquake') {
          RENDERER.triggerShake(1.6, 8);
        } else {
          RENDERER.triggerShake(0.9, 4);
        }
        addLog(state.scenario.hazardTitle, 'danger');
        state.victims.forEach(v => {
          if (!v.evacuated && !v.dead && v.stage === 'impact') {
            v.redTimer = Math.max(1, v.redTimer - 3);
            RENDERER.spawnPopup(v.x, v.y - 52, 'HAZARD -3m!', '#ef4444');
          }
        });
      }

      // Victim Deterioration & Re-Triage Escalation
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
          addLog(`🚨 RE-TRIASE: #${v.id} (${v.name}) memburuk KUNING → MERAH (RR 34, CRT 2.9s)! Pindahkan ke Bay Merah!`, 'danger');
          RENDERER.spawnPopup(v.x, v.y - 62, '🚨 RE-TRIASE MERAH!', '#ef4444');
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
          RENDERER.spawnPopup(v.x, v.y - 60, '☠ MENINGGAL', '#ef4444');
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
  // AFTER-ACTION REPORT (WHO EMT 5 GUIDING PRINCIPLES + PER-PATIENT AUDIT)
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
        <button class="btn-hud" style="flex:1;padding:10px" onclick="restartCurrentScenario()">↺ Ulangi Skenario</button>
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
  // UI RENDERERS
  // ==========================================================================
  function renderAll() {
    document.getElementById('hud-proto').innerHTML = `Protokol: <span>${state.protocol}</span>`;
    document.getElementById('hud-time').innerHTML = `Waktu: <span>${String(state.minute).padStart(2, '0')}</span>/${window.MAX_MINUTES}m`;

    const readyAmb = state.ambulances.filter(a => a.status === 'ready').length;
    const ambEl = document.getElementById('hud-amb');
    ambEl.innerHTML = `Amb: <span>${readyAmb}</span>/${state.ambulances.length}`;
    ambEl.className = 'pill' + (readyAmb === 0 ? ' danger' : '');

    const stokEl = document.getElementById('hud-stok');
    stokEl.innerHTML = `Kit: <span>${state.supplies}</span>`;
    stokEl.className = 'pill' + (state.supplies <= 1 ? ' danger' : '');

    const evacCnt = state.victims.filter(v => v.evacuated).length;
    const evacEl = document.getElementById('hud-evac');
    evacEl.innerHTML = `Evak: <span>${evacCnt}</span>/${state.victims.length}`;
    evacEl.className = 'pill' + (evacCnt >= 11 ? ' ok' : '');

    const remCnt = state.victims.filter(v => !v.evacuated && !v.dead).length;
    document.getElementById('rem-counter').textContent = `${remCnt} aktif`;

    renderLeftSidebar();
    renderRightInspector();
  }

  function renderLeftSidebar() {
    const rosterEl = document.getElementById('roster-scroll');
    rosterEl.innerHTML = state.victims.map(v => {
      const isDone = v.evacuated || v.dead;
      const isSel = v.id === state.selectedId;
      let chip = `<span class="tag-chip c-none">BELUM TAG</span>`;
      if (v.playerTag) chip = `<span class="tag-chip c-${v.playerTag}">${v.playerTag.toUpperCase()}</span>`;
      else if (v.sarGuessTag) chip = `<span class="tag-chip c-${v.sarGuessTag}">SAR:${v.sarGuessTag.toUpperCase()}?</span>`;

      const urgent = !isDone && ((v.lsiNeeded && !v.lsiDone && v.assessed.resp) || (v.escalated && v.playerTag !== 'red'));
      return `
        <div class="roster-item ${isSel ? 'selected' : ''} ${isDone ? 'done' : ''} ${urgent ? 'urgent-pulse' : ''}" onclick="selectVictim(${v.id})">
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
      <div style="font-weight:800;color:#38bdf8;margin-bottom:4px;display:flex;justify-content:space-between;font-size:10.5px">
        <span>EVACUATION POINT & RS</span>
        <span>${ambLine}</span>
      </div>
      ${state.hospitals.map(h => `
        <div class="mini-row">
          <span style="color:#cbd5e1">${h.short} <small style="color:#64748b">(${h.travelMin}')</small></span>
          <strong style="color:${h.used>=h.maxCap?'#f87171':'#e2e8f0'}">${h.used}/${h.maxCap}</strong>
        </div>`).join('')}
    `;
  }

  function renderRightInspector() {
    const el = document.getElementById('inspector-scroll');
    const v = getSelected();

    const algoCard = `
      <div class="algo-cheat" style="margin-top:8px">
        <h4>Papan Referensi (${state.protocol} + JumpSTART)</h4>
        <ul>
          <li><strong>[III] Bisa berjalan</strong> → <span style="color:#4ade80">HIJAU</span> → Bay Hijau → Rawat Jalan.</li>
          <li><strong>[0 / I] Apnea</strong> → Buka jalan napas (Anak: +5 napas buatan). Bernapas = <span style="color:#f87171">MERAH</span>, tetap apnea = <span style="color:#94a3b8">HITAM</span>.</li>
          <li><strong>[I] RR &gt; 30 / &lt; 10</strong> (Anak &lt;15 atau &gt;45) → <span style="color:#f87171">MERAH</span>.</li>
          <li><strong>[I] Perfusi buruk</strong> (Nadi radial - / CRT &gt; 2s) → <span style="color:#f87171">MERAH</span>.</li>
          <li><strong>[I] Mental</strong> (Pain / Unresponsive) → <span style="color:#f87171">MERAH</span>.</li>
          <li><strong>[II] Lainnya</strong> → <span style="color:#facc15">KUNING</span> → Bay Kuning → RS Tipe C/D.</li>
        </ul>
      </div>`;

    if (!v) {
      el.innerHTML = `<div class="hint-strip">Tap korban pada peta untuk membawanya ke Tenda Pos Triage.</div>${algoCard}`;
      return;
    }

    const activeTag = v.playerTag || v.sarGuessTag || '';
    let badge = `<span class="tag-chip c-none">BELUM DITAG</span>`;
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
            <div>
              <div class="banner-title">#${v.id} ${v.name} ${v.isChild ? '<span class="child-pill">JumpSTART</span>' : ''}</div>
              <div style="font-size:10px;color:#38bdf8;font-weight:700;margin-top:2px">${getStageLabel(v)}</div>
            </div>
            ${badge}
          </div>
          <div class="banner-injury">${v.injury}</div>
        </div>
      </div>

      <div class="ecg-strip">
        <canvas id="ecgCanvas" width="170" height="54"></canvas>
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
      html += `<div class="hint-strip" style="border-color:#ef4444;color:#fca5a5">☠ Korban meninggal sebelum sempat didisposisi ke fasilitas rujukan.</div>${algoCard}`;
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
      html += `<div class="hint-strip exam-mode">🎓 <strong>Mode Ujian Aktif:</strong> Tentukan tag triase & rujukan secara mandiri berdasarkan data survei.</div>`;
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
          <div class="evac-title">Langkah 2 — Disposisi Medevac (Ambulans Siap: ${ambReady}/2)</div>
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
    if (!v.assessed.walk) return `Pasien di <strong>Pos Triage</strong>. Lakukan Primary Survey sebelum memindahkan ke Bay Perawatan.`;
    if (v.canWalk) return `Mampu berjalan mandiri → tag <strong>[III] HIJAU</strong> → Bay Hijau → disposisi rawat jalan.`;
    if (!v.assessed.resp) return `Non-ambulatory → evaluasi jalan napas & RR di Pos Triage.`;
    if (!v.currentBreathing) {
      return !v.lsiDone
        ? `Apnea terdeteksi! Buka jalan napas${v.isChild ? ' + 5 napas buatan (JumpSTART)' : ''} sebelum menetapkan [0] HITAM.`
        : `Tetap apnea setelah manuver airway → tag <strong>[0] HITAM</strong> (Area Deceased).`;
    }
    if ((v.isChild && (v.rr < 15 || v.rr > 45)) || (!v.isChild && (v.rr > 30 || v.rr < 10))) {
      return `Distres napas berat (RR ${v.rr}/mnt) → tag <strong>[I] MERAH</strong>, lakukan LSI, rujuk RS Tipe A/B.`;
    }
    if (v.assessed.perf && (!v.pulse || v.crt > 2)) {
      return `Syok / gangguan perfusi → tag <strong>[I] MERAH</strong> → stabilisasi LSI → RS Tipe A/B.`;
    }
    if (v.assessed.mental && (v.mental === 'pain' || v.mental === 'unresponsive')) {
      return `Penurunan kesadaran (P/U) → tag <strong>[I] MERAH</strong> (Bay Merah).`;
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
    box.innerHTML = state.logs.slice(-4).map(l =>
      `<div class="log-line ${l.type}">[${l.time}'] ${l.msg}</div>`
    ).join('');
    box.scrollTop = box.scrollHeight;
  }

  // ==========================================================================
  // MODALS: SCENARIO BRIEFING, SPRITE GALLERY, REPORT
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
          <span>Menampilkan strip panduan klinis di panel kanan untuk belajar alur triase & LSI.</span>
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
      <p>Seluruh karakter dan perlengkapan di-render pada resolusi 16-bit HD dengan siklus animasi langkah kaki, berlutut memeriksa pasien, dan distres napas yang tersinkronisasi dengan RR klinis.</p>`;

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
    if (btn) btn.textContent = muted ? '🔇 Mute' : '🔊 SFX';
  }

  function switchMobilePanel(side) {
    const left = document.getElementById('panel-left');
    const right = document.getElementById('panel-right');
    const tabIns = document.getElementById('mtab-inspect');
    const tabRos = document.getElementById('mtab-roster');
    if (side === 'left') {
      left.classList.remove('mob-hidden');
      right.classList.add('mob-hidden');
      tabRos.classList.add('active');
      tabIns.classList.remove('active');
    } else {
      right.classList.remove('mob-hidden');
      left.classList.add('mob-hidden');
      tabIns.classList.add('active');
      tabRos.classList.remove('active');
    }
  }

  // ==========================================================================
  // CANVAS INPUT & 60 FPS GAME LOOP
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

  function screenToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / window.LOGICAL_W, rect.height / window.LOGICAL_H);
    const offsetX = (rect.width - window.LOGICAL_W * scale) / 2;
    const offsetY = (rect.height - window.LOGICAL_H * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    const pt = screenToLogical(e.clientX, e.clientY);
    let nearest = null, minDist = 48;
    state.victims.forEach(v => {
      if (v.evacuated) return;
      const d = Math.hypot(v.x - pt.x, (v.y - 22) - pt.y);
      if (d < minDist) { minDist = d; nearest = v; }
    });
    state.hoveredId = nearest ? nearest.id : null;
    canvas.style.cursor = nearest ? 'pointer' : 'crosshair';
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (state.ended) return;
    const pt = screenToLogical(e.clientX, e.clientY);
    let nearest = null, minDist = 52;
    state.victims.forEach(v => {
      if (v.evacuated) return;
      const d = Math.hypot(v.x - pt.x, (v.y - 22) - pt.y);
      if (d < minDist) { minDist = d; nearest = v; }
    });
    if (nearest) selectVictim(nearest.id);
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

    RENDERER.renderMainMap(canvas, ctx, state, dt, nowSec);

    const sel = getSelected();
    if (sel) {
      RENDERER.renderPortrait(sel, nowSec);
      RENDERER.renderEcg(sel, nowSec);
    }

    if (window._galleryCards) {
      RENDERER.renderGalleryAnimations(nowSec);
    }

    requestAnimationFrame(mainLoop);
  }

  // Expose interactive handlers for HTML onclick bindings
  Object.assign(window, {
    setTimeMode,
    advanceMinute,
    waitNextEvent,
    doGlobalSort,
    deploySarSweep,
    selectVictim,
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
    switchMobilePanel
  });

  // Boot game
  initScenario(0);
  openBriefingModal();
  requestAnimationFrame(mainLoop);
})();
