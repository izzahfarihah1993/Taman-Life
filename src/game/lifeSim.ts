import {
  BRACKET_INFO,
  CARS,
  CROPS,
  EDUCATION_RANK,
  FARM_ANIMAL_PRESETS,
  GIRL_NAMES,
  GUY_NAMES,
  HAIR_COLORS,
  HOUSES,
  JOBS,
  NEIGHBOUR_PRESETS,
  OUTFIT_COLORS_GIRL,
  OUTFIT_COLORS_GUY,
  PART_TIME_JOBS,
  PET_PRESETS,
  RELATION_LABEL_BM,
  RIDES,
  SKIN_TONES,
  SURNAMES,
  UNI_COURSES,
} from './content';
import {familyMortality,resolvePregnancy} from './lifeCycle';
import {buildTamanMoment} from './tamanMoments';
import { NEIGHBOUR_HOUSES, WORLD_LANDMARKS } from './worldData';
import type {
  ActiveEvent,
  BestRecord,
  CarTier,
  Child,
  ChoiceOption,
  CropId,
  DeathSummary,
  FamilyMember,
  Gender,
  HouseTier,
  InteriorKind,
  JobDef,
  LifeLogEntry,
  LifeStage,
  LifeState,
  Neighbour,
  PartTimeJob,
  RideType,
  SchoolType,
  Spouse,
  TaxBracket,
  UniCourse,
} from './types';

export type Rng = () => number;

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function pick<T>(arr: T[], rng: Rng): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function randInt(min: number, max: number, rng: Rng): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function getChapterForAge(age: number, uniYearsLeft: number): string {
  if (age < 1) return 'Prolog · Selamat Datang, Bayi!';
  if (age < 4) return 'Prolog · Membesar Bersama Keluarga';
  if (age < 13) return 'Bab 1 · Zaman Kanak-Kanak';
  if (age < 18) return 'Bab 2 · Langkah Remaja';
  if (uniYearsLeft > 0) return 'Bab 3 · Menara Gading';
  if (age < 46) return 'Bab 4 · Membina Hidup & Cinta';
  if (age < 70) return 'Bab 5 · Musim Matang';
  return 'Bab 6 · Senja yang Indah';
}

export function getBirthOrderLabel(order: number, familySize: number): string {
  if (familySize === 1) return 'Anak tunggal';
  if (order === 1) return `Anak sulung (${familySize} beradik)`;
  if (order === familySize) return `Anak bongsu (ke-${order} daripada ${familySize})`;
  return `Anak ke-${order} daripada ${familySize}`;
}

export function getSchoolForBracket(
  bracket: TaxBracket,
  rng: Rng,
): { schoolType: SchoolType; schoolLabel: string } {
  if (bracket === 'B40') {
    return { schoolType: 'gov_school', schoolLabel: 'SK / SMK Taman Harmoni (Sekolah Kerajaan)' };
  }
  if (bracket === 'M40') {
    if (rng() < 0.35) {
      return { schoolType: 'budget_private', schoolLabel: 'Akademi Sri Bintang (Swasta Mampu Milik)' };
    }
    return { schoolType: 'gov_school', schoolLabel: 'SK / SMK Taman Harmoni (Sekolah Kerajaan)' };
  }
  if (bracket === 'T20') {
    return { schoolType: 'top_private', schoolLabel: 'Sekolah Antarabangsa Cempaka (Swasta Terbaik)' };
  }
  return { schoolType: 'top_private', schoolLabel: 'Kolej Royal Meridian (Swasta Elit)' };
}

export function getStageForAge(age: number, uniYearsLeft: number): LifeStage {
  if (age < 1) return 'baby';
  if (age < 4) return 'toddler';
  if (age < 13) return 'child';
  if (age < 18) return 'teen';
  if (uniYearsLeft > 0) return 'uni';
  if (age < 60) return 'adult';
  return 'senior';
}

export function getSpmGrade(points: number): {
  grade: string;
  education: JobDef['minEducation'];
} {
  if (points >= 86) return { grade: '9A+ (Cemerlang Terbilang)', education: 'honours' };
  if (points >= 74) return { grade: '8A 1B (Sangat Baik)', education: 'spm_good' };
  if (points >= 58) return { grade: '5A 3B (Kepujian)', education: 'spm_good' };
  if (points >= 40) return { grade: '2A 4C (Lulus Baik)', education: 'spm_pass' };
  return { grade: 'Lulus Sipi-Sipi', education: 'none' };
}

export function getNetWorth(state: LifeState): number {
  const houseVal = HOUSES[state.houseTier].cost;
  const carVal = CARS[state.carTier].cost;
  const rideVal = RIDES.find((r) => r.id === state.ride)?.cost ?? 0;
  const motorVal=state.ownsMotor && state.ride!=='motor' ? (RIDES.find(r=>r.id==='motor')?.cost??0):0;
  return Math.round(state.stats.money + houseVal + carVal + rideVal + motorVal - (state.educationDebt??0));
}

export function addLog(
  state: LifeState,
  text: string,
  tone: LifeLogEntry['tone'] = 'good',
): void {
  state.log.unshift({ age: state.age, text, tone });
  if (state.log.length > 80) state.log.length = 80;
}

function createGardenForHouseTier(tier: HouseTier) {
  const count = HOUSES[tier].plots;
  return Array.from({ length: count }, (_, id) => ({
    id,
    cropId: id === 0 ? ('kangkung' as CropId) : null,
    progress: id === 0 ? 55 : 0,
    watered: id === 0,
  }));
}

export function ensurePrisonerCase(state: LifeState, rng: Rng = Math.random): void {
  if (state.currentJobId !== 'lawyer') return;
  if (state.prisonerCase && !state.prisonerCase.handled) return;
  const suspects = ['Mat Jep', 'Boy Keramat', 'Leman Curi', 'Din Rim', 'Khai Skru'];
  const crimes = [
    'Mencuri motosikal di deretan kedai',
    'Meragut beg di perhentian bas taman',
    'Memecah masuk stor kedai runcit',
    'Menyeludup duit tabung kejiranan',
  ];
  state.prisonerCase = {
    name: pick(suspects, rng),
    crime: pick(crimes, rng),
    fairFee: randInt(3200, 5600, rng),
    bribeOffer: randInt(14000, 24000, rng),
    actuallyGuilty: rng() < 0.65,
    handled: false,
  };
}

export function createInitialLife(
  gender: Gender,
  rng: Rng = Math.random,
  forcedBracket?: TaxBracket,
): LifeState {
  const brackets: TaxBracket[] = ['B40', 'B40', 'M40', 'M40', 'M40', 'T20', 'T20', 'T1'];
  const bracket = forcedBracket ?? pick(brackets, rng);
  const bInfo = BRACKET_INFO[bracket];
  const surname = pick(SURNAMES, rng);
  const firstName = gender === 'guy' ? pick(GUY_NAMES, rng) : pick(GIRL_NAMES, rng);
  const playerName = `${firstName} ${surname}`;
  const familySize = randInt(1, 5, rng);
  const birthOrder = randInt(1, familySize, rng);
  const birthOrderLabel = getBirthOrderLabel(birthOrder, familySize);
  const { schoolType, schoolLabel } = getSchoolForBracket(bracket, rng);

  const skinTone = pick(SKIN_TONES, rng);
  const hairColor = pick(HAIR_COLORS, rng);
  const outfitColor =
    gender === 'guy' ? pick(OUTFIT_COLORS_GUY, rng) : pick(OUTFIT_COLORS_GIRL, rng);

  // Bracket-authentic parent jobs!
  let fatherJob = 'Kerani Syarikat';
  let fatherRoutine: FamilyMember['routine'] = 'work';
  let fatherHome: [number, number] = [-1.5, 4.0];
  let motherJob = 'Guru Tadika';
  let motherRoutine: FamilyMember['routine'] = 'home';
  let motherHome: [number, number] = [1.5, 3.6];

  if (bracket === 'B40') {
    const fPick = rng();
    if (fPick < 0.34) {
      fatherJob = 'Penoreh Getah';
      fatherRoutine = 'work';
      fatherHome = [-14, 22];
    } else if (fPick < 0.67) {
      fatherJob = 'Pemandu Keluarga T1';
      fatherRoutine = 'driver';
      fatherHome = [14.5, 4.8];
    } else {
      fatherJob = 'Pemandu Bas Taman';
      fatherRoutine = 'bus';
      fatherHome = [7.2, 13.8];
    }
    motherJob = 'Peniaga Nasi Lemak Tepi Jalan';
    motherRoutine = 'stall';
    motherHome = [-8.6, 14.3];
  } else if (bracket === 'M40') {
    fatherJob = pick(['Penyelia Kilang', 'Juruteknik', 'Eksekutif Akaun'], rng);
    motherJob = pick(['Guru Sekolah', 'Jururawat Klinik', 'Kerani Kanan'], rng);
  } else if (bracket === 'T20') {
    fatherJob = pick(['Pengurus Projek', 'Arkitek Prinsipal', 'Pengarah Pemasaran'], rng);
    motherJob = pick(['Doktor Pakar', 'Pensyarah Universiti', 'Peguam Kanan'], rng);
  } else {
    fatherJob = pick(['CEO Kumpulan', 'Ahli Perniagaan Hartanah', 'Pengasas Korporat'], rng);
    motherJob = pick(['Pengarah Galeri', 'Usahawan Mewah', 'Pemilik Jenama'], rng);
  }

  const family: FamilyMember[] = [
    {
      id: 'father',
      name: `${pick(GUY_NAMES, rng)} ${surname}`,
      relation: 'father',
      age: randInt(34, 46, rng),
      alive: true,
      skinTone,
      outfitColor: bracket === 'B40' ? '#5c6b57' : '#39556e',
      hairColor,
      gender: 'guy',
      bond: randInt(55, 80, rng),
      jobLabel: fatherJob,
      homePos: fatherHome,
      routine: fatherRoutine,
    },
    {
      id: 'mother',
      name: pick(GIRL_NAMES, rng),
      relation: 'mother',
      age: randInt(31, 43, rng),
      alive: true,
      skinTone: pick(SKIN_TONES, rng),
      outfitColor: bracket === 'B40' ? '#c97e59' : '#a85f78',
      hairColor: pick(HAIR_COLORS, rng),
      gender: 'girl',
      bond: randInt(62, 85, rng),
      jobLabel: motherJob,
      homePos: motherHome,
      routine: motherRoutine,
    },
  ];

  for (let i = 1; i <= familySize; i++) {
    if (i === birthOrder) continue;
    const isBoy = rng() < 0.5;
    const ageDiff = (birthOrder - i) * randInt(2, 3, rng);
    const sibAge = Math.max(4, 7 + ageDiff);
    family.push({
      id: `sib-${i}`,
      name: isBoy ? pick(GUY_NAMES, rng) : pick(GIRL_NAMES, rng),
      relation: isBoy ? 'brother' : 'sister',
      age: sibAge,
      alive: true,
      skinTone,
      outfitColor: isBoy ? pick(OUTFIT_COLORS_GUY, rng) : pick(OUTFIT_COLORS_GIRL, rng),
      hairColor,
      gender: isBoy ? 'guy' : 'girl',
      bond: randInt(40, 72, rng),
      jobLabel: sibAge <= 17 ? 'Pelajar Sekolah' : 'Bekerja',
      homePos: [i % 2 === 0 ? 1.35 : 2.75, 6.2 + (i % 2) * 1.1],
      routine: sibAge <= 17 ? 'school' : 'home',
    });
  }

  // Harder starting relationships so earning 80% / 100% feels awesome!
  const neighbours: Neighbour[] = NEIGHBOUR_PRESETS.map((p, idx) => ({
    id: `n-${idx}`,
    name: p.name,
    gender: p.gender,
    age: p.age,
    role: p.role,
    bracket: p.bracket,
    skinTone: pick(SKIN_TONES, rng),
    outfitColor: p.gender === 'guy' ? pick(OUTFIT_COLORS_GUY, rng) : pick(OUTFIT_COLORS_GIRL, rng),
    hairColor: pick(HAIR_COLORS, rng),
    relationship: randInt(8, 22, rng),
    romance: 0,
    isSingle: p.isSingle,
    isKid: 'isKid' in p ? Boolean(p.isKid) : false,
    isTeen: 'isTeen' in p ? Boolean(p.isTeen) : false,
    dating: false,
    isLdr: false,
    personality: p.personality,
    homePos: p.homePos,
    routine: p.routine,
    talksThisYear: 0,
    houseDoorId: 'houseDoorId' in p ? p.houseDoorId : undefined,
  }));

  const baseSmarts =
    bracket === 'T1' ? 64 : bracket === 'T20' ? 58 : bracket === 'M40' ? 46 : 42;
  const baseHappiness =
    bracket === 'T1' ? 82 : bracket === 'T20' ? 76 : bracket === 'M40' ? 70 : 62;

  const state: LifeState = {
    playerName,
    gender,
    skinTone,
    outfitColor,
    hairColor,
    age: 7,
    yearProgress: 0,
    stage: 'child',
    bracket,
    familySize,
    birthOrder,
    birthOrderLabel,
    schoolType,
    schoolLabel,
    fatherJob,
    motherJob,
    fastTrackedAsrama: false,
    asramaOfferShown: false,
    stats: {
      money: bInfo.startMoney,
      health: 86,
      happiness: baseHappiness,
      smarts: baseSmarts,
      reputation: bracket === 'T1' ? 60 : bracket === 'T20' ? 50 : 38,
      stress: 8,
    },
    spmPoints: baseSmarts - 16, // harder! really need to study well
    spmGrade: null,
    educationLevel: 'none',
    uniCourseId: null,
    uniYearsLeft: 0,
    partTimeJobId: null,
    currentJobId: null,
    jobYears: 0,
    houseTier: bInfo.startHouse,
    carTier: bInfo.startCar,
    ride: 'none',
    ownsMotor: false,
    educationDebt: 0,
    garden: createGardenForHouseTier(bInfo.startHouse),
    harvestsCount: 0,
    family,
    spouses: [],
    exes: [],
    children: [],
    memorials:[],widowed:[],pregnancy:null,lastBabyAttemptAge:null,lastPregnancyEndedAge:null,
    neighbours,
    pets: PET_PRESETS.map((p) => ({
      id: p.id,
      name: p.name,
      species: p.species,
      furColor: p.furColor,
      accentColor: p.accentColor,
      personality: p.personality,
      affection: 15,
      adopted: false,
      petCount: 0,
      homePos: [...p.homePos] as [number, number],
    })),
    farmAnimals: FARM_ANIMAL_PRESETS.map((a) => ({
      id: a.id,
      name: a.name,
      species: a.species,
      color: a.color,
      accentColor: a.accentColor,
      bond: 10,
      fedCount: 0,
      homePos: [...a.homePos] as [number, number],
    })),
    petInteractionsCount: 0,
    activePartnerId: null,
    activeFocusNeighbourId: null,
    activeAffair: null,
    cheatCount: 0,
    isSerialCheater: false,
    theftCount: 0,
    isThief: false,
    criminalRecord: 0,
    jail: {
      inJail: false,
      daysLeft: 0,
      crime: '',
      fineAmount: 0,
      awaitingTrial: false,
      lawyerHired: 'none',
    },
    prisonerCase: null,
    insideInterior: null,
    revengePendingAge: null,
    studyCountThisYear: 0,
    log: [],
    activeEvent: null,
    alive: true,
    deathSummary: null,
    lastToast: null,
    seenEvents: [],
  };

  addLog(
    state,
    `Membesar sebagai ${birthOrderLabel.toLowerCase()} dalam keluarga ${bracket} — Ayah: ${fatherJob}, Ibu: ${motherJob}.`,
    'milestone',
  );
  addLog(state, `Selamat datang ke Tahun 1! Umur 7 tahun, bersekolah di ${schoolLabel}.`, 'good');
  // A generation of neighbours grows up alongside the player.
  for(let i=0;i<16;i++){
    const peer=createCommunityPerson(state,i%2===0?'girl':'guy',6+i%5,false,rng);
    state.neighbours.push(peer);
  }
  // Extra working-age neighbours create activity at the bus stop, shops,
  // park and service district as well as a larger generation of school peers.
  for(let i=0;i<4;i++){
    const resident=createCommunityPerson(state,i%2===0?'girl':'guy',22+i*3,false,rng);
    state.neighbours.push(resident);
  }

  return state;
}

