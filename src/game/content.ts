import type {
  CarDef,
  CropDef,
  HouseDef,
  JobDef,
  PartTimeJob,
  RideDef,
  TaxBracket,
  UniCourse,
} from './types';

export const GUY_NAMES = [
  'Aiman', 'Hakim', 'Danish', 'Faris', 'Zaqwan', 'Amir', 'Adam', 'Irfan',
  'Harith', 'Nabil', 'Khai', 'Raziq', 'Syahir', 'Fikri', 'Haziq', 'Taufik',
  'Daniel', 'Jason', 'Arjun', 'Ryan', 'Wei Ming', 'Hafiz', 'Faiz', 'Zaki',
];

export const GIRL_NAMES = [
  'Aisyah', 'Nurin', 'Izzah', 'Hana', 'Sofia', 'Qistina', 'Amira', 'Liyana',
  'Dina', 'Syafiqah', 'Balqis', 'Mira', 'Alyaa', 'Zara', 'Nadia', 'Rania',
  'Mei Ling', 'Priya', 'Chloe', 'Aina', 'Elya', 'Fatin', 'Farah', 'Siti',
];

export const SURNAMES = [
  'Azlan', 'Rahim', 'Ismail', 'Hassan', 'Tan', 'Lim', 'Nair', 'Subra',
  'Kamal', 'Razak', 'Yusof', 'Hamzah', 'Salleh', 'Omar', 'Zainal', 'Lee',
];

export const SKIN_TONES = ['#f6d5b8', '#e8be96', '#d8a67c', '#b9825a', '#f2cfb2'];
export const HAIR_COLORS = ['#2b2118', '#3c2a1e', '#1e1b18', '#5a3d28', '#6e472b'];
export const OUTFIT_COLORS_GUY = ['#3b82a6', '#4a9e74', '#d97757', '#6c757d', '#5c6bc0', '#d4a34a'];
export const OUTFIT_COLORS_GIRL = ['#d96c8a', '#e09a52', '#4ca69a', '#8c72b8', '#5c91c4', '#c96f5b'];

export const BRACKET_INFO: Record<
  TaxBracket,
  {
    label: string;
    shortDesc: string;
    startMoney: number;
    startHouse: 0 | 1 | 2 | 3 | 4;
    startCar: 0 | 1 | 2 | 3 | 4;
    childAllowance: number; // one payment every two in-game years, from age 9 to 17
    youngAdultSupport: number; // existing occasional family support, not childhood grants
    tuitionSupport: number;
    tutoringPerYear: number;
    adulthoodGift: number;
    motorGift: boolean;
  }
> = {
  B40: {
    label: 'B40',
    shortDesc: 'Keluarga tabah — rumah kayu usang, tiada kereta & berniaga tepi jalan',
    startMoney: 260,
    startHouse: 0,
    startCar: 0, // Tiada kereta! Kena usaha & beli
    childAllowance: 10000,
    youngAdultSupport: 88,
    tuitionSupport: 0, tutoringPerYear: 0, adulthoodGift: 0, motorGift: false,
  },
  M40: {
    label: 'M40',
    shortDesc: 'Keluarga kelas pertengahan — rumah sederhana & kereta kompak',
    startMoney: 1400,
    startHouse: 1,
    startCar: 1, // Kereta kecil kompak
    childAllowance: 25000,
    youngAdultSupport: 300,
    tuitionSupport: 0.4, tutoringPerYear: 1, adulthoodGift: 1000, motorGift: false,
  },
  T20: {
    label: 'T20',
    shortDesc: 'Keluarga eksekutif — Semi-D luas, Mercedes & kebun besar',
    startMoney: 6800,
    startHouse: 2,
    startCar: 3, // Mercedes Kelas-E
    childAllowance: 35000,
    youngAdultSupport: 1200,
    tuitionSupport: 1, tutoringPerYear: 3, adulthoodGift: 7000, motorGift: true,
  },
  T1: {
    label: 'T1',
    shortDesc: 'Keluarga ternama — banglo mewah, Mercedes Kelas-S & laman luas',
    startMoney: 24000,
    startHouse: 3,
    startCar: 4, // Mercedes Kelas-S
    childAllowance: 50000,
    youngAdultSupport: 2600,
    tuitionSupport: 1, tutoringPerYear: 5, adulthoodGift: 18000, motorGift: true,
  },
};

