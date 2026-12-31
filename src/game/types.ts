export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type Gender = 'guy' | 'girl';

export type TaxBracket = 'B40' | 'M40' | 'T20' | 'T1';

export type SchoolType =
  | 'gov_school'
  | 'budget_private'
  | 'top_private'
  | 'asrama';

export type LifeStage =
  | 'baby'
  | 'toddler'
  | 'child'
  | 'teen'
  | 'uni'
  | 'adult'
  | 'senior';

export type HouseTier = 0 | 1 | 2 | 3 | 4;
export type CarTier = 0 | 1 | 2 | 3 | 4; // 0 = Tiada Kereta (B40 start)
export type RideType = 'none' | 'bike' | 'scooter' | 'motor';

export type PetSpecies = 'cat' | 'dog';
export type FarmSpecies = 'cow' | 'goat';
export type InteriorKind = 'home' | 'neighbour' | 'school' | 'library' | 'hospital' | 'jail' | 'court';

export interface NeighborhoodPet {
  id: string;
  name: string;
  species: PetSpecies;
  furColor: string;
  accentColor: string;
  personality: 'cuddly' | 'cheeky' | 'sleepy' | 'loyal' | 'zoomie';
  affection: number; // 0..100
  adopted: boolean;
  petCount: number;
  homePos: [number, number];
}

export interface FarmAnimal {
  id: string;
  name: string;
  species: FarmSpecies;
  color: string;
  accentColor: string;
  bond: number; // 0..100
  fedCount: number;
  homePos: [number, number];
}

export type CropId = 'chili' | 'kangkung' | 'hibiscus' | 'sunflower' | 'melon';

export interface CropDef {
  id: CropId;
  name: string;
  seedCost: number;
  sellPrice: number;
  growYears: number;
  growSeconds: number;
  healthBonus: number;
  happinessBonus: number;
  color: string;
}

export interface GardenPlot {
  id: number;
  cropId: CropId | null;
  progress: number; // 0..100
  watered: boolean;
}

export interface FamilyMember {
  id: string;
  name: string;
  relation: 'father' | 'mother' | 'brother' | 'sister';
  age: number;
  alive: boolean;
  deathCause?: PassingCause;
  skinTone: string;
  outfitColor: string;
  hairColor: string;
  gender: Gender;
  bond: number; // 0..100
  jobLabel: string;
  homePos: [number, number];
  routine: 'stall' | 'bus' | 'home' | 'school' | 'work' | 'driver';
}

export interface Spouse {
  id: string;
  neighbourId?: string;
  name: string;
  gender: Gender;
  age: number;
  metAs: string;
  affection: number; // 0..100
  trust: number; // 0..100
  cheatedCount: number;
  lastConflictAge?: number;
  lastQualityTimeAge?: number;
  marriedAtAge: number;
  skinTone: string;
  outfitColor: string;
  hairColor: string;
  personality: 'loyal' | 'ambitious' | 'playful' | 'chill' | 'jealous';
}

export interface ExSpouse {
  id: string;
  name: string;
  marriedAtAge: number;
  divorcedAtAge: number;
  reason: string;
  hadChildren: number;
}

export interface Child {
  id: string;
  name: string;
  gender: Gender;
  age: number;
  motherOrFatherName: string;
  parentId?: string;
  otherParentNeighbourId?: string;
  alive?: boolean;
  adoptedOut?: boolean;
  movedOut?: boolean;
  partnerName?: string;
  marriedAtAge?: number;
  deathCause?: PassingCause;
  skinTone: string;
  outfitColor: string;
  hairColor: string;
}