export function canEnterNeighbourHouse(state: LifeState, neighbourId: string): boolean {
  const n = state.neighbours.find((x) => x.id === neighbourId);
  if (!n||n.alive===false) return false;
  return n.relationship >= 80;
}

export function enterInterior(
  state: LifeState,
  kind: InteriorKind,
  label: string,
  neighbourId?: string,
): { ok: boolean; message: string } {
  if (kind === 'neighbour' && neighbourId) {
    const n = state.neighbours.find((x) => x.id === neighbourId);
    if (!n||n.alive===false) return { ok: false, message: 'Jiran tidak ditemui.' };
    if (n.relationship < 80 && !state.spouses.some(sp=>sp.neighbourId===n.id||sp.name===n.name)) {
      const msg = `Perlukan 80% hubungan untuk masuk rumah ${n.name}! (Sekarang ${n.relationship}%)`;
      state.lastToast = msg;
      return { ok: false, message: msg };
    }
  }
  state.insideInterior = { kind, label, neighbourId };
  state.lastToast = `Masuk ke ${label}`;
  return { ok: true, message: `Masuk ke ${label}` };
}

export function exitInterior(state: LifeState): void {
  if (state.jail.inJail) {
    state.lastToast = 'Anda masih dalam tahanan lokap!';
    return;
  }
  state.insideInterior = null;
  state.lastToast = 'Keluar semula ke Taman Harmoni';
}

// The player begins at age seven. Family savings arrive at ages 9, 11, 13, 15 and 17.
// A skipped year (boarding school) still earns each eligible payment just once.
export function awardChildAllowance(state:LifeState,fromAge:number,toAge:number):number{
  if(!state.family.some(f=>f.alive&&(f.relation==='mother'||f.relation==='father')))return 0;
  let total=0;
  for(const age of [9,11,13,15,17]){
    const key=`child-allowance-${age}`;
    if(age<=fromAge||age>toAge||state.seenEvents.includes(key))continue;
    state.seenEvents.push(key);total+=BRACKET_INFO[state.bracket].childAllowance;
  }
  if(total>0){
    state.stats.money+=total;
    const message=`Duit simpanan daripada keluarga: +RM ${total.toLocaleString()}!`;
    state.lastToast=message;addLog(state,message,'good');
  }
  return total;
}

export function applyAsramaFastTrack(state: LifeState): void {
  state.schoolType = 'asrama';
  state.schoolLabel = 'Sekolah Berasrama Penuh (Laluan Pantas)';
  state.fastTrackedAsrama = true;
  const yearsJumped = Math.max(0, 17 - state.age);
  state.age = 17;
  state.yearProgress = 0;
  for (const member of state.family) {
    if(member.alive)member.age += yearsJumped;
  }
  for (const n of state.neighbours) {
    if(n.alive===false)continue;
    n.age += yearsJumped;
    n.isKid=n.age<13; n.isTeen=n.age>=13&&n.age<18;
    if(n.age>=18 && n.age-yearsJumped<18)n.isSingle=true;
    n.talksThisYear = 0;
    updateResidentStage(n);
  }
  state.spmPoints = Math.max(state.spmPoints, 86);
  state.stats.smarts = clamp(state.stats.smarts + 22);
  state.stats.happiness = clamp(state.stats.happiness + 6);
  state.stats.reputation = clamp(state.stats.reputation + 14);
  awardChildAllowance(state,17-yearsJumped,17);
  state.stage = 'teen';
  addLog(
    state,
    'Menamatkan pengajian di asrama penuh dengan disiplin tinggi! Terus melangkah ke usia 17 untuk keputusan SPM.',
    'milestone',
  );
  state.activeEvent = buildSpmResultEvent(state);
}

export function buildSpmResultEvent(state: LifeState): ActiveEvent {
  const { grade, education } = getSpmGrade(state.spmPoints);
  state.spmGrade = grade;
  state.educationLevel = education;
  addLog(state, `Keputusan SPM diumumkan: ${grade} (${state.spmPoints} mata).`, 'milestone');

  const eligibleCourses = UNI_COURSES.filter((c) => state.spmPoints >= c.minSpmScore);
  const options: ChoiceOption[] = [];

  if (eligibleCourses.length > 0) {
    const topCourses = eligibleCourses.slice(0, 3);
    for (const c of topCourses) {
      options.push({
        id: `uni-${c.id}`,
        label: c.name,
        detail: `Pengajian ${c.years} tahun (${c.field}) — buka peluang kerjaya ${c.field === 'Guaman' ? 'Peguam Bela' : c.field}.`,
        hint: `Bayar RM ${tuitionFunding(state,c).ownFee.toLocaleString()}/thn · +${c.smartsBonus} IQ`,
        effect: {
          happiness: 5,
          smarts: c.smartsBonus,
          logText: `Berjaya diterima masuk ke kursus ${c.name}!`,
          logTone: 'milestone',
          toast: `Tahniah! Masuk ${c.name}`,
        },
      });
    }
  }

  options.push({
    id: 'skip-uni',
    label: 'Terus Bekerja',
    detail: 'Cari pengalaman dunia sebenar dan kumpul duit awal tanpa yuran pengajian.',
    hint: '+RM 800 · Bebas Yuran',
    effect: {
      money: 800,
      happiness: 2,
      logText: 'Memilih untuk terus bekerja sebaik tamat SPM.',
      logTone: 'good',
      toast: 'Mula melangkah ke alam kerjaya!',
    },
  });

  return {
    id: 'spm-result',
    kind: 'spm_result',
    chapter: 'Bab 2 · Detik Penentuan',
    title: `Keputusan SPM: ${grade}`,
    subtitle: state.fastTrackedAsrama
      ? 'Segala malam berjaga di dorm akhirnya membuahkan hasil'
      : 'Segala usaha di sekolah & library kini terbentang di depan mata',
    body:
      eligibleCourses.length > 0
        ? 'Sampul putih dari sekolah dibuka dengan tangan sedikit menggigil. Pintu menara gading kini terbuka buat anda — pilih hala tuju masa depan anda.'
        : 'Keputusan tahun ini agak mencabar kerana kurang mengulang kaji. Anda masih boleh mula bekerja jujur dan membina kejayaan dari bawah.',
    options,
  };
}

export function buildUniLdrEvent(state: LifeState): ActiveEvent | null {
  if (!state.activePartnerId) return null;
  const partner = state.neighbours.find((n) => n.id === state.activePartnerId);
  if (!partner) return null;
  return {
    id: `uni-ldr-${state.age}`,
    kind: 'uni_ldr',
    chapter: 'Bab 3 · Dilema Cinta Universiti',
    targetNeighbourId: partner.id,
    title: `Melangkah ke Universiti: Bagaimana dengan ${partner.name}?`,
    subtitle: 'Perpisahan di perhentian bas pada umur 18 tahun',
    body: `Beg sudah tersusun kemas untuk mendaftar ke universiti. ${partner.name} menggenggam tangan anda sambil bertanya perlahan: "Kita boleh bertahan jarak jauh tak, atau lebih baik fokus masa depan masing-masing?"`,
    options: [
      {
        id: 'keep-ldr',
        label: `Kekalkan Cinta Jarak Jauh (LDR)`,
        detail: `Janji setia berhubung setiap malam walau jauh. Ada risiko cemburu dan tekanan belajar.`,
        hint: '+8 Cinta · +6 Stres · Setia',
        effect: {
          action: 'ldr_keep',
          happiness: 4,
          stress: 6,
          reputation: 4,
          logText: `Memilih untuk meneruskan hubungan LDR dengan ${partner.name} sepanjang di universiti.`,
          logTone: 'love',
          toast: `Status LDR bersama ${partner.name}!`,
        },
      },
      {
        id: 'break-up-uni',
        label: 'Putus Cinta dengan Baik',
        detail: 'Akhiri kisah remaja dengan air mata agar masing-masing bebas mengejar impian.',
        hint: '-12 Gembira · +6 IQ · Fokus',
        effect: {
          action: 'ldr_breakup',
          happiness: -12,
          smarts: 6,
          stress: -4,
          logText: `Berpisah secara baik dengan ${partner.name} demi fokus menyambung pengajian di universiti.`,
          logTone: 'warn',
          toast: `Berpisah dengan ${partner.name}`,
        },
      },
    ],
  };
}

export function buildCourtTrialEvent(state: LifeState): ActiveEvent {
  const fine = state.jail.fineAmount;
  return {
    id: `court-trial-${state.age}-${state.theftCount}`,
    kind: 'court_trial',
    chapter: 'Bab Mahkamah · Hari Perbicaraan',
    title: 'Perbicaraan di Mahkamah Daerah',
    subtitle: `Pertuduhan: ${state.jail.crime}`,
    body: 'Setelah beberapa hari di dalam lokap Balai Polis, anda kini dibawa menghadap Hakim Sofia. Pilih peguam untuk membela kes anda di kandang tertuduh!',
    options: [
      {
        id: 'private-lawyer',
        label: 'Upah Peguam Swasta Handal',
        detail: 'Hujah mantap memberi peluang paling cerah untuk dilepaskan dengan denda kecil.',
        hint: '-RM 1,500 · Peluang Bebas Tinggi',
        effect: {
          action: 'court_private_lawyer',
          money: -1500,
          reputation: -4,
          logText: 'Mengupah peguam swasta di mahkamah dan berjaya meringankan hukuman.',
          logTone: 'warn',
        },
      },
      {
        id: 'public-lawyer',
        label: 'Guna Peguam Bantuan Percuma',
        detail: 'Percuma tetapi hujah sederhana; mungkin perlu bayar denda mahkamah.',
        hint: `Denda ~RM ${Math.round(fine * 0.6)}`,
        effect: {
          action: 'court_public_lawyer',
          logText: 'Diwakili peguam bantuan guaman di Mahkamah Daerah.',
          logTone: 'warn',
        },
      },
      {
        id: 'plead-guilty',
        label: 'Mengaku Bersalah & Insaf',
        detail: 'Terima denda penuh dan berjanji tidak mengulangi perbuatan mencuri lagi.',
        hint: `-RM ${fine} · -10 Rep`,
        effect: {
          action: 'court_plead_guilty',
          reputation: -10,
          stress: -6,
          logText: 'Mengaku bersalah di mahkamah dan dibebaskan selepas membayar denda.',
          logTone: 'bad',
        },
      },
    ],
  };
}

export function openLawyerCaseEvent(state: LifeState): { ok: boolean; message: string } {
  if (state.currentJobId !== 'lawyer') {
    return { ok: false, message: 'Anda perlu bekerja sebagai Peguam Bela dahulu!' };
  }
  ensurePrisonerCase(state);
  const pc = state.prisonerCase;
  if (!pc || pc.handled) {
    return { ok: false, message: 'Tiada kes baharu dalam lokap sekarang.' };
  }
  state.activeEvent = {
    id: `lawyer-case-${state.age}-${pc.name}`,
    kind: 'lawyer_case',
    chapter: 'Tugas Peguam Bela · Lokap & Mahkamah',
    title: `Kes Tahanan: ${pc.name}`,
    subtitle: `Pertuduhan: ${pc.crime}`,
    body: `Di balik jeriji lokap Balai Polis, ${pc.name} merayu pembelaan di mahkamah. Namun seseorang berbisik menawarkan rasuah lumayan jika anda menganiaya tertuduh ini.`,
    options: [
      {
        id: 'defend-fair',
        label: 'Bela dengan Adil & Jujur',
        detail: 'Tegakkan keadilan mengikut bukti sebenar di hadapan Hakim Sofia.',
        hint: `+RM ${pc.fairFee.toLocaleString()} · +10 Rep · Aman`,
        effect: {
          action: 'lawyer_defend_fair',
          money: pc.fairFee,
          reputation: 10,
          happiness: 8,
          logText: `Membela ${pc.name} dengan adil di mahkamah dan menjunjung sumpah guaman.`,
          logTone: 'good',
          toast: 'Keadilan ditegakkan!',
        },
      },
      {
        id: 'sabotage',
        label: 'Aniaya Tertuduh (Terima Rasuah!)',
        detail: 'Sembunyikan bukti dan terima tawaran wang gelap.',
        hint: `+RM ${pc.bribeOffer.toLocaleString()} · -24 Rep`,
        effect: {
          action: 'lawyer_sabotage',
          money: pc.bribeOffer,
          reputation: -24,
          stress: 22,
          happiness: -6,
          logText: `Menganiaya anak guam ${pc.name} demi wang rasuah! Suatu dendam hitam mula menyala...`,
          logTone: 'bad',
          toast: 'Wang gelap diterima.',
        },
      },
    ],
  };
  return { ok: true, message: 'Kes mahkamah dibuka!' };
}