export const HOUSES: HouseDef[] = [
  {
    tier: 0,
    name: 'Rumah Usang Kayu',
    cost: 0,
    happinessBonus: 0,
    reputationBonus: 0,
    description: 'Rumah papan kecil berbumbung zink karat. Usaha keras untuk ubah suai!',
    roofColor: '#7a5846',
    wallColor: '#a89275',
    plots: 2,
  },
  {
    tier: 1,
    name: 'Teres Sederhana',
    cost: 22000,
    happinessBonus: 8,
    reputationBonus: 6,
    description: 'Rumah batu kemas dengan anjung berjubin dan 4 batas kebun.',
    roofColor: '#8d5b4c',
    wallColor: '#f4ede0',
    plots: 4,
  },
  {
    tier: 2,
    name: 'Semi-D Eksekutif',
    cost: 78000,
    happinessBonus: 14,
    reputationBonus: 14,
    description: 'Dua tingkat moden berhalaman tepi dengan 6 batas kebun.',
    roofColor: '#4c6f8a',
    wallColor: '#f5efe6',
    plots: 6,
  },
  {
    tier: 3,
    name: 'Banglo Mewah Bukit',
    cost: 185000,
    happinessBonus: 22,
    reputationBonus: 24,
    description: 'Banglo besar bertiang klasik bersama kebun luas 8 batas!',
    roofColor: '#9e4736',
    wallColor: '#faf5ec',
    plots: 8,
  },
  {
    tier: 4,
    name: 'Vila Diraja Taman',
    cost: 420000,
    happinessBonus: 30,
    reputationBonus: 38,
    description: 'Vila tropika impian bertingkat dengan atrium kaca dan kolam renang.',
    roofColor: '#2d3a45',
    wallColor: '#fcfaf5',
    plots: 8,
  },
];

export const CARS: CarDef[] = [
  {
    tier: 0,
    name: 'Tiada Kereta',
    cost: 0,
    happinessBonus: 0,
    reputationBonus: 0,
    description: 'Belum ada kereta. Naik bas taman, berjalan kaki atau kumpul duit beli kereta pertama!',
    color: '#999999',
  },
  {
    tier: 1,
    name: 'Kancil Kompak',
    cost: 14000,
    happinessBonus: 6,
    reputationBonus: 5,
    description: 'Kereta kecil jimat minyak yang sesuai untuk perjalanan harian.',
    color: '#c45b4e',
  },
  {
    tier: 2,
    name: 'Sedan Bandar',
    cost: 42000,
    happinessBonus: 11,
    reputationBonus: 12,
    description: 'Selesa untuk keluarga kecil balik kampung dan ulang-alik kerja.',
    color: '#4e7ea8',
  },
  {
    tier: 3,
    name: 'Mercedes Kelas-E',
    cost: 118000,
    happinessBonus: 18,
    reputationBonus: 24,
    description: 'Sedan mewah bergril bintang perak dengan dalaman kulit eksklusif.',
    color: '#d9dee6',
    isMercedes: true,
  },
  {
    tier: 4,
    name: 'Mercedes Kelas-S Mewah',
    cost: 295000,
    happinessBonus: 26,
    reputationBonus: 36,
    description: 'Lambang kemewahan tertinggi di Taman Harmoni.',
    color: '#222830',
    isMercedes: true,
  },
];

export const RIDES: RideDef[] = [
  {
    id: 'none',
    name: 'Jalan Kaki',
    cost: 0,
    speedMult: 1.0,
    description: 'Bersiar-siar santai menghirup udara taman.',
    color: '#7a7a7a',
  },
  {
    id: 'bike',
    name: 'Basikal',
    cost: 550,
    speedMult: 1.6,
    description: 'Sesuai kayuh ke sekolah atau library sambil kekal cergas.',
    color: '#3e9278',
  },
  {
    id: 'scooter',
    name: 'Skuter Sekolah',
    cost: 2200,
    speedMult: 2.15,
    description: 'Skuter elektrik pantas merentasi seluruh taman. Bukan motosikal penghantaran.',
    color: '#e07a52',
  },
  {id:'motor', name:'Motosikal Kapcai', cost:4200, speedMult:2.45, description:'Motosikal sendiri untuk ulang-alik dan kerja penghantar makanan (18+).', color:'#466d91'},
];

