// ==================== KONSTANTA & DATA DEFAULT ====================
const DB_KEY = 'sikelas3_sdn016_db_v2';
const SESSION_KEY = 'sikelas3_session_v2';
const PERSIST_USER_KEY = 'sikelas3_persist_user_v2';
const THEME_KEY = 'sikelas3_theme_v2';

const KELAS_LIST = ['3A', '3B', '3C', '3D'];
const MAPEL_LIST = ['Matematika', 'Bahasa Indonesia', 'IPAS', 'Pendidikan Pancasila', 'Seni Budaya', 'PJOK'];
const HARI_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const NAV_ITEMS = [
  {
    id: 'beranda',
    label: 'Beranda',
    shortLabel: 'Home',
    icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"/>'
  },
  {
    id: 'murid',
    label: 'Data Murid',
    shortLabel: 'Murid',
    icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"/>'
  },
  {
    id: 'absensi',
    label: 'Absensi Harian',
    shortLabel: 'Absen',
    icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>'
  },
  {
    id: 'nilai',
    label: 'Penilaian & KKM',
    shortLabel: 'Nilai',
    icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"/>'
  },
  {
    id: 'jurnal',
    label: 'Jurnal Mengajar',
    shortLabel: 'Jurnal',
    icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"/>'
  },
  {
    id: 'jadwal',
    label: 'Jadwal Pelajaran',
    shortLabel: 'Jadwal',
    icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"/>'
  }
];

function todayISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().split('T')[0];
}

