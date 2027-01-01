import {useEffect,useState} from "react";
import {CompactPages} from "./CompactPanel";
import {
  BedDouble,
  ChevronRight,
  BookOpen,
  Bus,
  Car,
  DoorOpen,
  Droplets,
  Gavel,
  Gift,
  HandHeart,
  Heart,
  Home,
  Lock,
  MessageCircle,
  PawPrint,
  ShieldAlert,
  Sparkles,
  Sprout,
  Stethoscope,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import {
  CARS,
  CROPS,
  HOUSES,
  PET_PERSONALITY_BM,
  RELATION_LABEL_BM,
  RIDES,
} from '../game/content';
import { getBusFare, getMaxSpouses, getProposalChance, isPotentialMatch, PERSONALITY_BM } from '../game/lifeSim';
import { BUS_DESTINATIONS, WORLD_LANDMARKS, type LandmarkId } from '../game/worldData';
import type {
  CarTier,
  CropId,
  HouseTier,
  InteriorKind,
  LifeState,
  RideType,
} from '../game/types';
import type { NearbyInteractable } from '../three/TamanWorld';

interface CardItem {
  id: string;
  title: string;
  desc: string;
  hint: string;
  accent?: boolean;
  danger?: boolean;
  disabled?: boolean;
  icon: typeof Heart;
  iconColor: string;
  onClick: () => void;
}

interface ProximityCardMenuProps {
  target: NearbyInteractable;
  life: LifeState;
  selectedCrop: CropId;
  onClose: () => void;
  onPet: (petId: string) => void;
  onFeedPet: (petId: string) => void;
  onPlayPet: (petId: string) => void;
  onAdoptPet: (petId: string) => void;
  onFarmAction: (animalId: string, action: 'feed' | 'milk' | 'pet') => void;
  onNeighbourAction: (id: string, action: 'talk' | 'gift' | 'flirt' | 'help') => void;
  onFamilyAction: (id: string, action: 'talk' | 'help') => void;
  onStartDating: (id: string) => void;
  onPropose: (id: string) => void;
  onPlant: (plotId: number, cropId: CropId) => void;
  onWater: (plotId: number) => void;
  onHarvest: (plotId: number) => void;
  onRestHome: () => void;
  onStudy: () => void;
  onClinic: () => void;
  onUpgradeHouse: (tier: HouseTier) => void;
  onDriveOut: () => void;
  onUpgradeCar: (tier: CarTier) => void;
  onBuyRide: (ride: RideType) => void;
  onEnterInterior: (kind: InteriorKind, label: string, neighbourId?: string) => void;
  onLandmarkAction: (
    landmark: string,
    action: 'eat' | 'pray' | 'sedekah' | 'study_school' | 'study_library' | 'buy_gift' | 'help_ibu' | 'memorial',
  ) => void;
  onBoardBus: (dest: LandmarkId) => void;
  onSteal: (sourceLabel: string) => void;
  onOpenLawyerCase: () => void;
}

export function ProximityCardMenu(props: ProximityCardMenuProps) {
  const { target, life, selectedCrop } = props;
  const [compact,setCompact]=useState(()=>window.matchMedia('(max-width:620px) and (orientation:portrait)').matches);
  useEffect(()=>{const query=window.matchMedia('(max-width:620px) and (orientation:portrait)');const change=()=>setCompact(query.matches);query.addEventListener('change',change);return()=>query.removeEventListener('change',change);},[]);
  const [rich,setRich]=useState(false);
  useEffect(()=>setRich(false),[target.kind,target.id]);
  const maxSpouses = getMaxSpouses(life.gender);
  const adoptedPetsCount = life.pets.filter((p) => p.adopted).length;

  let headerTitle = target.label;
  let headerSub = 'Anda berada berhampiran';
  let headerColor = '#ad526b';
  let cards: CardItem[] = [];

  if (target.kind === 'pet') {
    const pet = life.pets.find((p) => p.id === target.id);
    if (!pet) return null;
    headerTitle = pet.name;
    headerSub = `${pet.species === 'cat' ? 'Kucing' : 'Anjing'} · ${PET_PERSONALITY_BM[pet.personality]} · ${pet.adopted ? 'Di Rumah' : `Mesra ${pet.affection}%`}`;
    headerColor = '#b95778';
    cards = [
      { id: 'pet', title: 'Belai Lembut', desc: `Usap kepala ${pet.name} hingga mendengkur.`, hint: '+22% Mesra', icon: PawPrint, iconColor: '#b95778', onClick: () => props.onPet(pet.id) },
      { id: 'feed', title: 'Bagi Snek', desc: `Suapkan snek kegemaran ${pet.name}.`, hint: 'RM 25 · +30%', icon: Utensils, iconColor: '#e08b3e', disabled: life.stats.money < 25, onClick: () => props.onFeedPet(pet.id) },
      { id: 'play', title: 'Main Bersama', desc: 'Kejar-kejar ceria di tepi laman.', hint: '+18% · +10 Ceria', icon: Sparkles, iconColor: '#4c9e74', onClick: () => props.onPlayPet(pet.id) },
      {
        id: 'adopt',
        title: pet.adopted ? 'Sudah Dibela!' : 'Pelihara ke Rumah',
        desc: pet.adopted ? 'Menaikkan hasil kebun +15%.' : 'Perlukan 50% mesra untuk bawa pulang.',
        hint: pet.adopted ? 'Bonus +15%' : pet.affection >= 50 ? 'Sedia!' : `Perlu ${50 - pet.affection}%`,
        accent: !pet.adopted && pet.affection >= 50 && adoptedPetsCount < 4,
        disabled: pet.adopted || pet.affection < 50 || adoptedPetsCount >= 4,
        icon: Heart,
        iconColor: '#c4455d',
        onClick: () => props.onAdoptPet(pet.id),
      },
    ];
  } else if (target.kind === 'farm') {
    const a = life.farmAnimals.find((x) => x.id === target.id);
    if (!a) return null;
    headerTitle = a.name;
    headerSub = `${a.species === 'cow' ? 'Lembu' : 'Kambing'} Kampung · Rapat ${a.bond}%`;
    headerColor = '#8f6b43';
    cards = [
      { id: 'feed', title: 'Bagi Rumput Segar', desc: 'Beri makan rumput hijau di kandang.', hint: 'RM 15 · +18%', icon: Sprout, iconColor: '#4b9659', disabled: life.stats.money < 15, onClick: () => props.onFarmAction(a.id, 'feed') },
      { id: 'milk', title: 'Perah & Jual Susu', desc: `Jana pendapatan sampingan daripada ${a.name}.`, hint: a.species === 'cow' ? '+RM 85' : '+RM 65', accent: true, icon: Utensils, iconColor: '#d99e2b', onClick: () => props.onFarmAction(a.id, 'milk') },
      { id: 'pet', title: 'Belai Lembut', desc: 'Tenangkan minda di padang kampung.', hint: '+6 Ceria · -5 Stres', icon: HandHeart, iconColor: '#c97a4b', onClick: () => props.onFarmAction(a.id, 'pet') },
      { id: 'info', title: 'Suasana Kampung', desc: 'Lembu & kambing dijaga bersama warga taman.', hint: `Diberi makan ${a.fedCount}×`, disabled: true, icon: Sparkles, iconColor: '#71685f', onClick: () => {} },
    ];
  } else if (target.kind === 'family') {
    const f = life.family.find((x) => x.id === target.id);
    if (!f) return null;
    headerTitle = `${RELATION_LABEL_BM[f.relation]} · ${f.name}`;
    headerSub = `${f.jobLabel} · Kemesraan ${f.bond}%`;
    headerColor = '#c97e59';
    cards = [
      { id: 'talk', title: 'Berbual Mesra', desc: 'Tanya khabar dan kongsi kisah harian.', hint: '+6% Mesra · +5 Ceria', icon: MessageCircle, iconColor: '#3f7d65', onClick: () => props.onFamilyAction(f.id, 'talk') },
      {
        id: 'help',
        title: f.relation === 'mother' && f.alive && f.jobLabel.includes('Nasi Lemak') ? 'Tolong Gerai Ibu' : 'Bantu Keluarga',
        desc: f.relation === 'mother' && f.alive && f.jobLabel.includes('Nasi Lemak') ? 'Bantu bungkus nasi lemak tepi jalan.' : 'Ringankan kerja di rumah bersama keluarga.',
        hint: f.relation === 'mother' && f.alive && f.jobLabel.includes('Nasi Lemak') ? '+RM 180 · +6% Ibu' : '+10% Mesra',
        accent: f.relation === 'mother' && f.alive && f.jobLabel.includes('Nasi Lemak'),
        icon: HandHeart,
        iconColor: '#d97a38',
        onClick: () => props.onFamilyAction(f.id, 'help'),
      },
    ];
  } else if (target.kind === 'neighbour') {
    const n = life.neighbours.find((x) => x.id === target.id);
    if (!n) return null;
    headerTitle = n.name;
    headerSub = `${n.role} · ${PERSONALITY_BM[n.personality]} · Hubungan ${n.relationship}% · Cinta ${n.romance}%${n.dating ? ' · Bercinta' : ''}${n.isLdr ? ' (LDR)' : ''}`;
    headerColor = '#3f7d65';

    const canDate =
      !n.dating &&
      isPotentialMatch(life,n) &&
      ((life.age >= 17 && n.relationship >= 100) ||
        (life.age >= 13 && life.age < 17 && (n.relationship >= 80 || n.romance >= 70)));
    const canPropose =
      life.age >= 26 && n.age >= 18 &&
      isPotentialMatch(life,n) &&
      life.spouses.length < maxSpouses &&
      (life.gender === 'guy' ? n.gender === 'girl' : n.gender === 'guy');
    const odds = Math.round(getProposalChance(life, n.id) * 100);

    cards = [
      { id: 'talk', title: 'Berbual', desc: `Berbual mesra (makin mencabar jika kerap).`, hint: n.talksThisYear < 2 ? '+5% Hubungan' : '+1–2%', icon: MessageCircle, iconColor: '#3f7d65', onClick: () => props.onNeighbourAction(n.id, 'talk') },
      { id: 'gift', title: 'Beri Hadiah', desc: 'Kuih & bunga istimewa buat tanda ingatan.', hint: 'RM 120 · +9%', icon: Gift, iconColor: '#d98c3f', disabled: life.stats.money < 120, onClick: () => props.onNeighbourAction(n.id, 'gift') },
      canDate
        ? { id: 'date', title: 'Bercinta Rasmi!', desc: 'Ajak menjadi pasangan kekasih rasmi!', hint: life.age >= 17 ? '100% · Bercinta' : 'Cinta Remaja', accent: true, icon: Heart, iconColor: '#d4456c', onClick: () => props.onStartDating(n.id) }
        : canPropose
          ? { id: 'propose', title: `Lamar ${n.name}`, desc: 'Jika ditolak, kehidupan diteruskan. Boleh kenali orang lain.', hint: `Peluang ${odds}%`, accent: true, icon: Heart, iconColor: '#c4455d', onClick: () => props.onPropose(n.id) }
          : { id: 'help', title: 'Bantu Jiran', desc: 'Tolong kemas laman atau angkat barang.', hint: '+6% · +3 Rep', icon: HandHeart, iconColor: '#4d7ca8', onClick: () => props.onNeighbourAction(n.id, 'help') },
      {
        id: 'flirt',
        title: isPotentialMatch(life,n) ? 'Bermesra' : 'Senyum Mesra',
        desc: isPotentialMatch(life,n) ? 'Perlu ≥25% hubungan untuk mula bercinta.' : 'Ucapkan salam hormat.',
        hint: isPotentialMatch(life,n) ? '+8% Cinta' : '+Hubungan',
        disabled: isPotentialMatch(life,n) && n.relationship < 25,
        icon: Heart,
        iconColor: '#b95778',
        onClick: () => props.onNeighbourAction(n.id, isPotentialMatch(life,n) ? 'flirt' : 'talk'),
      },
    ];
  } else if (target.kind === 'neighbour_house') {
    const owner = life.neighbours.find((n) => n.id === target.id);
    const unlocked = Boolean(owner && (owner.relationship >= 80 || life.spouses.some(sp=>sp.neighbourId===owner.id||sp.name===owner.name)));
    headerTitle = target.label;
    headerSub = owner ? `Hubungan: ${owner.relationship}% (Perlu ≥80% untuk masuk)` : 'Rumah jiran';
    headerColor = unlocked ? '#3f7d65' : '#9e5346';
    cards = [
      {
        id: 'enter-nh',
        title: unlocked ? 'Masuk Rumah Jiran' : 'Pintu Berkunci (80%)',
        desc: unlocked ? 'Anda dijemput masuk ke ruang tamu jiran.' : `Rapatkan hubungan dahulu hingga 80%!`,
        hint: unlocked ? 'Masuk' : `Perlu ${owner ? 80 - owner.relationship : 80}% lagi`,
        accent: unlocked,
        disabled: !unlocked,
        icon: unlocked ? DoorOpen : Lock,
        iconColor: unlocked ? '#3f7d65' : '#9e5346',
        onClick: () => props.onEnterInterior('neighbour', target.label, target.id),
      },
      {
        id: 'steal-nh',
        title: 'Cuba Mencuri Barang',
        desc: 'Ambil sesuatu tanpa pengetahuan pemilik.',
        hint: 'Pilihan',
        danger: true,
        icon: ShieldAlert,
        iconColor: '#b53b3b',
        onClick: () => props.onSteal(target.label),
      },
    ];
  } else if (target.kind === 'garden') {
    const emptyPlot = life.garden.find((p) => !p.cropId);
    const growingPlot = life.garden.find((p) => p.cropId && p.progress < 100);
    const readyPlot = life.garden.find((p) => p.cropId && p.progress >= 100);
    const cropDef = CROPS.find((c) => c.id === selectedCrop) ?? CROPS[0];
    headerTitle = `Kebun Laman (${life.garden.length} batas)`;
    headerSub = `Benih: ${cropDef.name}${adoptedPetsCount > 0 ? ` · Bonus +${Math.min(60, adoptedPetsCount * 15)}%` : ''}`;
    headerColor = '#4b9659';
    cards = [
      { id: 'plant', title: `Tanam ${cropDef.name}`, desc: emptyPlot ? 'Semai pada batas kosong.' : 'Semua batas penuh.', hint: emptyPlot ? `RM ${cropDef.seedCost}` : 'Penuh', disabled: !emptyPlot || life.stats.money < cropDef.seedCost, icon: Sprout, iconColor: '#4b9659', onClick: () => emptyPlot && props.onPlant(emptyPlot.id, selectedCrop) },
      { id: 'water', title: 'Siram Pokok', desc: growingPlot ? 'Cepatkan pertumbuhan.' : 'Tiada pokok membesar.', hint: growingPlot ? '+18%' : 'Tiada', disabled: !growingPlot, icon: Droplets, iconColor: '#4998c9', onClick: () => growingPlot && props.onWater(growingPlot.id) },
      { id: 'harvest', title: 'Tuai Hasil', desc: readyPlot ? 'Jual hasil segar untuk untung.' : 'Tunggu 100% masak.', hint: readyPlot ? 'Sedia!' : 'Belum', accent: Boolean(readyPlot), disabled: !readyPlot, icon: Sparkles, iconColor: '#d99e2b', onClick: () => readyPlot && props.onHarvest(readyPlot.id) },
      { id: 'rest', title: 'Rehat di Kebun', desc: 'Nikmati udara segar laman.', hint: '+8 Sihat · -10 Stres', icon: BedDouble, iconColor: '#6f8f52', onClick: () => props.onRestHome() },
    ];
  } else if (target.kind === 'house') {
    const nextHouse = HOUSES.find((h) => h.tier === life.houseTier + 1);
    headerTitle = HOUSES[life.houseTier].name;
    headerSub = `Kediaman anda · ${HOUSES[life.houseTier].plots} batas kebun`;
    headerColor = '#b85e3f';
    cards = [
      { id: 'enter', title: 'Masuk ke Dalam Rumah', desc: 'Bilik tidur, sofa & meja belajar anda.', hint: 'Masuk 3D', accent: true, icon: DoorOpen, iconColor: '#b85e3f', onClick: () => props.onEnterInterior('home', HOUSES[life.houseTier].name) },
      { id: 'rest', title: 'Rehat & Minum Teh', desc: 'Pulihkan kesihatan dan kurangkan stres.', hint: '+8 Sihat · -10 Stres', icon: BedDouble, iconColor: '#5c82a3', onClick: () => props.onRestHome() },
      { id: 'clinic', title: 'Rawatan Klinik', desc: 'Pemeriksaan kesihatan menuju 101 tahun.', hint: 'RM 450 · +14 Sihat', disabled: life.stats.money < 450, icon: Stethoscope, iconColor: '#c95b4e', onClick: () => props.onClinic() },
      nextHouse
        ? { id: 'up-house', title: `Naik Taraf: ${nextHouse.name}`, desc: `${nextHouse.plots} batas kebun & lebih cantik!`, hint: `RM ${nextHouse.cost.toLocaleString()}`, accent: life.stats.money >= nextHouse.cost, disabled: life.stats.money < nextHouse.cost, icon: Home, iconColor: '#b85e3f', onClick: () => props.onUpgradeHouse(nextHouse.tier) }
        : { id: 'max', title: 'Vila Impian!', desc: 'Tahap kediaman tertinggi.', hint: 'Maksimum', disabled: true, icon: Home, iconColor: '#2f7a56', onClick: () => {} },
    ];
  } else if (target.kind === 'car') {
    const nextCar = CARS.find((c) => c.tier === life.carTier + 1);
    const bike = RIDES.find((r) => r.id === 'bike')!;
    const scooter = RIDES.find((r) => r.id === 'scooter')!;
    const motor=RIDES.find(r=>r.id==='motor')!;
    headerTitle = CARS[life.carTier].name;
    headerSub = life.carTier === 0 ? 'Belum ada kereta — usaha beli kereta pertama!' : 'Di garaj rumah anda';
    headerColor = '#466a8f';
    cards = [
      { id: 'drive', title: 'Jalan-Jalan Naik Kereta', desc: life.carTier === 0 ? 'Beli kereta dahulu.' : 'Ambil angin petang.', hint: life.carTier === 0 ? 'Tiada Kereta' : 'RM 40', disabled: life.carTier === 0 || life.stats.money < 40, icon: Car, iconColor: '#466a8f', onClick: () => props.onDriveOut() },
      nextCar
        ? { id: 'up-car', title: `Beli ${nextCar.name}`, desc: nextCar.description, hint: `RM ${nextCar.cost.toLocaleString()}`, accent: life.stats.money >= nextCar.cost, disabled: life.stats.money < nextCar.cost, icon: Car, iconColor: '#b85e3f', onClick: () => props.onUpgradeCar(nextCar.tier) }
        : { id: 'max-c', title: 'Mercedes Kelas-S!', desc: 'Garaj paling mewah di taman.', hint: 'Maksimum', disabled: true, icon: Car, iconColor: '#2f7a56', onClick: () => {} },
      { id: 'bike', title: life.ride === 'bike' ? 'Basikal Aktif' : 'Beli Basikal', desc: 'Kayuh laju 1.6× ke sekolah.', hint: life.ride === 'bike' ? 'Aktif' : `RM ${bike.cost}`, disabled: life.ride === 'bike' || life.stats.money < bike.cost, icon: Zap, iconColor: '#3e9278', onClick: () => props.onBuyRide('bike') },
      { id: 'scooter', title: life.ride === 'scooter' ? 'Skuter Aktif' : 'Beli Skuter', desc: 'Pantas 2.15× sekitar taman.', hint: life.ride === 'scooter' ? 'Aktif' : `RM ${scooter.cost.toLocaleString()}`, disabled: life.ride === 'scooter' || life.stats.money < scooter.cost, icon: Zap, iconColor: '#e07a52', onClick: () => props.onBuyRide('scooter') },
      { id:'motor', title:life.ride==='motor'?'Motosikal Aktif':life.ownsMotor?'Guna Motosikal':'Beli Motosikal', desc:life.ownsMotor?'Motosikal milik anda.':'Diperlukan untuk kerja rider; umur 18+.', hint:life.ownsMotor?'Sudah dimiliki':`RM ${motor.cost.toLocaleString()}`, disabled:life.age<18||life.ride==='motor'||(!life.ownsMotor&&life.stats.money<motor.cost), icon:Zap,iconColor:'#466d91',onClick:()=>props.onBuyRide('motor') },

    ];
  } else {
    // Landmark interactions!
    const lm = WORLD_LANDMARKS[target.id as LandmarkId];
    if (!lm) return null;
    headerTitle = lm.name;
    headerSub = lm.desc;
    headerColor = lm.color;

    if(lm.id==='cemetery'){cards=[{id:'memorial',title:'Ziarah & Kenangan',desc:'Baca rekod keluarga dan jiran dengan tertib.',hint:life.memorials.length+' kenangan',icon:Heart,iconColor:'#698063',accent:true,onClick:()=>props.onLandmarkAction(lm.name,'memorial')}];}
    else if (lm.id === 'hospital') {
      cards=[{id:'enter-h',title:'Masuk Hospital',desc:'Berjumpa petugas di ruang menunggu dan dapatkan rawatan.',hint:'Masuk 3D',accent:true,icon:Stethoscope,iconColor:'#278e99',onClick:()=>props.onEnterInterior('hospital',lm.name)}];
    } else if (lm.id === 'school') {
      cards = [
        { id: 'enter-s', title: 'Masuk Kelas Sekolah', desc: 'Lihat bilik darjah 3D dan belajar fokus.', hint: 'Masuk 3D', accent: true, icon: DoorOpen, iconColor: '#3f6f8c', onClick: () => props.onEnterInterior('school', lm.name) },
      ];
    } else if (lm.id === 'library') {
      cards = [
        { id: 'enter-l', title: 'Masuk Perpustakaan', desc: 'Ruang bacaan sunyi & rak buku.', hint: 'Masuk 3D', accent: true, icon: DoorOpen, iconColor: '#5a7f6c', onClick: () => props.onEnterInterior('library', lm.name) },
      ];
    } else if (lm.id === 'nasi_lemak') {
      cards = [
        { id: 'eat-nl', title: 'Beli Nasi Lemak Daun Pisang', desc: 'Sambal tumis padu & telur rebus hangat.', hint: 'RM 12 · +8 Ceria', icon: Utensils, iconColor: '#d97a38', disabled: life.stats.money < 12, onClick: () => props.onLandmarkAction(lm.name, 'eat') },
        { id: 'help-nl', title: 'Bantu Gerai', desc: 'Bantu menyediakan tempahan dan dapatkan duit saku.', hint: '+RM 180', accent: true, icon: HandHeart, iconColor: '#c95e2c', onClick: () => props.onLandmarkAction(lm.name, 'help_ibu') },
      ];
    } else if (lm.id === 'gerai') {
      cards = [
        { id: 'eat-g', title: 'Roti Canai & Teh Tarik', desc: 'Lepak santai sambil mendengar cerita jiran.', hint: 'RM 12 · +8 Ceria', icon: Utensils, iconColor: '#c45b4e', disabled: life.stats.money < 12, onClick: () => props.onLandmarkAction(lm.name, 'eat') },
        { id: 'steal-g', title: 'Curi Tabung Kaunter', desc: 'Ambil wang dari tabung kaunter.', hint: 'Pilihan', danger: true, icon: ShieldAlert, iconColor: '#b53b3b', onClick: () => props.onSteal(lm.name) },
      ];
    } else if (lm.id === 'shoplot') {
      cards = [
        { id: 'buy', title: 'Beli Barang & Snek', desc: 'Isi keperluan harian di kedai runcit.', hint: 'RM 95 · +6 Ceria', icon: Gift, iconColor: '#4d7ca8', disabled: life.stats.money < 95, onClick: () => props.onLandmarkAction(lm.name, 'buy_gift') },
        { id: 'steal-shop', title: 'Mencuri di Kedai (Pencuri!)', desc: 'Ambil barang dari kedai tanpa membayar.', hint: 'Pilihan', danger: true, icon: ShieldAlert, iconColor: '#b53b3b', onClick: () => props.onSteal(lm.name) },
      ];
    } else if (lm.id === 'masjid') {
      cards = [
        { id: 'pray', title: 'Solat & Tenangkan Hati', desc: 'Hapuskan tekanan hidup dan tambah ketenangan.', hint: '+9 Ceria · -14 Stres', accent: true, icon: Sparkles, iconColor: '#2f8a75', onClick: () => props.onLandmarkAction(lm.name, 'pray') },
        { id: 'sedekah', title: 'Sedekah Tabung Surau', desc: 'Kongsi rezeki bersama penduduk taman.', hint: 'RM 50 · +6 Rep', icon: HandHeart, iconColor: '#3f7d65', disabled: life.stats.money < 50, onClick: () => props.onLandmarkAction(lm.name, 'sedekah') },
      ];
    } else if (lm.id === 'bus_stand') {
      const fare = getBusFare(life);
      cards = BUS_DESTINATIONS.filter((id) => id !== 'bus_stand').slice(0, 4).map((destId) => ({
        id: `bus-${destId}`,
        title: `Ke ${WORLD_LANDMARKS[destId].shortName}`,
        desc: `Naik Bas Taman terus ke ${WORLD_LANDMARKS[destId].name}.`,
        hint: `Tambang RM ${fare}`,
        icon: Bus,
        iconColor: '#d9a434',
        onClick: () => props.onBoardBus(destId),
      }));
    } else if (lm.id === 'police' || lm.id === 'court') {
      const isLawyer = life.currentJobId === 'lawyer';
      cards = [
        {
          id: 'enter-pc',
          title: lm.id === 'police' ? 'Lihat Lokap Balai' : 'Masuk Mahkamah',
          desc: lm.id === 'police' ? 'Tinjau ruang lokap tahanan.' : 'Dewan perbicaraan Hakim Sofia.',
          hint: 'Masuk 3D',
          icon: DoorOpen,
          iconColor: lm.color,
          onClick: () => props.onEnterInterior(lm.id === 'police' ? 'jail' : 'court', lm.name),
        },
        {
          id: 'lawyer-case',
          title: isLawyer ? 'Urus Kes Tahanan!' : 'Tugas Peguam Sahaja',
          desc: isLawyer ? 'Pilih cara mengendalikan kes anak guam.' : 'Capai ijazah Undang-Undang untuk jadi Peguam Bela.',
          hint: isLawyer ? 'Buka Kes' : 'Perlu Kerja Peguam',
          accent: isLawyer,
          disabled: !isLawyer,
          icon: Gavel,
          iconColor: '#7d6346',
          onClick: () => props.onOpenLawyerCase(),
        },
      ];
    } else {
      cards = [
        { id: 'chill', title: 'Bersantai di Taman', desc: 'Nikmati pemandangan hijau & angin petang.', hint: '+8 Ceria · -10 Stres', icon: Sparkles, iconColor: '#4b9659', onClick: () => props.onRestHome() },
      ];
    }
  }

  if(['neighbour','family','pet','farm'].includes(target.kind))headerSub+=' · Menunggu anda';
  if(compact&&!rich)return <div className="taman-proximity pocket-proximity pointer-events-auto" role="dialog" aria-label={`Interaksi ${headerTitle}`}>
    <CompactPages key={target.kind+'-'+target.id} title={headerTitle} pageSize={4} columns={2} actions={cards.map(c=>({id:c.id,label:c.title,hint:c.hint,description:c.desc,icon:c.icon,color:c.iconColor,onClick:c.onClick,disabled:c.disabled,quiet:c.danger||['cemetery','hospital','police','court'].includes(target.id)}))} controls={<><button type="button" aria-label="Butiran interaksi" onClick={()=>setRich(true)}>i</button><button type="button" aria-label="Tutup menu interaksi" onClick={props.onClose}><X size={17}/></button></>}/>
    <span className="pocket-interaction-sub">{headerSub}</span>
  </div>;
  return (
    <div
      key={`${target.kind}-${target.id}`}
      className={`taman-proximity ${compact&&rich?'proximity-detail':''} animate-pop-in pointer-events-auto mx-auto w-full max-w-[520px] rounded-[22px] border-2 border-[#e0ccb0] bg-[#fffaf5]/97 p-2.5 shadow-[0_12px_30px_rgba(40,28,16,0.22)] sm:mx-0 sm:mr-2 sm:self-end`}
      role="dialog"
      aria-label={`Interaksi ${headerTitle}`}
    >
      <div className="proximity-heading mb-1.5 flex items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="interaction-title-dot h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: headerColor }} aria-hidden="true" />
            <h3 className="font-display text-sm font-extrabold text-[#3e4b3f]">{headerTitle}</h3>
          </div>
          <p className="text-[10.5px] font-semibold text-[#71685f]">{headerSub}</p>
        </div>
        <button
          type="button"
          onClick={compact&&rich?()=>setRich(false):props.onClose}
          aria-label={compact&&rich?"Kembali ke interaksi ringkas":"Tutup menu interaksi"}
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#e5d6ca] bg-[#f7f1e8] text-[#526357] hover:bg-[#efe1ca]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="proximity-grid grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              disabled={card.disabled}
              data-animated-card="interaction"
              data-card-variant={card.danger?'danger':card.accent?'featured':'standard'}
              data-tap-tone={card.danger||target.id==='cemetery'||target.id==='hospital'||target.id==='police'||target.id==='court'?'quiet':undefined}
              onClick={card.onClick}
              className={`interaction-card animate-card-deal card-delay-${Math.min(3, idx)} group flex min-h-[60px] cursor-pointer flex-col justify-between rounded-xl border-2 p-2 text-left transition-all hover:-translate-y-0.5 active:scale-[0.98] ${
                card.disabled
                  ? 'cursor-not-allowed border-[#e6d9c6] bg-[#f8f3ea] opacity-55'
                  : card.danger
                    ? 'border-[#cf6969] bg-[#fdf0f0] hover:border-[#a83232] hover:bg-[#fae2e2]'
                    : card.accent
                      ? 'border-[#b95778] bg-[#fdf0f4] hover:border-[#b8466a] hover:bg-[#fce6ed]'
                      : 'border-[#e5d6ca] bg-[#f7f1e8] hover:border-[#b95770] hover:bg-[#fff3e0]'
              }`}
            >
              <div className="interaction-body flex items-start gap-2">
                <span className="card-sticker mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#fffaf5] shadow-sm" style={{ color: card.iconColor, backgroundColor:card.iconColor+'20',borderColor:card.iconColor+'35' }}>
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true"/>
                </span>
                <div className="interaction-copy min-w-0 flex-1">
                  <div className="text-[11.5px] font-extrabold leading-tight text-[#3e4b3f]">{card.title}</div>
                  <p className="mt-0.5 text-[10px] leading-snug text-[#665340]">{card.desc}</p>
                </div>
              </div>
              <div className="interaction-hint mt-1 flex justify-end">
                <span className="card-hint-chip rounded-md bg-[#fffaf5] px-1.5 py-0.5 text-[9.5px] font-bold text-[#536858] tabular-nums">{card.hint}</span>{!card.disabled&&<ChevronRight aria-hidden="true" size={17} className="card-chevron"/>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
