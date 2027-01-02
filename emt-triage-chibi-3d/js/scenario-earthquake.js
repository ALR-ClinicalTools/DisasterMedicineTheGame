/* ==========================================================================
   EMT Triage Chibi 3D — Scenario 1 Clinical Data, Hospital Surge & WebAudio
   12 Curated Earthquake Casualties (Wave 1: 8 + Wave 2 Aftershock: 4):
   - SALT Global Sort (Walking Wounded)
   - START Adult + JumpSTART Pediatric (Apnea + Pulse -> 5 Rescue Breaths!)
   - 2 Trapped Under Concrete Rubble (SAR Extrication Required)
   - 1 Dynamic Deterioration / Re-Triage Case (Yellow -> Red after Aftershock)
   - 8 Real-Time 3D LSI Interventions with Live Physiological Recovery
   - 3 Regional Referral Hospitals with Surge Bed Tracking
   ========================================================================== */

export const RTS_UNITS_CONFIG = [
  {
    id: 'unit_nakes_1', hotkey: '1', catalogId: 'nakes_male',
    name: 'dr. Adi (Nakes 1)', role: 'nakes', specialty: 'Triase & Airway/Toraks',
    spawn: { x: 0.0, z: -4.2 }, color: '#38bdf8', speed: 4.3, defaultTool: 'clipboard'
  },
  {
    id: 'unit_nakes_2', hotkey: '2', catalogId: 'nakes_female',
    name: 'Ns. Rina (Nakes 2)', role: 'nakes', specialty: 'Hemoragi & Stabilisasi LSI',
    spawn: { x: 2.5, z: -4.2 }, color: '#60a5fa', speed: 4.6, defaultTool: 'medbag'
  },
  {
    id: 'unit_nakes_3', hotkey: '3', catalogId: 'nakes_hijab',
    name: 'Ns. Fatimah (Nakes 3)', role: 'nakes', specialty: 'JumpSTART Anak & Re-Triase',
    spawn: { x: 5.0, z: -4.2 }, color: '#818cf8', speed: 4.4, defaultTool: 'medbag'
  },
  {
    id: 'unit_sar_1', hotkey: '4', catalogId: 'sar_orange',
    name: 'Tim SAR Basarnas', role: 'sar', specialty: 'Ekstraksi Puing & Evakuasi Tandu',
    spawn: { x: -2.4, z: -4.2 }, color: '#f97316', speed: 4.7, defaultTool: 'radio'
  }
];

export const HOSPITALS_INIT = [
  { id: 'rsud_a', name: 'RSUD Tipe A (Trauma Center)', tier: 'MERAH / ANAK', cap: 4, used: 0, tripSec: 22, color: '#ef4444' },
  { id: 'rs_b',   name: 'RS Swasta Tipe B',            tier: 'KUNING / BEDAH', cap: 4, used: 0, tripSec: 17, color: '#eab308' },
  { id: 'rsl_c',  name: 'RS Lapangan / Puskesmas',     tier: 'HIJAU / RINGAN', cap: 6, used: 0, tripSec: 13, color: '#22c55e' }
];

export const LSI_ACTIONS = [
  { id: 'tourniquet',    label: '🩹 CAT Tourniquet',       sec: 3.5, pose: 'kneel',      desc: 'Hentikan perdarahan arteri masif paha/ekstremitas' },
  { id: 'chest_decomp',  label: '💉 Dekompresi Dada',      sec: 4.0, pose: 'action_cpr', desc: 'Needle thoracostomy ICS 2/5 untuk Tension Pneumothorax' },
  { id: 'o2_mask',       label: '💨 O2 / 5 Napas Buatan',  sec: 3.2, pose: 'kneel',      desc: 'Buka jalan napas, 5 napas buatan (JumpSTART) & Oksigen NRM' },
  { id: 'pelvic_binder', label: '🛡️ Pelvic Binder',        sec: 4.0, pose: 'kneel',      desc: 'Stabilisasi fraktur crush pelvis & kurangi perdarahan internal' },
  { id: 'iv_fluid',      label: '💧 Infus Kristaloid IV',  sec: 3.5, pose: 'squat',      desc: 'Resusitasi cairan syok hipovolemik' },
  { id: 'c_collar',      label: '🔒 Cervical Collar',      sec: 3.0, pose: 'kneel',      desc: 'Imobilisasi tulang leher (curiga trauma servikal)' },
  { id: 'leg_splint',    label: '🦿 Bidai Tungkai',        sec: 3.5, pose: 'squat',      desc: 'Imobilisasi fraktur tibia/femur' },
  { id: 'arm_sling',     label: '🎀 Arm Sling',            sec: 2.5, pose: 'kneel',      desc: 'Penyangga fraktur/dislokasi lengan atas' }
];

