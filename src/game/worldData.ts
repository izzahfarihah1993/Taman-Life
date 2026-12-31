export type LandmarkId =
  | 'house'
  | 'garden'
  | 'car'
  | 'nasi_lemak'
  | 'gerai'
  | 'shoplot'
  | 'bus_stand'
  | 'school'
  | 'library'
  | 'hospital'
  | 'masjid'
  | 'police'
  | 'court'
  | 'park'
  | 'farm';

export interface LandmarkDef {
  id: LandmarkId;
  name: string;
  shortName: string;
  category: 'rumah' | 'komuniti' | 'belajar' | 'undang';
  pos: [number, number]; // world X, Z center
  doorPos: [number, number]; // interactive approach point X, Z
  radius: number;
  hasInterior?: boolean;
  busStop?: boolean;
  color: string;
  desc: string;
}

export const WORLD_LANDMARKS: Record<LandmarkId, LandmarkDef> = {
  house: {
    id: 'house',
    name: 'Rumah Anda',
    shortName: 'Rumah',
    category: 'rumah',
    pos: [0, -2.5],
    doorPos: [0, 2.35],
    radius: 3.3,
    hasInterior: true,
    color: '#b85e3f',
    desc: 'Masuk untuk rehat, ulang kaji, atau naik taraf kediaman.',
  },
  garden: {
    id: 'garden',
    name: 'Kebun Laman',
    shortName: 'Kebun',
    category: 'rumah',
    pos: [-4.6, 5.2],
    doorPos: [-2.8, 5.2],
    radius: 3.6,
    color: '#4b9659',
    desc: 'Tanam, siram & tuai hasil segar ikut keluasan laman.',
  },
  car: {
    id: 'car',
    name: 'Garaj / Kereta',
    shortName: 'Kereta',
    category: 'rumah',
    pos: [4.8, 5.0],
    doorPos: [3.2, 5.4],
    radius: 3.4,
    color: '#466a8f',
    desc: 'Beli kereta pertama, basikal, skuter atau naik taraf Mercedes.',
  },
  nasi_lemak: {
    id: 'nasi_lemak',
    name: 'Gerai Nasi Lemak Tepi Jalan',
    shortName: 'Nasi Lemak',
    category: 'komuniti',
    pos: [-8.6, 15.6],
    doorPos: [-8.6, 13.8],
    radius: 3.3,
    color: '#d97a38',
    desc: 'Gerai daun pisang wangi tepi jalan (diusahakan Ibu jika B40!).',
  },
  gerai: {
    id: 'gerai',
    name: 'Gerai Makan & Mamak',
    shortName: 'Gerai',
    category: 'komuniti',
    pos: [-19.5, 19.5],
    doorPos: [-16.8, 17.5],
    radius: 3.6,
    color: '#c45b4e',
    desc: 'Teh tarik, roti canai, lepak bersama jiran & budak-budak.',
  },
  shoplot: {
    id: 'shoplot',
    name: 'Deretan Kedai & Runcit',
    shortName: 'Kedai',
    category: 'komuniti',
    pos: [-23.5, -18.5],
    doorPos: [-21.5, -14.2],
    radius: 4.0,
    busStop: true,
    color: '#4d7ca8',
    desc: 'Beli barang, hadiah, kerja sambilan… atau cuba mencuri (berisiko!).',
  },
  bus_stand: {
    id: 'bus_stand',
    name: 'Perhentian Bas Taman',
    shortName: 'Bus Stand',
    category: 'komuniti',
    pos: [7.8, 15.3],
    doorPos: [7.8, 14.0],
    radius: 3.4,
    busStop: true,
    color: '#d9a434',
    desc: 'Tunggu & naik Bas Taman ke sekolah, library, kedai atau mahkamah.',
  },
  school: {
    id: 'school',
    name: 'Sekolah Taman Harmoni',
    shortName: 'Sekolah',
    category: 'belajar',
    pos: [-2.0, -24.0],
    doorPos: [-2.0, -18.8],
    radius: 4.4,
    hasInterior: true,
    busStop: true,
    color: '#3f6f8c',
    desc: 'Masuk bilik darjah untuk belajar bersungguh-sungguh & jumpa rakan.',
  },
  library: {
    id: 'library',
    name: 'Perpustakaan Awam',
    shortName: 'Library',
    category: 'belajar',
    pos: [16.5, -21.0],
    doorPos: [16.5, -16.8],
    radius: 4.2,
    hasInterior: true,
    busStop: true,
    color: '#5a7f6c',
    desc: 'Masuk ruang bacaan sunyi untuk naikkan IQ & markah SPM dengan pantas.',
  },
  hospital: {
    id: 'hospital',
    name: 'Hospital Taman Harmoni',
    shortName: 'Hospital',
    category: 'komuniti',
    pos: [1, -14],
    doorPos: [1, -9.5],
    radius: 3.4,
    hasInterior: true,
    busStop: true,
    color: '#278e99',
    desc: 'Masuk ke ruang menunggu, jumpa petugas dan dapatkan rawatan.',
  },
  masjid: {
    id: 'masjid',
    name: 'Masjid Al-Harmoni',
    shortName: 'Masjid',
    category: 'komuniti',
    pos: [24.0, 20.5],
    doorPos: [20.5, 17.6],
    radius: 4.4,
    busStop: true,
    color: '#2f8a75',
    desc: 'Singgah solat, sedekah dan tenangkan jiwa bersama komuniti.',
  },
  police: {
    id: 'police',
    name: 'Balai Polis & Lokap',
    shortName: 'Balai Polis',
    category: 'undang',
    pos: [25.5, -4.5],
    doorPos: [21.2, -4.5],
    radius: 4.0,
    hasInterior: true,
    busStop: true,
    color: '#304d7a',
    desc: 'Tempat pengawal bertugas, lokap pencuri & urusan kes peguam.',
  },
  court: {
    id: 'court',
    name: 'Mahkamah Daerah',
    shortName: 'Mahkamah',
    category: 'undang',
    pos: [26.5, 7.5],
    doorPos: [22.2, 7.5],
    radius: 4.0,
    hasInterior: true,
    busStop: true,
    color: '#7d6346',
    desc: 'Bicara kes kecurian, bela dengan adil atau berhadapan akibatnya.',
  },
  park: {
    id: 'park',
    name: 'Taman Permainan & Gazebo',
    shortName: 'Taman',
    category: 'komuniti',
    pos: [0, 23.0],
    doorPos: [0, 19.6],
    radius: 4.0,
    color: '#64aa58',
    desc: 'Taman ceria tempat budak-budak bermain dan remaja bersantai.',
  },
  farm: {
    id: 'farm',
    name: 'Kandang Lembu & Kambing',
    shortName: 'Ternakan',
    category: 'komuniti',
    pos: [-24.0, 26.5],
    doorPos: [-20.0, 24.5],
    radius: 4.2,
    color: '#8f6b43',
    desc: 'Belai dan beri makan lembu serta kambing kampung untuk jana duit tepi.',
  },
};