function createDefaultDB() {
  const today = todayISO();
  return {
    kkm: 75,
    users: [
      { id: 'u1', nama: 'Operator Admin SDN 016', username: 'admin', password: 'admin123', role: 'Admin', kelasAkses: 'Semua' },
      { id: 'u2', nama: 'Ibu Siti Rahmawati, S.Pd', username: 'guru3a', password: 'guru123', role: 'Guru', kelasAkses: '3A' },
      { id: 'u3', nama: 'Bapak Hendra Wijaya, S.Pd', username: 'guru3b', password: 'guru123', role: 'Guru', kelasAkses: '3B' },
      { id: 'u4', nama: 'Ibu Nurul Hidayah, S.Pd', username: 'guru3c', password: 'guru123', role: 'Guru', kelasAkses: '3C' },
      { id: 'u5', nama: 'Ibu Dewi Lestari, S.Pd', username: 'guru3d', password: 'guru123', role: 'Guru', kelasAkses: '3D' }
    ],
    murid: [
      { id: 'm1', nisn: '0154001001', nama: 'Ahmad Fauzan Pratama', jk: 'L', kelas: '3A', wali: 'Bpk. Rudi Pratama', hp: '081254001122', catatan: ['Aktif saat diskusi kelompok Matematika.'] },
      { id: 'm2', nisn: '0154001002', nama: 'Aisyah Putri Ramadhani', jk: 'P', kelas: '3A', wali: 'Ibu Ratna Sari', hp: '081347002211', catatan: ['Membaca lancar dengan intonasi sangat baik.'] },
      { id: 'm3', nisn: '0154001003', nama: 'Bima Sakti Nugroho', jk: 'L', kelas: '3A', wali: 'Bpk. Agung Nugroho', hp: '085246003344', catatan: ['Perlu pendampingan perkalian bersusun.'] },
      { id: 'm4', nisn: '0154001004', nama: 'Citra Kirana Azzahra', jk: 'P', kelas: '3A', wali: 'Ibu Melinda', hp: '081255004455', catatan: [] },
      { id: 'm5', nisn: '0154001005', nama: 'Dimas Aditya Saputra', jk: 'L', kelas: '3B', wali: 'Bpk. Saputra', hp: '082158005566', catatan: ['Sangat antusias pada praktik IPAS.'] },
      { id: 'm6', nisn: '0154001006', nama: 'Nayla Salsabila', jk: 'P', kelas: '3B', wali: 'Ibu Kartika', hp: '081350006677', catatan: [] },
      { id: 'm7', nisn: '0154001007', nama: 'Rafi Akbar Maulana', jk: 'L', kelas: '3C', wali: 'Bpk. Maulana', hp: '085348007788', catatan: [] },
      { id: 'm8', nisn: '0154001008', nama: 'Zahra Amelia Putri', jk: 'P', kelas: '3D', wali: 'Ibu Fitriani', hp: '081253008899', catatan: [] }
    ],
    absensi: {
      [`${today}|3A`]: { m1: 'H', m2: 'H', m3: 'S', m4: 'H' },
      [`${today}|3B`]: { m5: 'H', m6: 'I' }
    },
    nilai: {
      'm1|Matematika': { tugas: 85, uh: 82, uts: 80, uas: 88 },
      'm2|Matematika': { tugas: 92, uh: 90, uts: 94, uas: 91 },
      'm3|Matematika': { tugas: 68, uh: 65, uts: 70, uas: 72 },
      'm4|Matematika': { tugas: 80, uh: 78, uts: 82, uas: 84 },
      'm1|Bahasa Indonesia': { tugas: 84, uh: 86, uts: 85, uas: 88 },
      'm2|Bahasa Indonesia': { tugas: 95, uh: 92, uts: 90, uas: 94 },
      'm3|Bahasa Indonesia': { tugas: 76, uh: 74, uts: 78, uas: 77 },
      'm5|IPAS': { tugas: 88, uh: 85, uts: 84, uas: 90 }
    },
    jurnal: [
      {
        id: 'j1',
        tanggal: today,
        kelas: '3A',
        mapel: 'Matematika',
        materi: 'Operasi Hitung Perkalian Bilangan Cacah sampai 100',
        metode: 'Demonstrasi papan tulis & kartu bilangan',
        refleksi: 'Mayoritas murid sudah paham; 1 murid perlu latihan tambahan.'
      },
      {
        id: 'j2',
        tanggal: today,
        kelas: '3B',
        mapel: 'IPAS',
        materi: 'Siklus Hidup Hewan di Lingkungan Sekitar',
        metode: 'Observasi gambar & diskusi kelompok',
        refleksi: 'Murid aktif bertanya tentang metamorfosis kupu-kupu.'
      }
    ],
    jadwal: [
      { id: 'jd1', kelas: '3A', hari: 'Senin', jam: '07:30 - 09:00', mapel: 'Matematika', guru: 'Ibu Siti Rahmawati' },
      { id: 'jd2', kelas: '3A', hari: 'Senin', jam: '09:30 - 11:00', mapel: 'Bahasa Indonesia', guru: 'Ibu Siti Rahmawati' },
      { id: 'jd3', kelas: '3A', hari: 'Selasa', jam: '07:30 - 09:00', mapel: 'IPAS', guru: 'Ibu Siti Rahmawati' },
      { id: 'jd4', kelas: '3A', hari: 'Rabu', jam: '07:30 - 09:00', mapel: 'Pendidikan Pancasila', guru: 'Ibu Siti Rahmawati' },
      { id: 'jd5', kelas: '3A', hari: 'Kamis', jam: '07:30 - 09:00', mapel: 'PJOK', guru: 'Bpk. Doni Pratama' },
      { id: 'jd6', kelas: '3B', hari: 'Senin', jam: '07:30 - 09:00', mapel: 'IPAS', guru: 'Bapak Hendra Wijaya' }
    ]
  };
}

const state = {
  db: null,
  user: null,
  activePage: 'beranda',
  activeKelas: '3A',
  selectedDate: todayISO(),
  selectedMapel: 'Matematika',
  muridSearch: '',
  muridGenderFilter: 'Semua',
  navHistory: ['beranda'],
  historyIndex: 0,
  hasUnsavedDraft: false,
  charts: {}
};

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.murid)) {
        state.db = parsed;
        return;
      }
    }
  } catch (e) {}
  state.db = createDefaultDB();
  saveDB();
}

function saveDB() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(state.db));
  } catch (e) {}
}

function genId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function hitungNilaiAkhir(rec) {
  if (!rec) return null;
  const vals = [rec.tugas, rec.uh, rec.uts, rec.uas].filter((v) => v !== '' && v !== null && v !== undefined && !isNaN(Number(v)));
  if (!vals.length) return null;
  const total = vals.reduce((acc, v) => acc + Number(v), 0);
  return Math.round(total / vals.length);
}
