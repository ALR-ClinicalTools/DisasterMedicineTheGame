/* ==========================================================================
   EMT Tactical RPG (2D GBA/NDS Fire Emblem Style) — Chapter 1: Distrik Gempa
   - 24 x 18 Hand-Crafted Tactical Grid Map (Apartment, School, Overpass, EMT)
   - 6 Distinct SRPG Units (MOV, Passives, Active Skills, Limited Kit Inventory)
   - 16 Curated Casualties (Soft-Fog '?' Discovery, JumpSTART Kids, Trapped
     Concrete Slabs, Dynamic Turn-5 Deterioration Re-Triage, Expectant Black)
   - Telegraphed Red Danger Warning Tiles (Turn 3->4 & Turn 6->7 Aftershocks)
   - 3 Regional Referral Hospitals & Retro GBA/NDS WebAudio SFX
   ========================================================================== */

export const MAP_W = 24;
export const MAP_H = 18;

// Legend:
// A = Cracked Asphalt Road (MOV 1)      P = Concrete Plaza (MOV 1)
// S = Schoolyard Courtyard (MOV 1)      R = Rubble Debris (MOV 2, SAR MOV 1!)
// W = Collapsed Apartment Wall (Block)  C = Collapsed School Wall (Block)
// B = Breachable Concrete Slab (SAR!)   V = Overturned Car (Block)
// F = Active Fire Hazard (SAR Exting.)  D = EMT Pos Triage / Supply Depot (Resupply!)
// E = Treatment Velbed Cot (Medevac)    G = Green Minor Staging Pad
// M = Ambulance Extraction Tile
const RAW_MAP = [
  'WWWWWWRR..P...A...PDDPAA'.replace(/\./g, 'P'), // y=0
  'WWRRRRWRP.P...A...PDDPAA'.replace(/\./g, 'P'), // y=1
  'WRRRRRBPP.R...A...PPPPAM'.replace(/\./g, 'P'), // y=2  (B at x=6 breachable shortcut!)
  'WRWWWRRPP.R...A...PGGPAM'.replace(/\./g, 'P'), // y=3  (G Green Staging)
  'WRWWRRRPP.A...A...PGGPAA'.replace(/\./g, 'P'), // y=4
  'WRRRBRPPP.A.V.A...PPPPAA'.replace(/\./g, 'P'), // y=5  (B at x=4 breachable!)
  'WWRRRPPPP.A.F.A...PPPPAA'.replace(/\./g, 'P'), // y=6  (F Fire on road!)
  'RRRRRPPAA.A...A...PEEPAA'.replace(/\./g, 'P'), // y=7  (E Velbed Bay)
  'AAAAAAAAA.AAAAA...PEEPAA'.replace(/\./g, 'P'), // y=8  (Central East-West Avenue!)
  'AAAAAAAAA.AAAAA...PPPPAA'.replace(/\./g, 'P'), // y=9
  'CCCSSSRPP.A.F.A...PPPPAA'.replace(/\./g, 'P'), // y=10 (SW School Sector starts)
  'CSSSSRPPP.A.V.A...PPPPAA'.replace(/\./g, 'P'), // y=11
  'CSCCSSRPP.R...A...PPPPAM'.replace(/\./g, 'P'), // y=12 (M South Ambulance)
  'CSSSSRBPP.R.F.A...PPPPAM'.replace(/\./g, 'P'), // y=13 (B at x=6 school shortcut!)
  'CSSSSRRPP.R...A...PPPPAA'.replace(/\./g, 'P'), // y=14
  'CCSSRRRPP.A...A...PPPPAA'.replace(/\./g, 'P'), // y=15
  'CCCRRRRPP.A...A...PPPPAA'.replace(/\./g, 'P'), // y=16
  'CCCCRRRPP.A...A...PPPPAA'.replace(/\./g, 'P')  // y=17
];

const CHAR_TO_TERRAIN = {
  A: 'road', P: 'pavement', S: 'schoolyard', R: 'rubble',
  W: 'wall', C: 'school_wall', B: 'breach', V: 'car',
  F: 'fire', D: 'depot', E: 'velbed', G: 'staging_green', M: 'ambulance'
};