export const LANDMARK_LIST: LandmarkDef[] = Object.values(WORLD_LANDMARKS);
export const BUS_DESTINATIONS: LandmarkId[] = [
  'bus_stand',
  'school',
  'library',
  'hospital',
  'shoplot',
  'masjid',
  'police',
  'court',
];

// Neighbour house lots mapped to neighbour indices
export const NEIGHBOUR_HOUSES: Array<{
  id: string;
  label: string;
  pos: [number, number];
  doorPos: [number, number];
  ry: number;
  tier: 0 | 1 | 2 | 3;
  roof: string;
  wall: string;
  carColor: string;
}> = [
  { id: 'n-0', label: 'Rumah Pak Cik Samad', pos: [-19, -6], doorPos: [-15.2, -6], ry: Math.PI / 2, tier: 1, roof: '#4e798f', wall: '#f4eee1', carColor: '#d4a34a' },
  { id: 'n-1', label: 'Rumah Mak Cik Leha', pos: [-19, 8.2], doorPos: [-15.2, 8.2], ry: Math.PI / 2, tier: 0, roof: '#a86448', wall: '#f0e7d8', carColor: '#568072' },
  { id: 'n-2', label: 'Rumah Mei Chen', pos: [17.5, -9], doorPos: [14.2, -9], ry: -Math.PI / 2, tier: 2, roof: '#8f4d42', wall: '#f7f3eb', carColor: '#3f6e91' },
  { id: 'n-3', label: 'Rumah Rizal (T20)', pos: [17.5, 4.2], doorPos: [14.2, 4.2], ry: -Math.PI / 2, tier: 3, roof: '#2d3a45', wall: '#fcfaf5', carColor: '#e6e8ec' },
];

export const HOUSE_GARDEN_COUNT_BY_TIER: Record<0 | 1 | 2 | 3 | 4, number> = {
  0: 2, // B40: tiny patch
  1: 4, // M40: modest yard
  2: 6, // T20: wide garden
  3: 8, // T1: huge bungalow garden
  4: 8, // Vila Diraja: huge garden
};