export const EARTHQUAKE_VICTIMS = [
  // ===================== WAVE 1 (8 VICTIMS, t = 0s) =====================
  {
    id: 'p1', wave: 1, catalogId: 'vic_green_budi',
    name: 'Tn. Budi Santoso', age: 34, isPediatric: false,
    spawn: { x: -5.2, z: -4.8 },
    pose: 'limp_walk', walkingWounded: true, trapped: false,
    injuries: ['arm_fracture'],
    expectedTag: 'green', requiredLsi: [], optionalLsi: ['arm_sling'],
    vitals: { rr: 18, hr: 92, spo2: 98, bpSys: 122, bpDia: 78, crt: 1.5, avpu: 'Alert', pulse: 'Kuat' },
    clues: 'Sadar penuh, bisa berjalan pincang, luka lecet & nyeri lengan kanan. Mampu merespons perintah SALT.',
    hint: 'START/SALT: Mampu berjalan & stabil → Tag HIJAU (Minor). Arm Sling opsional.'
  },
  {
    id: 'p2', wave: 1, catalogId: 'vic_green_rafa',
    name: 'An. Rafa (8 th)', age: 8, isPediatric: true,
    spawn: { x: -4.8, z: 3.6 },
    pose: 'limp_walk', walkingWounded: true, trapped: false,
    injuries: ['arm_fracture'],
    expectedTag: 'green', requiredLsi: [], optionalLsi: ['arm_sling'],
    vitals: { rr: 22, hr: 108, spo2: 99, bpSys: 102, bpDia: 66, crt: 1.5, avpu: 'Alert', pulse: 'Kuat' },
    clues: 'Anak usia 8 tahun (JumpSTART), menangis ketakutan tapi sadar penuh, bisa berjalan sendiri, lecet lengan.',
    hint: 'JumpSTART: Anak mampu berjalan & vital normal → Tag HIJAU (Minor).'
  },
  {
    id: 'p3', wave: 1, catalogId: 'vic_yellow_hendra',
    name: 'Tn. Hendra Wijaya', age: 41, isPediatric: false,
    spawn: { x: -6.4, z: -1.8 },
    pose: 'sit_headache', walkingWounded: false, trapped: false,
    injuries: ['head_bleed', 'leg_fracture'],
    expectedTag: 'yellow', requiredLsi: ['leg_splint'], optionalLsi: ['c_collar'],
    vitals: { rr: 22, hr: 104, spo2: 96, bpSys: 118, bpDia: 76, crt: 2.0, avpu: 'Alert', pulse: 'Kuat' },
    clues: 'Tidak bisa berjalan karena fraktur tungkai kanan (tampak angulasi), perban dahi berdarah. RR <30, CRT ≤2 dtk, patuh perintah.',
    hint: 'START: Tidak bisa jalan, RR 22, CRT 2s, Alert → Tag KUNING (Delayed). Pasang Bidai Kaki.'
  },
  {
    id: 'p4', wave: 1, catalogId: 'vic_yellow_maya',
    name: 'Nn. Maya Putri', age: 27, isPediatric: false,
    spawn: { x: -5.8, z: 1.4 },
    pose: 'sit_abdomen', walkingWounded: false, trapped: false,
    injuries: ['abdomen_trauma'],
    expectedTag: 'yellow', requiredLsi: [], optionalLsi: ['iv_fluid'],
    deterioratesAtAftershock: true,
    deterioratedTag: 'red',
    deterioratedRequiredLsi: ['iv_fluid', 'o2_mask'],
    vitals: { rr: 24, hr: 108, spo2: 96, bpSys: 110, bpDia: 72, crt: 2.0, avpu: 'Alert', pulse: 'Teraba' },
    deterioratedVitals: { rr: 33, hr: 138, spo2: 88, bpSys: 80, bpDia: 48, crt: 4.0, avpu: 'Voice', pulse: 'Lemah/Cepat' },
    clues: 'Memegangi perut kesakitan (guarding abdomen) akibat benturan balok. Awalnya stabil, namun berisiko perdarahan intra-abdomen!',
    deterioratedClues: '⚠️ DEKOMPENSASI SYOK HEMORAGIK! Pucat dingin, RR 33, TD 80/48, CRT 4 dtk — WAJIB RE-TRIASE ke MERAH + Infus IV & O2!',
    hint: 'Awal: KUNING (Delayed). Jika memburuk pasca gempa susulan → segera RE-TRIASE ke MERAH + Infus IV & O2!'
  },
  {
    id: 'p5', wave: 1, catalogId: 'vic_red_wahyu',
    name: 'Tn. Wahyu Pratama', age: 45, isPediatric: false,
    spawn: { x: -7.8, z: -4.2 },
    pose: 'supine_critical', walkingWounded: false, trapped: false,
    injuries: ['head_bleed', 'leg_arterial'],
    expectedTag: 'red', requiredLsi: ['tourniquet'], optionalLsi: ['iv_fluid', 'o2_mask'],
    vitals: { rr: 28, hr: 138, spo2: 90, bpSys: 78, bpDia: 46, crt: 4.0, avpu: 'Voice', pulse: 'Lemah/Cepat' },
    stabilizedVitals: { rr: 22, hr: 112, spo2: 95, bpSys: 102, bpDia: 66, crt: 2.2, avpu: 'Alert', pulse: 'Membaik' },
    survivalSec: 175,
    clues: 'PERDARAHAN ARTERI AKTIF menyemprot di paha kanan! Syok hemoragik (TD 78/46, CRT 4 dtk). Butuh CAT Tourniquet SEGERA!',
    hint: 'START + LSI: Perdarahan arteri aktif & syok → Pasang CAT TOURNIQUET dulu + Tag MERAH (Immediate)!'
  },
  {
    id: 'p6', wave: 1, catalogId: 'vic_red_lina',
    name: 'Ny. Lina Kusuma', age: 36, isPediatric: false,
    spawn: { x: -8.0, z: 0.2 },
    pose: 'supine_critical', walkingWounded: false, trapped: false,
    injuries: ['chest_trauma', 'head_bleed'],
    expectedTag: 'red', requiredLsi: ['chest_decomp', 'o2_mask'], optionalLsi: ['iv_fluid'],
    vitals: { rr: 38, hr: 134, spo2: 81, bpSys: 84, bpDia: 52, crt: 3.5, avpu: 'Pain', pulse: 'Lemah/Cepat' },
    stabilizedVitals: { rr: 23, hr: 106, spo2: 96, bpSys: 108, bpDia: 70, crt: 2.0, avpu: 'Voice', pulse: 'Teraba' },
    survivalSec: 185,
    clues: 'Sesak berat (RR 38/mnt), SpO2 81%, luka dada kiri, suara napas kiri menghilang, deviasi trakea → TENSION PNEUMOTHORAX!',
    hint: 'START + LSI: RR >30 & Tension Pneumothorax → Dekompresi Dada + Masker O2 + Tag MERAH!'
  },
  {
    id: 'p7', wave: 1, catalogId: 'vic_red_nisa',
    name: 'An. Nisa (6 th)', age: 6, isPediatric: true,
    spawn: { x: -7.2, z: 3.8 },
    pose: 'supine_critical', walkingWounded: false, trapped: false,
    injuries: ['head_bleed'],
    expectedTag: 'red', requiredLsi: ['o2_mask'], optionalLsi: ['c_collar'],
    vitals: { rr: 0, hr: 118, spo2: 76, bpSys: 86, bpDia: 54, crt: 3.0, avpu: 'Unresponsive', pulse: 'Teraba (118/mnt)' },
    stabilizedVitals: { rr: 24, hr: 112, spo2: 95, bpSys: 96, bpDia: 62, crt: 2.0, avpu: 'Pain', pulse: 'Kuat' },
    survivalSec: 170,
    clues: '⚠️ ANAK 6 TH (JumpSTART): APNEA (RR 0), namun NADI MASIH TERABA (118/mnt)! Jangan langsung beri Hitam — berikan 5 Napas Buatan / Airway O2!',
    hint: 'JumpSTART: Apnea + Nadi Teraba → Beri 5 Napas Buatan (tombol O2/5 Napas Buatan) → Napas kembali → Tag MERAH!'
  },
  {
    id: 'p8', wave: 1, catalogId: 'vic_red_bima',
    name: 'Tn. Bima Nugraha', age: 39, isPediatric: false,
    spawn: { x: -9.6, z: -2.0 },
    pose: 'supine_critical', walkingWounded: false, trapped: true,
    injuries: ['trapped_rubble', 'pelvis_trauma', 'burn_soot'],
    expectedTag: 'red', requiredLsi: ['pelvic_binder'], optionalLsi: ['iv_fluid', 'o2_mask'],
    vitals: { rr: 32, hr: 128, spo2: 89, bpSys: 84, bpDia: 50, crt: 3.5, avpu: 'Voice', pulse: 'Lemah/Cepat' },
    stabilizedVitals: { rr: 24, hr: 108, spo2: 95, bpSys: 104, bpDia: 68, crt: 2.2, avpu: 'Alert', pulse: 'Teraba' },
    survivalSec: 220,
    clues: '🪨 TERTIMPA BALOK BETON! Nyeri hebat panggul (Crush Pelvis), tungkai rotasi eksternal, RR 32. Kirim TIM SAR untuk angkat puing dulu!',
    hint: 'Langkah 1: Pilih Tim SAR [4] → klik Tn. Bima untuk angkat puing. Langkah 2: Nakes pasang Pelvic Binder + Tag MERAH!'
  },

  // ===================== WAVE 2 — AFTERSHOCK (4 VICTIMS) =====================
  {
    id: 'p9', wave: 2, catalogId: 'vic_green_kevin',
    name: 'Sdr. Kevin Mahendra', age: 24, isPediatric: false,
    spawn: { x: -4.9, z: -6.2 },
    pose: 'walk', walkingWounded: true, trapped: false,
    injuries: ['head_bleed'],
    expectedTag: 'green', requiredLsi: [], optionalLsi: [],
    vitals: { rr: 19, hr: 94, spo2: 98, bpSys: 120, bpDia: 78, crt: 1.5, avpu: 'Alert', pulse: 'Kuat' },
    clues: 'Muncul pasca gempa susulan, luka robek dangkal di dahi namun sadar penuh dan mampu berjalan normal.',
    hint: 'START/SALT: Berjalan mandiri & vital stabil → Tag HIJAU (Minor).'
  },
  {
    id: 'p10', wave: 2, catalogId: 'vic_yellow_roni',
    name: 'Sdr. Roni Saputra', age: 29, isPediatric: false,
    spawn: { x: -6.8, z: 6.0 },
    pose: 'crawl', walkingWounded: false, trapped: false,
    injuries: ['burn_soot', 'arm_fracture'],
    expectedTag: 'yellow', requiredLsi: ['arm_sling'], optionalLsi: ['iv_fluid'],
    vitals: { rr: 24, hr: 106, spo2: 95, bpSys: 114, bpDia: 74, crt: 2.0, avpu: 'Alert', pulse: 'Kuat' },
    clues: 'Merangkak keluar dari reruntuhan pasca aftershock, luka bakar jelaga & fraktur lengan kanan, tidak mampu berdiri stabil. Vital masih aman.',
    hint: 'START: Tidak mampu berjalan, RR <30, CRT 2s, Alert → Tag KUNING (Delayed) + Arm Sling.'
  },
  {
    id: 'p11', wave: 2, catalogId: 'vic_red_aisyah',
    name: 'Ny. Aisyah Rahma', age: 48, isPediatric: false,
    spawn: { x: -9.4, z: 4.8 },
    pose: 'supine_critical', walkingWounded: false, trapped: true,
    injuries: ['trapped_rubble', 'pelvis_trauma', 'abdomen_trauma'],
    expectedTag: 'red', requiredLsi: ['pelvic_binder', 'o2_mask'], optionalLsi: ['iv_fluid'],
    vitals: { rr: 34, hr: 134, spo2: 86, bpSys: 80, bpDia: 48, crt: 4.0, avpu: 'Pain', pulse: 'Lemah/Cepat' },
    stabilizedVitals: { rr: 24, hr: 108, spo2: 95, bpSys: 104, bpDia: 68, crt: 2.2, avpu: 'Voice', pulse: 'Teraba' },
    survivalSec: 210,
    clues: '🪨 TERTIMPA PUING GEMPA SUSULAN! Crush pelvis & trauma abdomen, sesak (RR 34), syok. Butuh ekstraksi TIM SAR + Pelvic Binder + O2!',
    hint: 'Kirim Tim SAR [4] angkat puing → Nakes pasang Pelvic Binder + O2 + Tag MERAH!'
  },
  {
    id: 'p12', wave: 2, catalogId: 'vic_black_karto',
    name: 'Tn. Karto (68 th)', age: 68, isPediatric: false,
    spawn: { x: -8.6, z: -6.2 },
    pose: 'deceased', walkingWounded: false, trapped: false,
    injuries: ['head_bleed'],
    expectedTag: 'black', requiredLsi: [], optionalLsi: [],
    vitals: { rr: 0, hr: 0, spo2: 0, bpSys: 0, bpDia: 0, crt: 9.9, avpu: 'Unresponsive', pulse: 'Tidak Teraba' },
    clues: 'Apnea (RR 0), nadi karotis TIDAK TERABA, pupil dilatasi tetap, tidak merespons pasca reposisi jalan napas.',
    hint: 'START Dewasa: Apnea & tanpa nadi pasca buka jalan napas → Tag HITAM (Expectant). Jangan habiskan ambulans!'
  }
];