export const CROPS: CropDef[] = [
  {
    id: 'kangkung',
    name: 'Kangkung',
    seedCost: 25,
    sellPrice: 68,
    growYears: 1,
    growSeconds: 20,
    healthBonus: 3,
    happinessBonus: 3,
    color: '#4ea854',
  },
  {
    id: 'chili',
    name: 'Cili Padi',
    seedCost: 45,
    sellPrice: 125,
    growYears: 1,
    growSeconds: 24,
    healthBonus: 2,
    happinessBonus: 4,
    color: '#d64545',
  },
  {
    id: 'hibiscus',
    name: 'Bunga Raya',
    seedCost: 65,
    sellPrice: 165,
    growYears: 1,
    growSeconds: 22,
    healthBonus: 1,
    happinessBonus: 8,
    color: '#d94d70',
  },
  {
    id: 'sunflower',
    name: 'Bunga Matahari',
    seedCost: 90,
    sellPrice: 235,
    growYears: 1,
    growSeconds: 28,
    healthBonus: 2,
    happinessBonus: 10,
    color: '#ebba34',
  },
  {
    id: 'melon',
    name: 'Tembikai Susu',
    seedCost: 130,
    sellPrice: 360,
    growYears: 2,
    growSeconds: 34,
    healthBonus: 5,
    happinessBonus: 8,
    color: '#e8a248',
  },
];

export const UNI_COURSES: UniCourse[] = [
  {
    id: 'medicine',
    name: 'Perubatan & Pembedahan',
    field: 'Kesihatan',
    minSpmScore: 86,
    tuitionPerYear: 5200,
    years: 4,
    careerBoostJobId: 'doctor',
    smartsBonus: 12,
  },
  {
    id: 'law',
    name: 'Ijazah Undang-Undang (LL.B)',
    field: 'Guaman',
    minSpmScore: 76,
    tuitionPerYear: 4400,
    years: 3,
    careerBoostJobId: 'lawyer',
    smartsBonus: 11,
  },
  {
    id: 'engineering',
    name: 'Kejuruteraan Awam & Perisian',
    field: 'STEM',
    minSpmScore: 72,
    tuitionPerYear: 3800,
    years: 3,
    careerBoostJobId: 'engineer',
    smartsBonus: 10,
  },
  {
    id: 'business',
    name: 'Perniagaan & Kewangan',
    field: 'Perdagangan',
    minSpmScore: 58,
    tuitionPerYear: 3300,
    years: 3,
    careerBoostJobId: 'banker',
    smartsBonus: 8,
  },
  {
    id: 'design',
    name: 'Seni Bina & Reka Bentuk',
    field: 'Kreatif',
    minSpmScore: 50,
    tuitionPerYear: 3000,
    years: 3,
    careerBoostJobId: 'architect',
    smartsBonus: 7,
  },
  {
    id: 'diploma_culinary',
    name: 'Diploma Kulinari & Hospitaliti',
    field: 'Vokasional',
    minSpmScore: 30,
    tuitionPerYear: 2100,
    years: 2,
    careerBoostJobId: 'chef',
    smartsBonus: 5,
  },
];

export const PART_TIME_JOBS: PartTimeJob[] = [
  {id:'stall',name:'Pembantu Gerai',payPerYear:3600,minAge:16,energyCost:4,happinessDelta:1,description:'Bungkus makanan dan bantu peniaga. Tiada kenderaan diperlukan.'},
  {id:'cashier',name:'Juruwang Kedai',payPerYear:5400,minAge:16,energyCost:5,happinessDelta:0,description:'Urus kaunter kedai runcit selepas kelas.'},
  {id:'library_assistant',name:'Pembantu Library',payPerYear:4200,minAge:16,energyCost:3,happinessDelta:2,description:'Susun buku dan bantu pengunjung perpustakaan.'},
  {id:'barista',name:'Barista Kafe',payPerYear:4800,minAge:16,energyCost:5,happinessDelta:2,description:'Bancuh kopi dan sediakan pesanan ringan.'},
  {id:'event_crew',name:'Krew Acara',payPerYear:6000,minAge:18,energyCost:7,happinessDelta:1,description:'Bantu acara komuniti hujung minggu.'},
  {id:'packer',name:'Pembungkus Parcel',payPerYear:6600,minAge:18,energyCost:6,happinessDelta:0,description:'Bungkus dan susun pesanan kedai online.'},
  {id:'pet_sitter',name:'Penjaga Haiwan',payPerYear:4500,minAge:16,energyCost:3,happinessDelta:3,description:'Jaga kucing dan anjing jiran.'},
  {id:'tutor',name:'Tutor Tuisyen SPM',payPerYear:7200,minAge:18,minSpm:58,energyCost:4,happinessDelta:1,description:'Ajar Matematik dan Sains; perlu keputusan SPM baik.'},
  {id:'freelance_design',name:'Freelance Reka Bentuk',payPerYear:8400,minAge:18,minSmarts:65,energyCost:6,happinessDelta:1,description:'Reka poster dan bahan digital untuk peniaga kecil.'},
  {id:'rider',name:'Rider Penghantar Makanan',payPerYear:9600,expensesPerYear:1800,minAge:18,requiresMotor:true,energyCost:8,happinessDelta:-2,description:'Hantar pesanan menggunakan motosikal sendiri. Kos petrol/servis RM1,800 setahun.'},
];