export function buildEventForAge(state: LifeState, rng: Rng): ActiveEvent | null {
  const age = state.age;
  const chapter = getChapterForAge(age, state.uniYearsLeft);

  // Revenge ambush for corrupt lawyer!
  if (state.revengePendingAge !== null && age >= state.revengePendingAge) {
    state.revengePendingAge = null;
    return {
      id: `revenge-${age}`,
      kind: 'revenge_ambush',
      chapter: 'Bab Gelap · Pembalasan Dendam',
      title: 'Lorong Sunyi di Belakang Mahkamah',
      subtitle: 'Dendam kes yang pernah dianiaya',
      body: 'Langkah anda terhenti di bawah lampu jalan yang berkelip. Bekas tahanan yang pernah anda aniaya muncul dengan pandangan penuh amarah: "Kerana tipu daya kau, hidup aku hancur!"',
      options: [
        {
          id: 'accept-fate',
          label: 'Cuba Menjelaskan…',
          detail: 'Sudah terlambat untuk menebus pengkhianatan masa lalu.',
          hint: 'Cuba menjelaskan keadaan',
          effect: {
            action: 'revenge_kill',
            logText: 'Riwayat berakhir tragis akibat dendam anak guam yang pernah dianiaya.',
            logTone: 'bad',
          },
        },
      ],
    };
  }

  // Tawaran asrama penuh umur 13
  if (
    !state.asramaOfferShown &&
    !state.fastTrackedAsrama &&
    age === 13 &&
    state.schoolType !== 'asrama'
  ) {
    state.asramaOfferShown = true;
    return {
      id: 'asrama-offer-13',
      kind: 'asrama_offer',
      chapter,
      title: 'Surat Tawaran Asrama Penuh',
      subtitle: 'Posmen Pak Cik Samad mengetuk pintu pagi itu',
      body: 'Satu sampul rasmi tiba dengan tawaran ke Sekolah Berasrama Penuh. Jika pergi, hidup terus melonjak ke usia 17 tahun dengan keputusan SPM cemerlang — atau kekal di taman ini bersama keluarga, sekolah & percintaan remaja.',
      options: [
        {
          id: 'take-asrama',
          label: 'Masuk Asrama Penuh',
          detail: 'Terus tamat di usia 17 tahun dengan keputusan SPM cemerlang.',
          hint: 'Laluan Pantas · SPM A+',
          effect: {
            action: 'asrama_fast_track',
            logText: 'Menerima tawaran ke Sekolah Berasrama Penuh.',
            logTone: 'milestone',
          },
        },
        {
          id: 'stay-school',
          label: 'Kekal di Sekolah Taman',
          detail: 'Teruskan kehidupan remaja 13–17 tahun bersama kawan & pasangan.',
          hint: '+6 Gembira · Main Penuh',
          effect: {
            happiness: 6,
            logText: 'Memilih untuk membesar bersama keluarga di taman harmoni.',
            logTone: 'good',
            toast: 'Kekal membesar di taman!',
          },
        },
      ],
    };
  }

  // Keputusan SPM umur 17
  if (age === 17 && !state.spmGrade) {
    return buildSpmResultEvent(state);
  }

  // Peristiwa zaman sekolah & remaja (8–16)
  if (age >= 8 && age <= 16 && !state.fastTrackedAsrama) {
    if (age === 11 && !state.seenEvents.includes('bully-11')) {
      state.seenEvents.push('bully-11');
      if (rng() < 0.52) {
        return {
          id: 'bully-victim',
          kind: 'bully_victim',
          chapter,
          title: 'Dihalang di Belakang Kantin',
          subtitle: 'Ujian keberanian di sekolah',
          body: 'Seorang budak senior menghalang jalan anda sambil mentertawakan kasut sekolah anda. "Bagi duit rehat kau," katanya di depan kawan-kawan.',
          options: [
            {
              id: 'tell-teacher',
              label: 'Lapor pada Cikgu Disiplin',
              detail: 'Pilih jalan bijak dan tenang agar masalah selesai tanpa bergaduh.',
              hint: '+IQ · +Rep · +5 SPM',
              effect: {
                smarts: 4,
                reputation: 5,
                happiness: 3,
                spmPoints: 5,
                logText: 'Berani melaporkan kejadian buli kepada guru disiplin.',
                logTone: 'good',
              },
            },
            {
              id: 'stand-up',
              label: 'Tepis & Berani Melawan',
              detail: 'Tunjukkan anda tidak mudah dipijak, walaupun berisiko cedera.',
              hint: '+10 Rep · -6 Sihat',
              effect: {
                reputation: 10,
                health: -6,
                happiness: 5,
                logText: 'Berani mempertahankan diri daripada pembuli di belakang kantin.',
                logTone: 'warn',
              },
            },
            {
              id: 'give-money',
              label: 'Serahkan Duit Rehat',
              detail: 'Pulang ke kelas dengan perut berkeroncong dan hati kecil.',
              hint: '-RM 60 · -10 Gembira',
              effect: {
                money: -60,
                happiness: -10,
                stress: 10,
                spmPoints: -4,
                logText: 'Terpaksa menyerahkan duit belanja kepada pembuli.',
                logTone: 'bad',
              },
            },
            {
              id: 'share-food',
              label: 'Kongsi Kuih dengan Tenang',
              detail: 'Kadang kala pembuli cuma perlukan seorang kawan yang sudi mendengar.',
              hint: '+8 Gembira · +8 Rep',
              effect: {
                happiness: 8,
                reputation: 8,
                smarts: 2,
                spmPoints: 3,
                logText: 'Melembutkan hati pembuli dengan berkongsi kuih dari rumah.',
                logTone: 'love',
              },
            },
          ],
        };
      }
      return {
        id: 'bully-perp',
        kind: 'bully_perpetrator',
        chapter,
        title: 'Geng Ajak Sorok Beg Budak Baharu',
        subtitle: 'Pilihan hati nurani',
        body: 'Kawan rapat mengajak anda sorok beg pelajar baharu. "Jom sebelum perhimpunan!" bisik mereka.',
        options: [
          {
            id: 'be-kind',
            label: 'Pertahankan & Jadi Kawan Dia',
            detail: 'Tegas menolak ajakan buruk dan temani budak baharu ke kelas.',
            hint: '+8 Gembira · +8 Rep · +6 SPM',
            effect: {
              happiness: 8,
              reputation: 8,
              smarts: 3,
              spmPoints: 6,
              logText: 'Menolak untuk membuli dan mendapat seorang sahabat setia.',
              logTone: 'good',
            },
          },
          {
            id: 'walk-away',
            label: 'Berlalu Pergi Diam-Diam',
            detail: 'Tidak mahu terlibat tetapi tidak juga berani menegur.',
            hint: '-2 Rep · +2 Stres',
            effect: {
              reputation: -2,
              stress: 2,
              logText: 'Berlalu pergi kerana tidak mahu mencetuskan pergaduhan.',
              logTone: 'warn',
            },
          },
          {
            id: 'tell-prefect',
            label: 'Beritahu Pengawas Bertugas',
            detail: 'Hentikan rancangan sebelum pelajar baharu itu sedih.',
            hint: '+6 Rep · +4 SPM',
            effect: {
              reputation: 6,
              spmPoints: 4,
              smarts: 2,
              logText: 'Menyelamatkan pelajar baharu dengan memaklumkan pengawas.',
              logTone: 'good',
            },
          },
          {
            id: 'join-bully',
            label: 'Ikut Sorok Beg Dia',
            detail: 'Gelak tawa sekejap, tetapi akhirnya dipanggil ke bilik pengetua.',
            hint: '-14 Rep · -10 SPM',
            effect: {
              happiness: -4,
              reputation: -14,
              stress: 12,
              spmPoints: -10,
              logText: 'Ikut membuli pelajar baharu dan dikenakan tindakan disiplin.',
              logTone: 'bad',
            },
          },
        ],
      };
    }

    if (age === 9 || age === 14 || age === 16) {
      const eventId = `bracket-${age}`;
      if (!state.seenEvents.includes(eventId)) {
        state.seenEvents.push(eventId);
        return buildBracketSchoolEvent(state, age);
      }
    }

    if (age === 10 || age === 12 || age === 15) {
      const eventId = `study-${age}`;
      if (!state.seenEvents.includes(eventId)) {
        state.seenEvents.push(eventId);
        return {
          id: eventId,
          kind: 'school',
          chapter,
          title: age === 15 ? 'Debaran Peperiksaan Percubaan' : 'Petang Lepas Loceng Sekolah',
          subtitle: state.schoolLabel,
          body: 'Loceng tamat sekolah berdering nyaring. Bagaimana anda mengisi waktu petang tahun ini? Ingat, masuk universiti perlukan keputusan yang benar-benar kuat!',
          options: [
            {
              id: 'study-hard',
              label: 'Tekun Ulang Kaji di Library',
              detail: 'Selesaikan latihan satu demi satu hingga betul-betul faham.',
              hint: '+11 SPM · +6 IQ · +6 Stres',
              effect: {
                smarts: 6,
                spmPoints: 11,
                stress: 6,
                happiness: -2,
                logText: 'Gigih mengulang kaji pelajaran di perpustakaan selepas sekolah.',
                logTone: 'good',
              },
            },
            {
              id: 'balanced',
              label: 'Berkebun & Nota Ringkas',
              detail: 'Keseimbangan antara kesihatan badan dan akademik.',
              hint: '+5 SPM · +5 Sihat · +6 Gembira',
              effect: {
                smarts: 2,
                spmPoints: 5,
                health: 5,
                happiness: 6,
                logText: 'Menyeimbangkan masa belajar dengan berkebun.',
                logTone: 'good',
              },
            },
            {
              id: 'group-study',
              label: 'Belajar di Gerai Bersama Kawan',
              detail: 'Bertukar nota sambil kongsi teh tarik suam.',
              hint: '+7 SPM · +5 Gembira',
              effect: {
                smarts: 3,
                spmPoints: 7,
                happiness: 5,
                reputation: 3,
                logText: 'Belajar berkumpulan bersama rakan di gerai.',
                logTone: 'good',
              },
            },
            {
              id: 'ponteng',
              label: 'Ponteng & Lepak Kafe Siber',
              detail: 'Seronok seketika, tetapi buku latihan terus terbiar.',
              hint: '-12 SPM · +9 Gembira · -6 Rep',
              effect: {
                happiness: 9,
                smarts: -4,
                spmPoints: -12,
                reputation: -6,
                money: -90,
                logText: 'Ponteng kelas dan lepak di luar.',
                logTone: 'bad',
              },
            },
          ],
        };
      }
    }
  }

  // Life isn't just relationship drama: celebrate steady marriages too.
  const anniversary=state.spouses.find(sp=>age-sp.marriedAtAge>=5&&(age-sp.marriedAtAge)%5===0);
  if(anniversary){
    return {
      id:`anniversary-${anniversary.id}-${age}`,kind:'marriage_drama',chapter,targetSpouseId:anniversary.id,
      title:`Selamat Ulang Tahun ke-${age-anniversary.marriedAtAge}!`,
      subtitle:`Kenangan bersama ${anniversary.name}`,
      body:`${anniversary.name} mengajak meraikan hari istimewa. Bagaimana hendak mengisi masa bersama?`,
      options:[
        {id:'picnic',label:'Piknik di Taman Harmoni',detail:'Bawa bekal dari rumah dan imbau kenangan.',hint:'Percuma · +8 Kepercayaan',effect:{action:'anniversary',happiness:8,stress:-5,logText:`Meraikan ulang tahun bersama ${anniversary.name} di taman.`,logTone:'love'}},
        ...(state.stats.money>=180?[{id:'dinner',label:'Makan Malam Istimewa',detail:'Raikan dengan hidangan kegemaran di kedai taman.',hint:'RM 180 · +12 Kepercayaan',effect:{action:'anniversary' as const,money:-180,happiness:12,stress:-7,logText:`Meraikan ulang tahun bersama ${anniversary.name} di restoran.`,logTone:'love' as const}}]:[]),
      ],
    };
  }

  // Each spouse has their own temperament and level of relationship security.
  const cheater=age>=28&&age<=75?state.spouses.find(sp=>rng()<infidelityRisk(sp,age)):undefined;
  if(cheater){
    cheater.lastConflictAge=age;
    return {
      id: `spouse-cheat-${age}`,
      kind: 'spouse_cheated',
      chapter,
      targetSpouseId: cheater.id,
      title: `Rahsia ${cheater.name} Terbongkar`,
      subtitle: 'Berita pilu dari kafe hujung pekan',
      body: `Seorang jiran ternampak ${cheater.name} berpegangan tangan dengan orang lain. Dia merayu agar diberi peluang kedua.`,
      options: [
        {
          id: 'forgive',
          label: 'Beri Peluang Kedua',
          detail: 'Cuba bina semula kepercayaan yang retak demi keluarga.',
          hint: '-14 Gembira · Kekal Berkahwin',
          effect: {
            action: 'forgive_spouse',
            happiness: -14,
            stress: 12,
            reputation: -3,
            logText: `Memilih untuk memaafkan ${cheater.name}.`,
            logTone: 'warn',
          },
        },
        {
          id: 'divorce',
          label: 'Berpisah dengan Tegas',
          detail: 'Akhiri perkahwinan ini dan rekod dalam log bekas pasangan.',
          hint: 'Masuk Log Bekas · +6 Rep',
          effect: {
            action: 'divorce_cheater',
            happiness: -8,
            stress: 6,
            reputation: 6,
            money: -Math.min(Math.round(state.stats.money * 0.12), 18000),
            logText: `Bercerai dengan ${cheater.name} selepas kecurangannya terbongkar.`,
            logTone: 'bad',
          },
        },
      ],
    };
  }

  // Dugaan curang (serial cheater path!)
  if (state.spouses.length > 0 && age >= 27 && age <= 56 && rng() < (state.isSerialCheater ? 0.04 : 0.012)) {
    const admirer = state.gender === 'guy' ? pick(GIRL_NAMES, rng) : pick(GUY_NAMES, rng);
    return {
      id: `temptation-${age}`,
      kind: 'marriage_drama',
      chapter,
      title: 'Mesej Tengah Malam di Telefon',
      subtitle: state.isSerialCheater ? 'Tabiat kaki curang memanggil lagi…' : 'Ujian kesetiaan hati',
      body: `${admirer} menghantar mesej manis mengajak makan malam rahsia di luar bandar.`,
      options: [
        {
          id: 'stay-loyal',
          label: 'Sekat & Kekal Setia',
          detail: 'Tutup telefon dan pilih ketenangan jiwa bersama keluarga.',
          hint: '+6 Gembira · +6 Rep',
          effect: {
            happiness: 6,
            reputation: 6,
            stress: -4,
            logText: 'Kekal setia kepada pasangan dan menolak godaan.',
            logTone: 'love',
          },
        },
        {
          id: 'cheat-secret',
          label: `Rahsiakan Hubungan dengan ${admirer}`,
          detail: 'Teruskan perbualan secara rahsia.',
          hint: '-14 Rep · +18 Stres',
          effect: {
            action: 'start_affair',
            happiness: 4,
            stress: 18,
            reputation: -14,
            money: -1200,
            logText: `Memulakan hubungan sulit dengan ${admirer}.`,
            logTone: 'bad',
            toast: 'Hubungan rahsia bermula…',
          },
        },
      ],
    };
  }

  // Pilihan kesihatan usia 46+
  if (age >= 46 && rng() < 0.28) {
    return {
      id: `health-choice-${age}`,
      kind: 'health_scare',
      chapter,
      title: age >= 70 ? 'Pemeriksaan di Serambi Senja' : 'Isyarat Kesihatan Usia Pertengahan',
      subtitle: 'Pilihan dari umur 46 tahun menentukan panjang usia anda',
      body:
        age >= 70
          ? 'Lutut mula terasa ngilu. Doktor menasihati agar terus menjaga pemakanan jika ingin menyentuh usia 101 tahun.'
          : 'Kepala terasa berpusing ketika menyiram pokok. Tabiat buruk boleh memendekkan langkah kehidupan.',
      options: [
        {
          id: 'healthy-habit',
          label: 'Jalan Pagi & Rawatan Klinik',
          detail: 'Jaga diri dengan penuh kasih sayang untuk menemani keluarga.',
          hint: '-RM 600 · +14 Sihat · -12 Stres',
          effect: {
            money: -600,
            health: 14,
            stress: -12,
            happiness: 6,
            logText: 'Konsisten berjalan pagi dan menjaga pemakanan sihat.',
            logTone: 'good',
          },
        },
        {
          id: 'ignore-doctor',
          label: 'Abaikan & Makan Lewat Malam',
          detail: 'Teruskan gaya hidup kurang sihat walaupun badan memberi amaran.',
          hint: '-14 Sihat · +10 Stres',
          effect: {
            health: -14,
            stress: 10,
            happiness: 3,
            logText: 'Mengabaikan nasihat doktor.',
            logTone: 'bad',
          },
        },
      ],
    };
  }

  if(age>=4&&rng()<.38)return buildTamanMoment(state,rng);
  return null;
}

