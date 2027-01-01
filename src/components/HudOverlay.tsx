import {
  Briefcase,
  BookOpen,
  Stethoscope as ClinicIcon,
  Plane,
  Dices,
  Coffee,
  PawPrint as PetIcon,
  GraduationCap,
  Stethoscope,
  PawPrint,
  Store,
  Utensils,
  Building2,
  Bus,
  ChevronDown,
  ChevronLeft,
  X,
  Users,
  Car,
  Info,
  NotebookPen,
  List,
  ChevronUp,
  DoorOpen,
  FastForward,
  Footprints,
  Gavel,
  Heart,
  Home,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  CalendarDays,
  Wallet,
  ShieldAlert,
  Sparkles,
  Sprout,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect,useState } from 'react';
import { MatchCatalogue } from './MatchCatalogue';
import { PersonPortrait } from './PersonPortrait';
import {TouchControls} from './TouchControls';
import {maritalStatus,babyRequirement,adultChildMatches} from '../game/lifeCycle';
import {
  BRACKET_INFO,
  CARS,
  CROPS,
  EDUCATION_LABEL_BM,
  EDUCATION_RANK,
  HOUSES,
  JOBS,
  PART_TIME_JOBS,
  RELATION_LABEL_BM,
  RIDES,
  STAGE_LABEL_BM,
  UNI_COURSES,
} from '../game/content';
import { getChapterForAge, getMaxSpouses, partTimeRequirement,partTimeNetPay,tuitionFunding,projectedSalary, PERSONALITY_BM, isPotentialMatch } from '../game/lifeSim';
import { BUS_DESTINATIONS, LANDMARK_LIST, type LandmarkId } from '../game/worldData';
import type {
  CarTier,
  CropId,
  HouseTier,
  InteriorKind,
  LifeState,
  RideType,
} from '../game/types';
import type { NearbyInteractable } from '../three/TamanWorld';
import { ProximityCardMenu } from './ProximityCardMenu';
import {CompactPages,DetailPager,type QuickAction} from './CompactPanel';

export type DockTab = 'life' | 'garden' | 'pets' | 'shop' | 'career' | 'romance' | 'places' | 'log';

interface HudOverlayProps {
  life: LifeState;
  noticeVersion?: number;
  timeSpeed: 0 | 1 | 2;
  muted: boolean;
  nearby: NearbyInteractable | null;
  menuOpen: boolean;
  activeTab: DockTab;
  dockOpen: boolean;
  onSetTab: (t: DockTab) => void;
  onToggleDock: () => void;
  onSetTimeSpeed: (s: 0 | 1 | 2) => void;
  onAdvanceYear: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onOpenNearbyMenu: () => void;
  onCloseNearbyMenu: () => void;
  onWalkTo: (kind: NearbyInteractable['kind'], id: string) => void;
  onDoActivity: (a: 'walk' | 'clinic' | 'vacation' | 'study') => void;
  onPlant: (plotId: number, cropId: CropId) => void;
  onWater: (plotId: number) => void;
  onHarvest: (plotId: number) => void;
  onPet: (petId: string) => void;
  onFeedPet: (petId: string) => void;
  onPlayPet: (petId: string) => void;
  onAdoptPet: (petId: string) => void;
  onFarmAction: (animalId: string, action: 'feed' | 'milk' | 'pet') => void;
  onUpgradeHouse: (tier: HouseTier) => void;
  onUpgradeCar: (tier: CarTier) => void;
  onBuyRide: (ride: RideType) => void;
  onSelectJob: (jobId: string) => void;
  onSelectPartTime: (ptId: string | null) => void;
  onNeighbourAction: (id: string, action: 'talk' | 'gift' | 'flirt' | 'help') => void;
  onFamilyAction: (id: string, action: 'talk' | 'help') => void;
  onStartDating: (id: string) => void;
  onPropose: (id: string) => void;
  onDivorce: (spouseId: string) => void;
  onHaveChild: (spouseId?: string) => void;
  onRestHome: () => void;
  onDriveOut: () => void;
  onEnterInterior: (kind: InteriorKind, label: string, neighbourId?: string) => void;
  onExitInterior: () => void;
  onLandmarkAction: (
    landmark: string,
    action: 'eat' | 'pray' | 'sedekah' | 'study_school' | 'study_library' | 'buy_gift' | 'help_ibu' | 'memorial',
  ) => void;
  onBoardBus: (dest: LandmarkId) => void;
  onSteal: (sourceLabel: string) => void;
  onAdvanceJailDay: () => void;
  onOpenLawyerCase: () => void;
  onFocusNeighbour: (id: string) => void;
  onMeetOnline: () => void;
  onConnectCatalogue:(id:string)=>void;
  jodohRequest:number;
  memorialRequest:number;
  onRotateCamera:(direction:-1|1)=>void;
  onZoomCamera:(direction:-1|1)=>void;
  onResetCamera:()=>void;
  onMoveDirection:(direction:'up'|'down'|'left'|'right',pressed:boolean)=>void;
  onTamanMoment:()=>void;
  onAdoptOut:(id:string)=>void;
  onMarryChild:(id:string,partnerId:string)=>void;
  onEndDating: (id:string)=>void;
  onQualityTime: (id:string)=>void;
}