export const JOBS: JobDef[] = [
  {
    id: 'stall_helper',
    title: 'Pembantu Gerai & Mamak',
    sector: 'Makanan',
    salaryPerYear: 8400,
    minEducation: 'none',
    stress: 14,
    reputationGain: 0,
    description: 'Kerja jujur dan rajin membantu mengurus gerai kejiranan.',
  },
  {
    id: 'bus_driver',
    title: 'Pemandu Bas Taman',
    sector: 'Pengangkutan',
    salaryPerYear: 12500,
    minEducation: 'none',
    stress: 16,
    reputationGain: 2,
    description: 'Membawa murid, warga emas dan jiran ke sekolah, kedai dan surau.',
  },
  {
    id: 'admin',
    title: 'Eksekutif Pejabat',
    sector: 'Korporat',
    salaryPerYear: 15800,
    minEducation: 'spm_pass',
    stress: 18,
    reputationGain: 1,
    description: 'Fail pejabat, kopi pagi dan gaji bulanan yang stabil.',
  },
  {
    id: 'police',
    title: 'Anggota Polis & Pengawal',
    sector: 'Keselamatan',
    salaryPerYear: 21000,
    minEducation: 'spm_good',
    stress: 24,
    reputationGain: 4,
    description: 'Menjaga keamanan taman, meronda kedai dan mengawal lokap balai.',
  },
  {
    id: 'chef',
    title: 'Cef Kafe Butik',
    sector: 'Hospitaliti',
    salaryPerYear: 23500,
    minEducation: 'diploma',
    preferredCourseId: 'diploma_culinary',
    stress: 20,
    reputationGain: 2,
    description: 'Mencipta hidangan fusion tempatan yang digemari ramai.',
  },
  {
    id: 'designer',
    title: 'Pereka Produk Digital',
    sector: 'Kreatif',
    salaryPerYear: 28000,
    minEducation: 'spm_good',
    stress: 18,
    reputationGain: 2,
    description: 'Menggabungkan seni dan teknologi untuk jenama berkembang.',
  },
  {
    id: 'architect',
    title: 'Arkitek Bandar',
    sector: 'Reka Bentuk',
    salaryPerYear: 36500,
    minEducation: 'degree',
    preferredCourseId: 'design',
    stress: 22,
    reputationGain: 3,
    description: 'Melakar rumah tropika bercahaya matahari dan laman hijau.',
  },
  {
    id: 'banker',
    title: 'Penganalisis Pelaburan',
    sector: 'Kewangan',
    salaryPerYear: 44000,
    minEducation: 'degree',
    preferredCourseId: 'business',
    stress: 28,
    reputationGain: 3,
    description: 'Ganjaran lumayan, kerja hingga lewat malam dan pakaian kemas.',
  },
  {
    id: 'lawyer',
    title: 'Peguam Bela (Mahkamah)',
    sector: 'Guaman',
    salaryPerYear: 48000,
    minEducation: 'degree',
    preferredCourseId: 'law',
    stress: 30,
    reputationGain: 5,
    description: 'Bela pencuri di lokap dengan adil… atau aniaya demi rasuah berbahaya!',
  },
  {
    id: 'engineer',
    title: 'Jurutera Perisian Kanan',
    sector: 'Teknologi',
    salaryPerYear: 51000,
    minEducation: 'degree',
    preferredCourseId: 'engineering',
    stress: 24,
    reputationGain: 3,
    description: 'Membina sistem pintar yang digunakan jutaan orang.',
  },
  {
    id: 'doctor',
    title: 'Doktor Pakar',
    sector: 'Kesihatan',
    salaryPerYear: 64000,
    minEducation: 'honours',
    preferredCourseId: 'medicine',
    stress: 32,
    reputationGain: 5,
    description: 'Kerjaya mulia menyelamatkan nyawa masyarakat.',
  },
  {
    id: 'founder',
    title: 'Pengasas Syarikat',
    sector: 'Perniagaan',
    salaryPerYear: 82000,
    minEducation: 'degree',
    stress: 40,
    reputationGain: 6,
    description: 'Pulangan besar dan kebanggaan seisi taman.',
  },
];