function buildBracketSchoolEvent(state: LifeState, age: number): ActiveEvent {
  const chapter = getChapterForAge(age, state.uniYearsLeft);
  if (state.bracket === 'B40') {
    return {
      id: `bracket-${age}`,
      kind: 'school',
      chapter,
      title: 'Subuh di Gerai Nasi Lemak Ibu',
      subtitle: 'Pagi di Taman Harmoni',
      body: 'Ibu membungkus nasi lemak daun pisang di tepi jalan sebelum subuh. "Nak tolong ibu berniaga sekejap, atau terus ke library?"',
      options: [
        {
          id: 'help-and-study',
          label: 'Bantu Ibu & Belajar Malam',
          detail: 'Penat terasa, tetapi hati puas melihat senyuman ibu.',
          hint: '+RM 350 · +8 SPM · +6 Rep',
          effect: {
            money: 350,
            spmPoints: 8,
            smarts: 4,
            health: -4,
            reputation: 6,
            logText: 'Membantu gerai nasi lemak ibu sambil tekun mengulang kaji.',
            logTone: 'good',
          },
        },
        {
          id: 'focus-library',
          label: 'Terus ke Perpustakaan Awam',
          detail: 'Ibu mengangguk faham, berharap kejayaan anda mengubah nasib keluarga.',
          hint: '+12 SPM · +6 IQ',
          effect: {
            spmPoints: 12,
            smarts: 6,
            happiness: 2,
            logText: 'Menghabiskan masa petang di perpustakaan awam.',
            logTone: 'good',
          },
        },
        {
          id: 'sell-school',
          label: 'Jual Nasi Lemak di Sekolah',
          detail: 'Belajar berniaga dari kecil dengan pelanggan kawan sekelas.',
          hint: '+RM 480 · +4 Rep',
          effect: {
            money: 480,
            reputation: 4,
            spmPoints: 2,
            happiness: 4,
            logText: 'Membantu menjual nasi lemak ibu di koperasi sekolah.',
            logTone: 'good',
          },
        },
        {
          id: 'slacking',
          label: 'Tatal Telefon & Tidur Awal',
          detail: 'Lupa pada jadual ulang kaji.',
          hint: '-10 SPM · +4 Sihat',
          effect: {
            spmPoints: -10,
            health: 4,
            happiness: 4,
            logText: 'Terleka bermain telefon.',
            logTone: 'bad',
          },
        },
      ],
    };
  }

  if (state.bracket === 'M40') {
    return {
      id: `bracket-${age}`,
      kind: 'school',
      chapter,
      title: 'Tuisyen Hujung Minggu atau Permainan Video?',
      subtitle: 'Dilema remaja M40',
      body: 'Ibu bapa menawarkan pakej tuisyen intensif hujung minggu. Pada masa sama, permainan video kegemaran ramai baru dilancarkan.',
      options: [
        {
          id: 'take-tuition',
          label: 'Hadiri Tuisyen Hujung Minggu',
          detail: 'Kuasai topik sukar lebih awal.',
          hint: '+11 SPM · +6 IQ · -RM 250',
          effect: {
            money: -250,
            spmPoints: 11,
            smarts: 6,
            logText: 'Menyertai kelas tuisyen hujung minggu.',
            logTone: 'good',
          },
        },
        {
          id: 'self-study',
          label: 'Ulang Kaji Sendiri di Library',
          detail: 'Simpan duit sambil tetap berdisiplin.',
          hint: '+8 SPM · +4 IQ',
          effect: {
            spmPoints: 8,
            smarts: 4,
            reputation: 2,
            logText: 'Berdisiplin belajar sendiri di library.',
            logTone: 'good',
          },
        },
        {
          id: 'split-time',
          label: 'Bahagi Masa Belajar & Main',
          detail: 'Kurang tekanan dan kawan pun makin rapat.',
          hint: '+3 SPM · +7 Gembira',
          effect: {
            spmPoints: 3,
            happiness: 7,
            stress: -4,
            logText: 'Seimbangkan belajar dan hiburan.',
            logTone: 'good',
          },
        },
        {
          id: 'buy-game',
          label: 'Beli Permainan Video Baharu',
          detail: 'Seronok sepanjang malam, markah sedikit goyah.',
          hint: '+12 Gembira · -9 SPM · -RM 220',
          effect: {
            money: -220,
            happiness: 12,
            spmPoints: -9,
            logText: 'Terleka bermain permainan video baharu.',
            logTone: 'warn',
          },
        },
      ],
    };
  }

  return {
    id: `bracket-${age}`,
    kind: 'school',
    chapter,
    title: state.bracket === 'T1' ? 'Program Kepimpinan Luar Negara' : 'Kem Debat & Undang-Undang',
    subtitle: `Peluang keluarga ${state.bracket}`,
    body: 'Keluarga menawarkan tajaan penuh ke kem pengayaan berprestij hujung minggu.',
    options: [
      {
        id: 'go-camp',
        label: 'Sertai & Bina Rangkaian Hebat',
        detail: 'Tingkatkan keyakinan diri dan peluang ke universiti.',
        hint: '+13 SPM · +7 IQ · +8 Rep',
        effect: {
          spmPoints: 13,
          smarts: 7,
          reputation: 8,
          happiness: 4,
          logText: `Menyerlah dalam kem pengayaan ${state.bracket}.`,
          logTone: 'good',
        },
      },
      {
        id: 'volunteer-camp',
        label: 'Program Sukarelawan Belia',
        detail: 'Belajar erti memberi kepada masyarakat.',
        hint: '+7 SPM · +10 Rep',
        effect: {
          spmPoints: 7,
          reputation: 10,
          happiness: 6,
          logText: 'Menyertai program sukarelawan belia.',
          logTone: 'love',
        },
      },
      {
        id: 'rest-resort',
        label: 'Bercuti Tenang di Villa',
        detail: 'Segarkan minda sebelum musim peperiksaan.',
        hint: '+8 Gembira · +5 Sihat',
        effect: {
          happiness: 8,
          health: 5,
          stress: -6,
          logText: 'Berehat santai bersama keluarga di villa.',
          logTone: 'good',
        },
      },
      {
        id: 'party-hard',
        label: 'Anjur Parti Mewah',
        detail: 'Malam meriah, pelajaran tertinggal.',
        hint: '-RM 900 · +13 Gembira · -11 SPM',
        effect: {
          money: -900,
          happiness: 13,
          spmPoints: -11,
          reputation: 2,
          logText: 'Ponteng kem untuk berparti.',
          logTone: 'warn',
        },
      },
    ],
  };
}

export function resolveEventOption(
  state: LifeState,
  optionId: string,
  rng: Rng = Math.random,
): void {
  const ev = state.activeEvent;
  if (!ev) return;
  const opt = ev.options.find((o) => o.id === optionId);
  if (!opt) return;

  const eff = opt.effect;
  state.activeEvent = null;

  if (ev.kind === 'spm_result' && opt.id.startsWith('uni-')) {
    const courseId = opt.id.replace('uni-', '');
    const course = UNI_COURSES.find((c) => c.id === courseId);
    if (course) {
      state.uniCourseId = course.id;
      state.uniYearsLeft = course.years;
      state.stage = 'uni';
    }
  }

  if (eff.action === 'asrama_fast_track') {
    applyAsramaFastTrack(state);
    return;
  }

  if (eff.action === 'ldr_keep' && ev.targetNeighbourId) {
    const p = state.neighbours.find((x) => x.id === ev.targetNeighbourId);
    if (p) {
      p.isLdr = true;
      p.romance = clamp(p.romance + 8);
    }
  }

  if (eff.action === 'ldr_breakup' && ev.targetNeighbourId) {
    const p = state.neighbours.find((x) => x.id === ev.targetNeighbourId);
    if (p) {
      p.dating = false;
      p.isLdr = false;
      p.romance = clamp(p.romance - 45);
      p.relationship = clamp(p.relationship - 20);
    }
    state.activePartnerId = null;
  }

  if(eff.action==='anniversary'&&ev.targetSpouseId){
    const sp=state.spouses.find(s=>s.id===ev.targetSpouseId);
    if(sp){const gain=opt.id==='dinner'?12:8;sp.trust=clamp(sp.trust+gain);sp.affection=clamp(sp.affection+gain);}
  }

  if (eff.action === 'forgive_spouse' && ev.targetSpouseId) {
    const sp = state.spouses.find((s) => s.id === ev.targetSpouseId);
    if (sp) {
      sp.cheatedCount += 1;
      sp.trust = clamp(sp.trust - 30);
      sp.affection = clamp(sp.affection - 10);
    }
  }

  if (eff.action === 'divorce_cheater' && ev.targetSpouseId) {
    divorceSpouse(
      state,
      ev.targetSpouseId,
      ev.kind === 'affair_caught' ? 'Kecurangan terbongkar' : 'Pasangan curang',
    );
    state.activeAffair = null;
  }

  if (eff.action === 'start_affair') {
    const name = state.gender === 'guy' ? pick(GIRL_NAMES, rng) : pick(GUY_NAMES, rng);
    state.activeAffair = { name, startedAtAge: state.age };
    state.cheatCount += 1;
    if (state.cheatCount >= 2) {
      state.isSerialCheater = true;
    }
    for (const sp of state.spouses) {
      sp.trust = clamp(sp.trust - 14);
    }
  }

  if (eff.action === 'end_affair') {
    state.activeAffair = null;
    for (const sp of state.spouses) {
      sp.trust = clamp(sp.trust - 25);
      sp.affection = clamp(sp.affection - 16);
    }
  }

  if (eff.action === 'court_private_lawyer') {
    state.jail.inJail = false;
    state.jail.awaitingTrial = false;
    state.jail.daysLeft = 0;
    state.insideInterior = null;
    if (rng() < 0.78) {
      state.lastToast = 'Peguam berjaya! Anda dibebaskan tanpa denda.';
    } else {
      const reduced = Math.round(state.jail.fineAmount * 0.4);
      state.stats.money = Math.max(0, state.stats.money - reduced);
      state.lastToast = `Diringankan: denda RM ${reduced}.`;
    }
  }

  if (eff.action === 'court_public_lawyer') {
    state.jail.inJail = false;
    state.jail.awaitingTrial = false;
    state.jail.daysLeft = 0;
    state.insideInterior = null;
    const fine = Math.round(state.jail.fineAmount * 0.6);
    state.stats.money = Math.max(0, state.stats.money - fine);
    state.stats.reputation = clamp(state.stats.reputation - 8);
    state.lastToast = `Dibebaskan dengan denda RM ${fine}.`;
  }

  if (eff.action === 'court_plead_guilty') {
    state.jail.inJail = false;
    state.jail.awaitingTrial = false;
    state.jail.daysLeft = 0;
    state.insideInterior = null;
    state.stats.money = Math.max(0, state.stats.money - state.jail.fineAmount);
    state.criminalRecord += 1;
    state.lastToast = `Dibebaskan selepas bayar denda RM ${state.jail.fineAmount}.`;
  }

  if (eff.action === 'lawyer_defend_fair' && state.prisonerCase) {
    state.prisonerCase.handled = true;
  }

  if (eff.action === 'lawyer_sabotage' && state.prisonerCase) {
    state.prisonerCase.handled = true;
    state.revengePendingAge = state.age + randInt(1, 2, rng);
  }

  if (eff.action === 'revenge_kill') {
    addLog(state, eff.logText, 'bad');
    triggerDeath(state, 'murdered');
    return;
  }

  if (eff.money) state.stats.money = Math.round(state.stats.money + eff.money);
  if (eff.health) state.stats.health = clamp(state.stats.health + eff.health);
  if (eff.happiness) state.stats.happiness = clamp(state.stats.happiness + eff.happiness);
  if (eff.smarts) state.stats.smarts = clamp(state.stats.smarts + eff.smarts);
  if (eff.reputation) state.stats.reputation = clamp(state.stats.reputation + eff.reputation);
  if (eff.stress) state.stats.stress = clamp(state.stats.stress + eff.stress);
  if (eff.spmPoints) state.spmPoints = clamp(state.spmPoints + eff.spmPoints);

  addLog(state, eff.logText, eff.logTone ?? 'good');
  if (eff.toast) state.lastToast = eff.toast;

  if (state.age >= 46 && state.stats.health <= 0) {
    triggerDeath(state, 'early_death');
  }
}