export const TERRAIN_INFO = {
  road:          { name: 'Jalan Aspal Retak',  cost: 1, sarCost: 1, passable: true,  note: 'Jalur cepat standar (MOV 1).' },
  pavement:      { name: 'Trotoar / Plaza',    cost: 1, sarCost: 1, passable: true,  note: 'Area terbuka aman (MOV 1).' },
  schoolyard:    { name: 'Halaman Sekolah',    cost: 1, sarCost: 1, passable: true,  note: 'Sektor JumpSTART Pediatrik (MOV 1).' },
  rubble:        { name: 'Puing Reruntuhan',   cost: 2, sarCost: 1, passable: true,  note: 'Nakes MOV 2 · Tim SAR (Rubble-Walker) MOV 1!' },
  wall:          { name: 'Runtuhan Apartemen', cost: 99, sarCost: 99, passable: false, note: 'Struktur beton runtuh (tidak bisa dilalui).' },
  school_wall:   { name: 'Dinding Sekolah',    cost: 99, sarCost: 99, passable: false, note: 'Runtuhan ruang kelas (penghalang).' },
  breach:        { name: 'Blokade Retak (SAR)',cost: 99, sarCost: 99, passable: false, note: '🔨 Tim SAR bisa BONGKAR jalur pintas!' },
  car:           { name: 'Mobil Terbalik',     cost: 99, sarCost: 99, passable: false, note: 'Kendaraan terguling menutup jalan.' },
  fire:          { name: 'Zona Api & Asap',    cost: 99, sarCost: 99, passable: false, note: '🔥 Berbahaya & menjalar! Tim SAR bisa PADAMKAN.' },
  depot:         { name: 'Pos Triage & Logistik', cost: 1, sarCost: 1, passable: true, note: '📦 Berdiri/bersebelahan: RESUPPLY penuh semua kit!' },
  velbed:        { name: 'Bay Velbed Rawat',   cost: 1, sarCost: 1, passable: true,  note: '🛏️ Turunkan tandu pasien & Rujuk Medevac RS!' },
  staging_green: { name: 'Zona Hijau (Minor)', cost: 1, sarCost: 1, passable: true,  note: '🟢 Titik kumpul Walking Wounded (SALT).' },
  ambulance:     { name: 'Ambulans Medevac',   cost: 1, sarCost: 1, passable: true,  note: '🚑 Evakuasi pasien ter-tag ke 3 RS Rujukan!' }
};

export function createInitialMapGrid() {
  const grid = [];
  for (let y = 0; y < MAP_H; y++) {
    const row = [];
    for (let x = 0; x < MAP_W; x++) {
      const ch = RAW_MAP[y][x] || 'P';
      row.push({
        x, y,
        type: CHAR_TO_TERRAIN[ch] || 'pavement',
        variant: (x * 7 + y * 13) % 4
      });
    }
    grid.push(row);
  }
  return grid;
}

// Telegraphed Fire Emblem Red Danger Warning Tiles!
// warnTurn: tiles pulse RED with warning; strikeTurn: debris hits (pushes/stuns units, turns to rubble!)
export const DANGER_EVENTS = [
  {
    id: 'aftershock_apt', warnTurn: 3, strikeTurn: 4,
    label: 'Runtuhan Susulan Apartemen (Barat Laut)',
    tiles: [[4, 2], [5, 2], [5, 3], [6, 3], [4, 4]]
  },
  {
    id: 'aftershock_overpass', warnTurn: 6, strikeTurn: 7,
    label: 'Gempa Susulan Jalan Layang (Tengah)',
    tiles: [[11, 7], [12, 7], [12, 8], [13, 8], [12, 9]]
  }
];

// ============================================================================
// 2. MEDICAL KIT TYPES & CLINICAL LSI DEFINITIONS
// ============================================================================
export const KIT_META = {
  tq:     { name: 'CAT Tourniquet',  short: 'TQ',    icon: '🩹', color: '#ef4444' },
  chest:  { name: 'Chest Needle',    short: 'Decomp',icon: '💉', color: '#38bdf8' },
  o2:     { name: 'O2 / 5 Napas',    short: 'O2',    icon: '💨', color: '#67e8f9' },
  binder: { name: 'Pelvic Binder',   short: 'Binder',icon: '🛡️', color: '#60a5fa' },
  iv:     { name: 'Infus Kristaloid',short: 'IV',    icon: '💧', color: '#818cf8' },
  splint: { name: 'Bidai / C-Collar',short: 'Bidai', icon: '🦿', color: '#facc15' }
};

export const LSI_DEFS = [
  { id: 'tourniquet',    kit: 'tq',     label: '🩹 CAT Tourniquet',      desc: 'Hentikan perdarahan arteri masif (+5 Turn & Stabil)' },
  { id: 'chest_decomp',  kit: 'chest',  label: '💉 Dekompresi Dada',     desc: 'Atasi Tension Pneumothorax (RR turun drastis)' },
  { id: 'o2_mask',       kit: 'o2',     label: '💨 O2 / 5 Napas Buatan', desc: 'Buka jalan napas, JumpSTART 5 napas buatan & O2' },
  { id: 'pelvic_binder', kit: 'binder', label: '🛡️ Pelvic Binder',       desc: 'Stabilisasi fraktur crush pelvis' },
  { id: 'iv_fluid',      kit: 'iv',     label: '💧 Infus Kristaloid IV', desc: 'Resusitasi syok hipovolemik (TD naik)' },
  { id: 'leg_splint',    kit: 'splint', label: '🦿 Bidai / C-Collar',    desc: 'Imobilisasi fraktur tungkai/lengan atau servikal' }
];