export const NEIGHBOUR_PRESETS = [
  { name: 'Pak Cik Samad', gender: 'guy' as const, age: 52, role: 'Posmen Bersara', bracket: 'M40' as TaxBracket, isSingle: false, personality: 'chill' as const, homePos: [-13.5, -5] as [number, number], routine: 'bus' as const, houseDoorId: 'n-0' },
  { name: 'Mak Cik Leha', gender: 'girl' as const, age: 49, role: 'Pembuat Kuih', bracket: 'B40' as TaxBracket, isSingle: false, personality: 'loyal' as const, homePos: [-12.5, 6] as [number, number], routine: 'stall' as const, houseDoorId: 'n-1' },
  { name: 'Mei Chen', gender: 'girl' as const, age: 21, role: 'Penggubah Bunga', bracket: 'M40' as TaxBracket, isSingle: true, personality: 'loyal' as const, homePos: [13, -8] as [number, number], routine: 'shop' as const, houseDoorId: 'n-2' },
  { name: 'Rizal', gender: 'guy' as const, age: 23, role: 'Arkitek Muda', bracket: 'T20' as TaxBracket, isSingle: true, personality: 'ambitious' as const, homePos: [13.5, 4] as [number, number], routine: 'library' as const, houseDoorId: 'n-3' },
  { name: 'Qistina', gender: 'girl' as const, age: 16, role: 'Pelajar Sekolah', bracket: 'M40' as TaxBracket, isSingle: true, isTeen: true, personality: 'jealous' as const, homePos: [-3.5, -15] as [number, number], routine: 'school' as const },
  { name: 'Danish', gender: 'guy' as const, age: 16, role: 'Kapten Bola Sekolah', bracket: 'T20' as TaxBracket, isSingle: true, isTeen: true, personality: 'playful' as const, homePos: [3.2, -16] as [number, number], routine: 'school' as const },
  { name: 'Priya', gender: 'girl' as const, age: 17, role: 'Ketua Pengawas', bracket: 'T20' as TaxBracket, isSingle: true, isTeen: true, personality: 'loyal' as const, homePos: [13.5, -15] as [number, number], routine: 'library' as const },
  { name: 'Harith', gender: 'guy' as const, age: 18, role: 'Pelajar Ting. 6', bracket: 'T1' as TaxBracket, isSingle: true, isTeen: true, personality: 'chill' as const, homePos: [-16, 15] as [number, number], routine: 'gerai' as const },
  { name: 'Adik Amir', gender: 'guy' as const, age: 8, role: 'Budak Taman', bracket: 'B40' as TaxBracket, isSingle: false, isKid: true, personality: 'playful' as const, homePos: [-2.5, 20.5] as [number, number], routine: 'park' as const },
  { name: 'Adik Hana', gender: 'girl' as const, age: 9, role: 'Budak Taman', bracket: 'M40' as TaxBracket, isSingle: false, isKid: true, personality: 'loyal' as const, homePos: [3.0, 20.8] as [number, number], routine: 'park' as const },
  { name: 'Sarjan Kamal', gender: 'guy' as const, age: 41, role: 'Pengawal & Polis', bracket: 'M40' as TaxBracket, isSingle: false, personality: 'loyal' as const, homePos: [20.5, -3.5] as [number, number], routine: 'police' as const },
  { name: 'Tok Imam Rahim', gender: 'guy' as const, age: 58, role: 'Imam Surau', bracket: 'M40' as TaxBracket, isSingle: false, personality: 'chill' as const, homePos: [19.5, 16.5] as [number, number], routine: 'masjid' as const },
  { name: 'Abang Zain', gender: 'guy' as const, age: 38, role: 'Pemandu Bas Taman', bracket: 'B40' as TaxBracket, isSingle: false, personality: 'chill' as const, homePos: [7.8, 13.8] as [number, number], routine: 'bus' as const },
  { name: 'Hakim Sofia', gender: 'girl' as const, age: 46, role: 'Hakim Mahkamah', bracket: 'T20' as TaxBracket, isSingle: false, personality: 'ambitious' as const, homePos: [21.5, 8.2] as [number, number], routine: 'court' as const },
];