export function getEligibleUniCourses(state: LifeState): UniCourse[] {
  return UNI_COURSES.filter((c) => state.spmPoints >= c.minSpmScore);
}

export function getEligibleJobs(state: LifeState): JobDef[] {
  const rank = EDUCATION_RANK[state.educationLevel];
  return JOBS.filter((j) => rank >= EDUCATION_RANK[j.minEducation]);
}

export function selectJob(state: LifeState, jobId: string): boolean {
  const job = JOBS.find((j) => j.id === jobId);
  if (!job) return false;
  if (EDUCATION_RANK[state.educationLevel] < EDUCATION_RANK[job.minEducation]) return false;
  state.currentJobId = job.id;
  state.jobYears = 0;
  state.stats.happiness = clamp(state.stats.happiness + 4);
  state.lastToast = `Diterima kerja sebagai ${job.title}!`;
  if (job.id === 'lawyer') {
    ensurePrisonerCase(state);
    state.lastToast = 'Kini Peguam Bela! Lawat Balai Polis / Mahkamah untuk kes lokap.';
  }
  addLog(
    state,
    `Memulakan kerjaya sebagai ${job.title} (RM ${job.salaryPerYear.toLocaleString()}/tahun).`,
    'milestone',
  );
  return true;
}

export function partTimeRequirement(state:LifeState,job:PartTimeJob): string | null {
  if(state.age<job.minAge)return `Umur ${job.minAge}+ diperlukan`;
  if(state.jail.inJail)return 'Tidak boleh bekerja semasa dalam lokap';
  if(job.requiresMotor&&!state.ownsMotor)return 'Perlu memiliki motosikal (bukan basikal/skuter elektrik)';
  if(job.minSpm!==undefined&&(!state.spmGrade||state.spmPoints<job.minSpm))return `Perlu keputusan SPM ≥${job.minSpm}`;
  if(job.minSmarts!==undefined&&state.stats.smarts<job.minSmarts)return `Perlu IQ ≥${job.minSmarts}`;
  return null;
}
export function partTimeNetPay(job:PartTimeJob):number{
  return job.payPerYear-(job.expensesPerYear??0);
}
export function selectPartTimeJob(state: LifeState, partTimeId: string | null): boolean {
  if(partTimeId===null){state.partTimeJobId=null;state.lastToast='Tamat kerja sambilan';return true;}
  const pt=PART_TIME_JOBS.find(p=>p.id===partTimeId);
  if(!pt){state.lastToast='Kerja sambilan tidak ditemui';return false;}
  const lock=partTimeRequirement(state,pt);
  if(lock){state.lastToast=lock;return false;}
  state.partTimeJobId=pt.id;
  state.lastToast=`Kerja sambilan: ${pt.name} · RM ${partTimeNetPay(pt).toLocaleString()}/tahun bersih`;
  addLog(state,`Mengambil kerja sambilan sebagai ${pt.name} (+RM ${partTimeNetPay(pt).toLocaleString()}/tahun bersih).`,'good');
  return true;
}
export function tuitionFunding(state:LifeState,course:UniCourse):{paidByFamily:number;scholarship:number;ownFee:number}{
  const hasParent=state.family.some(f=>f.alive&&(f.relation==='mother'||f.relation==='father'));
  const paidByFamily=Math.round(course.tuitionPerYear*(hasParent?BRACKET_INFO[state.bracket].tuitionSupport:0));
  const remaining=course.tuitionPerYear-paidByFamily;
  const scholarship=(state.bracket==='B40'||!hasParent)?Math.round(remaining*(state.spmPoints>=86?1:state.spmPoints>=74?.5:0)):0;
  return {paidByFamily,scholarship,ownFee:remaining-scholarship};
}
export function projectedSalary(state:LifeState,job:JobDef):number{
  return Math.round(job.salaryPerYear*(1+Math.min(.45,(state.currentJobId===job.id?state.jobYears:0)*.04)+(state.bracket==='T1'?.10:state.bracket==='T20'?.06:0)));
}

export function upgradeHouse(state: LifeState, tier: HouseTier): boolean {
  const def = HOUSES[tier];
  if (!def || tier <= state.houseTier) return false;
  if (state.stats.money < def.cost) return false;
  state.stats.money -= def.cost;
  state.houseTier = tier;
  // Expand garden plots automatically!
  while (state.garden.length < def.plots) {
    state.garden.push({
      id: state.garden.length,
      cropId: null,
      progress: 0,
      watered: false,
    });
  }
  state.stats.happiness = clamp(state.stats.happiness + def.happinessBonus);
  state.stats.reputation = clamp(state.stats.reputation + def.reputationBonus);
  state.lastToast = `Berpindah ke ${def.name}! (${def.plots} batas kebun)`;
  addLog(state, `Menaik taraf kediaman ke ${def.name} (RM ${def.cost.toLocaleString()}).`, 'milestone');
  return true;
}

export function upgradeCar(state: LifeState, tier: CarTier): boolean {
  const def = CARS[tier];
  if (!def || tier <= state.carTier) return false;
  if (state.stats.money < def.cost) return false;
  state.stats.money -= def.cost;
  state.carTier = tier;
  state.stats.happiness = clamp(state.stats.happiness + def.happinessBonus);
  state.stats.reputation = clamp(state.stats.reputation + def.reputationBonus);
  state.lastToast = `Membeli ${def.name}!`;
  addLog(state, `Membeli kereta ${def.name} (RM ${def.cost.toLocaleString()}).`, 'milestone');
  return true;
}

export function buyRide(state: LifeState, ride: RideType): boolean {
  const def = RIDES.find((r) => r.id === ride);
  if (!def || state.ride === ride) return false;
  if(ride==='motor'&&state.age<18){state.lastToast='Motosikal tersedia pada umur 18 tahun ke atas.';return false;}
  const price=ride==='motor'&&state.ownsMotor?0:def.cost;
  if (state.stats.money < price) {state.lastToast=`Perlu RM ${price.toLocaleString()} untuk ${def.name}.`;return false;}
  state.stats.money -= price;
  if(ride==='motor')state.ownsMotor=true;
  state.ride = ride;
  state.stats.happiness = clamp(state.stats.happiness + 6);
  state.stats.health = clamp(state.stats.health + (ride === 'bike' ? 5 : 2));
  state.lastToast = `Kini menunggang ${def.name}!`;
  addLog(state, `Membeli ${def.name} untuk berulang-alik sekitar taman.`, 'good');
  return true;
}

export function plantCrop(state: LifeState, plotId: number, cropId: CropId): boolean {
  const plot = state.garden.find((p) => p.id === plotId);
  const crop = CROPS.find((c) => c.id === cropId);
  if (!plot || !crop || plot.cropId !== null) return false;
  if (state.stats.money < crop.seedCost) return false;
  state.stats.money -= crop.seedCost;
  plot.cropId = cropId;
  plot.progress = 10;
  plot.watered = true;
  state.lastToast = `Menanam benih ${crop.name}`;
  return true;
}

export function waterPlot(state: LifeState, plotId: number): boolean {
  const plot = state.garden.find((p) => p.id === plotId);
  if (!plot || !plot.cropId) return false;
  plot.watered = true;
  plot.progress = Math.min(100, plot.progress + 18);
  state.stats.happiness = clamp(state.stats.happiness + 1);
  state.lastToast = 'Pokok disiram segar!';
  return true;
}

export function harvestPlot(state: LifeState, plotId: number): boolean {
  const plot = state.garden.find((p) => p.id === plotId);
  if (!plot || !plot.cropId || plot.progress < 100) return false;
  const crop = CROPS.find((c) => c.id === plot.cropId);
  if (!crop) return false;
  state.stats.money += crop.sellPrice;
  state.stats.health = clamp(state.stats.health + crop.healthBonus);
  state.stats.happiness = clamp(state.stats.happiness + crop.happinessBonus);
  state.harvestsCount += 1;
  plot.cropId = null;
  plot.progress = 0;
  plot.watered = false;
  state.lastToast = `Menuai ${crop.name} (+RM ${crop.sellPrice})`;
  addLog(state, `Menuai hasil ${crop.name} segar dari kebun (+RM ${crop.sellPrice}).`, 'good');
  return true;
}

export function advanceGardenGrowth(state: LifeState, dtSeconds: number): void {
  const adoptedPets = state.pets.filter((p) => p.adopted).length;
  const petBoost = 1 + Math.min(0.6, adoptedPets * 0.15);
  for (const plot of state.garden) {
    if (!plot.cropId || plot.progress >= 100) continue;
    const crop = CROPS.find((c) => c.id === plot.cropId);
    if (!crop) continue;
    const rate = (100 / crop.growSeconds) * (plot.watered ? 1.0 : 0.35) * petBoost;
    plot.progress = Math.min(100, plot.progress + rate * dtSeconds);
  }
}

export function petAnimal(
  state: LifeState,
  petId: string,
): { ok: boolean; species?: 'cat' | 'dog'; message: string } {
  const pet = state.pets.find((p) => p.id === petId);
  if (!pet) return { ok: false, message: 'Haiwan tidak ditemui.' };
  pet.affection = clamp(pet.affection + 22);
  pet.petCount += 1;
  state.petInteractionsCount += 1;
  state.stats.happiness = clamp(state.stats.happiness + 7);
  state.stats.stress = clamp(state.stats.stress - 5);
  const soundWord = pet.species === 'cat' ? 'mengiau manja!' : 'menggoyang ekor riang!';
  state.lastToast = `${pet.name} ${soundWord}`;
  return { ok: true, species: pet.species, message: `Anda membelai ${pet.name}.` };
}

export function feedAnimal(
  state: LifeState,
  petId: string,
): { ok: boolean; species?: 'cat' | 'dog'; message: string } {
  const pet = state.pets.find((p) => p.id === petId);
  if (!pet) return { ok: false, message: 'Haiwan tidak ditemui.' };
  const cost = 25;
  if (state.stats.money < cost) return { ok: false, message: 'Perlukan RM 25 untuk snek!' };
  state.stats.money -= cost;
  pet.affection = clamp(pet.affection + 30);
  state.petInteractionsCount += 1;
  state.stats.happiness = clamp(state.stats.happiness + 8);
  state.lastToast = `Memberi snek kepada ${pet.name}!`;
  return { ok: true, species: pet.species, message: `${pet.name} kenyang gembira!` };
}

export function playWithPet(
  state: LifeState,
  petId: string,
): { ok: boolean; species?: 'cat' | 'dog'; message: string } {
  const pet = state.pets.find((p) => p.id === petId);
  if (!pet) return { ok: false, message: 'Haiwan tidak ditemui.' };
  pet.affection = clamp(pet.affection + 18);
  state.petInteractionsCount += 1;
  state.stats.happiness = clamp(state.stats.happiness + 10);
  state.stats.stress = clamp(state.stats.stress - 8);
  state.lastToast = `Bermain kejar-kejar dengan ${pet.name}!`;
  return { ok: true, species: pet.species, message: `Ceria bermain bersama ${pet.name}!` };
}