// ============================================================================
// 3. 9 PLAYABLE SRPG UNITS (CLASSES, STATS, PASSIVES & LIMITED KITS)
// ============================================================================
export const INITIAL_UNITS = [
  {
    id: 'u_adi', name: 'dr. Adi', cls: 'Field Commander', role: 'nakes', visual: 'nakes_male',
    x: 18, y: 2, mov: 5,
    passive: 'Aura Komando (+1 MOV sekutu yang mulai bersebelahan)',
    special: 'salt', specialLabel: '📢 SALT Megaphone (6 Tile)',
    portrait: { skin: '#f2c19b', hair: '#211c29', shirt: '#2563eb', expression: 'focused', steth: true },
    maxKits: { tq: 1, chest: 2, o2: 3, binder: 1, iv: 1, splint: 1 }
  },
  {
    id: 'u_rina', name: 'Ns. Rina', cls: 'Trauma Specialist', role: 'nakes', visual: 'nakes_female',
    x: 18, y: 5, mov: 6,
    passive: 'Quick Trauma (Gerak tercepat MOV 6 di jalan raya)',
    special: null,
    portrait: { skin: '#f5c9a6', hair: '#5c3322', shirt: '#2563eb', expression: 'calm' },
    maxKits: { tq: 3, chest: 1, o2: 2, binder: 2, iv: 2, splint: 1 }
  },
  {
    id: 'u_fatimah', name: 'Ns. Fatimah', cls: 'Pediatric & Stabilizer', role: 'nakes', visual: 'nakes_hijab',
    x: 18, y: 9, mov: 5,
    passive: 'Aura Stabilisasi (Korban bersebelahan tdk turun HP di Disaster Phase)',
    special: null,
    portrait: { skin: '#edb993', hair: '#f8fafc', shirt: '#2563eb', expression: 'calm', hijab: true, steth: true },
    maxKits: { tq: 1, chest: 1, o2: 4, binder: 1, iv: 2, splint: 2 }
  },
  {
    id: 'u_bagas', name: 'dr. Bagas', cls: 'Emergency Surgeon', role: 'nakes', visual: 'surgeon_teal',
    x: 18, y: 7, mov: 5,
    passive: 'Bedah Lapangan (+2 Turn ekstra stabilisasi & stok Chest/IV besar)',
    special: null,
    portrait: { skin: '#eac09a', hair: '#1d2432', shirt: '#0d9488', expression: 'focused', glasses: true, steth: true },
    maxKits: { tq: 2, chest: 3, o2: 2, binder: 2, iv: 3, splint: 1 }
  },
  {
    id: 'u_citra', name: 'Ns. Citra', cls: 'Triage Scout', role: 'nakes', visual: 'scout_medic',
    x: 17, y: 6, mov: 6,
    passive: 'Pengintai Cepat (MOV 6 & otomatis buka Soft-Fog ? radius 6 tile!)',
    special: null,
    portrait: { skin: '#f3c7a2', hair: '#883426', shirt: '#0284c7', expression: 'focused' },
    maxKits: { tq: 2, chest: 1, o2: 3, binder: 1, iv: 1, splint: 3 }
  },
  {
    id: 'u_sar1', name: 'SAR Bravo-1', cls: 'Heavy Rescue', role: 'sar', visual: 'sar_orange',
    x: 16, y: 4, mov: 5,
    passive: 'Rubble-Walker (Puing 1 MOV) · Carry Tandu · Breach',
    special: 'scan', specialLabel: '📡 Thermal Scan (6 Tile)',
    portrait: { skin: '#e5b189', hair: '#f97316', shirt: '#ea580c', expression: 'focused', helmet: true, helmetColor: '#f97316' },
    maxKits: { tq: 1, chest: 0, o2: 1, binder: 0, iv: 0, splint: 1 }
  },
  {
    id: 'u_sar2', name: 'SAR Bravo-2', cls: 'Heavy Rescue', role: 'sar', visual: 'sar_orange',
    x: 16, y: 11, mov: 5,
    passive: 'Rubble-Walker (Puing 1 MOV) · Carry Tandu · Ekstraksi',
    special: 'scan', specialLabel: '📡 Thermal Scan (6 Tile)',
    portrait: { skin: '#d9a47c', hair: '#f97316', shirt: '#ea580c', expression: 'focused', helmet: true, helmetColor: '#f97316' },
    maxKits: { tq: 1, chest: 0, o2: 1, binder: 0, iv: 0, splint: 1 }
  },
  {
    id: 'u_sar3', name: 'SAR Bravo-3', cls: 'Fire & Hazmat SAR', role: 'sar', visual: 'sar_hazmat',
    x: 16, y: 8, mov: 5,
    passive: 'Rubble-Walker (Puing 1 MOV) · Pemadam Api · Breach & Tandu',
    special: 'scan', specialLabel: '📡 Thermal Scan (6 Tile)',
    portrait: { skin: '#dcb08d', hair: '#eab308', shirt: '#dc2626', expression: 'focused', helmet: true, helmetColor: '#facc15' },
    maxKits: { tq: 1, chest: 0, o2: 2, binder: 0, iv: 0, splint: 1 }
  },
  {
    id: 'u_dika', name: 'Sdr. Dika', cls: 'Logistik & Medevac', role: 'logistics', visual: 'logistics',
    x: 19, y: 7, mov: 6,
    passive: 'Supply Runner (Stok kit jumbo untuk Trade ke garis depan + Medevac)',
    special: null,
    portrait: { skin: '#ecc09a', hair: '#2b221e', shirt: '#0284c7', expression: 'calm', cap: true },
    maxKits: { tq: 4, chest: 4, o2: 5, binder: 4, iv: 4, splint: 4 }
  }
];