// ============================================================================
// PROCEDURAL WEBAUDIO SFX ENGINE (ZERO EXTERNAL AUDIO FILES!)
// ============================================================================
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  tone(freq, dur = 0.10, type = 'sine', vol = 0.08, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  click()    { this.tone(680, 0.06, 'triangle', 0.06); }
  dispatch() { this.tone(520, 0.07, 'sine', 0.07); this.tone(780, 0.09, 'sine', 0.06, 0.06); }
  tag()      { this.tone(620, 0.07, 'triangle', 0.08); this.tone(930, 0.12, 'triangle', 0.08, 0.07); }
  lsi()      { this.tone(440, 0.08, 'sine', 0.08); this.tone(660, 0.08, 'sine', 0.08, 0.08); this.tone(880, 0.14, 'sine', 0.08, 0.16); }
  alert()    { this.tone(880, 0.12, 'sawtooth', 0.06); this.tone(660, 0.14, 'sawtooth', 0.06, 0.14); }
  siren()    { this.tone(740, 0.18, 'sine', 0.06); this.tone(980, 0.22, 'sine', 0.06, 0.18); }
  quake() {
    const ctx = this.ensure();
    if (!ctx) return;
    // Deep low-frequency earthquake rumble!
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(52, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(34, ctx.currentTime + 2.4);
    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 2.65);
  }
}