export function adoptPet(
  state: LifeState,
  petId: string,
): { ok: boolean; message: string } {
  const pet = state.pets.find((p) => p.id === petId);
  if (!pet) return { ok: false, message: 'Haiwan tidak ditemui.' };
  if (pet.adopted) return { ok: false, message: `${pet.name} sudah pun menjadi keluarga anda.` };
  if (state.pets.filter((p) => p.adopted).length >= 4) {
    return { ok: false, message: 'Laman penuh! Maksimum 4 haiwan peliharaan.' };
  }
  if (pet.affection < 50) {
    return { ok: false, message: `Perlukan 50% mesra dahulu (sekarang ${pet.affection}%).` };
  }
  pet.adopted = true;
  pet.homePos = [-2.2 + state.pets.filter((p) => p.adopted).length * 1.4, 6.2];
  state.stats.happiness = clamp(state.stats.happiness + 12);
  state.stats.reputation = clamp(state.stats.reputation + 4);
  state.lastToast = `Tahniah! ${pet.name} kini penghuni rumah!`;
  addLog(state, `Membela ${pet.name} di laman rumah.`, 'love');
  return { ok: true, message: `${pet.name} kini tinggal bersama anda!` };
}

export function interactFarmAnimal(
  state: LifeState,
  animalId: string,
  action: 'feed' | 'milk' | 'pet',
): { ok: boolean; message: string } {
  const a = state.farmAnimals.find((x) => x.id === animalId);
  if (!a) return { ok: false, message: 'Ternakan tidak ditemui.' };
  if (action === 'feed') {
    if (state.stats.money < 15) return { ok: false, message: 'Perlukan RM 15 untuk rumput segar!' };
    state.stats.money -= 15;
    a.bond = clamp(a.bond + 18);
    a.fedCount += 1;
    state.stats.happiness = clamp(state.stats.happiness + 5);
    state.lastToast = `Memberi makan ${a.name} (${a.species === 'cow' ? 'Lembu' : 'Kambing'})!`;
    return { ok: true, message: state.lastToast };
  }
  if (action === 'milk') {
    const earned = a.species === 'cow' ? 85 : 65;
    state.stats.money += earned;
    state.stats.stress = clamp(state.stats.stress + 2);
    state.lastToast = `Jual susu segar ${a.name} (+RM ${earned})!`;
    return { ok: true, message: state.lastToast };
  }
  a.bond = clamp(a.bond + 10);
  state.stats.happiness = clamp(state.stats.happiness + 6);
  state.stats.stress = clamp(state.stats.stress - 5);
  state.lastToast = `Membelai ${a.name} di padang rumput!`;
  return { ok: true, message: state.lastToast };
}

export function attemptSteal(
  state: LifeState,
  sourceLabel: string,
  rng: Rng = Math.random,
): { ok: boolean; caught: boolean; message: string } {
  if (state.jail.inJail) {
    return { ok: false, caught: false, message: 'Anda sedang berada di dalam lokap!' };
  }
  state.theftCount += 1;
  state.isThief = true;
  const catchChance = 0.42 + Math.min(0.28, state.theftCount * 0.06);
  if (rng() < catchChance) {
    state.jail = {
      inJail: true,
      daysLeft: 4,
      crime: `Mencuri di ${sourceLabel}`,
      fineAmount: 1800 + state.criminalRecord * 600,
      awaitingTrial: false,
      lawyerHired: 'none',
    };
    state.insideInterior = { kind: 'jail', label: 'Lokap Balai Polis' };
    state.stats.reputation = clamp(state.stats.reputation - 18);
    state.stats.stress = clamp(state.stats.stress + 24);
    const msg = `TANGKAP! Polis menahan anda kerana mencuri di ${sourceLabel}!`;
    state.lastToast = msg;
    addLog(state, msg, 'bad');
    return { ok: false, caught: true, message: msg };
  }
  const loot = randInt(420, 1250, rng);
  state.stats.money += loot;
  state.stats.reputation = clamp(state.stats.reputation - 8);
  state.stats.stress = clamp(state.stats.stress + 12);
  const msg = `Berjaya curi RM ${loot} di ${sourceLabel}!`;
  state.lastToast = msg;
  addLog(state, `Mencuri RM ${loot} secara senyap di ${sourceLabel}.`, 'warn');
  return { ok: true, caught: false, message: msg };
}

export function advanceJailDay(state: LifeState): void {
  if (!state.jail.inJail || state.jail.awaitingTrial) return;
  state.jail.daysLeft = Math.max(0, state.jail.daysLeft - 1);
  if (state.jail.daysLeft === 0) {
    state.jail.awaitingTrial = true;
    state.activeEvent = buildCourtTrialEvent(state);
    state.lastToast = 'Tiba hari perbicaraan di Mahkamah Daerah!';
  } else {
    state.lastToast = `Tinggal ${state.jail.daysLeft} hari lagi sebelum bicara mahkamah.`;
  }
}

export function visitLandmarkAction(
  state: LifeState,
  landmark: string,
  action: 'eat' | 'pray' | 'sedekah' | 'study_school' | 'study_library' | 'buy_gift' | 'help_ibu' | 'memorial',
): { ok: boolean; message: string } {
  if (action === 'eat') {
    if (state.stats.money < 12) return { ok: false, message: 'Perlukan RM 12 untuk makan.' };
    state.stats.money -= 12;
    state.stats.health = clamp(state.stats.health + 5);
    state.stats.happiness = clamp(state.stats.happiness + 8);
    state.stats.stress = clamp(state.stats.stress - 6);
    state.lastToast = `Nikmati hidangan hangat di ${landmark}!`;
    return { ok: true, message: state.lastToast };
  }
  if (action === 'help_ibu') {
    state.stats.money += 180;
    state.stats.stress = clamp(state.stats.stress + 5);
    state.stats.reputation = clamp(state.stats.reputation + 3);
    const mom = state.family.find((f) => f.relation === 'mother'&&f.alive&&f.jobLabel.includes('Nasi Lemak'));
    if (mom) mom.bond = clamp(mom.bond + 6);
    state.lastToast = 'Membantu gerai nasi lemak (+RM 180)!';
    return { ok: true, message: state.lastToast };
  }
  if(action==='memorial'){state.stats.stress=clamp(state.stats.stress-4);state.lastToast='Mengenang keluarga dan jiran yang telah pergi.';return {ok:true,message:state.lastToast};}
  if (action === 'pray') {
    state.stats.happiness = clamp(state.stats.happiness + 9);
    state.stats.stress = clamp(state.stats.stress - 14);
    state.stats.reputation = clamp(state.stats.reputation + 2);
    state.lastToast = 'Jiwa terasa tenang di Surau Al-Harmoni.';
    return { ok: true, message: state.lastToast };
  }
  if (action === 'sedekah') {
    if (state.stats.money < 50) return { ok: false, message: 'Perlukan RM 50 untuk sedekah.' };
    state.stats.money -= 50;
    state.stats.reputation = clamp(state.stats.reputation + 6);
    state.stats.happiness = clamp(state.stats.happiness + 10);
    state.lastToast = 'Bersedekah di tabung surau (+6 Rep)!';
    return { ok: true, message: state.lastToast };
  }
  if (action === 'study_school' && state.age < 7) return {ok:false,message:'Masuk sekolah apabila berumur 7 tahun. Boleh membaca buku bersama keluarga dahulu!'};
  if ((action === 'study_library') && state.age < 7) {state.stats.smarts=clamp(state.stats.smarts+3);return {ok:true,message:'Membaca buku bergambar bersama keluarga! (+3 IQ)'};}
  if (action === 'study_school') {
    state.studyCountThisYear += 1;
    const gain = state.studyCountThisYear <= 4 ? 6 : 2;
    state.stats.smarts = clamp(state.stats.smarts + 4);
    state.spmPoints = clamp(state.spmPoints + gain);
    state.stats.stress = clamp(state.stats.stress + 5);
    state.lastToast = `Belajar di kelas (+${gain} SPM, +4 IQ)!`;
    return { ok: true, message: state.lastToast };
  }
  if (action === 'study_library') {
    state.studyCountThisYear += 1;
    const gain = state.studyCountThisYear <= 4 ? 9 : 4;
    state.stats.smarts = clamp(state.stats.smarts + 6);
    state.spmPoints = clamp(state.spmPoints + gain);
    state.stats.stress = clamp(state.stats.stress + 3);
    state.lastToast = `Tekun membaca di Library (+${gain} SPM, +6 IQ)!`;
    return { ok: true, message: state.lastToast };
  }
  // buy_gift
  if (state.stats.money < 95) return { ok: false, message: 'Perlukan RM 95 untuk beli barang!' };
  state.stats.money -= 95;
  state.stats.happiness = clamp(state.stats.happiness + 6);
  state.stats.reputation = clamp(state.stats.reputation + 2);
  state.lastToast = 'Membeli barang & snek di deretan kedai!';
  return { ok: true, message: state.lastToast };
}

export function getBusFare(state: LifeState): number {
  return state.age <= 17 ? 1 : 2;
}

export const PERSONALITY_BM: Record<Neighbour['personality'],string> = {
  loyal:'Setia', ambitious:'Bercita-cita', playful:'Ceria', chill:'Tenang', jealous:'Mudah cemburu',
};
const COMMUNITY_JOBS: {role:string;routine:Neighbour['routine']}[] = [
  {role:'Guru',routine:'school'},{role:'Pustakawan',routine:'library'},
  {role:'Barista',routine:'gerai'},{role:'Jururawat',routine:'home'},
  {role:'Peniaga kecil',routine:'shop'},{role:'Pereka grafik',routine:'home'},
  {role:'Jurutera',routine:'bus'},{role:'Jurulatih sukan',routine:'park'},
  {role:'Baker',routine:'stall'},{role:'Akauntan',routine:'bus'},
];
// Names and identities are locally generated; the search never exhausts a fixed eight-person pool.
function createCommunityPerson(state:LifeState,gender:Gender,age:number,online:boolean,rng:Rng):Neighbour{
  const given=gender==='girl'?GIRL_NAMES:GUY_NAMES;
  const names=given.flatMap(first=>SURNAMES.map(last=>first+' '+last));
  const used=new Set(state.neighbours.map(n=>n.name));
  const start=Math.floor(rng()*names.length)%names.length;
  let name='';
  for(let i=0;i<names.length;i++){const candidate=names[(start+i)%names.length];if(!used.has(candidate)){name=candidate;break;}}
  if(!name){let i=2;while(used.has(names[start]+' '+i))i++;name=names[start]+' '+i;}
  const index=state.neighbours.length, house=NEIGHBOUR_HOUSES[index%NEIGHBOUR_HOUSES.length];
  const job=COMMUNITY_JOBS[(index+Math.floor(rng()*COMMUNITY_JOBS.length))%COMMUNITY_JOBS.length];
  // Mix traits even when a seeded/test random source returns a constant.
  const personalities:Neighbour['personality'][]=['loyal','chill','ambitious','loyal','playful','chill','jealous','loyal'];
  const n:Neighbour={id:(online?'online-':'resident-')+index,name,age,gender,
    role:job.role,adultRole:job.role,adultRoutine:job.routine,generatedResident:!online,
    bracket:pick(['B40','M40','M40','T20'] as TaxBracket[],rng),
    skinTone:SKIN_TONES[(index+Math.floor(rng()*SKIN_TONES.length))%SKIN_TONES.length],
    outfitColor:pick(gender==='guy'?OUTFIT_COLORS_GUY:OUTFIT_COLORS_GIRL,rng),hairColor:pick(HAIR_COLORS,rng),
    relationship:online?25:randInt(12,24,rng),romance:0,isSingle:age>=13,isKid:age<13,isTeen:age>=13&&age<18,dating:false,
    personality:personalities[(index+Math.floor(rng()*personalities.length))%personalities.length],
    homePos:[...house.doorPos],houseDoorId:house.id,routine:job.routine,talksThisYear:0,onlineOnly:online};
  updateResidentStage(n);
  return n;
}
function updateResidentStage(n:Neighbour){
  if(!n.generatedResident){
    if(n.age>=68){n.role='Pesara';n.routine='park';}
    else if(n.age>=18&&(n.role.includes('Pelajar')||n.role==='Budak Taman'||n.role.includes('Pengawas')||n.role.includes('Kapten Bola'))){
      n.role=n.adultRole??'Pekerja Taman Harmoni';n.routine=n.adultRoutine??'gerai';
    }
    return;
  }
  n.role=n.age<7?'Budak Taman':n.age<18?'Pelajar Sekolah':n.age>=68?'Pesara':n.adultRole??'Penduduk Taman';
  // Younger residents alternate school and neighbourhood recreation; not every child crowds one destination.
  const playsAfterSchool=n.age<13&&Number(n.id.split('-').at(-1))%3===0;
  n.routine=n.age<7||playsAfterSchool?'park':n.age<18?'school':n.age>=68?'park':n.adultRoutine??'home';
}
export function isPotentialMatch(state:LifeState,n:Neighbour):boolean{
  return n.alive!==false&&n.gender!==state.gender&&n.isSingle&&n.age>=13&&state.age>=13&&
    (n.age<18)===(state.age<18)&&(n.proposalRetryAge??0)<=state.age;
}
export function refreshCommunity(state:LifeState,rng:Rng=Math.random){
  if(state.age<18||state.age%4!==0)return;
  // Limit on-screen growth to protect low-memory laptops; online contacts remain unlimited.
  const local=state.neighbours.filter(n=>!n.onlineOnly&&n.alive!==false);
  if(local.length>=48)return;
  for(const gender of ['girl','guy'] as const){
    const count=local.filter(n=>n.gender===gender&&n.isSingle&&n.age>=18&&Math.abs(n.age-state.age)<=12&&(n.proposalRetryAge??0)<=state.age).length;
    if(count<6&&state.neighbours.filter(n=>!n.onlineOnly&&n.alive!==false).length<48){
      const newcomer=createCommunityPerson(state,gender,Math.max(18,Math.min(95,state.age+randInt(-4,4,rng))),false,rng);
      state.neighbours.push(newcomer);
      addLog(state,`${newcomer.name}, ${newcomer.role}, baru berpindah ke Taman Harmoni!`,'good');
    }
  }
}
// Fictional, offline matchmaking. No real accounts, network calls or personal data.
export function meetOnline(state:LifeState,rng:Rng=Math.random):{ok:boolean;message:string}{
  if(state.age<18)return {ok:false,message:'Kenalan online untuk orang dewasa 18 tahun ke atas.'};
  const gender:Gender=state.gender==='guy'?'girl':'guy';
  const age=Math.max(18,Math.min(95,state.age+randInt(-4,5,rng)));
  const n=createCommunityPerson(state,gender,age,true,rng);
  state.neighbours.push(n);state.activeFocusNeighbourId=n.id;
  state.lastToast=`Kenalan baru online: ${n.name}! Berbual untuk saling mengenali.`;
  return {ok:true,message:state.lastToast};
}