export const PET_PRESETS = [
  {
    id: 'pet-oyen',
    name: 'Oyen',
    species: 'cat' as const,
    furColor: '#e88b42',
    accentColor: '#fce5c8',
    personality: 'cheeky' as const,
    homePos: [-6.8, 8.2] as [number, number],
  },
  {
    id: 'pet-mochi',
    name: 'Mochi',
    species: 'cat' as const,
    furColor: '#f7efe3',
    accentColor: '#d9b594',
    personality: 'sleepy' as const,
    homePos: [6.4, 8.4] as [number, number],
  },
  {
    id: 'pet-comot',
    name: 'Comot',
    species: 'cat' as const,
    furColor: '#45484f',
    accentColor: '#f5f2ec',
    personality: 'cuddly' as const,
    homePos: [-9.2, 2.2] as [number, number],
  },
  {
    id: 'pet-kopi',
    name: 'Kopi',
    species: 'dog' as const,
    furColor: '#9c6b43',
    accentColor: '#e8cfad',
    personality: 'loyal' as const,
    homePos: [8.8, 2.5] as [number, number],
  },
  {
    id: 'pet-boba',
    name: 'Boba',
    species: 'dog' as const,
    furColor: '#e5bc72',
    accentColor: '#fff5e0',
    personality: 'zoomie' as const,
    homePos: [-3.5, 16.5] as [number, number],
  },
  {
    id: 'pet-lulu',
    name: 'Lulu',
    species: 'dog' as const,
    furColor: '#f2ece1',
    accentColor: '#7a5a44',
    personality: 'cuddly' as const,
    homePos: [4.5, 17.0] as [number, number],
  },
];

export const FARM_ANIMAL_PRESETS = [
  { id: 'farm-sapi', name: 'Si Tompok', species: 'cow' as const, color: '#f5f1e8', accentColor: '#3a2d24', homePos: [-23.5, 25.0] as [number, number] },
  { id: 'farm-cocoa', name: 'Coklat', species: 'cow' as const, color: '#8f5d3c', accentColor: '#e8d4bc', homePos: [-26.2, 27.5] as [number, number] },
  { id: 'farm-gebu', name: 'Gebu', species: 'goat' as const, color: '#ebe4d6', accentColor: '#a8947d', homePos: [-21.5, 27.2] as [number, number] },
  { id: 'farm-janggut', name: 'Pak Janggut', species: 'goat' as const, color: '#78685c', accentColor: '#d9cfc5', homePos: [-24.5, 29.0] as [number, number] },
];

export const EDUCATION_RANK: Record<JobDef['minEducation'], number> = {
  none: 0,
  spm_pass: 1,
  spm_good: 2,
  diploma: 3,
  degree: 4,
  honours: 5,
};

export const EDUCATION_LABEL_BM: Record<JobDef['minEducation'], string> = {
  none: 'Tiada Syarat',
  spm_pass: 'Lulus SPM',
  spm_good: 'SPM Cemerlang',
  diploma: 'Diploma',
  degree: 'Ijazah',
  honours: 'Ijazah Kepujian',
};

export const STAGE_LABEL_BM = {
  baby: 'Bayi',
  toddler: 'Anak kecil',
  child: 'Kanak-kanak',
  teen: 'Remaja',
  uni: 'Pelajar Uni',
  adult: 'Dewasa',
  senior: 'Warga Emas',
} as const;

export const RELATION_LABEL_BM = {
  father: 'Ayah',
  mother: 'Ibu',
  brother: 'Abang/Adik Lelaki',
  sister: 'Kakak/Adik Perempuan',
} as const;

export const PET_PERSONALITY_BM = {
  cuddly: 'Manja',
  cheeky: 'Nakal',
  sleepy: 'Kuat Tidur',
  loyal: 'Setia',
  zoomie: 'Lincah',
} as const;

export const LANDMARK_ICONS_BM = {
  house: 'Rumah',
  garden: 'Kebun',
  car: 'Kereta',
  nasi_lemak: 'Nasi Lemak',
  gerai: 'Gerai Makan',
  shoplot: 'Kedai',
  bus_stand: 'Bus Stand',
  school: 'Sekolah',
  library: 'Library',
  masjid: 'Surau',
  police: 'Balai Polis',
  court: 'Mahkamah',
  park: 'Taman',
  farm: 'Ternakan',
  cemetery: 'Taman Kenangan',
} as const;