export interface Neighbour {
  id: string;
  name: string;
  gender: Gender;
  age: number;
  role: string;
  bracket: TaxBracket;
  skinTone: string;
  outfitColor: string;
  hairColor: string;
  relationship: number; // 0..100
  romance: number; // 0..100
  isSingle: boolean;
  isKid?: boolean;
  isTeen?: boolean;
  dating?: boolean;
  isLdr?: boolean;
  personality: 'loyal' | 'ambitious' | 'playful' | 'chill' | 'jealous';
  homePos: [number, number];
  routine: 'bus' | 'gerai' | 'library' | 'school' | 'park' | 'police' | 'court' | 'masjid' | 'home' | 'stall' | 'shop';
  talksThisYear: number;
  houseDoorId?: string;
  alive?: boolean;
  deathCause?: PassingCause;
  onlineOnly?: boolean; // fictional contact, hidden from the 3D world until marriage
  proposalRetryAge?: number;
  generatedResident?: boolean;
  adultRole?: string;
  adultRoutine?: Neighbour["routine"];
}

export interface HouseDef {
  tier: HouseTier;
  name: string;
  cost: number;
  happinessBonus: number;
  reputationBonus: number;
  description: string;
  roofColor: string;
  wallColor: string;
  plots: number;
}

export interface CarDef {
  tier: CarTier;
  name: string;
  cost: number;
  happinessBonus: number;
  reputationBonus: number;
  description: string;
  color: string;
  isMercedes?: boolean;
}

export interface RideDef {
  id: RideType;
  name: string;
  cost: number;
  speedMult: number;
  description: string;
  color: string;
}

export interface UniCourse {
  id: string;
  name: string;
  field: string;
  minSpmScore: number;
  tuitionPerYear: number;
  years: number;
  careerBoostJobId: string;
  smartsBonus: number;
}

export interface PartTimeJob {
  id: string;
  name: string;
  payPerYear: number;
  expensesPerYear?: number;
  minAge: number;
  requiresMotor?: boolean;
  minSpm?: number;
  minSmarts?: number;
  energyCost: number;
  happinessDelta: number;
  description: string;
}

export interface JobDef {
  id: string;
  title: string;
  sector: string;
  salaryPerYear: number;
  minEducation: 'none' | 'spm_pass' | 'spm_good' | 'diploma' | 'degree' | 'honours';
  preferredCourseId?: string;
  stress: number;
  reputationGain: number;
  description: string;
}

export interface LifeLogEntry {
  age: number;
  text: string;
  tone: 'good' | 'warn' | 'bad' | 'love' | 'milestone';
}

export interface JailState {
  inJail: boolean;
  daysLeft: number; // ticks down every ~1.8s or via "Lalui Hari"
  crime: string;
  fineAmount: number;
  awaitingTrial: boolean;
  lawyerHired: 'none' | 'public' | 'private';
}

export interface PrisonerCase {
  name: string;
  crime: string;
  fairFee: number;
  bribeOffer: number;
  actuallyGuilty: boolean;
  handled: boolean;
}

export interface InteriorState {
  kind: InteriorKind;
  label: string;
  neighbourId?: string;
}

export interface ChoiceEffect {
  money?: number;
  health?: number;
  happiness?: number;
  smarts?: number;
  reputation?: number;
  stress?: number;
  spmPoints?: number;
  action?:
    | 'asrama_fast_track'
    | 'forgive_spouse'
    | 'anniversary'
    | 'divorce_cheater'
    | 'start_affair'
    | 'end_affair'
    | 'ldr_keep'
    | 'ldr_breakup'
    | 'court_fair'
    | 'court_public_lawyer'
    | 'court_private_lawyer'
    | 'court_plead_guilty'
    | 'lawyer_defend_fair'
    | 'lawyer_sabotage'
    | 'revenge_kill'
    | 'none';
  logText: string;
  logTone?: LifeLogEntry['tone'];
  toast?: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
  hint: string;
  detail?: string;
  effect: ChoiceEffect;
}