export function HudOverlay(props: HudOverlayProps) {
  const { life, timeSpeed, muted, nearby, menuOpen, activeTab, dockOpen } = props;
  const showInteraction=Boolean(nearby&&menuOpen&&!life.activeEvent&&!life.insideInterior);
  const [compactPhone,setCompactPhone]=useState(()=>window.matchMedia('(max-width:620px) and (orientation:portrait)').matches);
  const [detailOpen,setDetailOpen]=useState(false);
  const [placeChoice,setPlaceChoice]=useState<LandmarkId|null>(null);
  useEffect(()=>{
    const query=window.matchMedia('(max-width:620px) and (orientation:portrait)');
    const change=()=>{setCompactPhone(query.matches);setDetailOpen(false);setPlaceChoice(null);};
    query.addEventListener('change',change);
    return ()=>query.removeEventListener('change',change);
  },[]);
  useEffect(()=>{if(!dockOpen||showInteraction||life.activeEvent){setDetailOpen(false);setPlaceChoice(null);}},[dockOpen,showInteraction,life.activeEvent]);
  const [selectedCrop, setSelectedCrop] = useState<CropId>('kangkung');
  const [workSub,setWorkSub]=useState<'part'|'career'>('part');
  const [peopleSearch,setPeopleSearch]=useState('');
  const [singlesOnly,setSinglesOnly]=useState(false);
  const [peopleSub, setPeopleSub] = useState<'active' | 'family' | 'log' | 'online' | 'memorial'>('active');

  useEffect(()=>{if(props.jodohRequest>0){setPeopleSub('online');setDetailOpen(true);}},[props.jodohRequest]);
  useEffect(()=>{if(props.memorialRequest>0){setPeopleSub('memorial');setDetailOpen(true);}},[props.memorialRequest]);
  const [childMatch,setChildMatch]=useState<string|null>(null);
  const [noticeVisible,setNoticeVisible]=useState(true);
  useEffect(()=>{
    setNoticeVisible(true);
    if(!life.lastToast)return;
    const id=window.setTimeout(()=>setNoticeVisible(false),4000);
    return ()=>window.clearTimeout(id);
  },[life.lastToast,props.noticeVersion]);

  const normalizedTab: 'today' | 'people' | 'places' | 'yard' | 'home' | 'work' =
    activeTab === 'garden' || activeTab === 'pets'
      ? 'yard'
      : activeTab === 'shop'
        ? 'home'
        : activeTab === 'career'
          ? 'work'
          : activeTab === 'places'
            ? 'places'
            : activeTab === 'romance' || activeTab === 'log'
              ? 'people'
              : 'today';

  const maxSpouses = getMaxSpouses(life.gender);
  const currentJob = JOBS.find((j) => j.id === life.currentJobId);
  const currentCourse = UNI_COURSES.find((c) => c.id === life.uniCourseId);
  const adoptedPetsCount = life.pets.filter((p) => p.adopted).length;
  const readyCropsCount = life.garden.filter((p) => p.cropId && p.progress >= 100).length;
  const chapter = getChapterForAge(life.age, life.uniYearsLeft);

  // ALWAYS prioritize whoever the player is currently talking to / near!
  const focusNeighbour =
    (nearby?.kind === 'neighbour'
      ? life.neighbours.find((n) => n.id === nearby.id)
      : undefined) ??
    (life.activeFocusNeighbourId
      ? life.neighbours.find((n) => n.id === life.activeFocusNeighbourId && !n.onlineOnly&&n.alive!==false)
      : undefined) ??
    (life.activePartnerId
      ? life.neighbours.find((n) => n.id === life.activePartnerId && !n.onlineOnly&&n.alive!==false)
      : undefined) ??
    life.neighbours.find(n=>!n.onlineOnly&&n.alive!==false);

  const isNear = (kind: NearbyInteractable['kind'], id: string) =>
    nearby?.kind === kind && nearby?.id === id;

  const shortPersonLabel = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 3 && ['Pak', 'Mak', 'Tok'].includes(parts[0])) {
      return `${parts[0]} ${parts[1]}`;
    }
    if (parts.length >= 2 && ['Adik', 'Abang', 'Sarjan', 'Hakim', 'Mei'].includes(parts[0])) {
      return `${parts[0]} ${parts[1]}`;
    }
    return parts[0];
  };

  const titles={today:'Hari ini',people:'Komuniti',places:'Jom jalan-jalan',yard:'Kebun & haiwan',home:'Rumah saya',work:'Pelajaran & kerja'};
  const openDetail=()=>setDetailOpen(true);
  const selectPeople=(sub:typeof peopleSub)=>{setPeopleSub(sub);openDetail();};
  const selectWork=(sub:typeof workSub)=>{setWorkSub(sub);openDetail();};
  const shortcut=(id:string,label:string,icon:QuickAction['icon'],color:string,onClick:()=>void,hint?:string):QuickAction=>({id,label,icon,color,onClick,hint});
  const leaf='#52775f',pink='#b95770',blue='#547d99',gold='#b78a40',purple='#9671b2';
  const landmarks=LANDMARK_LIST.filter(l=>!['house','garden','car'].includes(l.id));
  const pickedPlace=landmarks.find(l=>l.id===placeChoice);
  const quickActions:QuickAction[]=normalizedTab==='today'?(life.age<4?[
    shortcut('rest','Susu & Rehat',Coffee,gold,props.onRestHome,'+Sihat'),
    shortcut('walk','Main dengan Ibu',Heart,pink,()=>props.onDoActivity('walk'),'+Ceria'),
    shortcut('grow','Membesar',Sprout,leaf,props.onAdvanceYear,'+1 tahun'),
    shortcut('info','Kisah hidup',Info,purple,openDetail,'Butiran'),
  ]:[
    shortcut('walk','Jalan',Footprints,leaf,()=>props.onDoActivity('walk'),'+Sihat'),
    shortcut('study','Ulang Kaji',BookOpen,blue,()=>props.onDoActivity('study'),'+SPM'),
    shortcut('clinic','Klinik',ClinicIcon,pink,()=>props.onDoActivity('clinic'),'RM450'),
    shortcut('vacation','Cuti',Plane,gold,()=>props.onDoActivity('vacation'),'RM2.2k'),
    shortcut('story','Cerita Taman',Dices,purple,props.onTamanMoment,'Aktiviti rawak'),
    shortcut('info','Kisah hidup',Info,leaf,openDetail,'Butiran'),
  ]):normalizedTab==='people'?[
    shortcut('active','Jiran & aktif',Users,leaf,()=>selectPeople('active'),focusNeighbour?shortPersonLabel(focusNeighbour.name):'Penduduk'),
    shortcut('family','Keluarga',Home,gold,()=>selectPeople('family'),`${life.children.length} anak`),
    shortcut('online','Cari Jodoh',Heart,pink,()=>selectPeople('online'),'100 profil'),
    shortcut('memorial','Kenangan',Sprout,blue,()=>selectPeople('memorial'),`${life.memorials.length} rekod`),
    shortcut('log','Diari',NotebookPen,purple,()=>selectPeople('log'),'Kisah saya'),
  ]:normalizedTab==='places'?(pickedPlace?[
    shortcut('walk','Jalan',Footprints,leaf,()=>{props.onWalkTo('landmark',pickedPlace.id);setPlaceChoice(null);},pickedPlace.shortName),
    ...(BUS_DESTINATIONS.includes(pickedPlace.id)&&pickedPlace.id!=='bus_stand'?[shortcut('bus','Naik bas',Bus,gold,()=>{props.onBoardBus(pickedPlace.id);setPlaceChoice(null);},pickedPlace.shortName)]:[]),
    shortcut('back','Kembali',ChevronLeft,blue,()=>setPlaceChoice(null),'Lokasi lain'),
  ]:landmarks.map(l=>shortcut(l.id,l.shortName,({school:GraduationCap,library:BookOpen,hospital:Stethoscope,bus_stand:Bus,shop:Store,stall:Utensils,farm:PawPrint,cemetery:Sprout,court:Building2} as Record<string,typeof Bus>)[l.id]??MapPin,leaf,()=>setPlaceChoice(l.id),BUS_DESTINATIONS.includes(l.id)?'Jalan / Bas':'Jalan'))):normalizedTab==='yard'?[
    shortcut('garden','Kebun',Sprout,leaf,()=>isNear('garden','garden')?props.onOpenNearbyMenu():props.onWalkTo('garden','garden'),`${life.garden.length} batas`),
    shortcut('farm','Kandang',PetIcon,gold,()=>props.onWalkTo('landmark','farm'),'Lembu & kambing'),
    shortcut('crops','Pilih benih',Sprout,purple,openDetail,'Butiran kebun'),
    ...life.pets.map(p=>shortcut(p.id,p.name,PetIcon,pink,()=>isNear('pet',p.id)?props.onOpenNearbyMenu():props.onWalkTo('pet',p.id),p.adopted?'Di rumah':`Mesra ${p.affection}%`)),
  ]:normalizedTab==='home'?[
    shortcut('enter','Masuk rumah',Home,leaf,()=>props.onEnterInterior('home',HOUSES[life.houseTier].name),HOUSES[life.houseTier].name),
    shortcut('house','Kad rumah',DoorOpen,pink,()=>isNear('house','house')?props.onOpenNearbyMenu():props.onWalkTo('house','house'),'Pergi / naik taraf'),
    shortcut('car','Kenderaan',Car,blue,()=>isNear('car','car')?props.onOpenNearbyMenu():props.onWalkTo('car','car'),'Pergi / naik taraf'),
  ]:[
    shortcut('part','Kerja Sambilan',Briefcase,leaf,()=>selectWork('part'),life.partTimeJobId?'Kerja aktif':'Gaji & syarat'),
    shortcut('career','Pelajaran & Kerjaya',GraduationCap,blue,()=>selectWork('career'),'SPM & gaji'),
    ...(life.currentJobId==='lawyer'?[shortcut('lawyer','Kes Lokap',Gavel,gold,props.onOpenLawyerCase,'Urus kes')]:[]),
  ];
  return (
    <div className="hud-shell pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 md:p-3.5">
      {/* Baris Atas Ringkas */}
      <div className="hud-top-wrap flex flex-col gap-1">
      <div className="hud-top flex items-start justify-between gap-2">
        <div className="hud-stats cozy-panel pointer-events-auto flex flex-col gap-1 rounded-[20px] border-2 border-[#e5d6ca] bg-[#fffaf5]/95 px-3.5 py-2 shadow-[0_6px_18px_rgba(58,42,26,0.14)]">
          <div className="hud-balance flex flex-wrap items-center gap-1.5">
            <CalendarDays size={15} className="text-[#b06e77]" aria-hidden="true"/>
            <span className="font-display text-xl leading-none font-extrabold text-[#3e4b3f] tabular-nums">{life.age}</span>
            <span className="text-[10px] font-bold tracking-wider text-[#71685f] uppercase">thn</span>
            <span className="hud-balance-separator" aria-hidden="true"/>
            <Wallet size={15} className="text-[#547d66]" aria-hidden="true"/>
            <span className="balance-value font-display text-base leading-none font-extrabold text-[#2f7a56] tabular-nums">
              RM {Math.round(life.stats.money).toLocaleString()}
            </span>
            {life.isThief && (
              <span className="rounded bg-[#b53b3b] px-1.5 py-0.5 text-[9px] font-extrabold text-white">PENCURI</span>
            )}
            {life.isSerialCheater && (
              <span className="rounded bg-[#a83e6a] px-1.5 py-0.5 text-[9px] font-extrabold text-white">KAKI CURANG</span>
            )}
          </div>
          <div className="hud-profile flex flex-wrap items-center gap-x-1.5 text-[11px] font-semibold text-[#71685f]">
            <span className="font-bold text-[#3e4b3f]">{life.playerName}</span>
            <span>·</span>
            <span>{life.bracket}</span>
            <span>·</span>
            <span>{STAGE_LABEL_BM[life.stage]}</span><span>· {maritalStatus(life)}</span>
            <span>·</span>
            <span>SPM {Math.round(life.spmPoints)}</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <StatBar label="Sihat" value={life.stats.health} color="#e36d62" />
            <StatBar label="Ceria" value={life.stats.happiness} color="#edb447" />
            <StatBar label="IQ" value={life.stats.smarts} color="#5390bd" />
            <StatBar label="Rep" value={life.stats.reputation} color="#5ba676" />
          </div>
        </div>

        {/* Bar Notifikasi / Status Dalam Bangunan */}
        <div className="hud-notices flex flex-col items-center gap-1.5">
          {life.lastToast && (
            <div key={`${props.noticeVersion??0}:${life.lastToast}`} role="status" className={`hud-toast ${noticeVisible?'notice-visible':'notice-expired'} animate-pop-in hidden rounded-2xl border-2 border-[#e5d6ca] bg-[#496b59]/92 px-3.5 py-1 text-[11px] font-bold text-[#fffaf5] shadow-md sm:block`}>
              {life.lastToast}
            </div>
          )}
          {life.insideInterior && (
            <div className="interior-banner pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border-2 border-[#496b59] bg-[#fffaf5]/97 px-3 py-1.5 text-xs font-extrabold text-[#3e4b3f] shadow-lg">
              <span>Di dalam: {life.insideInterior.label}</span>
              {life.jail.inJail ? (
                <>
                  <span className="rounded-lg bg-[#b53b3b] px-2 py-0.5 text-[10px] text-white">
                    Lokap: {life.jail.daysLeft} hari lagi
                  </span>
                  <button
                    type="button"
                    onClick={props.onAdvanceJailDay}
                    className="cursor-pointer rounded-lg bg-[#b95770] px-2.5 py-1 text-[10px] font-extrabold text-white"
                  >
                    Lalui Hari →
                  </button>
                </>
              ) : (
                <>
                  {life.insideInterior.kind === 'school' && (
                    <MiniBtn label="Belajar (+6 SPM)" accent onClick={() => props.onLandmarkAction('Sekolah', 'study_school')} />
                  )}
                  {life.insideInterior.kind === 'library' && (
                    <MiniBtn label="Baca Buku (+9 SPM)" accent onClick={() => props.onLandmarkAction('Library', 'study_library')} />
                  )}
                  {life.insideInterior.kind === 'hospital' && <MiniBtn label="Rawatan (RM450)" accent onClick={() => props.onDoActivity('clinic')} />}
                  {life.insideInterior.kind === 'home' && (
                    <MiniBtn label="Rehat" onClick={props.onRestHome} />
                  )}
                  {(life.insideInterior.kind === 'jail' || life.insideInterior.kind === 'court') && life.currentJobId === 'lawyer' && (
                    <MiniBtn label="Urus Kes Peguam" accent onClick={props.onOpenLawyerCase} />
                  )}
                  <button
                    type="button"
                    onClick={props.onExitInterior}
                    className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#496b59] px-2.5 py-1 text-[10px] font-extrabold text-white"
                  >
                    <DoorOpen className="h-3 w-3" /> Keluar
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Butang Kanan Atas */}
        <div className="hud-top-actions pointer-events-auto flex items-center gap-1">
          <button type="button" tabIndex={-1} aria-label={muted ? 'Buka bunyi' : 'Senyapkan bunyi'} onClick={(e) => { e.currentTarget.blur(); props.onToggleMute(); }} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 border-[#e5d6ca] bg-[#fffaf5]/95 text-[#4a392a] shadow-sm hover:bg-[#f3efe6]">
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button type="button" tabIndex={-1} aria-label="Jeda permainan" onClick={(e) => { e.currentTarget.blur(); props.onPause(); }} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 border-[#e5d6ca] bg-[#fffaf5]/95 text-[#4a392a] shadow-sm hover:bg-[#f3efe6]">
            <Pause className="h-4 w-4" />
          </button>
          <button type="button" tabIndex={-1} aria-label="Mula hidup baharu" onClick={(e) => { e.currentTarget.blur(); props.onPause(); }} className="restart-shortcut flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 border-[#e5d6ca] bg-[#fffaf5]/95 text-[#4a392a] shadow-sm hover:bg-[#f3efe6]">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
      {!life.activeEvent&&<TouchControls onRotate={props.onRotateCamera} onZoom={props.onZoomCamera} onReset={props.onResetCamera} onMove={props.onMoveDirection}/>}
      </div>

      {/* Bahagian Bawah: Kad Interaksi + Dock Kompak */}
      <div className={`hud-bottom flex flex-col items-center gap-1.5 ${showInteraction?'has-interaction':''}`}>
        {nearby && menuOpen && !life.activeEvent && !life.insideInterior && (
          <ProximityCardMenu
            target={nearby}
            life={life}
            selectedCrop={selectedCrop}
            onClose={props.onCloseNearbyMenu}
            onPet={props.onPet}
            onFeedPet={props.onFeedPet}
            onPlayPet={props.onPlayPet}
            onAdoptPet={props.onAdoptPet}
            onFarmAction={props.onFarmAction}
            onNeighbourAction={props.onNeighbourAction}
            onFamilyAction={props.onFamilyAction}
            onStartDating={props.onStartDating}
            onPropose={props.onPropose}
            onPlant={props.onPlant}
            onWater={props.onWater}
            onHarvest={props.onHarvest}
            onRestHome={props.onRestHome}
            onStudy={() => props.onDoActivity('study')}
            onClinic={() => props.onDoActivity('clinic')}
            onUpgradeHouse={props.onUpgradeHouse}
            onDriveOut={props.onDriveOut}
            onUpgradeCar={props.onUpgradeCar}
            onBuyRide={props.onBuyRide}
            onEnterInterior={props.onEnterInterior}
            onLandmarkAction={props.onLandmarkAction}
            onBoardBus={props.onBoardBus}
            onSteal={props.onSteal}
            onOpenLawyerCase={props.onOpenLawyerCase}
          />
        )}

        {nearby && !menuOpen && !life.activeEvent && !life.insideInterior && (
          <button
            type="button"
            onClick={props.onOpenNearbyMenu}
            className="nearby-prompt pointer-events-auto min-h-[38px] cursor-pointer rounded-2xl border-2 border-[#b57c1d] bg-[#fad166] px-4 py-1 text-xs font-extrabold text-[#3e4b3f] shadow-[0_3px_0_#b57c1d] hover:bg-[#fcdb81] active:translate-y-0.5"
          >
            <span className="desktop-instructions">[E] </span>Buka Kad · {nearby.label}
          </button>
        )}

        <div className="taman-dock pointer-events-auto flex w-full max-w-[960px] flex-col items-center">
          {/* Bar Kawalan Masa Kompak */}
          <div className="dock-time flex w-full items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={props.onToggleDock}
              aria-expanded={dockOpen} aria-label={compactPhone&&dockOpen?"Tutup panel":undefined}
              className="dock-visibility-toggle flex h-7 cursor-pointer items-center gap-1 rounded-t-xl border-2 border-b-0 border-[#e5d6ca] bg-[#fffaf5]/96 px-3 text-[11px] font-bold text-[#536858]"
            >
              {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
              {dockOpen ? 'Tutup' : 'Buka'}
            </button>

            <div className="flex items-center gap-1 rounded-t-xl border-2 border-b-0 border-[#e5d6ca] bg-[#fffaf5]/96 px-2 py-0.5">
              <button type="button" aria-label="Jeda masa" onClick={() => props.onSetTimeSpeed(0)} className={`flex h-5 w-6 cursor-pointer items-center justify-center rounded ${timeSpeed === 0 ? 'bg-[#496b59] text-white' : 'text-[#526357]'}`}><Pause className="h-2.5 w-2.5" /></button>
              <button type="button" aria-label="1x" onClick={() => props.onSetTimeSpeed(1)} className={`flex h-5 cursor-pointer items-center gap-0.5 rounded px-1.5 text-[10px] font-bold ${timeSpeed === 1 ? 'bg-[#496b59] text-white' : 'text-[#526357]'}`}><Play className="h-2.5 w-2.5" />1×</button>
              <button type="button" aria-label="2x" onClick={() => props.onSetTimeSpeed(2)} className={`flex h-5 cursor-pointer items-center gap-0.5 rounded px-1.5 text-[10px] font-bold ${timeSpeed === 2 ? 'bg-[#496b59] text-white' : 'text-[#526357]'}`}><FastForward className="h-2.5 w-2.5" />2×</button>
              <button type="button" onClick={props.onAdvanceYear} className="advance-year ml-1 h-5 cursor-pointer rounded bg-[#b95770] px-2.5 text-[10px] font-extrabold text-white">+1 Thn</button>
            </div>
          </div>

            <div className={`dock-surface w-full overflow-hidden rounded-[20px] border-2 border-[#e5d6ca] bg-[#fffaf5]/97 shadow-[0_10px_28px_rgba(58,42,26,0.18)] ${dockOpen?'dock-expanded':'dock-collapsed'}`}>
              {/* 6 Tab Kompak */}
              <div className="dock-tabs grid grid-cols-6 gap-1 border-b border-[#e8dac4] bg-[#f3efe6] p-1">
                {(
                  [
                    ['today', 'Hari Ini', Sparkles, 'life'],
                    ['people', focusNeighbour ? `Komuniti · ${shortPersonLabel(focusNeighbour.name)}` : 'Komuniti', Heart, 'romance'],
                    ['places', 'Lokasi & Bas', MapPin, 'places'],
                    ['yard', readyCropsCount > 0 ? `Kebun (${readyCropsCount})` : 'Kebun & Haiwan', Sprout, 'garden'],
                    ['home', 'Rumah', Home, 'shop'],
                    ['work', life.currentJobId === 'lawyer' ? 'Peguam' : 'Kerja', Briefcase, 'career'],
                  ] as const
                ).map(([id, label, Icon, targetTab]) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    data-animated-card="navigation" aria-expanded={dockOpen&&normalizedTab===id}
                    onClick={() => {setDetailOpen(false);setPlaceChoice(null);dockOpen&&normalizedTab===id&&!showInteraction?props.onToggleDock():props.onSetTab(targetTab);}}
                    className={`dock-tab flex h-8 cursor-pointer items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-bold whitespace-nowrap transition-all ${
                      dockOpen && normalizedTab === id
                        ? 'bg-[#496b59] text-[#fffaf5] shadow-sm'
                        : 'text-[#526357] hover:bg-[#efe3cd]'
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span className="dock-tab-full truncate">{label}</span><span className="dock-tab-short">{id==='people'?'Jiran':id==='yard'?'Kebun':id==='places'?'Lokasi':label}</span>
                  </button>
                ))}
              </div>

              {/* Kandungan Kompak — Tiada Scroll Paksa pada Desktop! */}
              {dockOpen&&compactPhone&&!showInteraction&&<CompactPages key={normalizedTab+(pickedPlace?.id??'')} title={pickedPlace?.shortName??titles[normalizedTab]} actions={quickActions} hideSingleHeader/>}
              {dockOpen&&(!compactPhone||detailOpen)&&<div className={compactPhone?'mobile-detail-backdrop pointer-events-auto':'detail-wrapper'} onClick={e=>{if(compactPhone&&e.target===e.currentTarget)setDetailOpen(false);}}>
              <div className={`taman-dock-content taman-scroll p-2.5 text-[11px] ${compactPhone?'mobile-detail-sheet':''}`} key={normalizedTab} role={compactPhone?'dialog':undefined} aria-modal={compactPhone?true:undefined} aria-label={compactPhone?titles[normalizedTab]:undefined}>
                {compactPhone&&<div className="mobile-detail-header"><button type="button" onClick={()=>setDetailOpen(false)} aria-label="Kembali ke panel"><ChevronLeft size={20}/> Kembali</button><strong>{titles[normalizedTab]}</strong><button type="button" onClick={()=>setDetailOpen(false)} aria-label="Tutup butiran"><X size={19}/></button></div>}
                <div className="sheet-label"><span>{({today:"Hari ini",people:"Komuniti",places:"Jom jalan-jalan",yard:"Kebun & haiwan",home:"Rumah saya",work:"Pelajaran & kerja"})[normalizedTab]}</span><button type="button" aria-label="Tutup panel" onClick={props.onToggleDock}><ChevronDown size={20}/></button></div>
                {normalizedTab === 'today' && (
                  <div className="today-layout flex flex-wrap items-center justify-between gap-2">
                    <div className="today-summary today-summary-desktop min-w-0">
                      <div className="text-[10px] font-extrabold tracking-wide text-[#ad526b] uppercase">{chapter}</div>
                      <div className="text-xs font-extrabold text-[#3e4b3f]">
                        {life.birthOrderLabel} · Ayah: {life.fatherJob} · Ibu: {life.motherJob}
                      </div>
                      <div className="text-[10.5px] font-medium text-[#6e6a60]">
                        {life.age < 4 ? 'Dijaga keluarga · Tekan +1 Thn untuk membesar' : life.age < 7 ? 'Masa bermain & belajar dengan keluarga' : life.schoolLabel}{life.spmGrade ? ` · SPM: ${life.spmGrade}` : ''}
                        <div>{life.bracket==='B40'?'B40 · bina kejayaan dengan usaha, kerja sambilan dan biasiswa merit':`${life.bracket} · bantuan yuran keluarga ${BRACKET_INFO[life.bracket].tuitionSupport*100}% · sokongan tuisyen +${BRACKET_INFO[life.bracket].tutoringPerYear} SPM/tahun`}</div>
                      </div>
                    </div>
                    <details className="today-summary-compact">
                      <summary><span>{chapter}</span><ChevronDown size={15} aria-hidden="true"/></summary>
                      <div className="today-summary-details">
                        <div className="font-bold">{life.birthOrderLabel} · Ayah: {life.fatherJob} · Ibu: {life.motherJob}</div>
                        <div>{life.age < 4 ? 'Dijaga keluarga · Tekan +1 Thn untuk membesar' : life.age < 7 ? 'Masa bermain & belajar dengan keluarga' : life.schoolLabel}{life.spmGrade ? ` · SPM: ${life.spmGrade}` : ''}</div>
                        <div>{life.bracket==='B40'?'B40 · bina kejayaan dengan usaha, kerja sambilan dan biasiswa merit':`${life.bracket} · bantuan yuran keluarga ${BRACKET_INFO[life.bracket].tuitionSupport*100}% · sokongan tuisyen +${BRACKET_INFO[life.bracket].tutoringPerYear} SPM/tahun`}</div>
                      </div>
                    </details>
                    <div className="today-actions flex items-center gap-1.5">
                      {life.age<4 ? <>
                        <MiniTile label="Susu & Rehat" hint="+Sihat" onClick={props.onRestHome} />
                        <MiniTile label="Main dengan Ibu" hint="+Ceria" onClick={()=>props.onDoActivity('walk')} />
                        <MiniTile label="Membesar" hint="+1 tahun" onClick={props.onAdvanceYear} />
                      </> : <>
                      <MiniTile label="Jalan" hint="+Sihat" onClick={() => props.onDoActivity('walk')} />
                      <MiniTile label="Ulang Kaji" hint="+SPM" onClick={() => props.onDoActivity('study')} />
                      <MiniTile label="Klinik" hint="RM450" onClick={() => props.onDoActivity('clinic')} />
                      <MiniTile label="Cuti" hint="RM2.2k" onClick={() => props.onDoActivity('vacation')} />
                      <MiniTile label="Cerita Taman" hint="🎲 Aktiviti rawak" onClick={props.onTamanMoment}/>
                      </>}
                    </div>
                  </div>
                )}

                {normalizedTab === 'people' && (
                  <div className="flex flex-col gap-2">
                    {/* Sub-suis Komuniti */}
                    <div className="people-switch flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#f1e8e2] p-0.5">
                        <button type="button" onClick={() => setPeopleSub('active')} className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold ${peopleSub === 'active' ? 'bg-[#fffaf5] text-[#3e4b3f]' : 'text-[#6e6a60]'}`}>
                          Aktif & Jiran
                        </button>
                        <button type="button" onClick={() => setPeopleSub('family')} className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold ${peopleSub === 'family' ? 'bg-[#fffaf5] text-[#3e4b3f]' : 'text-[#6e6a60]'}`}>
                          Keluarga ({life.family.length})
                        </button>
                        <button type="button" onClick={() => setPeopleSub('online')} className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold ${peopleSub === 'online' ? 'bg-[#fffaf5] text-[#3e4b3f]' : 'text-[#6e6a60]'}`}>💗 Cari Jodoh</button>
                        <button type="button" onClick={() => setPeopleSub('memorial')} className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold ${peopleSub==='memorial'?'bg-[#fffaf5] text-[#3e4b3f]':'text-[#6e6a60]'}`}>Kenangan ({life.memorials.length})</button>
                        <button type="button" onClick={() => setPeopleSub('log')} className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold ${peopleSub === 'log' ? 'bg-[#fffaf5] text-[#3e4b3f]' : 'text-[#6e6a60]'}`}>
                          Diari ({life.spouses.length}/{maxSpouses})
                        </button>
                      </div>
                      {life.pregnancy&&<span className="rounded-lg bg-[#f4d9e4] px-2 py-1 text-[10px] font-bold text-[#733953]">🤰 Menanti kelahiran</span>}
                    </div>

                    {peopleSub === 'active' && focusNeighbour && (
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-[1.15fr_1.65fr]">
                        {/* KAD UTAMA: Siapa yang tengah borak / fokus! */}
                        <div className="focus-person-card flex items-center justify-between gap-2 rounded-xl border-2 border-[#b95778] bg-[#fdf0f4] px-3 py-2">
                          <div className="min-w-0 flex-1">
                            <div className="person-name-line flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-extrabold text-[#3e4b3f]">{focusNeighbour.name}</span>
                              <span className="rounded bg-white px-1.5 py-0.5 text-[9px] font-bold text-[#71685f]">{focusNeighbour.age}t</span>
                              {focusNeighbour.dating && <span className="rounded bg-[#d4456c] px-1.5 py-0.5 text-[9px] font-extrabold text-white">BERCINTA</span>}
                              {focusNeighbour.isLdr && <span className="rounded bg-[#4c79a6] px-1.5 py-0.5 text-[9px] font-extrabold text-white">LDR</span>}
                            </div>
                            <div className="mt-1 text-[10px] text-[#71685f]">{focusNeighbour.role} · {PERSONALITY_BM[focusNeighbour.personality]} · {focusNeighbour.isSingle?(focusNeighbour.proposalRetryAge??0)>life.age?'Perlukan ruang':'Bujang':'Tidak bujang'}</div>
                            <div className="mt-1 grid grid-cols-2 gap-2">
                              <StatBar label="Hubungan" value={focusNeighbour.relationship} color="#3f7d65" />
                              <StatBar label="Cinta" value={focusNeighbour.romance} color="#b95778" />
                            </div>
                          </div>
                          <div className="focus-person-actions flex shrink-0 flex-col gap-1">
                            <MiniBtn
                              label={isNear('neighbour', focusNeighbour.id) ? 'Buka Kad' : 'Pergi'}
                              accent={isNear('neighbour', focusNeighbour.id)}
                              onClick={() => isNear('neighbour', focusNeighbour.id) ? props.onOpenNearbyMenu() : props.onWalkTo('neighbour', focusNeighbour.id)}
                            />
                            {!focusNeighbour.dating && isPotentialMatch(life,focusNeighbour) && (
                              <button
                                type="button"
                                disabled={!((life.age >= 17 && focusNeighbour.relationship >= 100) || (life.age < 17 && (focusNeighbour.relationship >= 80 || focusNeighbour.romance >= 70)))}
                                onClick={() => props.onStartDating(focusNeighbour.id)}
                                className="cursor-pointer rounded-lg bg-[#d4456c] px-2 py-0.5 text-[9.5px] font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Bercinta
                              </button>
                            )}
                            {focusNeighbour.dating&&<MiniBtn label="Berpisah baik" onClick={()=>props.onEndDating(focusNeighbour.id)}/>}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <div className="resident-search mb-1 flex flex-wrap items-center gap-1 text-[10px]">
                            <strong>{life.neighbours.filter(n=>!n.onlineOnly&&n.alive!==false).length} Penduduk</strong>
                            <input aria-label="Cari penduduk" placeholder="Cari nama…" value={peopleSearch} onChange={e=>setPeopleSearch(e.target.value)} className="min-w-0 flex-1 rounded border border-[#e5d6ca] bg-white px-1.5 py-1"/>
                            <button type="button" aria-pressed={singlesOnly} onClick={()=>setSinglesOnly(v=>!v)} className={`rounded px-2 py-1 font-bold ${singlesOnly?'bg-[#b95778] text-white':'bg-[#efe1ca] text-[#526357]'}`}>Bujang</button>
                          </div>
                          <div className="grid max-h-[160px] grid-cols-2 gap-1 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
                          <DetailPager enabled={compactPhone} size={4} key={peopleSearch+'-'+singlesOnly}>{life.neighbours.filter((n) => n.id !== focusNeighbour.id && !n.onlineOnly && n.alive!==false && (!singlesOnly||isPotentialMatch(life,n)) && n.name.toLowerCase().includes(peopleSearch.toLowerCase())).map((n) => (
                            <button
                              key={n.id}
                              type="button" data-animated-card="resident"
                              onClick={() => {
                                props.onFocusNeighbour(n.id);
                                props.onWalkTo('neighbour', n.id);
                              }}
                              className={`flex cursor-pointer flex-col rounded-lg border px-1.5 py-1 text-left transition-colors ${
                                isNear('neighbour', n.id)
                                  ? 'border-[#d6a235] bg-[#fff6db]'
                                  : 'border-[#e5d6ca] bg-[#f7f1e8] hover:bg-[#efe1ca]'
                              }`}
                            >
                              <span className="truncate text-[10px] font-extrabold text-[#3e4b3f]">{shortPersonLabel(n.name)}</span>
                              <span className="text-[9px] font-bold text-[#71685f] tabular-nums">{n.age}t · {n.relationship}% {n.isKid ? '· Budak' : n.dating ? '· ♥' : isPotentialMatch(life,n)?'· Bujang':''}</span>
                            </button>
                          ))}</DetailPager>
                        </div>
                        </div>
                      </div>
                    )}

                    {peopleSub==='online'&&(
                      <MatchCatalogue compact={compactPhone} key={props.jodohRequest} life={life} onConnect={props.onConnectCatalogue} onMeetOnline={props.onMeetOnline} onAction={props.onNeighbourAction} onDate={props.onStartDating} onPropose={props.onPropose} onBreakup={props.onEndDating}/>
                    )}
                    {peopleSub === 'family' && (
                      <div className="family-list grid max-h-[310px] grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-4">
                        {life.age>=18&&life.spouses.length<maxSpouses&&<button type="button" className="col-span-full rounded-xl bg-[#b95778] px-3 py-2 text-xs font-extrabold text-white" onClick={()=>setPeopleSub('online')}>💗 Cari Jodoh{life.exes.length?' Baru':''}</button>}
                        <div className="col-span-full rounded-lg bg-[#f7f1e8] p-2 text-[11px] font-bold text-[#526357]">{maritalStatus(life)} · Anak {life.children.length}/7 {life.pregnancy?' · Menanti kelahiran tahun hadapan':''}</div>
                        <DetailPager enabled={compactPhone} size={2}>{life.widowed.map(sp=><div key={sp.id} className="family-entry portrait-row flex items-center gap-2 rounded-xl border border-[#e5d6ca] bg-[#eee9e1] px-2 py-1.5"><PersonPortrait person={sp} size={36}/><div><strong>{sp.name}</strong><div className="text-[10px] text-[#71685f]">Dalam kenangan · Meninggal dunia</div></div></div>)}
                        {life.spouses.map(sp=>(
                          <div key={sp.id} className="spouse-entry col-span-2 rounded-xl border-2 border-[#b95778] bg-[#fdf0f4] px-2 py-1.5">
                            <div className="portrait-row"><PersonPortrait person={sp} size={44}/><div className="portrait-copy"><div className="font-extrabold text-[#5a3542]">{life.gender==='guy'?'Isteri':'Suami'} · {sp.name} · {sp.age}t</div>
                            <div className="text-[10px] text-[#71685f]">Tinggal bersama · {PERSONALITY_BM[sp.personality]} · {sp.affection}% kasih sayang · {sp.trust}% percaya</div></div></div>
                            <div className="action-row mt-1 flex flex-wrap gap-1">
                              {sp.neighbourId&&<MiniBtn label="Jumpa pasangan" onClick={()=>props.onWalkTo('neighbour',sp.neighbourId!)} />}
                              <MiniBtn label="Luang Masa" accent onClick={()=>props.onQualityTime(sp.id)} />
                              <button type="button" title={babyRequirement(life,sp.id)??'Cuba menimang cahaya mata'} disabled={!!babyRequirement(life,sp.id)} className="rounded-lg bg-[#b95778] px-2 py-1 text-[10px] font-extrabold text-white disabled:opacity-40" onClick={()=>props.onHaveChild(sp.id)}>Cuba Dapat Anak</button>
                              <MiniBtn label="Bercerai" onClick={()=>{if(window.confirm('Bercerai dengan '+sp.name+'?'))props.onDivorce(sp.id);}} />
                            </div>
                            {babyRequirement(life,sp.id)&&<div className="mt-1 text-[9px] text-[#71685f]">{babyRequirement(life,sp.id)}</div>}
                          </div>
                        ))}
                        {life.children.map(c=>(
                          <div key={c.id} className="child-entry rounded-xl border border-[#e5d6ca] bg-[#fff7ec] px-2 py-1.5">
                            <div className="portrait-row"><PersonPortrait person={c} size={34}/><div className="portrait-copy"><div className="font-extrabold text-[#3e4b3f]">{c.name} · {c.age}t</div>
                            <div className="text-[10px] text-[#71685f]">{c.alive===false?'Dalam kenangan':c.adoptedOut?'Dijaga keluarga angkat':c.movedOut?'Keluarga sendiri · '+c.partnerName:c.age===0?'👶 Didukung penjaga':c.age<4?'🍼 Dalam stroller':'🚶 Berjalan sendiri'}</div></div></div>
                            {c.alive!==false&&!c.movedOut&&c.age<=1&&<button type="button" className="mt-1 rounded border border-[#d5c4b0] px-1 py-0.5 text-[9px] font-bold" onClick={()=>{if(window.confirm('Dalam permainan, serahkan penjagaan '+c.name+' kepada keluarga angkat? Rekod keluarga akan kekal.'))props.onAdoptOut(c.id);}}>Keluarga Angkat</button>}
                            {c.alive!==false&&!c.movedOut&&c.age>=21&&<button type="button" className="mt-1 rounded bg-[#b95778] px-1.5 py-1 text-[10px] font-bold text-white" onClick={()=>setChildMatch(childMatch===c.id?null:c.id)}>Bantu Anak Cari Jodoh</button>}
                            {childMatch===c.id&&!c.movedOut&&c.alive!==false&&adultChildMatches(life,c).map(p=><button key={p.id} type="button" onClick={()=>{props.onMarryChild(c.id,p.id);setChildMatch(null);}} className="portrait-row mt-1 flex w-full items-center gap-1 rounded bg-[#fff1e8] p-1 text-left text-[9px] font-bold"><PersonPortrait person={p} size={26}/>{p.name} · {p.age}t</button>)}
                          </div>
                        ))}
                        {life.family.map((f) => (
                          <div key={f.id} className="family-entry detail-action-row flex items-center justify-between gap-1.5 rounded-xl border border-[#e5d6ca] bg-[#f7f1e8] px-2 py-1.5">
                            <div className="min-w-0">
                              <div className="text-[10.5px] font-extrabold text-[#3e4b3f]">{RELATION_LABEL_BM[f.relation]} · {f.name}</div>
                              <div className="text-[9.5px] text-[#6e6a60]">{f.alive?f.jobLabel+' · '+f.age+'t · '+f.bond+'%':'Meninggal dunia · '+f.age+'t'}</div>
                            </div>
                            {f.alive&&<MiniBtn label="Pergi" onClick={() => props.onWalkTo('family', f.id)} />}
                          </div>
                        ))}</DetailPager>
                      </div>
                    )}

                    {peopleSub==='memorial'&&<div className="rounded-xl border border-[#d5daca] bg-[#f3f5ea] p-2">
                      <div className="detail-action-row flex items-center justify-between"><strong>🌿 Taman Kenangan · {life.memorials.length}</strong><MiniBtn label="Ziarah" onClick={()=>props.onWalkTo('landmark','cemetery')}/></div>
                      <div className="max-h-[180px] overflow-y-auto text-[10px]">{life.memorials.length===0?'Belum ada rekod pemergian.':<DetailPager enabled={compactPhone} size={3}>{life.memorials.slice().reverse().map(m=><div key={m.id} className="my-1 rounded bg-[#fffaf5] px-2 py-1"><strong>{m.name}</strong> · {m.relation} · {m.infant?'Si kecil':m.age+' tahun'} · {m.cause} · Tahun hidup {m.year}</div>)}</DetailPager>}</div>
                    </div>}
                    {peopleSub === 'log' && (
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        <div className="text-[10.5px] text-[#526357]">
                          <strong>Pasangan:</strong> {life.spouses.length > 0 ? life.spouses.map((s) => s.name).join(', ') : 'Tiada'} ·{' '}
                          <strong>Anak:</strong> {life.children.length > 0 ? life.children.map((c) => `${c.name} (${c.age < 1 ? 'bayi' : c.age < 4 ? 'stroller' : c.age+'t'})`).join(', ') : 'Tiada'}
                          {life.exes.length > 0 && <div><strong>Bekas:</strong> {life.exes.map((e) => e.name).join(', ')}</div>}
                        </div>
                        <div className="flex flex-col gap-0.5 text-[10px]">
                          {life.log.slice(0, 3).map((e, i) => (
                            <div key={i} className="diary-entry"><strong>{e.age}t</strong> {e.text}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {normalizedTab === 'places' && (
                  <div className="place-list grid grid-cols-4 gap-1 sm:grid-cols-7">
                    {LANDMARK_LIST.filter((l) => l.id !== 'house' && l.id !== 'garden' && l.id !== 'car').map((lm) => {
                      const isBus = BUS_DESTINATIONS.includes(lm.id);
                      const PlaceIcon=({school:GraduationCap,library:BookOpen,hospital:Stethoscope,bus_stand:Bus,shop:Store,stall:Utensils,farm:PawPrint,cemetery:Sprout,court:Building2} as Record<string,typeof Bus>)[lm.id]??MapPin;
                      return (
                        <div key={lm.id} className="place-card flex flex-col justify-between gap-1 rounded-xl border border-[#e5d6ca] bg-[#f7f1e8] p-1.5">
                          <span className="place-name flex items-center gap-1.5 text-[10px] font-extrabold text-[#3e4b3f]"><PlaceIcon size={16} className="shrink-0 text-[#52775f]"/>{lm.shortName}</span>
                          <div className="place-actions flex gap-1">
                            <button type="button" data-animated-card="location" onClick={() => props.onWalkTo('landmark', lm.id)} className="flex-1 cursor-pointer rounded bg-[#f0e8dc] py-0.5 text-[9px] font-bold text-[#496b59]">
                              Jalan
                            </button>
                            {isBus && lm.id !== 'bus_stand' && (
                              <button type="button" data-animated-card="location" onClick={() => props.onBoardBus(lm.id)} className="bus-choice flex cursor-pointer items-center justify-center rounded bg-[#e0a938] px-1 py-0.5 text-[9px] font-extrabold text-[#2b241d]" title="Naik Bas Taman" aria-label={`Naik bas ke ${lm.shortName}`}>
                                <Bus className="h-2.5 w-2.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {normalizedTab === 'yard' && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-extrabold text-[#3e4b3f]">Kebun ({life.garden.length} batas)</span>
                        <MiniBtn label={isNear('garden', 'garden') ? 'Buka' : 'Pergi'} accent={isNear('garden', 'garden')} onClick={() => isNear('garden', 'garden') ? props.onOpenNearbyMenu() : props.onWalkTo('garden', 'garden')} />
                        {CROPS.slice(0, 4).map((c) => (
                          <button key={c.id} type="button" onClick={() => setSelectedCrop(c.id)} className={`cursor-pointer rounded-lg border px-1.5 py-0.5 text-[9.5px] font-bold ${selectedCrop === c.id ? 'border-[#496b59] bg-[#496b59] text-white' : 'border-[#e0d0b8] bg-[#f7f1e8]'}`}>
                            {c.name}
                          </button>
                        ))}
                      </div>
                      <MiniBtn label="Kandang Lembu & Kambing" onClick={() => props.onWalkTo('landmark', 'farm')} />
                    </div>
                    <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">
                      {life.pets.map((pet) => (
                        <button
                          key={pet.id}
                          type="button" data-animated-card="pet"
                          onClick={() => isNear('pet', pet.id) ? props.onOpenNearbyMenu() : props.onWalkTo('pet', pet.id)}
                          className={`flex cursor-pointer items-center justify-between rounded-xl border px-2 py-1 text-[10px] font-bold ${
                            pet.adopted ? 'border-[#e0a2b4] bg-[#fdf0f4]' : isNear('pet', pet.id) ? 'border-[#d6a235] bg-[#fff6db]' : 'border-[#e5d6ca] bg-[#f7f1e8]'
                          }`}
                        >
                          <span className="flex items-center gap-1 truncate"><PetIcon className="pet-sticker" style={{color:pet.furColor}} aria-hidden="true" size={18}/>{pet.name}</span>
                          <span className="text-[9px] text-[#c45b78] tabular-nums">{pet.adopted ? '🏠' : `${pet.affection}%`}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {normalizedTab === 'home' && (
                  <div className="home-list grid grid-cols-2 gap-2">
                    <div className="home-entry detail-action-row flex items-center justify-between gap-2 rounded-xl border border-[#e5d6ca] bg-[#f7f1e8] px-3 py-2">
                      <div className="min-w-0">
                        <div className="font-extrabold text-[#3e4b3f]">{HOUSES[life.houseTier].name}</div>
                        <div className="text-[10px] text-[#6e6a60]">{HOUSES[life.houseTier].plots} batas kebun · Masuk 3D / Naik taraf</div>
                      </div>
                      <div className="action-row flex shrink-0 gap-1">
                        <MiniBtn
                          label="Masuk"
                          accent
                          onClick={() => props.onEnterInterior('home', HOUSES[life.houseTier].name)}
                        />
                        <MiniBtn label={isNear('house', 'house') ? 'Buka' : 'Pergi'} onClick={() => isNear('house', 'house') ? props.onOpenNearbyMenu() : props.onWalkTo('house', 'house')} />
                      </div>
                    </div>
                    <div className="home-entry detail-action-row flex items-center justify-between gap-2 rounded-xl border border-[#e5d6ca] bg-[#f7f1e8] px-3 py-2">
                      <div className="min-w-0">
                        <div className="font-extrabold text-[#3e4b3f]">{CARS[life.carTier].name} · {RIDES.find((r) => r.id === life.ride)?.name}</div>
                        <div className="text-[10px] text-[#6e6a60]">{life.carTier === 0 ? 'Belum ada kereta' : 'Kereta keluarga'} · {life.ownsMotor?'Ada motosikal':'Tiada motosikal'}</div>
                      </div>
                      <MiniBtn label={isNear('car', 'car') ? 'Buka' : 'Pergi'} accent={isNear('car', 'car')} onClick={() => isNear('car', 'car') ? props.onOpenNearbyMenu() : props.onWalkTo('car', 'car')} />
                    </div>
                  </div>
                )}

                {normalizedTab === 'work' && (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="work-switch flex gap-1">
                        <button type="button" onClick={()=>setWorkSub('part')} className={`rounded-xl px-3 py-1.5 font-extrabold ${workSub==='part'?'bg-[#496b59] text-white':'bg-[#f1e8e2]'}`}>Kerja Sambilan</button>
                        <button type="button" onClick={()=>setWorkSub('career')} className={`rounded-xl px-3 py-1.5 font-extrabold ${workSub==='career'?'bg-[#496b59] text-white':'bg-[#f1e8e2]'}`}>Pelajaran & Kerjaya</button>
                      </div>
                      {life.partTimeJobId&&<span className="rounded-lg bg-[#e3f5e4] px-2 py-1 text-[#2f7a56] font-bold">Aktif: {PART_TIME_JOBS.find(p=>p.id===life.partTimeJobId)?.name}</span>}
                    </div>
                    {currentCourse&&life.uniYearsLeft>0&&<div className="rounded-lg bg-[#f6ebd6] px-2 py-1 text-[10px]"><strong>{currentCourse.name} · {life.uniYearsLeft} thn lagi</strong> · Yuran RM{currentCourse.tuitionPerYear.toLocaleString()}/thn · Keluarga RM{tuitionFunding(life,currentCourse).paidByFamily.toLocaleString()} · Biasiswa RM{tuitionFunding(life,currentCourse).scholarship.toLocaleString()} · Bahagian sendiri RM{tuitionFunding(life,currentCourse).ownFee.toLocaleString()}</div>}
                    {life.educationDebt>0&&<div className="rounded-lg bg-[#fff2db] px-2 py-1 text-[#916b39] font-bold">Baki pinjaman pendidikan: RM {life.educationDebt.toLocaleString()}</div>}
                    {workSub==='part' ? <>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#71685f]"><span>Gaji permainan dianggarkan sebulan; dibayar bila umur naik setahun. Kerja sambilan bermula 16+.</span>
                        <button type="button" disabled={life.age<18||(!life.ownsMotor&&life.stats.money<4200)||life.ride==='motor'} onClick={()=>props.onBuyRide('motor')} className="rounded-lg bg-[#dceaf3] px-2 py-1 font-bold disabled:opacity-40">{life.ownsMotor?'Guna Motosikal':'Beli Motor · RM4,200'}</button>
                      </div>
                      <div className="job-list grid max-h-[220px] grid-cols-2 gap-1.5 overflow-auto sm:grid-cols-3 lg:grid-cols-5">
                        <DetailPager enabled={compactPhone} size={2}>{PART_TIME_JOBS.map(pt=>{
                          const lock=partTimeRequirement(life,pt),active=life.partTimeJobId===pt.id,net=partTimeNetPay(pt);
                          return <button key={pt.id} type="button" data-animated-card="job" disabled={!!lock&&!active} onClick={()=>props.onSelectPartTime(active?null:pt.id)} title={lock??pt.description} className={`rounded-xl border text-left px-2 py-2 ${active?'border-[#4b9659] bg-[#e3f5e4]':lock?'border-[#e5d6ca] bg-[#f7f1e8] opacity-65':'border-[#e5d6ca] bg-[#fff7ec] hover:bg-[#fae9d5]'}`}>
                            <div className="job-heading"><span className="job-sticker" aria-hidden="true"><Briefcase size={15}/></span><div className="font-extrabold text-[11px] text-[#3e4b3f]">{pt.name}</div></div>
                            <div className="text-[11px] font-extrabold text-[#287453]">RM {Math.round(net/12).toLocaleString()}/bln bersih</div>
                            <div className="text-[10px] font-bold text-[#71685f]">RM {net.toLocaleString()}/tahun</div>
                            {pt.expensesPerYear&&<div className="text-[9px] text-[#71685f]">Kasar RM{pt.payPerYear.toLocaleString()} · Kos RM{pt.expensesPerYear.toLocaleString()}</div>}
                            <div className={`text-[9px] leading-tight ${lock?'text-[#a94a43] font-bold':'text-[#71685f]'}`}>{active?'Aktif · tekan untuk berhenti':lock??pt.description}</div>
                            <div className="text-[9px] text-[#71685f]">Stres +{pt.energyCost}/tahun</div>
                          </button>
                        })}</DetailPager>
                      </div>
                    </> : life.uniYearsLeft>0 ? <span className="text-[#71685f]">Tamatkan pengajian untuk memulakan kerjaya sepenuh masa. Kerja sambilan masih tersedia.</span> : life.age<17 ? (
                      <div className="school-actions detail-action-row flex items-center justify-between gap-2"><span>Belajar di Sekolah dan Library (SPM: <strong>{Math.round(life.spmPoints)}</strong>) · umur 17 penentuan Uni!</span><MiniBtn label="Ke Sekolah" accent onClick={()=>props.onWalkTo('landmark','school')}/><MiniBtn label="Ke Library" onClick={()=>props.onWalkTo('landmark','library')}/></div>
                    ) : (
                      <div className="job-list grid max-h-[200px] grid-cols-3 gap-1 overflow-auto sm:grid-cols-6">
                        <DetailPager enabled={compactPhone} size={3}>{JOBS.map(job=>{
                          const unlocked=EDUCATION_RANK[life.educationLevel]>=EDUCATION_RANK[job.minEducation],active=currentJob?.id===job.id;
                          const pay=projectedSalary(life,job);
                          return <button key={job.id} type="button" data-animated-card="job" disabled={!unlocked||active} onClick={()=>props.onSelectJob(job.id)} className={`flex flex-col rounded-lg border px-2 py-1 text-left ${active?'border-[#4b9659] bg-[#e3f5e4]':unlocked?'border-[#e5d6ca] bg-[#f7f1e8]':'opacity-45 border-[#e5d6ca]/40'}`}>
                            <span className="job-heading"><span className="job-sticker" aria-hidden="true"><Briefcase size={15}/></span><span className="text-[10px] font-extrabold">{job.title}</span></span><span className="text-[10px] font-bold text-[#287453]">RM{Math.round(pay/12).toLocaleString()}/bln</span><span className="text-[9px] text-[#71685f]">RM{pay.toLocaleString()}/tahun · {active?'Aktif':unlocked?'Layak':EDUCATION_LABEL_BM[job.minEducation]}</span>
                          </button>;
                        })}</DetailPager>
                      </div>
                    )}
                    {life.currentJobId === 'lawyer' && (
                      <button type="button" onClick={props.onOpenLawyerCase} className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#7d6346] px-2.5 py-1 text-[10px] font-extrabold text-white">
                        <Gavel className="h-3 w-3" /> Urus Kes Lokap!
                      </button>
                    )}
                    {!life.jail.inJail && (
                      <button type="button" onClick={() => props.onSteal('Kedai Runcit')} className="hidden cursor-pointer items-center gap-1 rounded-lg border border-[#cf6969] bg-[#fdf0f0] px-2 py-1 text-[9.5px] font-bold text-[#a83232]">
                        <ShieldAlert className="h-3 w-3" /> Curi
                      </button>
                    )}
                  </div>
                )}
              </div></div>}
            </div>
        </div>
      </div>
    </div>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="stat-meter flex min-w-[44px] flex-col gap-0.5">
      <div className="meter-label flex justify-between text-[9px] font-bold text-[#6e6a60] tabular-nums">
        <span>{label}</span>
        <span>{Math.round(value)}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#496b59]/10">
        <div className="h-full rounded-full transition-all duration-200" style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

function MiniTile({ label, hint, onClick }: { label: string; hint: string; onClick: () => void }) {
  const iconMap:Record<string,{Icon:typeof Sparkles;color:string}>={Jalan:{Icon:Footprints,color:'#52775f'},'Ulang Kaji':{Icon:BookOpen,color:'#547d99'},Klinik:{Icon:ClinicIcon,color:'#b95770'},Cuti:{Icon:Plane,color:'#be9243'},'Cerita Taman':{Icon:Dices,color:'#a479b6'},'Susu & Rehat':{Icon:Coffee,color:'#bd855a'},'Main dengan Ibu':{Icon:Heart,color:'#b95770'},Membesar:{Icon:Sprout,color:'#52775f'}};
  const {Icon,color}=iconMap[label]??{Icon:Sparkles,color:'#b95770'};
  return (
    <button type="button" data-animated-card="activity" onClick={onClick} className="mini-tile flex min-w-[66px] cursor-pointer flex-col items-center rounded-xl border border-[#e5d6ca] bg-[#f7f1e8] px-2.5 py-1 text-center hover:border-[#b95770] hover:bg-[#fff3e0]">
      <span className="mini-sticker card-sticker" style={{color,backgroundColor:color+'20',borderColor:color+'35'}} aria-hidden="true"><Icon size={20} strokeWidth={2.2}/></span>
      <span className="text-[10.5px] font-extrabold text-[#3e4b3f]">{label}</span>
      <span className="text-[9px] font-semibold text-[#71685f]">{hint}</span>
    </button>
  );
}

function MiniBtn({ label, onClick, accent }: { label: string; onClick: () => void; accent?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-animated-card="action" data-tap-tone={/Bercerai|Berpisah|Ziarah|Kes Peguam|Rawatan/.test(label)?'quiet':undefined} className={`mini-btn shrink-0 cursor-pointer rounded-lg px-2 py-1 text-[9.5px] font-extrabold whitespace-nowrap active:scale-95 ${
        accent ? 'bg-[#b95778] text-white shadow-[0_2px_0_#9e405b]' : 'bg-[#f0e8dc] text-[#496b59] hover:bg-[#e0d2b8]'
      }`}
    >
      <Footprints className="mr-0.5 inline h-2.5 w-2.5" />
      {label}
    </button>
  );
}