// ============================================================================
// 4. 16 CURATED CHAPTER-1 CASUALTIES (SOFT-FOG '?' + 3 DISASTER SECTORS)
// ============================================================================
export const INITIAL_VICTIMS = [
  // ---- SEKTOR 1: APARTEMEN RUNTUH (BARAT LAUT) — 5 KORBAN ----
  {
    id: 'v1', name: 'Tn. Budi', age: 34, sector: 'Apartemen', x: 8, y: 4, discovered: true,
    pose: 'walk', walkingWounded: true, trapped: false, isPediatric: false,
    skin: '#f0be96', shirt: '#3f7d20', pants: '#283548', hair: '#231c18', expression: 'worried',
    injuries: ['arm_fracture'], expectedTag: 'green', requiredLsi: [],
    vitals: { rr: 18, hr: 90, spo2: 98, bpSys: 120, bpDia: 78, crt: 1.5, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Berjalan pincang di pinggir apartemen, sadar penuh, lecet lengan kanan.',
    hint: 'START/SALT: Mampu berjalan → panggil dengan SALT Megaphone dr. Adi & Tag HIJAU.'
  },
  {
    id: 'v2', name: 'Tn. Wahyu', age: 45, sector: 'Apartemen', x: 7, y: 2, discovered: true,
    pose: 'supine', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#e9b794', shirt: '#3f6212', pants: '#1e3a5f', hair: '#1f1d24', expression: 'gasping', headBandage: true,
    injuries: ['head_bleed', 'leg_arterial'], expectedTag: 'red', requiredLsi: ['tourniquet'],
    vitals: { rr: 28, hr: 138, spo2: 90, bpSys: 78, bpDia: 46, crt: 4.0, avpu: 'Voice' },
    stabilizedVitals: { rr: 22, hr: 110, spo2: 96, bpSys: 104, bpDia: 68, crt: 2.0, avpu: 'Alert' },
    survivalTurns: 5,
    clues: '🩸 PERDARAHAN ARTERI AKTIF paha kanan! Syok berat (TD 78/46). Butuh CAT Tourniquet SEGERA!',
    hint: 'LSI prioritas: Pasang CAT TOURNIQUET + Tag MERAH, lalu SAR tandu ke Velbed/Ambulans!'
  },
  {
    id: 'v3', name: 'Tn. Bima', age: 39, sector: 'Apartemen', x: 3, y: 2, discovered: false, // Soft Fog '?'
    pose: 'supine', walkingWounded: false, trapped: true, isPediatric: false,
    skin: '#9c6644', shirt: '#047857', pants: '#78716c', hair: '#18181b', expression: 'pain',
    injuries: ['trapped_rubble', 'pelvis_trauma'], expectedTag: 'red', requiredLsi: ['pelvic_binder'],
    vitals: { rr: 32, hr: 128, spo2: 89, bpSys: 84, bpDia: 50, crt: 3.5, avpu: 'Voice' },
    stabilizedVitals: { rr: 24, hr: 106, spo2: 95, bpSys: 104, bpDia: 68, crt: 2.2, avpu: 'Alert' },
    survivalTurns: 8,
    clues: '🪨 TERTIMPA BALOK BETON di dalam apartemen! Crush pelvis & syok. Tim SAR wajib ekstraksi dulu!',
    hint: 'Bongkar blokade [6,2] atau putari puing → SAR Angkat Puing → Nakes Pelvic Binder + Tag MERAH!'
  },
  {
    id: 'v4', name: 'Tn. Hendra', age: 41, sector: 'Apartemen', x: 5, y: 6, discovered: false,
    pose: 'seated', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#eab68d', shirt: '#475569', pants: '#334155', hair: '#231c18', expression: 'pain', headBandage: true,
    injuries: ['head_bleed', 'leg_fracture'], expectedTag: 'yellow', requiredLsi: ['leg_splint'],
    vitals: { rr: 22, hr: 102, spo2: 96, bpSys: 118, bpDia: 76, crt: 2.0, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Duduk meringis, fraktur tungkai kanan terbuka, tidak bisa jalan. Vital stabil (RR 22, CRT 2s).',
    hint: 'START: Stabil & Alert tapi tidak bisa berjalan → Bidai Tungkai + Tag KUNING.'
  },
  {
    id: 'v5', name: 'Tn. Karto', age: 68, sector: 'Apartemen', x: 2, y: 1, discovered: false,
    pose: 'deceased', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#9ca3af', shirt: '#4b5563', pants: '#1f2937', hair: '#9ca3af', expression: 'deceased',
    injuries: ['head_bleed'], expectedTag: 'black', requiredLsi: [],
    vitals: { rr: 0, hr: 0, spo2: 0, bpSys: 0, bpDia: 0, crt: 9.9, avpu: 'Unresponsive' },
    survivalTurns: null,
    clues: 'Apnea (RR 0), tanpa nadi karotis, pupil dilatasi tetap setelah buka jalan napas.',
    hint: 'START Dewasa: Apnea & pulseless → Tag HITAM (Expectant). Jangan habiskan ambulans!'
  },

  // ---- SEKTOR 2: SAYAP SEKOLAH DASAR (BARAT DAYA — JUMPSTART!) — 5 KORBAN ----
  {
    id: 'v6', name: 'An. Rafa (8 th)', age: 8, sector: 'Sekolah', x: 8, y: 11, discovered: true,
    pose: 'walk', walkingWounded: true, trapped: false, isPediatric: true,
    skin: '#f4c8a4', shirt: '#d97706', pants: '#1d4ed8', hair: '#3b2418', expression: 'worried',
    injuries: ['arm_fracture'], expectedTag: 'green', requiredLsi: [],
    vitals: { rr: 22, hr: 108, spo2: 99, bpSys: 102, bpDia: 66, crt: 1.5, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Anak SD (JumpSTART), menangis ketakutan tapi mampu berjalan sendiri & vital normal.',
    hint: 'JumpSTART: Anak mampu berjalan → Tag HIJAU (Minor).'
  },
  {
    id: 'v7', name: 'An. Nisa (6 th)', age: 6, sector: 'Sekolah', x: 4, y: 11, discovered: false,
    pose: 'supine', walkingWounded: false, trapped: false, isPediatric: true,
    skin: '#f2c7a4', shirt: '#facc15', pants: '#2563eb', hair: '#382218', expression: 'gasping', headBandage: true,
    injuries: ['head_bleed'], expectedTag: 'red', requiredLsi: ['o2_mask'],
    vitals: { rr: 0, hr: 118, spo2: 76, bpSys: 86, bpDia: 54, crt: 3.0, avpu: 'Unresponsive' },
    stabilizedVitals: { rr: 24, hr: 110, spo2: 96, bpSys: 96, bpDia: 62, crt: 2.0, avpu: 'Pain' },
    survivalTurns: 6,
    clues: '👶 JUMPSTART KRITIS! Anak 6 th APNEA (RR 0), tapi NADI TERABA (118 bpm)! Wajib 5 Napas Buatan (O2)!',
    hint: 'JumpSTART: Jangan Tag Hitam! Beri O2 / 5 Napas Buatan → napas spontan kembali → Tag MERAH!'
  },
  {
    id: 'v8', name: 'An. Tari (7 th)', age: 7, sector: 'Sekolah', x: 2, y: 14, discovered: false,
    pose: 'supine', walkingWounded: false, trapped: false, isPediatric: true,
    skin: '#eebc94', shirt: '#ec4899', pants: '#334155', hair: '#231b18', expression: 'gasping',
    injuries: ['chest_trauma'], expectedTag: 'red', requiredLsi: ['o2_mask'],
    vitals: { rr: 48, hr: 142, spo2: 83, bpSys: 82, bpDia: 50, crt: 3.5, avpu: 'Pain' },
    stabilizedVitals: { rr: 26, hr: 116, spo2: 96, bpSys: 96, bpDia: 62, crt: 2.0, avpu: 'Voice' },
    survivalTurns: 7,
    clues: '👶 JUMPSTART: Takipnea berat pediatrik (RR 48 > 45/mnt!), SpO2 83%, trauma dada tumpul.',
    hint: 'JumpSTART: RR > 45/mnt pada anak → O2 Masker + Tag MERAH (Immediate)!'
  },
  {
    id: 'v9', name: 'Ibu Sari (Guru)', age: 38, sector: 'Sekolah', x: 5, y: 15, discovered: false,
    pose: 'seated', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#ebb790', shirt: '#7e3a62', pants: '#27272a', hair: '#eab308', expression: 'worried', hijab: true,
    injuries: ['arm_fracture'], expectedTag: 'yellow', requiredLsi: ['leg_splint'],
    vitals: { rr: 21, hr: 98, spo2: 97, bpSys: 116, bpDia: 74, crt: 1.8, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Guru SD terduduk di halaman melindungi murid, nyeri panggul/kaki ringan & fraktur lengan. Vital stabil.',
    hint: 'START: Tidak mampu berjalan sendiri, vital normal → Bidai + Tag KUNING.'
  },
  {
    id: 'v10', name: 'Sdr. Kevin', age: 24, sector: 'Sekolah', x: 7, y: 16, discovered: false,
    pose: 'walk', walkingWounded: true, trapped: false, isPediatric: false,
    skin: '#f3c6a2', shirt: '#7c3aed', pants: '#1e293b', hair: '#18181b', expression: 'worried', glasses: true,
    injuries: ['head_bleed'], expectedTag: 'green', requiredLsi: [],
    vitals: { rr: 19, hr: 94, spo2: 98, bpSys: 120, bpDia: 78, crt: 1.5, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Luka gores dangkal dahi, memakai kacamata, sadar penuh dan mampu berjalan normal.',
    hint: 'START/SALT: Walking Wounded stabil → Tag HIJAU.'
  },

  // ---- SEKTOR 3: JALAN LAYANG & TENGAH KOTA — 6 KORBAN ----
  {
    id: 'v11', name: 'Ny. Lina', age: 36, sector: 'Jalan Layang', x: 11, y: 5, discovered: true,
    pose: 'supine', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#efd0b6', shirt: '#6d28d9', pants: '#334155', hair: '#3b2418', expression: 'gasping', headBandage: true,
    injuries: ['chest_trauma', 'head_bleed'], expectedTag: 'red', requiredLsi: ['chest_decomp', 'o2_mask'],
    vitals: { rr: 38, hr: 134, spo2: 81, bpSys: 84, bpDia: 52, crt: 3.5, avpu: 'Pain' },
    stabilizedVitals: { rr: 23, hr: 104, spo2: 96, bpSys: 108, bpDia: 70, crt: 2.0, avpu: 'Voice' },
    survivalTurns: 6,
    clues: '🫁 TENSION PNEUMOTHORAX! Sesak berat (RR 38), SpO2 81%, suara napas kiri menghilang. Dekat api!',
    hint: 'Dekompresi Dada (Chest Needle) + O2 Masker → RR turun normal → Tag MERAH!'
  },
  {
    id: 'v12', name: 'Nn. Maya', age: 27, sector: 'Jalan Layang', x: 12, y: 9, discovered: true,
    pose: 'seated', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#f1c29e', shirt: '#16a34a', pants: '#4c1d95', hair: '#451a03', expression: 'pain',
    injuries: ['abdomen_trauma'], expectedTag: 'yellow', requiredLsi: [],
    deterioratesAtTurn: 5, deterioratedTag: 'red', deterioratedRequiredLsi: ['iv_fluid', 'o2_mask'],
    vitals: { rr: 24, hr: 108, spo2: 96, bpSys: 110, bpDia: 72, crt: 2.0, avpu: 'Alert' },
    deterioratedVitals: { rr: 34, hr: 138, spo2: 87, bpSys: 78, bpDia: 48, crt: 4.0, avpu: 'Voice' },
    stabilizedVitals: { rr: 24, hr: 108, spo2: 95, bpSys: 104, bpDia: 68, crt: 2.2, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Memegangi perut (guarding abdomen) akibat benturan. Awalnya stabil, namun rawan dekompensasi syok!',
    deterioratedClues: '⚠️ SYOK HEMORAGIK INTRA-ABDOMEN! RR 34, TD 78/48, kolaps supine — WAJIB RE-TRIASE ke MERAH + Infus IV & O2!',
    hint: 'Awal: KUNING. Pada Turn 5 memburuk → segera RE-TRIASE ke MERAH + Infus IV & O2!'
  },
  {
    id: 'v13', name: 'Ny. Aisyah', age: 48, sector: 'Jalan Layang', x: 10, y: 12, discovered: false,
    pose: 'supine', walkingWounded: false, trapped: true, isPediatric: false,
    skin: '#e8b691', shirt: '#1e293b', pants: '#0f172a', hair: '#eab308', expression: 'gasping', hijab: true,
    injuries: ['trapped_rubble', 'pelvis_trauma', 'abdomen_trauma'], expectedTag: 'red', requiredLsi: ['pelvic_binder', 'iv_fluid'],
    vitals: { rr: 34, hr: 134, spo2: 86, bpSys: 80, bpDia: 48, crt: 4.0, avpu: 'Pain' },
    stabilizedVitals: { rr: 24, hr: 106, spo2: 95, bpSys: 104, bpDia: 68, crt: 2.2, avpu: 'Voice' },
    survivalTurns: 8,
    clues: '🪨 TERTIMPA PUING JALAN LAYANG! Crush pelvis & trauma abdomen, syok. Butuh SAR Ekstraksi + Pelvic Binder + IV!',
    hint: 'Tim SAR ekstraksi puing → Nakes pasang Pelvic Binder & Infus IV + Tag MERAH!'
  },
  {
    id: 'v14', name: 'Sdr. Roni', age: 29, sector: 'Jalan Layang', x: 11, y: 14, discovered: false,
    pose: 'crawl', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#c68b59', shirt: '#b91c1c', pants: '#27272a', hair: '#b91c1c', expression: 'pain',
    injuries: ['arm_fracture', 'burn_soot'], expectedTag: 'yellow', requiredLsi: ['leg_splint'],
    vitals: { rr: 24, hr: 106, spo2: 95, bpSys: 114, bpDia: 74, crt: 2.0, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Merangkak menjauhi kobaran api, jelaga & fraktur lengan kanan, sadar penuh dan vital stabil.',
    hint: 'START: Tidak mampu berdiri, vital aman → Bidai/Sling + Tag KUNING.'
  },
  {
    id: 'v15', name: 'Tn. Dodi (Lansia)', age: 66, sector: 'Jalan Layang', x: 13, y: 3, discovered: true,
    pose: 'walk', walkingWounded: true, trapped: false, isPediatric: false,
    skin: '#e5b28b', shirt: '#2563eb', pants: '#475569', hair: '#cbd5e1', expression: 'worried',
    injuries: ['arm_fracture'], expectedTag: 'green', requiredLsi: [],
    vitals: { rr: 20, hr: 92, spo2: 97, bpSys: 128, bpDia: 80, crt: 1.8, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Lansia sadar penuh, memar bahu ringan, mampu berjalan pelan menuju Pos Triage.',
    hint: 'START/SALT: Mampu berjalan & vital stabil → Tag HIJAU.'
  },
  {
    id: 'v16', name: 'Tn. Salim', age: 58, sector: 'Jalan Layang', x: 10, y: 16, discovered: false,
    pose: 'deceased', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#9ca3af', shirt: '#374151', pants: '#111827', hair: '#64748b', expression: 'deceased',
    injuries: ['head_bleed'], expectedTag: 'black', requiredLsi: [],
    vitals: { rr: 0, hr: 0, spo2: 0, bpSys: 0, bpDia: 0, crt: 9.9, avpu: 'Unresponsive' },
    survivalTurns: null,
    clues: 'Trauma kepala berat, apnea (RR 0) & nadi tidak teraba pasca buka jalan napas.',
    hint: 'START Dewasa: Expectant → Tag HITAM. Prioritaskan sumber daya ke korban Merah.'
  },

  // ---- KORBAN TAMBAHAN CHAPTER 1 EXPANDED (+8 KORBAN -> TOTAL 24 KORBAN!) ----
  {
    id: 'v17', name: 'Ny. Ratna', age: 52, sector: 'Apartemen', x: 5, y: 2, discovered: false,
    pose: 'supine', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#e9b995', shirt: '#0f766e', pants: '#1e293b', hair: '#3f2e26', expression: 'gasping', hijab: true,
    injuries: ['chest_trauma'], expectedTag: 'red', requiredLsi: ['chest_decomp', 'o2_mask'],
    vitals: { rr: 36, hr: 132, spo2: 82, bpSys: 86, bpDia: 54, crt: 3.5, avpu: 'Voice' },
    stabilizedVitals: { rr: 22, hr: 104, spo2: 96, bpSys: 110, bpDia: 70, crt: 2.0, avpu: 'Alert' },
    survivalTurns: 7,
    clues: '🫁 TENSION PNEUMOTHORAX di zona rawan runtuhan Apartemen! Sesak hebat (RR 36), SpO2 82%.',
    hint: 'Waspada Warning Tile merah Turn 3! Segera Dekompresi Dada + O2 Masker → Tag MERAH & tandu keluar!'
  },
  {
    id: 'v18', name: 'Tn. Agus', age: 44, sector: 'Apartemen', x: 1, y: 5, discovered: false,
    pose: 'supine', walkingWounded: false, trapped: true, isPediatric: false,
    skin: '#c98e63', shirt: '#1d4ed8', pants: '#334155', hair: '#18181b', expression: 'pain',
    injuries: ['trapped_rubble', 'leg_arterial'], expectedTag: 'red', requiredLsi: ['tourniquet'],
    vitals: { rr: 30, hr: 136, spo2: 88, bpSys: 80, bpDia: 48, crt: 4.0, avpu: 'Voice' },
    stabilizedVitals: { rr: 22, hr: 108, spo2: 96, bpSys: 106, bpDia: 68, crt: 2.0, avpu: 'Alert' },
    survivalTurns: 9,
    clues: '🪨🩸 TERTIMPA PUING DI SUDUT APARTEMEN! Perdarahan arteri tungkai kiri. Bongkar jalur [4,5] untuk akses cepat!',
    hint: 'SAR Bongkar Blokade [4,5] → Angkat Puing → Nakes pasang CAT Tourniquet + Tag MERAH!'
  },
  {
    id: 'v19', name: 'Nn. Sinta', age: 22, sector: 'Apartemen', x: 8, y: 7, discovered: true,
    pose: 'walk', walkingWounded: true, trapped: false, isPediatric: false,
    skin: '#f4c7a4', shirt: '#db2777', pants: '#1e293b', hair: '#3b2418', expression: 'worried',
    injuries: ['arm_fracture'], expectedTag: 'green', requiredLsi: [],
    vitals: { rr: 19, hr: 92, spo2: 99, bpSys: 116, bpDia: 74, crt: 1.5, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Berjalan keluar ke jalan utama memegangi pergelangan tangan terkilir, sadar penuh & vital stabil.',
    hint: 'START/SALT: Mampu berjalan → panggil dengan SALT Megaphone dr. Adi & Tag HIJAU.'
  },
  {
    id: 'v20', name: 'An. Bintang (9 th)', age: 9, sector: 'Sekolah', x: 3, y: 13, discovered: false,
    pose: 'seated', walkingWounded: false, trapped: false, isPediatric: true,
    skin: '#e8b58d', shirt: '#0284c7', pants: '#1e3a8a', hair: '#1e1b24', expression: 'pain',
    injuries: ['leg_fracture'], expectedTag: 'yellow', requiredLsi: ['leg_splint'],
    vitals: { rr: 24, hr: 110, spo2: 98, bpSys: 104, bpDia: 66, crt: 1.8, avpu: 'Alert' },
    survivalTurns: null,
    clues: '👶 JUMPSTART: Anak SD terduduk kesakitan dengan fraktur tibia tertutup, tidak bisa jalan tapi vital stabil (RR 24).',
    hint: 'JumpSTART: Vital stabil & Alert tapi tidak mampu berjalan → Bidai Tungkai + Tag KUNING.'
  },
  {
    id: 'v21', name: 'An. Lala (5 th)', age: 5, sector: 'Sekolah', x: 6, y: 11, discovered: true,
    pose: 'walk', walkingWounded: true, trapped: false, isPediatric: true,
    skin: '#f5caa7', shirt: '#f43f5e', pants: '#1e40af', hair: '#271c19', expression: 'worried',
    injuries: [], expectedTag: 'green', requiredLsi: [],
    vitals: { rr: 24, hr: 112, spo2: 99, bpSys: 98, bpDia: 62, crt: 1.5, avpu: 'Alert' },
    survivalTurns: null,
    clues: '👶 JUMPSTART: Balita menangis mencari ibu, lecet lutut ringan, mampu berjalan sendiri & vital normal.',
    hint: 'JumpSTART: Mampu berjalan & vital normal → Tag HIJAU (Minor).'
  },
  {
    id: 'v22', name: 'Pak Darma (Penjaga)', age: 55, sector: 'Sekolah', x: 4, y: 17, discovered: false,
    pose: 'supine', walkingWounded: false, trapped: true, isPediatric: false,
    skin: '#be855b', shirt: '#475569', pants: '#1e293b', hair: '#64748b', expression: 'pain',
    injuries: ['trapped_rubble', 'pelvis_trauma'], expectedTag: 'red', requiredLsi: ['pelvic_binder'],
    vitals: { rr: 33, hr: 128, spo2: 88, bpSys: 82, bpDia: 50, crt: 3.8, avpu: 'Voice' },
    stabilizedVitals: { rr: 23, hr: 102, spo2: 96, bpSys: 108, bpDia: 70, crt: 2.0, avpu: 'Alert' },
    survivalTurns: 9,
    clues: '🪨 TERTIMPA BALOK KELAS di selatan sekolah! Crush pelvis berat & hipotensi (TD 82/50).',
    hint: 'SAR Bravo-2/3 ekstraksi puing → Nakes pasang Pelvic Binder + Tag MERAH!'
  },
  {
    id: 'v23', name: 'Tn. Fadli', age: 33, sector: 'Jalan Layang', x: 13, y: 11, discovered: true,
    pose: 'seated', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#e7b68e', shirt: '#b45309', pants: '#1e293b', hair: '#1c1917', expression: 'worried',
    injuries: ['chest_trauma'], expectedTag: 'yellow', requiredLsi: [],
    deterioratesAtTurn: 6, deterioratedTag: 'red', deterioratedRequiredLsi: ['chest_decomp', 'o2_mask'],
    vitals: { rr: 24, hr: 104, spo2: 95, bpSys: 116, bpDia: 74, crt: 2.0, avpu: 'Alert' },
    deterioratedVitals: { rr: 37, hr: 136, spo2: 80, bpSys: 82, bpDia: 50, crt: 3.8, avpu: 'Pain' },
    stabilizedVitals: { rr: 22, hr: 104, spo2: 96, bpSys: 108, bpDia: 70, crt: 2.0, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Memar dada tumpul akibat setir mobil. Awalnya cukup stabil, namun berisiko berkembang jadi Tension Pneumothorax!',
    deterioratedClues: '⚠️ TENSION PNEUMOTHORAX PROGRESIF! RR melonjak 37, SpO2 anjlok 80% — WAJIB RE-TRIASE ke MERAH + Dekompresi Dada & O2!',
    hint: 'Awal: KUNING. Pada Turn 6 memburuk → segera RE-TRIASE ke MERAH + Dekompresi Dada & O2!'
  },
  {
    id: 'v24', name: 'Ny. Wati', age: 61, sector: 'Jalan Layang', x: 14, y: 15, discovered: false,
    pose: 'seated', walkingWounded: false, trapped: false, isPediatric: false,
    skin: '#e6b48e', shirt: '#7e22ce', pants: '#334155', hair: '#cbd5e1', expression: 'pain', glasses: true,
    injuries: ['leg_fracture'], expectedTag: 'yellow', requiredLsi: ['leg_splint', 'iv_fluid'],
    vitals: { rr: 23, hr: 112, spo2: 95, bpSys: 98, bpDia: 64, crt: 2.2, avpu: 'Alert' },
    stabilizedVitals: { rr: 20, hr: 96, spo2: 97, bpSys: 114, bpDia: 74, crt: 1.8, avpu: 'Alert' },
    survivalTurns: null,
    clues: 'Lansia duduk di tepi jalan layang dengan fraktur tungkai & dehidrasi ringan (TD 98/64), sadar penuh.',
    hint: 'START: Tidak mampu berjalan, vital masih kompensasi → Bidai + Infus IV + Tag KUNING.'
  }
];

export const INITIAL_HOSPITALS = [
  { id: 'rsud_a', name: 'RSUD Tipe A (Trauma Center)', tier: 'MERAH / ANAK', cap: 10, used: 0, color: '#ef4444' },
  { id: 'rs_b',   name: 'RS Swasta Tipe B',            tier: 'KUNING / BEDAH', cap: 8, used: 0, color: '#eab308' },
  { id: 'rsl_c',  name: 'RS Lapangan / Puskesmas',     tier: 'HIJAU / MINOR',  cap: 8, used: 0, color: '#22c55e' }
];

// ============================================================================
// 5. RETRO GBA / NDS SYNTHESIZED WEBAUDIO SFX ENGINE
// ============================================================================
export class RetroSFX {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  beep(freq, dur = 0.06, type = 'square', vol = 0.045, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0006, t0 + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.015);
  }
  cursor()  { this.beep(840, 0.035, 'triangle', 0.04); }
  select()  { this.beep(660, 0.05, 'square', 0.04); this.beep(990, 0.06, 'square', 0.04, 0.04); }
  cancel()  { this.beep(420, 0.06, 'triangle', 0.05); this.beep(310, 0.07, 'triangle', 0.04, 0.05); }
  heal()    { [523, 659, 784, 1046].forEach((f, i) => this.beep(f, 0.09, 'triangle', 0.06, i * 0.06)); }
  scan()    { [440, 660, 880, 1320].forEach((f, i) => this.beep(f, 0.08, 'sine', 0.06, i * 0.07)); }
  phase(isDisaster) {
    const notes = isDisaster ? [330, 294, 247, 220] : [440, 554, 659, 880];
    notes.forEach((f, i) => this.beep(f, 0.12, isDisaster ? 'sawtooth' : 'triangle', 0.06, i * 0.08));
  }
  quake() {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(56, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(32, ctx.currentTime + 1.2);
    g.gain.setValueAtTime(0.01, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.15);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.3);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 1.35);
  }
}