export interface ActiveEvent {
  id: string;
  kind:
    | 'school'
    | 'bully_victim'
    | 'bully_perpetrator'
    | 'asrama_offer'
    | 'spm_result'
    | 'uni_offer'
    | 'uni_ldr'
    | 'spouse_cheated'
    | 'affair_caught'
    | 'random_life'
    | 'health_scare'
    | 'work_event'
    | 'marriage_drama'
    | 'court_trial'
    | 'lawyer_case'
    | 'revenge_ambush';
  chapter?: string;
  title: string;
  subtitle?: string;
  body: string;
  options: ChoiceOption[];
  targetSpouseId?: string;
  targetNeighbourId?: string;
}

export type PassingCause = 'usia lanjut'|'sakit'|'kemalangan'|'komplikasi kelahiran'|'keguguran';
export interface MemorialEntry {
  id:string; name:string; age:number; year:number; cause:PassingCause; relation:string; infant:boolean;
}
export interface Pregnancy {
  spouse:Spouse;
  conceivedAtAge:number;
  motherIsPlayer:boolean;
  motherAge:number;
}
export interface DeathSummary {
  cause: 'rejected' | 'early_death' | 'old_age' | 'max_age_101' | 'murdered' | 'childbirth';
  title: string;
  subtitle: string;
  finalAge: number;
  netWorth: number;
  bracket: TaxBracket;
  schoolLabel: string;
  spmGrade: string;
  careerTitle: string;
  spousesCount: number;
  exesCount: number;
  childrenCount: number;
  petsCount: number;
  harvestsCount: number;
  reputation: number;
  isNewBestAge: boolean;
  isNewBestWorth: boolean;
}

export interface PlayerStats {
  money: number;
  health: number; // 0..100
  happiness: number; // 0..100
  smarts: number; // 0..100
  reputation: number; // 0..100
  stress: number; // 0..100
}

export interface LifeState {
  playerName: string;
  gender: Gender;
  skinTone: string;
  outfitColor: string;
  hairColor: string;
  age: number;
  yearProgress: number;
  stage: LifeStage;
  bracket: TaxBracket;
  familySize: number;
  birthOrder: number;
  birthOrderLabel: string;
  schoolType: SchoolType;
  schoolLabel: string;
  fatherJob: string;
  motherJob: string;
  fastTrackedAsrama: boolean;
  asramaOfferShown: boolean;
  stats: PlayerStats;
  spmPoints: number;
  spmGrade: string | null;
  educationLevel: JobDef['minEducation'];
  uniCourseId: string | null;
  uniYearsLeft: number;
  partTimeJobId: string | null;
  currentJobId: string | null;
  jobYears: number;
  houseTier: HouseTier;
  carTier: CarTier;
  ride: RideType;
  ownsMotor: boolean;
  educationDebt: number;
  garden: GardenPlot[];
  harvestsCount: number;
  family: FamilyMember[];
  spouses: Spouse[];
  exes: ExSpouse[];
  children: Child[];
  memorials: MemorialEntry[];
  widowed: Spouse[];
  pregnancy: Pregnancy|null;
  lastBabyAttemptAge: number|null;
  lastPregnancyEndedAge: number|null;
  neighbours: Neighbour[];
  pets: NeighborhoodPet[];
  farmAnimals: FarmAnimal[];
  petInteractionsCount: number;
  activePartnerId: string | null;
  activeFocusNeighbourId: string | null;
  activeAffair: { name: string; startedAtAge: number } | null;
  cheatCount: number;
  isSerialCheater: boolean;
  theftCount: number;
  isThief: boolean;
  criminalRecord: number;
  jail: JailState;
  prisonerCase: PrisonerCase | null;
  insideInterior: InteriorState | null;
  revengePendingAge: number | null;
  studyCountThisYear: number;
  log: LifeLogEntry[];
  activeEvent: ActiveEvent | null;
  alive: boolean;
  deathSummary: DeathSummary | null;
  lastToast: string | null;
  seenEvents: string[];
}

export interface BestRecord {
  bestAge: number;
  bestNetWorth: number;
  livesPlayed: number;
  reached101Count: number;
}