export function infidelityRisk(sp:Spouse,age:number):number{
  const years=age-sp.marriedAtAge;
  if(years<3|| (sp.lastConflictAge!==undefined&&age-sp.lastConflictAge<7))return 0;
  const base={loyal:.001,chill:.004,ambitious:.006,playful:.009,jealous:.012}[sp.personality];
  const strain=(100-(sp.trust+sp.affection)/2)/100;
  return Math.min(.035,base*(.5+strain*2));
}
export function spendQualityTime(state:LifeState,spouseId:string):{ok:boolean;message:string}{
  const sp=state.spouses.find(s=>s.id===spouseId);
  if(!sp)return {ok:false,message:'Pasangan tidak ditemui.'};
  if(sp.lastQualityTimeAge===state.age)return {ok:false,message:'Sudah luang masa istimewa tahun ini. Cuba lagi tahun depan.'};
  sp.lastQualityTimeAge=state.age;sp.affection=clamp(sp.affection+12);sp.trust=clamp(sp.trust+10);
  state.stats.happiness=clamp(state.stats.happiness+8);state.stats.stress=clamp(state.stats.stress-5);
  const message=`Makan malam dan berbual bersama ${sp.name}. Kasih sayang +12, kepercayaan +10!`;
  state.lastToast=message;addLog(state,message,'love');
  return {ok:true,message};
}
export function endDating(state:LifeState,id:string):{ok:boolean;message:string}{
  const n=state.neighbours.find(n=>n.id===id);
  if(!n?.dating)return {ok:false,message:'Tiada hubungan bercinta.'};
  n.dating=false;n.isLdr=false;n.romance=0;n.relationship=clamp(n.relationship-10);n.proposalRetryAge=state.age+1;
  if(state.activePartnerId===id)state.activePartnerId=null;
  const message=`Berpisah baik dengan ${n.name}. Anda boleh mengenali orang lain.`;
  state.lastToast=message;addLog(state,message,'warn');return {ok:true,message};
}

export function interactNeighbour(
  state: LifeState,
  neighbourId: string,
  action: 'talk' | 'gift' | 'flirt' | 'help',
): { ok: boolean; message: string } {
  const n = state.neighbours.find((x) => x.id === neighbourId);
  if (!n||n.alive===false) return { ok: false, message: 'Jiran tidak ditemui.' };
  state.activeFocusNeighbourId = n.id;

  if (action === 'talk') {
    n.talksThisYear += 1;
    // Harder diminishing returns so 80% / 100% takes real effort!
    const gain = n.onlineOnly ? (n.talksThisYear <= 3 ? 12 : 7) : n.talksThisYear <= 2 ? 5 : n.talksThisYear <= 4 ? 2 : 1;
    n.relationship = clamp(n.relationship + gain);
    state.stats.happiness = clamp(state.stats.happiness + 3);
    state.lastToast = `Berbual dengan ${n.name} (+${gain}% hubungan)`;
    return { ok: true, message: state.lastToast };
  }
  if (action === 'help') {
    n.relationship = clamp(n.relationship + 6);
    state.stats.reputation = clamp(state.stats.reputation + 3);
    state.stats.happiness = clamp(state.stats.happiness + 4);
    state.lastToast = `Membantu ${n.name} (+6% hubungan)!`;
    return { ok: true, message: state.lastToast };
  }
  if (action === 'gift') {
    const cost = 120;
    if (state.stats.money < cost) {
      return { ok: false, message: 'Perlukan RM 120 untuk hadiah kuih/bunga!' };
    }
    state.stats.money -= cost;
    n.relationship = clamp(n.relationship + 9);
    if (isPotentialMatch(state,n)) n.romance = clamp(n.romance + 5);
    state.stats.happiness = clamp(state.stats.happiness + 5);
    state.stats.reputation = clamp(state.stats.reputation + 2);
    state.lastToast = `Beri hadiah kepada ${n.name} (+9% hubungan)!`;
    return { ok: true, message: state.lastToast };
  }
  // flirt
  if (n.age < 13 || state.age < 13 || ((n.age < 18) !== (state.age < 18))) {
    return { ok: false, message: 'Belum cukup umur untuk bercinta!' };
  }
  if (!isPotentialMatch(state,n)) {
    return { ok: false, message: 'Kenalan ini tidak tersedia untuk hubungan romantik sekarang.' };
  }
  if (n.relationship < 25) {
    return { ok: false, message: `Kenali ${n.name} dahulu (perlukan ≥25% hubungan)!` };
  }
  n.romance = clamp(n.romance + 8);
  n.relationship = clamp(n.relationship + 4);
  state.stats.happiness = clamp(state.stats.happiness + 5);
  state.lastToast = `Bermesra dengan ${n.name} (+8% cinta)!`;
  return { ok: true, message: state.lastToast };
}

export function startDating(
  state: LifeState,
  neighbourId: string,
): { ok: boolean; message: string } {
  const n = state.neighbours.find((x) => x.id === neighbourId);
  if (!n||n.alive===false) return { ok: false, message: 'Jiran tidak ditemui.' };
  if(!isPotentialMatch(state,n))return {ok:false,message:'Kenalan ini tidak tersedia untuk hubungan romantik sekarang.'};
  if (n.age < 13 || state.age < 13 || ((n.age < 18) !== (state.age < 18))) {
    return { ok: false, message: 'Hanya remaja 13 tahun ke atas boleh bercinta!' };
  }
  // Require 100% relationship at 17+ OR strong teen romance >= 70% at 13..16!
  const ready =
    (state.age >= 17 && n.relationship >= 100) ||
    (state.age >= 13 && state.age < 17 && (n.relationship >= 80 || n.romance >= 70));
  if (!ready) {
    return {
      ok: false,
      message:
        state.age >= 17
          ? `Capai 100% hubungan dahulu untuk bercinta dengan ${n.name}!`
          : `Rapatkan hubungan (80%) atau cinta (70%) untuk bercinta!`,
    };
  }
  if (state.activePartnerId && state.activePartnerId !== n.id) {
    // Dating a second person counts toward serial cheater!
    state.cheatCount += 1;
    if (state.cheatCount >= 2) state.isSerialCheater = true;
    state.stats.reputation = clamp(state.stats.reputation - 10);
  }
  n.dating = true;
  state.activePartnerId = n.id;
  state.stats.happiness = clamp(state.stats.happiness + 14);
  const msg = `Rasmi! Anda kini bercinta dengan ${n.name}!`;
  state.lastToast = msg;
  addLog(state, msg, 'love');
  return { ok: true, message: msg };
}

export function interactFamilyMember(
  state: LifeState,
  memberId: string,
  action: 'talk' | 'help',
): { ok: boolean; message: string } {
  const f = state.family.find((m) => m.id === memberId);
  if (!f || !f.alive) return { ok: false, message: 'Ahli keluarga tidak ditemui.' };
  if (action === 'help' && f.relation === 'mother' && f.jobLabel.includes('Nasi Lemak')) {
    return visitLandmarkAction(state, 'Gerai Nasi Lemak Ibu', 'help_ibu');
  }
  f.bond = clamp(f.bond + (action === 'help' ? 10 : 6));
  state.stats.happiness = clamp(state.stats.happiness + 5);
  state.lastToast = `Berbual mesra bersama ${RELATION_LABEL_BM[f.relation]} ${f.name}`;
  return { ok: true, message: state.lastToast };
}

export function getMaxSpouses(gender: Gender): number {
  return gender === 'guy' ? 4 : 1;
}

export function getProposalChance(state: LifeState, neighbourId: string): number {
  const n = state.neighbours.find((x) => x.id === neighbourId);
  if (!n||n.alive===false) return 0;
  let chance = 0.22 + (n.relationship / 100) * 0.45 + (n.romance / 100) * 0.2;
  if (n.dating) chance += 0.14;
  if (state.stats.reputation >= 60) chance += 0.08;
  if (state.houseTier >= 2) chance += 0.07;
  if (state.carTier >= 3) chance += 0.07;
  if (state.isSerialCheater) chance -= 0.18;
  if (state.criminalRecord > 0) chance -= 0.14;
  return Math.max(0.12, Math.min(0.95, chance));
}

export function proposeToNeighbour(
  state: LifeState,
  neighbourId: string,
  rng: Rng = Math.random,
): { accepted: boolean; message: string } {
  if (state.age < 26) {
    return { accepted: false, message: 'Tunggu umur 26 tahun untuk mendirikan rumah tangga!' };
  }
  const n = state.neighbours.find((x) => x.id === neighbourId);
  if (!n || n.alive===false || !n.isSingle) return { accepted: false, message: 'Jiran ini tidak bujang.' };
  if(n.age<18)return {accepted:false,message:'Pasangan mesti sudah dewasa.'};
  if((n.proposalRetryAge??0)>state.age)return {accepted:false,message:'Beri ruang kepadanya. Anda boleh mengenali orang lain.'};
  if(n.onlineOnly&&(!n.dating||n.relationship<100))return {accepted:false,message:'Kenali pasangan online dan bercinta rasmi dahulu.'};
  const maxSpouses = getMaxSpouses(state.gender);
  if (state.spouses.length >= maxSpouses) {
    return {
      accepted: false,
      message:
        state.gender === 'guy'
          ? 'Anda sudah mempunyai 4 isteri (had maksimum).'
          : 'Anda sudah berkahwin.',
    };
  }
  if (state.gender === 'guy' && n.gender !== 'girl') {
    return { accepted: false, message: 'Pilih pasangan perempuan dari kejiranan.' };
  }
  if (state.gender === 'girl' && n.gender !== 'guy') {
    return { accepted: false, message: 'Pilih pasangan lelaki dari kejiranan.' };
  }

  const chance = getProposalChance(state, neighbourId);
  if (rng() <= chance) {
    const spouse: Spouse = {
      id: `sp-${n.id}-${state.spouses.length+state.exes.length}`,
      neighbourId: n.id,
      name: n.name,
      gender: n.gender,
      age: n.age,
      metAs: n.role,
      affection: 82,
      trust: 84,
      cheatedCount: 0,
      marriedAtAge: state.age,
      skinTone: n.skinTone,
      outfitColor: n.outfitColor,
      hairColor: n.hairColor,
      personality: n.personality,
    };
    state.spouses.push(spouse);
    n.onlineOnly = false;
    n.proposalRetryAge = undefined;
    n.isSingle = false;
    n.dating = false;
    n.isLdr = false;
    if (state.activePartnerId === n.id) state.activePartnerId = null;
    state.stats.happiness = clamp(state.stats.happiness + 18);
    state.stats.reputation = clamp(state.stats.reputation + 8);
    addLog(state, `Berkahwin dengan ${n.name} (${n.role})!`, 'love');
    state.lastToast = `Selamat pengantin baharu bersama ${n.name}!`;
    return { accepted: true, message: `${n.name} menerima lamaran anda!` };
  }

  n.dating=false;n.isLdr=false;n.romance=0;n.relationship=clamp(n.relationship-15);n.proposalRetryAge=state.age+1;
  if(state.activePartnerId===n.id)state.activePartnerId=null;
  state.stats.happiness=clamp(state.stats.happiness-12);
  state.stats.stress=clamp(state.stats.stress+8);
  state.lastToast=`Lamaran kepada ${n.name} tidak diterima. Hidup diteruskan — anda boleh kenal orang lain!`;
  addLog(state,state.lastToast,'warn');
  return {accepted:false,message:state.lastToast};
}

export function divorceSpouse(state: LifeState, spouseId: string, reason: string): boolean {
  const idx = state.spouses.findIndex((s) => s.id === spouseId);
  if (idx === -1) return false;
  const [sp] = state.spouses.splice(idx, 1);
  const former = state.neighbours.find((n) => n.id === sp.neighbourId || n.name === sp.name);
  if (former) { former.isSingle = true; former.romance = 0; former.dating = false; former.isLdr=false; former.proposalRetryAge=state.age+2; }
  const kids = state.children.filter((c) => c.motherOrFatherName === sp.name).length;
  if(former&&(former.id.startsWith('jodoh-')||former.id.startsWith('online-'))&&kids===0)former.onlineOnly=true;
  state.exes.unshift({
    id: sp.id,
    name: sp.name,
    marriedAtAge: sp.marriedAtAge,
    divorcedAtAge: state.age,
    reason,
    hadChildren: kids,
  });
  state.stats.happiness = clamp(state.stats.happiness - 10);
  state.lastToast = `Berpisah dengan ${sp.name}`;
  addLog(state, `Bercerai dengan ${sp.name} (${reason}).`, 'warn');
  return true;
}

export function haveChild(
  state: LifeState,
  spouseId?: string,
  rng: Rng = Math.random,
): { ok: boolean; message: string } {
  if (state.spouses.length === 0) return { ok: false, message: 'Berkahwin dahulu untuk menimang cahaya mata!' };
  if (state.children.length >= 7) return { ok: false, message: 'Had tujuh orang anak sepanjang kehidupan.' };
  const sp = state.spouses.find((s) => s.id === spouseId) ?? state.spouses[0];
  const isBoy = rng() < 0.5;
  const childName = isBoy ? pick(GUY_NAMES, rng) : pick(GIRL_NAMES, rng);
  const child: Child = {
    id: `child-${Date.now()}-${state.children.length}`,
    name: childName,
    gender: isBoy ? 'guy' : 'girl',
    age: 0,
    motherOrFatherName: sp.name,
    parentId: sp.id,
    otherParentNeighbourId: sp.neighbourId,
    skinTone: state.skinTone,
    outfitColor: isBoy ? pick(OUTFIT_COLORS_GUY, rng) : pick(OUTFIT_COLORS_GIRL, rng),
    hairColor: state.hairColor,
  };
  state.children.push(child);
  state.stats.happiness = clamp(state.stats.happiness + 16);
  state.stats.money = Math.max(0, state.stats.money - 1200);
  addLog(state, `Menimang cahaya mata bernama ${childName} bersama ${sp.name}!`, 'love');
  state.lastToast = `Selamat datang ke dunia, ${childName}!`;
  return { ok: true, message: `${childName} lahir dengan sihat!` };
}

