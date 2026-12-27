/* ==========================================================================
   EMT Post Triage HD — 3 Complete Indonesian Disaster Medicine Scenarios
   Each scenario has 12 clinically accurate casualties (incl. 2 pediatric
   JumpSTART cases & 1 expectant case), 3-tier referral hospitals, SAR bias
   mechanics, and a unique Minute-18 Secondary Disaster Hazard.
   Logical battlefield coordinate space: 1280 x 720 (16:9 HD)
   Zone 1 (Impact): x 25..365
   Zone 2 (Triage Gate): x 390..600
   Zone 3 (Treatment Bays): x 625..1025
   Zone 4 (Evacuation Point): x 1050..1260
   ========================================================================== */
(function () {
  window.LOGICAL_W = 1540;
  window.LOGICAL_H = 720;
  window.MAX_MINUTES = 30;
  window.INITIAL_LSI_SUPPLIES = 6;

  // Slot coordinates in Zone 3 (Wide Treatment Bays: x 746..1250)
  window.BAY_SLOTS = {
    red: [
      { x: 830, y: 225 }, { x: 830, y: 315 },
      { x: 942, y: 225 }, { x: 942, y: 315 },
      { x: 886, y: 388 }
    ],
    yellow: [
      { x: 1076, y: 225 }, { x: 1076, y: 315 },
      { x: 1184, y: 225 }, { x: 1184, y: 315 }
    ],
    green: [
      { x: 822, y: 520 }, { x: 906, y: 520 },
      { x: 835, y: 615 }, { x: 924, y: 615 }
    ],
    black: [
      { x: 1084, y: 528 }, { x: 1184, y: 528 },
      { x: 1134, y: 620 }
    ]
  };

  // Spacious Zone 2 Triage Gate slots (x 456..730, well below tent & signboard)
  window.GATE_SLOTS = [
    { x: 540, y: 425 }, { x: 658, y: 440 },
    { x: 540, y: 518 }, { x: 658, y: 532 },
    { x: 540, y: 604 }, { x: 658, y: 614 }
  ];

  window.SCENARIOS = [
    // ========================================================================
    // SCENARIO 1: GEMPA BUMI URBAN — GEDUNG RUNTUH
    // ========================================================================
    {
      id: 'earthquake',
      code: 'SKENARIO 1 · GEMPA URBAN',
      title: 'Gedung Runtuh (Gempa Bumi M6.8)',
      shortTag: 'Gempa Susulan M18',
      bg: 'assets/bg_earthquake.jpg',
      impactLabel: '1. ZONA RERUNTUHAN (IMPACT)',
      themeColor: '#f59e0b',
      effectType: 'earthquake',
      hazardMinute: 18,
      hazardTitle: '⚠ GEMPA SUSULAN M5.6! Reruntuhan bergeser di Sektor Impact — waktu bertahan korban Merah yang belum diekstrikasi berkurang 3 menit!',
      briefing: 'Gempa bumi M6.8 meruntuhkan gedung bertingkat di kawasan padat urban. 12 korban (termasuk 2 anak) terjebak di sektor reruntuhan. Kelola alur Pos Triage → Bay Perawatan → Evacuation Point menuju 3 fasilitas rujukan sebelum gempa susulan memicu kolaps sekunder.',
      sarTrapUnderId: 6, // Trauma abdomen tumpul -> SAR salah tebak HIJAU
      sarTrapOverId: 4,  // Fraktur tibia tertutup -> SAR salah tebak MERAH
      hospitals: [
        { id: 'pos', name: 'Posko Rawat Jalan / Puskesmas', short: 'Puskesmas / Rawat Jalan', travelMin: 2, maxCap: 5, idealFor: ['green'] },
        { id: 'rsud', name: 'RSUD Kota (Tipe C/D · Bedah Dasar)', short: 'RSUD Tipe C/D', travelMin: 3, maxCap: 5, idealFor: ['yellow', 'red'] },
        { id: 'rsu', name: 'RS Rujukan Provinsi (Tipe A/B · Trauma Center)', short: 'RS Provinsi Tipe A/B', travelMin: 5, maxCap: 5, idealFor: ['red'] }
      ],
      victims: [
        {
          id: 1, name: 'Tn. Budi (34 th)', isChild: false, gender: 'm',
          animGroup: 'walk_hoodie', sector: 'Pinggir Reruntuhan', x: 315, y: 445,
          canWalk: true, breathing: true, rr: 20, hr: 92, spo2: 98, pulse: true, crt: 1.3, mental: 'alert',
          injury: 'Luka lecet lengan kiri & debu beton, mampu berjalan mandiri ke zona aman.',
          lsiNeeded: null, redTimer: 0, yellowTimer: 0
        },
        {
          id: 2, name: 'Ny. Sari (29 th)', isChild: false, gender: 'f',
          animGroup: 'walk_hijab', sector: 'Lobi Runtuh', x: 268, y: 505,
          canWalk: true, breathing: true, rr: 22, hr: 96, spo2: 98, pulse: true, crt: 1.4, mental: 'alert',
          injury: 'Memar bahu kanan & panik ringan, berjalan mandiri tanpa gangguan napas.',
          lsiNeeded: null, redTimer: 0, yellowTimer: 0
        },
        {
          id: 3, name: 'An. Rafa (8 th)', isChild: true, gender: 'm',
          animGroup: 'walk_child', sector: 'Halaman Gedung', x: 326, y: 565,
          canWalk: true, breathing: true, rr: 26, hr: 108, spo2: 99, pulse: true, crt: 1.2, mental: 'alert',
          injury: 'Anak berjalan mandiri mencari orang tua, luka abrasi siku kanan.',
          lsiNeeded: null, redTimer: 0, yellowTimer: 0
        },
        {
          id: 4, name: 'Tn. Hendra (45 th)', isChild: false, gender: 'm',
          animGroup: 'sit_green', sector: 'Sektor Tengah Puing', x: 210, y: 418,
          canWalk: false, breathing: true, rr: 22, hr: 98, spo2: 97, pulse: true, crt: 1.6, mental: 'alert',
          injury: 'Fraktur tertutup tibia kanan (nyeri hebat, tidak bisa berjalan), R-P-M stabil.',
          lsiNeeded: null, redTimer: 22, yellowTimer: 16
        },
        {
          id: 5, name: 'Ny. Ratna (52 th)', isChild: false, gender: 'f',
          animGroup: 'sit_purple', sector: 'Tangga Darurat', x: 265, y: 615,
          canWalk: false, breathing: true, rr: 24, hr: 102, spo2: 96, pulse: true, crt: 1.8, mental: 'alert',
          injury: 'Luka robek kepala & patah lengan kiri, sadar penuh & sirkulasi stabil.',
          lsiNeeded: null, redTimer: 22, yellowTimer: 18
        },
        {
          id: 6, name: 'Tn. Dodi (58 th)', isChild: false, gender: 'm',
          animGroup: 'sit_elder', sector: 'Puing Lantai 1', x: 145, y: 485,
          canWalk: false, breathing: true, rr: 26, hr: 110, spo2: 95, pulse: true, crt: 1.9, mental: 'alert',
          injury: 'Trauma tumpul abdomen & crush tungkai awal — berisiko syok progresif (Re-triase!).',
          lsiNeeded: null, redTimer: 15, yellowTimer: 11
        },
        {
          id: 7, name: 'Tn. Wahyu (31 th)', isChild: false, gender: 'm',
          animGroup: 'red_green', sector: 'Bawah Balok Beton', x: 185, y: 552,
          canWalk: false, breathing: true, rr: 29, hr: 138, spo2: 90, pulse: false, crt: 3.4, mental: 'verbal',
          injury: 'Laserasi dalam arteri femoralis paha kanan — perdarahan aktif masif & syok!',
          lsiNeeded: 'hemorrhage', lsiLabel: 'Pasang Tourniquet CAT & Balut Tekan', redTimer: 14, yellowTimer: 0
        },
        {
          id: 8, name: 'Ny. Lina (27 th)', isChild: false, gender: 'f',
          animGroup: 'red_purple', sector: 'Sektor Runtuhan Barat', x: 105, y: 412,
          canWalk: false, breathing: true, rr: 38, hr: 142, spo2: 83, pulse: true, crt: 2.7, mental: 'verbal',
          injury: 'Trauma tumpul dada kanan berat — sesak takipnea ekstrem (Tension Pneumothorax).',
          lsiNeeded: 'chest', lsiLabel: 'Needle Thoracostomy (Dekompresi Dada)', redTimer: 15, yellowTimer: 0
        },
        {
          id: 9, name: 'An. Nisa (6 th)', isChild: true, gender: 'f',
          animGroup: 'red_child', sector: 'Puing Ruang Kelas', x: 245, y: 365,
          canWalk: false, breathing: false, rr: 0, hr: 124, spo2: 80, pulse: true, crt: 2.3, mental: 'unresponsive',
          obstructed: true, rescueBreathsWork: true,
          injury: 'Anak tertimbun debu beton: APNEA namun nadi masih teraba! (Evaluasi JumpSTART)',
          lsiNeeded: 'airway', lsiLabel: 'Buka Jalan Napas + 5 Napas Buatan (JumpSTART)', redTimer: 14, yellowTimer: 0
        },
        {
          id: 10, name: 'Tn. Karto (61 th)', isChild: false, gender: 'm',
          animGroup: 'dead_flat', sector: 'Inti Kolaps Beton', x: 78, y: 535,
          canWalk: false, breathing: false, rr: 0, hr: 0, spo2: 0, pulse: false, crt: 0, mental: 'unresponsive',
          obstructed: false, rescueBreathsWork: false,
          injury: 'Tertimpa kolom beton masif di dada & kepala — tidak bernapas, tanpa nadi.',
          lsiNeeded: 'airway', lsiLabel: 'Cek & Buka Jalan Napas (Konfirmasi Apnea)', redTimer: 0, yellowTimer: 0
        },
        {
          id: 11, name: 'Ny. Aisyah (36 th)', isChild: false, gender: 'f',
          animGroup: 'red_hijab', sector: 'Sektor Selatan Puing', x: 145, y: 632,
          canWalk: false, breathing: true, rr: 33, hr: 134, spo2: 89, pulse: false, crt: 3.6, mental: 'pain',
          injury: 'Crush injury pelvis & perdarahan retroperitoneal — hipotensi berat & nyeri tekan.',
          lsiNeeded: 'hemorrhage', lsiLabel: 'Pelvic Binder & Kontrol Perdarahan', redTimer: 16, yellowTimer: 0
        },
        {
          id: 12, name: 'Tn. Rizal (42 th)', isChild: false, gender: 'm',
          animGroup: 'red_elder', sector: 'Sektor Bawah Reruntuhan', x: 295, y: 318,
          canWalk: false, breathing: true, rr: 12, hr: 118, spo2: 87, pulse: true, crt: 2.5, mental: 'pain',
          injury: 'Trauma kapitis berat (GCS 8, hanya respons nyeri) + laserasi pelipis berdarah.',
          lsiNeeded: 'hemorrhage', lsiLabel: 'Proteksi Airway + Balut Tekan Kepala', redTimer: 18, yellowTimer: 0
        }
      ]
    },

    // ========================================================================
    // SCENARIO 2: TABRAKAN BERUNTUN JALAN TOL
    // ========================================================================
    {
      id: 'tollroad',
      code: 'SKENARIO 2 · KECELAKAAN TOL',
      title: 'Tabrakan Beruntun Jalan Tol',
      shortTag: 'Api BBM M18',
      bg: 'assets/bg_tollroad.jpg',
      impactLabel: '1. ZONA TABRAKAN TOL (HOT ZONE)',
      themeColor: '#38bdf8',
      effectType: 'tollroad',
      hazardMinute: 18,
      hazardTitle: '🔥 KEBAKARAN BBM KENDARAAN! Tangki SUV kuning menyala — korban Merah yang masih tertahan di sekitar mobil berkurang 3 menit waktu tahannya!',
      briefing: 'Tabrakan beruntun 4 kendaraan berkecepatan tinggi di gerbang jalan tol (sedan merah, biru, silver, dan SUV kuning terguling). 12 korban trauma energi tinggi (termasuk 2 anak) membutuhkan ekstrikasi, triase SALT/START, dan disposisi ambulans cepat sebelum kobaran BBM meluas.',
      sarTrapUnderId: 6,
      sarTrapOverId: 4,
      hospitals: [
        { id: 'pos', name: 'Klinik Rest Area / Puskesmas Tol', short: 'Klinik / Puskesmas', travelMin: 2, maxCap: 5, idealFor: ['green'] },
        { id: 'rsud', name: 'RSUD Dekat Exit Tol (Tipe C)', short: 'RSUD Exit Tol (C)', travelMin: 3, maxCap: 5, idealFor: ['yellow', 'red'] },
        { id: 'rsu', name: 'RS Trauma Center Kota (Tipe A)', short: 'RS Trauma Center (A)', travelMin: 5, maxCap: 5, idealFor: ['red'] }
      ],
      victims: [
        {
          id: 1, name: 'Tn. Galih (30 th)', isChild: false, gender: 'm',
          animGroup: 'walk_cap', sector: 'Bahu Jalan Tol', x: 330, y: 480,
          canWalk: true, breathing: true, rr: 19, hr: 88, spo2: 99, pulse: true, crt: 1.2, mental: 'alert',
          injury: 'Keluar dari sedan silver mandiri, memar sabuk pengaman di bahu & lecet tangan.',
          lsiNeeded: null, redTimer: 0, yellowTimer: 0
        },
        {
          id: 2, name: 'Ny. Nadia (26 th)', isChild: false, gender: 'f',
          animGroup: 'walk_hijab', sector: 'Pembatas Beton', x: 270, y: 545,
          canWalk: true, breathing: true, rr: 21, hr: 95, spo2: 98, pulse: true, crt: 1.4, mental: 'alert',
          injury: 'Penumpang kursi belakang, luka gores kaca di lengan kanan, mampu berjalan.',
          lsiNeeded: null, redTimer: 0, yellowTimer: 0
        },
        {
          id: 3, name: 'An. Bintang (7 th)', isChild: true, gender: 'm',
          animGroup: 'walk_child', sector: 'Lajur Kiri Tol', x: 318, y: 580,
          canWalk: true, breathing: true, rr: 25, hr: 112, spo2: 99, pulse: true, crt: 1.2, mental: 'alert',
          injury: 'Anak mengenakan booster seat, keluar berjalan menangis dengan lecet lutut.',
          lsiNeeded: null, redTimer: 0, yellowTimer: 0
        },
        {
          id: 4, name: 'Ny. Dina (33 th)', isChild: false, gender: 'f',
          animGroup: 'sit_purple', sector: 'Sisi Sedan Merah', x: 180, y: 470,
          canWalk: false, breathing: true, rr: 22, hr: 98, spo2: 97, pulse: true, crt: 1.6, mental: 'alert',
          injury: 'Fraktur tertutup tungkai bawah kanan terjepit pintu, sadar penuh & R-P-M stabil.',
          lsiNeeded: null, redTimer: 22, yellowTimer: 16
        },
        {
          id: 5, name: 'Tn. Hasan (60 th)', isChild: false, gender: 'm',
          animGroup: 'sit_elder', sector: 'Dekat Pembatas Tol', x: 235, y: 605,
          canWalk: false, breathing: true, rr: 23, hr: 96, spo2: 96, pulse: true, crt: 1.7, mental: 'alert',
          injury: 'Dislokasi panggul & luka dahi, tidak bisa berdiri namun tanda vital stabil.',
          lsiNeeded: null, redTimer: 22, yellowTimer: 18
        },
        {
          id: 6, name: 'Tn. Fajar (39 th)', isChild: false, gender: 'm',
          animGroup: 'sit_green', sector: 'Dekat Sedan Biru', x: 135, y: 525,
          canWalk: false, breathing: true, rr: 27, hr: 114, spo2: 95, pulse: true, crt: 1.9, mental: 'alert',
          injury: 'Seatbelt sign abdomen (curiga ruptur limpa) — awalnya stabil namun cepat memburuk!',
          lsiNeeded: null, redTimer: 15, yellowTimer: 11
        },
        {
          id: 7, name: 'Tn. Dimas (38 th)', isChild: false, gender: 'm',
          animGroup: 'red_green', sector: 'Kemudi Sedan Biru', x: 225, y: 398,
          canWalk: false, breathing: true, rr: 32, hr: 140, spo2: 90, pulse: false, crt: 3.6, mental: 'verbal',
          injury: 'Instabilitas pelvis + perdarahan arteri paha akibat terjepit dashboard — syok berat!',
          lsiNeeded: 'hemorrhage', lsiLabel: 'Pelvic Binder & Tourniquet CAT', redTimer: 14, yellowTimer: 0
        },
        {
          id: 8, name: 'Tn. Agus (46 th)', isChild: false, gender: 'm',
          animGroup: 'red_elder', sector: 'SUV Kuning Terguling', x: 292, y: 342,
          canWalk: false, breathing: true, rr: 36, hr: 136, spo2: 84, pulse: true, crt: 2.9, mental: 'verbal',
          injury: 'Benturan setir hebat pada dada kiri — Tension Pneumothorax, vena leher distensi!',
          lsiNeeded: 'chest', lsiLabel: 'Needle Decompression Dada Kiri', redTimer: 15, yellowTimer: 0
        },
        {
          id: 9, name: 'An. Citra (5 th)', isChild: true, gender: 'f',
          animGroup: 'red_child', sector: 'Belakang SUV Kuning', x: 165, y: 375,
          canWalk: false, breathing: false, rr: 0, hr: 128, spo2: 79, pulse: true, crt: 2.4, mental: 'unresponsive',
          obstructed: true, rescueBreathsWork: true,
          injury: 'Anak terbentur kursi depan: APNEA karena obstruksi posisi kepala, nadi masih teraba!',
          lsiNeeded: 'airway', lsiLabel: 'Jaw-Thrust + 5 Napas Buatan (JumpSTART)', redTimer: 14, yellowTimer: 0
        },
        {
          id: 10, name: 'Ny. Rahma (44 th)', isChild: false, gender: 'f',
          animGroup: 'dead_curl', sector: 'Aspal Tengah Tol', x: 96, y: 455,
          canWalk: false, breathing: false, rr: 0, hr: 0, spo2: 0, pulse: false, crt: 0, mental: 'unresponsive',
          obstructed: false, rescueBreathsWork: false,
          injury: 'Terpental keluar kaca depan berkecepatan tinggi — trauma kranioserebral fatal, apnea.',
          lsiNeeded: 'airway', lsiLabel: 'Cek & Buka Jalan Napas (Konfirmasi Apnea)', redTimer: 0, yellowTimer: 0
        },
        {
          id: 11, name: 'Nn. Maya (25 th)', isChild: false, gender: 'f',
          animGroup: 'red_purple', sector: 'Pintu Sedan Merah', x: 118, y: 585,
          canWalk: false, breathing: true, rr: 11, hr: 122, spo2: 86, pulse: true, crt: 2.3, mental: 'pain',
          injury: 'Trauma kapitis berat (GCS 8), hematom periorbital, napas ngorok & darah di wajah.',
          lsiNeeded: 'hemorrhage', lsiLabel: 'Jaw-Thrust + C-Collar + Balut Tekan', redTimer: 16, yellowTimer: 0
        },
        {
          id: 12, name: 'Ny. Wulan (35 th)', isChild: false, gender: 'f',
          animGroup: 'red_hijab', sector: 'Kap Sedan Silver', x: 280, y: 432,
          canWalk: false, breathing: true, rr: 31, hr: 132, spo2: 91, pulse: false, crt: 3.1, mental: 'verbal',
          injury: 'Fraktur terbuka femur kiri dengan perdarahan deras membasahi aspal tol.',
          lsiNeeded: 'hemorrhage', lsiLabel: 'Kontrol Perdarahan Arteri & Bidai', redTimer: 17, yellowTimer: 0
        }
      ]
    },

    // ========================================================================
    // SCENARIO 3: LEDAKAN & KEBAKARAN PABRIK KIMIA
    // ========================================================================
    {
      id: 'chemplant',
      code: 'SKENARIO 3 · PABRIK KIMIA',
      title: 'Ledakan & Kebakaran Pabrik Kimia',
      shortTag: 'Asap Toksik M18',
      bg: 'assets/bg_chemplant.jpg',
      impactLabel: '1. ZONA LEDAKAN PABRIK (HAZMAT)',
      themeColor: '#ef4444',
      effectType: 'chemplant',
      hazardMinute: 18,
      hazardTitle: '☢ FLARE-UP TANGKI & AWAN ASAP KIMIA! Angin mendorong asap toksik ke halaman pabrik — korban Merah yang masih di Hot Zone berkurang 3 menit waktu tahannya!',
      briefing: 'Ledakan reaktor industri kimia memicu kebakaran hebat, serpihan logam, dan trauma inhalasi asap. 12 korban pekerja & warga sekitar (termasuk 2 anak) mengalami kombinasi luka bakar, trauma ledakan (blast injury), dan perdarahan aktif. Prioritaskan stabilisasi airway & hemorrhage!',
      sarTrapUnderId: 6,
      sarTrapOverId: 4,
      hospitals: [
        { id: 'pos', name: 'Pos Dekontaminasi & Klinik Industri', short: 'Pos Dekontaminasi', travelMin: 2, maxCap: 5, idealFor: ['green'] },
        { id: 'rsud', name: 'RSUD Kawasan Industri (Tipe C)', short: 'RSUD Industri (C)', travelMin: 3, maxCap: 5, idealFor: ['yellow', 'red'] },
        { id: 'rsu', name: 'RS Rujukan Luka Bakar & Trauma (Tipe A)', short: 'RS Burn Center (A)', travelMin: 5, maxCap: 5, idealFor: ['red'] }
      ],
      victims: [
        {
          id: 1, name: 'Tn. Eko (32 th)', isChild: false, gender: 'm',
          animGroup: 'walk_cap', sector: 'Pos Keamanan Pabrik', x: 328, y: 495,
          canWalk: true, breathing: true, rr: 20, hr: 90, spo2: 98, pulse: true, crt: 1.3, mental: 'alert',
          injury: 'Pekerja berlari keluar sendiri, luka bakar derajat I ringan di punggung tangan.',
          lsiNeeded: null, redTimer: 0, yellowTimer: 0
        },
        {
          id: 2, name: 'Nn. Farhana (26 th)', isChild: false, gender: 'f',
          animGroup: 'walk_hijab', sector: 'Ruang Kontrol', x: 278, y: 558,
          canWalk: true, breathing: true, rr: 22, hr: 94, spo2: 97, pulse: true, crt: 1.4, mental: 'alert',
          injury: 'Batuk ringan tanpa stridor & lecet lengan, berjalan mandiri ke area dekontaminasi.',
          lsiNeeded: null, redTimer: 0, yellowTimer: 0
        },
        {
          id: 3, name: 'An. Dimas (8 th)', isChild: true, gender: 'm',
          animGroup: 'walk_child', sector: 'Gerbang Warga', x: 332, y: 602,
          canWalk: true, breathing: true, rr: 26, hr: 108, spo2: 98, pulse: true, crt: 1.3, mental: 'alert',
          injury: 'Anak warga sekitar terkejut gelombang ledakan, luka gores ringan, mampu berjalan.',
          lsiNeeded: null, redTimer: 0, yellowTimer: 0
        },
        {
          id: 4, name: 'Ny. Lilis (37 th)', isChild: false, gender: 'f',
          animGroup: 'sit_purple', sector: 'Halaman Gudang', x: 205, y: 525,
          canWalk: false, breathing: true, rr: 23, hr: 102, spo2: 96, pulse: true, crt: 1.7, mental: 'alert',
          injury: 'Luka bakar parsial 15% TBSA pada kedua tungkai (tidak mampu berjalan), R-P-M stabil.',
          lsiNeeded: null, redTimer: 22, yellowTimer: 16
        },
        {
          id: 5, name: 'Tn. Slamet (56 th)', isChild: false, gender: 'm',
          animGroup: 'sit_elder', sector: 'Jalur Pipa Selatan', x: 252, y: 635,
          canWalk: false, breathing: true, rr: 24, hr: 98, spo2: 96, pulse: true, crt: 1.8, mental: 'alert',
          injury: 'Fraktur pergelangan kaki terkena reruntuhan pipa, sadar penuh & jalan napas bebas.',
          lsiNeeded: null, redTimer: 22, yellowTimer: 18
        },
        {
          id: 6, name: 'Tn. Ilham (34 th)', isChild: false, gender: 'm',
          animGroup: 'sit_green', sector: 'Dekat Tangki 2', x: 145, y: 565,
          canWalk: false, breathing: true, rr: 27, hr: 112, spo2: 94, pulse: true, crt: 1.9, mental: 'alert',
          injury: 'Blast abdomen & edema inhalasi awal — stabil singkat namun rentan gagal napas!',
          lsiNeeded: null, redTimer: 15, yellowTimer: 11
        },
        {
          id: 7, name: 'Tn. Bayu (40 th)', isChild: false, gender: 'm',
          animGroup: 'red_worker', sector: 'Zona Serpihan Pipa', x: 192, y: 452,
          canWalk: false, breathing: true, rr: 33, hr: 140, spo2: 89, pulse: false, crt: 3.5, mental: 'verbal',
          injury: 'Luka bakar 35% TBSA + serpihan logam memutus arteri tungkai — syok hemoragik!',
          lsiNeeded: 'hemorrhage', lsiLabel: 'Tourniquet CAT + Resusitasi Cairan RL', redTimer: 14, yellowTimer: 0
        },
        {
          id: 8, name: 'Tn. Arif (31 th)', isChild: false, gender: 'm',
          animGroup: 'red_green', sector: 'Dekat Reaktor Utama', x: 115, y: 482,
          canWalk: false, breathing: true, rr: 37, hr: 138, spo2: 82, pulse: true, crt: 2.8, mental: 'verbal',
          injury: 'Blast lung & Tension Pneumothorax + trauma inhalasi asap (stridor, jelaga hidung)!',
          lsiNeeded: 'chest', lsiLabel: 'Needle Decompression + O2 NRM 15 Lpm', redTimer: 15, yellowTimer: 0
        },
        {
          id: 9, name: 'An. Keisha (6 th)', isChild: true, gender: 'f',
          animGroup: 'red_child', sector: 'Sisi Pos Warga', x: 256, y: 422,
          canWalk: false, breathing: false, rr: 0, hr: 126, spo2: 78, pulse: true, crt: 2.3, mental: 'unresponsive',
          obstructed: true, rescueBreathsWork: true,
          injury: 'Anak terpapar asap pekat: APNEA namun nadi masih teraba! (Prioritas JumpSTART)',
          lsiNeeded: 'airway', lsiLabel: 'Buka Airway + 5 Napas Buatan (JumpSTART)', redTimer: 14, yellowTimer: 0
        },
        {
          id: 10, name: 'Tn. Gunawan (48 th)', isChild: false, gender: 'm',
          animGroup: 'dead_flat', sector: 'Pusat Tangki Meledak', x: 78, y: 585,
          canWalk: false, breathing: false, rr: 0, hr: 0, spo2: 0, pulse: false, crt: 0, mental: 'unresponsive',
          obstructed: false, rescueBreathsWork: false,
          injury: 'Berada tepat di episentrum tangki meledak — luka bakar masif, apnea tanpa nadi.',
          lsiNeeded: 'airway', lsiLabel: 'Cek & Buka Jalan Napas (Konfirmasi Apnea)', redTimer: 0, yellowTimer: 0
        },
        {
          id: 11, name: 'Ny. Kartika (30 th)', isChild: false, gender: 'f',
          animGroup: 'red_hijab', sector: 'Teras Laboratorium', x: 152, y: 642,
          canWalk: false, breathing: true, rr: 32, hr: 134, spo2: 88, pulse: false, crt: 3.3, mental: 'pain',
          injury: 'Luka robek arteri brakialis terkena kaca laboratorium + syok & penurunan kesadaran.',
          lsiNeeded: 'hemorrhage', lsiLabel: 'Tourniquet Lengan & Balut Luka Bakar', redTimer: 16, yellowTimer: 0
        },
        {
          id: 12, name: 'Nn. Sinta (28 th)', isChild: false, gender: 'f',
          animGroup: 'red_purple', sector: 'Jalan Akses Tangki', x: 298, y: 376,
          canWalk: false, breathing: true, rr: 12, hr: 120, spo2: 85, pulse: true, crt: 2.5, mental: 'pain',
          injury: 'Terlempar gelombang ledakan, cedera kepala berat (GCS 8) & perdarahan kulit kepala.',
          lsiNeeded: 'hemorrhage', lsiLabel: 'Proteksi Airway + Kontrol Perdarahan', redTimer: 18, yellowTimer: 0
        }
      ]
    }
  ];
})();