export function doHealthyActivity(
  state: LifeState,
  activity: 'walk' | 'clinic' | 'vacation' | 'study',
): { ok: boolean; message: string } {
  if (activity === 'walk') {
    state.stats.health = clamp(state.stats.health + 5);
    state.stats.happiness = clamp(state.stats.happiness + 4);
    state.stats.stress = clamp(state.stats.stress - 7);
    state.lastToast = 'Jalan petang menyegarkan badan!';
    return { ok: true, message: 'Anda bersiar-siar santai di taman.' };
  }
  if (activity === 'study') {
    state.studyCountThisYear += 1;
    const spmGain = state.studyCountThisYear <= 4 ? 4 : 2;
    state.stats.smarts = clamp(state.stats.smarts + 3);
    state.spmPoints = clamp(state.spmPoints + spmGain);
    state.stats.stress = clamp(state.stats.stress + 4);
    state.lastToast = `Ulang kaji di rumah (+${spmGain} SPM). Cuba pergi Library untuk +9!`;
    return { ok: true, message: state.lastToast };
  }
  if (activity === 'clinic') {
    if (state.stats.money < 450) return { ok: false, message: 'Perlukan RM 450 untuk rawatan klinik!' };
    state.stats.money -= 450;
    state.stats.health = clamp(state.stats.health + 14);
    state.stats.stress = clamp(state.stats.stress - 5);
    state.lastToast = 'Pemeriksaan klinik selesai!';
    return { ok: true, message: 'Doktor sahkan kesihatan anda semakin baik!' };
  }
  if (state.stats.money < 2200) return { ok: false, message: 'Perlukan RM 2,200 untuk bercuti!' };
  state.stats.money -= 2200;
  state.stats.happiness = clamp(state.stats.happiness + 20);
  state.stats.stress = clamp(state.stats.stress - 22);
  state.stats.health = clamp(state.stats.health + 6);
  state.lastToast = 'Pulang bercuti dengan hati tenang!';
  return { ok: true, message: 'Percutian hujung minggu bersama keluarga sangat menyeronokkan.' };
}

export function restAtHome(state: LifeState): { ok: boolean; message: string } {
  state.stats.health = clamp(state.stats.health + 8);
  state.stats.stress = clamp(state.stats.stress - 10);
  state.stats.happiness = clamp(state.stats.happiness + 4);
  state.lastToast = 'Berehat tenang di rumah.';
  return { ok: true, message: state.lastToast };
}

export function driveOut(state: LifeState): { ok: boolean; message: string } {
  if (state.carTier === 0) {
    return { ok: false, message: 'Belum ada kereta! Naik bas taman atau kumpul duit beli kereta.' };
  }
  const fuel = 40;
  if (state.stats.money < fuel) return { ok: false, message: 'Perlukan RM 40 untuk petrol!' };
  state.stats.money -= fuel;
  const joy = 7 + state.carTier * 3;
  state.stats.happiness = clamp(state.stats.happiness + joy);
  state.stats.stress = clamp(state.stats.stress - 8);
  state.lastToast = `Bersiar-siar naik ${CARS[state.carTier].name}!`;
  return { ok: true, message: state.lastToast };
}

export function triggerDeath(state: LifeState, cause: DeathSummary['cause']): void {
  if (!state.alive) return;
  state.alive = false;
  state.activeEvent = null;
  const jobTitle = JOBS.find((j) => j.id === state.currentJobId)?.title ?? 'Tidak Bekerja';
  let title = 'Tamat Sebuah Kehidupan';
  let subtitle = 'Kisah indah yang akan dikenang selamanya';
  if (cause === 'rejected') {
    title = 'Hati Berkecai di Taman Harmoni';
    subtitle = 'Lamaran ditolak — lahir semula untuk takdir lebih indah!';
  } else if (cause === 'murdered') {
    title = 'Mati Dibunuh — Dendam Anak Guam';
    subtitle = 'Akibat menganiaya tahanan demi wang gelap di mahkamah!';
  } else if (cause === 'childbirth') {
    title = 'Pergi Terlalu Awal';subtitle = 'Meninggal dunia akibat komplikasi kelahiran. Kenangan keluarga tetap abadi.';
  } else if (cause === 'early_death') {
    title = 'Pergi Terlalu Awal';
    subtitle = 'Gaya hidup berisiko dari usia 46+ meragut sisa waktu anda.';
  } else if (cause === 'max_age_101') {
    title = 'Legenda 101 Tahun!';
    subtitle = 'Kehidupan panjang nan mulia penuh kasih sayang dan kebijaksanaan.';
  } else {
    title = 'Pergi dengan Tenang';
    subtitle = 'Meninggalkan senyuman dan legasi manis buat seluruh taman.';
  }
  state.deathSummary = {
    cause,
    title,
    subtitle,
    finalAge: state.age,
    netWorth: getNetWorth(state),
    bracket: state.bracket,
    schoolLabel: state.schoolLabel,
    spmGrade: state.spmGrade ?? 'Tamat Awal',
    careerTitle: jobTitle,
    spousesCount: state.spouses.length,
    exesCount: state.exes.length,
    childrenCount: state.children.length,
    petsCount: state.pets.filter((p) => p.adopted).length,
    harvestsCount: state.harvestsCount,
    reputation: state.stats.reputation,
    isNewBestAge: false,
    isNewBestWorth: false,
  };
}

export function advanceOneYear(state: LifeState, rng: Rng = Math.random): void {
  if (!state.alive || state.activeEvent) return;

  state.age += 1;
  state.yearProgress = 0;
  state.studyCountThisYear = 0;

  for (const m of state.family) if(m.alive){m.age+=1;if(m.age>=65)m.jobLabel='Pesara';}
  for (const c of state.children) if(c.alive!==false)c.age+=1;
  for (const spouse of state.spouses) spouse.age += 1;
  if (state.age === 1) addLog(state, 'Mula naik stroller bersama keluarga!', 'milestone');
  if (state.age === 4) addLog(state, 'Sudah pandai berjalan sendiri dan bermain!', 'milestone');
  if (state.age === 7) addLog(state, `Mula bersekolah di ${state.schoolLabel}.`, 'milestone');
  for (const n of state.neighbours) {
    if(n.alive===false)continue;
    n.age += 1;
    n.isKid = n.age < 13;
    n.isTeen = n.age >= 13 && n.age < 18;
    if (n.age === 13 && n.generatedResident) n.isSingle=true;
    if (n.age === 18) n.isSingle = !state.spouses.some(sp=>sp.neighbourId===n.id);
    n.talksThisYear = 0;
    updateResidentStage(n);
  }
  const birth=resolvePregnancy(state,rng);
  if(birth.playerDied){triggerDeath(state,'childbirth');return;}
  familyMortality(state,rng);
  refreshCommunity(state,rng);

  for (const plot of state.garden) {
    if (plot.cropId && plot.progress < 100) plot.progress = 100;
  }

  // All amounts are fictional simulation values, not real wages or financial advice.
  const bracket=BRACKET_INFO[state.bracket];
  if(state.age===18&&state.family.some(f=>f.alive&&(f.relation==='father'||f.relation==='mother'))){
    if(bracket.adulthoodGift>0){state.stats.money+=bracket.adulthoodGift;addLog(state,`Hadiah umur 18 daripada Ibu Ayah: RM ${bracket.adulthoodGift.toLocaleString()}.`,'good');}
    if(bracket.motorGift&&!state.ownsMotor){state.ownsMotor=true;addLog(state,'Ibu Ayah menghadiahkan motosikal kapcai!','milestone');}
  }
  if(state.age>=7&&state.age<=17&&bracket.tutoringPerYear>0){
    state.spmPoints=clamp(state.spmPoints+bracket.tutoringPerYear);state.stats.smarts=clamp(state.stats.smarts+Math.ceil(bracket.tutoringPerYear/2));
  }
  if(state.partTimeJobId){
    const pt=PART_TIME_JOBS.find(p=>p.id===state.partTimeJobId);
    if(pt&&!partTimeRequirement(state,pt)){
      const net=partTimeNetPay(pt);state.stats.money+=net;state.stats.stress=clamp(state.stats.stress+pt.energyCost);state.stats.happiness=clamp(state.stats.happiness+pt.happinessDelta);
      addLog(state,`Gaji sambilan ${pt.name}: +RM ${net.toLocaleString()} bersih.`,'good');
    }else{state.partTimeJobId=null;addLog(state,'Kerja sambilan terhenti kerana syarat tidak dipenuhi.','warn');}
  }
  // Economy & education
  if(state.age<=17){
    awardChildAllowance(state,state.age-1,state.age);
  }else if(state.uniYearsLeft>0){
    const course=UNI_COURSES.find(c=>c.id===state.uniCourseId);
    if(course){
      const funding=tuitionFunding(state,course);
      const paid=Math.min(state.stats.money,funding.ownFee);state.stats.money-=paid;
      const short=funding.ownFee-paid;
      if(short>0){state.educationDebt=(state.educationDebt??0)+short;addLog(state,`Pinjaman pendidikan RM ${short.toLocaleString()} untuk menampung baki yuran.`,'warn');}
      if(funding.paidByFamily>0||funding.scholarship>0)addLog(state,`Yuran dibiayai: keluarga RM ${funding.paidByFamily.toLocaleString()}, biasiswa RM ${funding.scholarship.toLocaleString()}.`,'good');
      state.stats.smarts=clamp(state.stats.smarts+4);
    }
    // Trigger Uni LDR choice on first uni year if player has a partner!
    if (state.activePartnerId && !state.seenEvents.includes('uni-ldr-asked')) {
      state.seenEvents.push('uni-ldr-asked');
      const ldrEv = buildUniLdrEvent(state);
      if (ldrEv) {
        state.activeEvent = ldrEv;
        return;
      }
    }

    state.uniYearsLeft -= 1;
    if (state.uniYearsLeft === 0 && course) {
      state.educationLevel = course.id === 'diploma_culinary' ? 'diploma' : course.id === 'medicine' ? 'honours' : 'degree';
      state.stage = 'adult';
      addLog(state, `Konvokesyen! Tamat pengajian ${course.name}.`, 'milestone');
      state.lastToast = `Tahniah! Graduan ${course.name}`;
    }
  } else if (state.currentJobId) {
    const job = JOBS.find((j) => j.id === state.currentJobId);
    if (job) {
      const earned=projectedSalary(state,job);
      state.stats.money+=earned;
      if(state.educationDebt>0){const repayment=Math.min(state.educationDebt,Math.round(earned*.08));state.educationDebt-=repayment;state.stats.money-=repayment;addLog(state,`Bayar balik pinjaman pendidikan RM ${repayment.toLocaleString()}.`,'good');}
      state.stats.stress = clamp(state.stats.stress + Math.round(job.stress * 0.14) - 2);
      state.stats.reputation = clamp(state.stats.reputation + Math.round(job.reputationGain * 0.4));
      state.jobYears += 1;
      if (job.id === 'lawyer') ensurePrisonerCase(state, rng);
    }
  } else if (state.age >= 18) {
    if(state.age<=25&&state.family.some(f=>f.alive&&(f.relation==='father'||f.relation==='mother')))state.stats.money += bracket.youngAdultSupport;
  }

  state.stage = getStageForAge(state.age, state.uniYearsLeft);

  if (state.age >= 46) {
    const decay = state.age >= 78 ? 6 : 2 + (state.stats.stress > 65 ? 3 : 0);
    state.stats.health = clamp(state.stats.health - decay);
    if (state.stats.health <= 0) {
      triggerDeath(state, 'early_death');
      return;
    }
    if (state.age < 78 && state.stats.health < 30 && rng() < 0.25) {
      triggerDeath(state, 'early_death');
      return;
    }
  }

  if (state.age >= 101) {
    triggerDeath(state, 'max_age_101');
    return;
  }

  if (state.age >= 78) {
    const oldChance = state.stats.health >= 72 ? 0.05 : state.stats.health >= 48 ? 0.14 : 0.28;
    if (rng() < oldChance) {
      triggerDeath(state, 'old_age');
      return;
    }
  }

  if (!state.activeEvent) {
    const ev = buildEventForAge(state, rng);
    if (ev) state.activeEvent = ev;
  }
}

const STORAGE_KEY = 'taman_life_best_v1';

export function loadBestRecord(): BestRecord {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestAge: 0, bestNetWorth: 0, livesPlayed: 0, reached101Count: 0 };
    const parsed = JSON.parse(raw) as Partial<BestRecord>;
    return {
      bestAge: Number(parsed.bestAge) || 0,
      bestNetWorth: Number(parsed.bestNetWorth) || 0,
      livesPlayed: Number(parsed.livesPlayed) || 0,
      reached101Count: Number(parsed.reached101Count) || 0,
    };
  } catch {
    return { bestAge: 0, bestNetWorth: 0, livesPlayed: 0, reached101Count: 0 };
  }
}

export function saveBestRecord(summary: DeathSummary): BestRecord {
  const prev = loadBestRecord();
  const next: BestRecord = {
    bestAge: Math.max(prev.bestAge, summary.finalAge),
    bestNetWorth: Math.max(prev.bestNetWorth, summary.netWorth),
    livesPlayed: prev.livesPlayed + 1,
    reached101Count: prev.reached101Count + (summary.cause === 'max_age_101' ? 1 : 0),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export { WORLD_LANDMARKS };
