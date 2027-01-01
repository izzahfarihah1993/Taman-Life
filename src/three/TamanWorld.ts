import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { sound } from '../game/audio';
import {createAirplane,positionFlyover} from './airplane';
import {CameraGesture,boundedZoom,boundedPitch,isTyping} from './cameraGesture';
import {createCemetery,syncCemetery} from './cemetery';
import {childCaregiver,childMobility,homePoint,neighbourHome,playerHome,spouseHome} from '../game/household';
import {route,nearestOpen,type Point,type Rect} from './navigation';
import { RIDES } from '../game/content';
import { NEIGHBOUR_HOUSES, WORLD_LANDMARKS, type LandmarkId } from '../game/worldData';
import type { CarTier, GamePhase, HouseTier, InteriorKind, LifeState, RideType } from '../game/types';
import {
  applyRideVisual,
  createCarModel,
  createCutePerson,
  createCutePetModel,
  createFlowerBush,
  createGardenBed,
  createGazebo,
  createHouseModel,
  createPlumbob,
  createStreetLamp,
  createTreeModel,
  syncGardenPlotMeshes,
  type PersonRig,
  type PetRig,
} from './models';
import { createWorldTextures, type WorldTextures } from './textures';
import {
  createBusStand,
  createCourthouse,
  createFarmAnimalModel,
  createFarmPaddock,
  createGeraiMakan,
  createInteriorRoom,
  createLibraryBuilding,
  createHospitalBuilding,
  createMasjidBuilding,
  createNasiLemakStall,
  createPlayground,
  createPoliceStation,
  createSchoolBuilding,
  createShoplotRow,
  createTownBus,
} from './worldProps';

export interface NearbyInteractable {
  kind: 'neighbour' | 'family' | 'garden' | 'pet' | 'farm' | 'house' | 'car' | 'landmark' | 'neighbour_house';
  id: string;
  label: string;
}

export interface WorldCallbacks {
  onNearbyChange: (nearby: NearbyInteractable | null) => void;
  onArriveInteractable?: (nearby: NearbyInteractable) => void;
  onInteractionEnd?: () => void;
  onWalkStep?: () => void;
  onInteriorAction?: (action: 'study_school'|'study_library'|'clinic') => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _dir = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

interface NpcActor {
  id: string;
  name: string;
  rig: PersonRig;
  home: THREE.Vector2;
  altSpot: THREE.Vector2;
  target: THREE.Vector2;
  waitTimer: number;
  walkPhase: number;
  isFamily?: boolean;
  homeId?: string;
  destination?: 'home'|'routine';
  route?: Point[];
  indoors?: boolean;
  departing?: boolean;
  entryTarget?: THREE.Vector3;
}

interface PetActor {
  id: string;
  name: string;
  species: 'cat' | 'dog';
  adopted: boolean;
  rig: PetRig;
  home: THREE.Vector2;
  target: THREE.Vector2;
  waitTimer: number;
  walkPhase: number;
}

interface FarmActor {
  id: string;
  name: string;
  species: 'cow' | 'goat';
  root: THREE.Group;
  home: THREE.Vector2;
  target: THREE.Vector2;
  waitTimer: number;
}

const GARDEN_POS = new THREE.Vector3(...WORLD_LANDMARKS.garden.pos.slice(0, 1), 0, WORLD_LANDMARKS.garden.pos[1]);
const PLAYER_HOUSE_POS = new THREE.Vector3(0, 0, -2.5);
const HOUSE_DOOR_POS = new THREE.Vector3(...WORLD_LANDMARKS.house.doorPos.slice(0, 1), 0, WORLD_LANDMARKS.house.doorPos[1]);
const DRIVEWAY_CAR_POS = new THREE.Vector3(...WORLD_LANDMARKS.car.pos.slice(0, 1), 0, WORLD_LANDMARKS.car.pos[1]);

const HOUSE_COLLIDERS: Array<{minX:number;maxX:number;minZ:number;maxZ:number}>=[
 {minX:-5,maxX:5,minZ:-6.2,maxZ:1.4},
 ...NEIGHBOUR_HOUSES.map(lot=>({minX:lot.pos[0]-4.0,maxX:lot.pos[0]+4.0,minZ:lot.pos[1]-4.0,maxZ:lot.pos[1]+4.0})),
 ...(['hospital','school','library','shoplot','masjid','police','court'] as const).map(id=>{
  const [x,z]=WORLD_LANDMARKS[id].pos;
  const half={hospital:[4.4,2.8],school:[5.5,3.2],library:[4.5,3.2],shoplot:[6.5,3],masjid:[3.1,2.8],police:[3.9,3],court:[4,3]}[id];
  return {minX:x-half[0],maxX:x+half[0],minZ:z-half[1],maxZ:z+half[1]};
 }),
 // Cemetery boundaries are low walls with a real entrance at the north/front edge.
 {minX:28.8,maxX:29.25,minZ:19,maxZ:31},
 {minX:42.75,maxX:43.2,minZ:19,maxZ:31},
 {minX:29,maxX:43,minZ:30.8,maxZ:31.2},
 {minX:29,maxX:34.7,minZ:18.8,maxZ:19.2},
 {minX:37.3,maxX:43,minZ:18.8,maxZ:19.2},
];

function routineWaypoint(routine:string):THREE.Vector2{
 const map:Record<string,LandmarkId>={school:'school',library:'library',gerai:'gerai',bus:'bus_stand',stall:'nasi_lemak',shop:'shoplot',masjid:'masjid',police:'police',court:'court',park:'park'};
 const id=map[routine];
 return id?new THREE.Vector2(...WORLD_LANDMARKS[id].doorPos):new THREE.Vector2(0,7.5);
}

export class TamanWorld {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: WorldTextures;
  private worldGroup = new THREE.Group();
  private interiorGroup = new THREE.Group();
  private groundPlane: THREE.Mesh;

  private playerRig: PersonRig | null = null;
  private playerPos = new THREE.Vector3(0, 0, 7.8);
  private savedOutdoorPos = new THREE.Vector3(0, 0, 7.8);
  private playerHeading = 0;
  private playerWalkDist = 0;
  private walkTarget: THREE.Vector3 | null = null;
  private stepTimer = 0;

  private playerHouseGroup: THREE.Group | null = null;
  private playerCarGroup: THREE.Group | null = null;
  private gardenRoot: THREE.Group | null = null;
  private gardenPlotMeshes: THREE.Group[] = [];
  private currentHouseTier: HouseTier | null = null;
  private currentCarTier: CarTier | null = null;
  private currentGardenCount = -1;
  private currentRide: RideType = 'none';
  private currentPlayerKey = '';
  private householdKey = '';
  private graves:THREE.Group|null=null;
  private memorialKey='';
  private childActors: NpcActor[] = [];
  private dependents: Array<{root:THREE.Group; caregiver:string; age:number; index:number}> = [];
  private doors = new Map<string,THREE.Group>();
  private doorOpenUntil = new Map<string,number>();
  private traffic: Array<{root:THREE.Group;points:Point[];distance:number;speed:number}> = [];
  private routeGoal: THREE.Vector3|null=null;
  private routePoints: Point[]=[];
  private portal: {id:string;stage:'approach'|'threshold';callback:()=>void;target:THREE.Vector3}|null=null;
  private playerAge=0;
  private activeHome='house';
  private lastDoor='house';
  private insideKind:InteriorKind|null=null;
  private interiorRects():Rect[] {
    const rect=(x:number,z:number,w:number,d:number):Rect=>({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
    if(this.insideKind==='school')return [-3.2,0,3.2].flatMap(x=>[-1.5,.75].map(z=>rect(x,z,1.6,.86)));
    if(this.insideKind==='library')return [rect(0,.25,3.1,1.5),rect(0,-4.2,10,.7)];
    if(this.insideKind==='hospital')return [rect(0,-3.2,3.6,1),rect(4.2,-3,1.6,2.3)];
    if(this.insideKind==='home'||this.insideKind==='neighbour')return [rect(-2.5,-2.6,3.2,1.15),rect(3.2,-2.55,2.72,3.2),rect(-2.5,-.3,2,1.1)];
    return [];
  }
  private currentInteriorKey = '';

  private npcs: NpcActor[] = [];
  private familyActors: NpcActor[] = [];
  private petActors: PetActor[] = [];
  private farmActors: FarmActor[] = [];
  private clouds: THREE.Group[] = [];

  private busMesh: THREE.Group | null = null;
  private airplane:THREE.Group|null=null;
  private busX = -24;
  private busPauseTimer = 0;

  private phase: GamePhase = 'title';
  private keys = new Set<string>();
  private camYaw = 0.24;
  private camDist = 15.6;
  private camPitch = 0.5;
  private plumbob: THREE.Group | null = null;
  private plumbobBaseY = 2.02;
  private playerRing: THREE.Mesh | null = null;
  private interactRing: THREE.Mesh | null = null;
  private pendingAutoOpen: { kind: NearbyInteractable['kind']; id: string } | null = null;
  private activeInteraction: NearbyInteractable | null = null;
  private pendingInteractionSeconds=0;
  private gesture=new CameraGesture();
  private virtualKeys=new Set<string>();

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private titleAngle = 0;
  private lastNearbyKey = '';
  private gardenKey = '';
  private resizeObserver: ResizeObserver;
  private rideSpeedMult = 1.0;

  private particles: Array<{
    mesh: THREE.Mesh;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
  }> = [];

  constructor(container: HTMLElement, callbacks: WorldCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, window.matchMedia('(pointer: coarse)').matches ? 1.5 : 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction='none';
    this.renderer.domElement.style.userSelect='none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#c2e3ed');
    this.scene.fog = new THREE.Fog('#c8e5e7', 48, 118);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.4;
    pmrem.dispose();

    const w = container.clientWidth || 1280;
    const h = container.clientHeight || 720;
    this.camera = new THREE.PerspectiveCamera(w/h<.8?54:44, w / h, 0.2, 200);
    this.camera.position.set(14, 12, 22);
    this.camera.lookAt(0, 1.5, 0);

    this.textures = createWorldTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
    );

    this.scene.add(this.worldGroup);
    this.scene.add(this.interiorGroup);
    this.interiorGroup.visible = false;

    this.setupLighting();
    this.groundPlane = this.buildNeighborhood();
    this.buildParticles();

    const ir = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.98, 32),
      new THREE.MeshBasicMaterial({
        color: '#f5c249',
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ir.rotation.x = -Math.PI / 2;
    ir.position.set(0, 0.055, 0);
    ir.visible = false;
    this.scene.add(ir);
    this.interactRing = ir;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.clock.start();
    this.tick();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight('#d1eaf3', '#829c60', 0.66);
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff0ce', 1.22);
    sun.position.set(22, 34, 18);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    const d = 34;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 96;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#8bbce3', 0.34);
    rim.position.set(-22, 14, -20);
    this.scene.add(rim);
  }

  private buildNeighborhood(): THREE.Mesh {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(210, 210),
      new THREE.MeshStandardMaterial({ map: this.textures.grass, color: 0xffffff, roughness: 0.94 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.worldGroup.add(ground);

    const hillMat = new THREE.MeshStandardMaterial({ color: '#6ba059', roughness: 0.95 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dist = 94 + (i % 3) * 6;
      const hill = new THREE.Mesh(new THREE.SphereGeometry(15 + (i % 4) * 3, 14, 10), hillMat);
      hill.position.set(Math.cos(a) * dist, -4.5, Math.sin(a) * dist);
      hill.scale.set(1.6, 0.55, 1.2);
      this.worldGroup.add(hill);
    }

    const roadMat = new THREE.MeshStandardMaterial({ map: this.textures.asphalt, roughness: 0.88 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ map: this.textures.sidewalk, roughness: 0.9 });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: '#f2e8cf',
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    // Main horizontal road (Bas Taman drives here!)
    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(86, 5.4), roadMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0.03, 11.5);
    mainRoad.receiveShadow = true;
    this.worldGroup.add(mainRoad);

    const swNorth = new THREE.Mesh(new THREE.PlaneGeometry(86, 1.5), sidewalkMat);
    swNorth.rotation.x = -Math.PI / 2;
    swNorth.position.set(0, 0.04, 8.1);
    const swSouth = swNorth.clone();
    swSouth.position.z = 14.9;
    this.worldGroup.add(swNorth, swSouth);

    for (const rx of [-11.5, 11.5]) {
      const sideRoad = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 68), roadMat);
      sideRoad.rotation.x = -Math.PI / 2;
      sideRoad.position.set(rx, 0.025, -13);
      this.worldGroup.add(sideRoad);
    }

    const districtRoad=new THREE.Mesh(new THREE.PlaneGeometry(86,4.8),roadMat);districtRoad.rotation.x=-Math.PI/2;districtRoad.position.set(0,.03,-31);this.worldGroup.add(districtRoad);
    for(const x of [-30,30]){const serviceRoad=new THREE.Mesh(new THREE.PlaneGeometry(3.6,20),roadMat);serviceRoad.rotation.x=-Math.PI/2;serviceRoad.position.set(x,.03,-22);this.worldGroup.add(serviceRoad);}
    for (let x = -38; x <= 38; x += 3.8) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.22), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.055, 11.5);
      this.worldGroup.add(dash);
    }

    const cemeteryWalk=new THREE.Mesh(new THREE.PlaneGeometry(1.4,4.4),sidewalkMat);cemeteryWalk.rotation.x=-Math.PI/2;cemeteryWalk.position.set(36,.042,16.9);this.worldGroup.add(cemeteryWalk);

    // Driveway pad
    const driveway = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 7.6), sidewalkMat);
    driveway.rotation.x = -Math.PI / 2;
    driveway.position.set(DRIVEWAY_CAR_POS.x, 0.042, 4.6);
    this.worldGroup.add(driveway);

    // Stepping stones
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#d6ccb8', roughness: 0.92 });
    for (const [sx, sz] of [[0, 2.2], [0, 3.6], [0, 5.0], [0, 6.4], [-1.5, 5.0]]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.08, 7), stoneMat);
      st.position.set(sx, 0.04, sz);
      this.worldGroup.add(st);
    }

    // Neighbour houses
    for (const lot of NEIGHBOUR_HOUSES) {
      const h = createHouseModel(lot.tier, this.textures, lot.roof, lot.wall);
      h.position.set(lot.pos[0], 0, lot.pos[1]);
      h.rotation.y = lot.ry;
      this.worldGroup.add(h);this.doors.set(lot.id,h);

      if (lot.tier > 0) {
        const car = createCarModel(lot.tier >= 3 ? 3 : lot.tier === 2 ? 2 : 1, this.textures.contactShadow, lot.carColor);
        car.position.set(lot.pos[0] + (lot.pos[0] < 0 ? 5.2 : -5.2), 0, lot.pos[1] + 2.5);
        car.rotation.y = lot.ry;
        this.worldGroup.add(car);
      }
    }

    // All new Malaysian landmarks!
    const school = createSchoolBuilding(this.textures);
    school.position.set(WORLD_LANDMARKS.school.pos[0], 0, WORLD_LANDMARKS.school.pos[1]);
    this.worldGroup.add(school);this.doors.set('school',school);

    const library = createLibraryBuilding();
    library.position.set(WORLD_LANDMARKS.library.pos[0], 0, WORLD_LANDMARKS.library.pos[1]);
    this.worldGroup.add(library);this.doors.set('library',library);
    const hospital=createHospitalBuilding();hospital.position.set(WORLD_LANDMARKS.hospital.pos[0],0,WORLD_LANDMARKS.hospital.pos[1]);this.worldGroup.add(hospital);this.doors.set('hospital',hospital);

    const shoplot = createShoplotRow();
    shoplot.position.set(WORLD_LANDMARKS.shoplot.pos[0], 0, WORLD_LANDMARKS.shoplot.pos[1]);
    this.worldGroup.add(shoplot);

    const masjid = createMasjidBuilding();
    masjid.position.set(WORLD_LANDMARKS.masjid.pos[0], 0, WORLD_LANDMARKS.masjid.pos[1]);
    masjid.scale.setScalar(.68);this.worldGroup.add(masjid);
    const cemetery=createCemetery();cemetery.root.position.set(...[WORLD_LANDMARKS.cemetery.pos[0],0,WORLD_LANDMARKS.cemetery.pos[1]] as [number,number,number]);this.worldGroup.add(cemetery.root);this.graves=cemetery.graves;

    const gerai = createGeraiMakan();
    gerai.position.set(WORLD_LANDMARKS.gerai.pos[0], 0, WORLD_LANDMARKS.gerai.pos[1]);
    this.worldGroup.add(gerai);

    const nasiLemak = createNasiLemakStall();
    nasiLemak.position.set(WORLD_LANDMARKS.nasi_lemak.pos[0], 0, WORLD_LANDMARKS.nasi_lemak.pos[1]);
    this.worldGroup.add(nasiLemak);

    const busStand = createBusStand();
    busStand.position.set(WORLD_LANDMARKS.bus_stand.pos[0], 0, WORLD_LANDMARKS.bus_stand.pos[1]);
    this.worldGroup.add(busStand);

    const bus = createTownBus();
    bus.position.set(-18, 0, 10.3);
    bus.rotation.y = Math.PI / 2;
    this.worldGroup.add(bus);
    this.busMesh = bus;
    this.airplane=createAirplane();this.scene.add(this.airplane);
    const addTraffic=(root:THREE.Group,points:Point[],distance:number,speed:number)=>{
      this.worldGroup.add(root);this.traffic.push({root,points,distance,speed});
    };
    for(const [i,color] of ['#d4ac52','#4d8db0','#c56c68','#f5efe2'].entries()){
      const car=createCarModel(1,this.textures.contactShadow,color);car.scale.setScalar(.68);
      if(i===0){
        const taxiCanvas=document.createElement('canvas');taxiCanvas.width=128;taxiCanvas.height=48;
        const ctx=taxiCanvas.getContext('2d')!;ctx.fillStyle='#ffcf42';ctx.fillRect(0,0,128,48);ctx.fillStyle='#372f27';ctx.font='bold 28px sans-serif';ctx.textAlign='center';ctx.fillText('TEKSI',64,34);
        const tex=new THREE.CanvasTexture(taxiCanvas);tex.colorSpace=THREE.SRGBColorSpace;
        const taxi=new THREE.Mesh(new THREE.BoxGeometry(.82,.29,.35),new THREE.MeshStandardMaterial({map:tex}));taxi.position.set(0,1.99,0);car.add(taxi);
      }
      addTraffic(car,[[42,13.25],[-42,13.25]],i*21+4,5.3);
    }
    for(let i=0;i<2;i++){
      const kid=createCutePerson({gender:i?'girl':'guy',age:10,ride:'bike',skinTone:'#d6a67d',hairColor:'#4e3525',outfitColor:i?'#ca7592':'#548caa',shadowTex:this.textures.contactShadow});
      kid.root.scale.setScalar(.85);addTraffic(kid.root,[[-27,15.6],[27,15.6]],i*26+3,3.7);
    }

    const police = createPoliceStation();
    police.position.set(WORLD_LANDMARKS.police.pos[0], 0, WORLD_LANDMARKS.police.pos[1]);
    police.rotation.y = -Math.PI / 2;
    this.worldGroup.add(police);

    const court = createCourthouse();
    court.position.set(WORLD_LANDMARKS.court.pos[0], 0, WORLD_LANDMARKS.court.pos[1]);
    court.rotation.y = -Math.PI / 2;
    this.worldGroup.add(court);

    // Park gazebo + playground
    const parkPad = new THREE.Mesh(
      new THREE.CircleGeometry(7.6, 24),
      new THREE.MeshStandardMaterial({ color: '#78ba60', roughness: 0.94 }),
    );
    parkPad.rotation.x = -Math.PI / 2;
    parkPad.position.set(0, 0.02, 23.0);
    this.worldGroup.add(parkPad);

    const gazebo = createGazebo();
    gazebo.position.set(0, 0, 23.5);
    const playground = createPlayground();
    playground.position.set(0, 0, 20.5);
    this.worldGroup.add(gazebo, playground);

    // Farm paddock for cows & goats!
    const paddock = createFarmPaddock();
    paddock.position.set(WORLD_LANDMARKS.farm.pos[0], 0, WORLD_LANDMARKS.farm.pos[1]);
    this.worldGroup.add(paddock);

    // Bushes & lamps & trees
    for (const [bx, bz, col] of [
      [-3.4, 2.2, '#e0587c'], [3.0, 1.8, '#e0587c'], [-1.8, 6.6, '#eb8a3e'],
      [6.9, 6.6, '#e0587c'], [-4.5, 20.2, '#e0587c'], [4.5, 20.2, '#f0b643'],
    ] as [number, number, string][]) {
      const bush = createFlowerBush(col);
      bush.position.set(bx, 0, bz);
      this.worldGroup.add(bush);
    }

    for (const lx of [-18, -7, 7, 18]) {
      const lamp = createStreetLamp();
      lamp.position.set(lx, 0, 8.2);
      this.worldGroup.add(lamp);
    }

    const trees: Array<[number, number, 'rain' | 'palm' | 'frangipani', number]> = [
      [-8.2, -4.5, 'frangipani', 1.0], [8.2, -5.2, 'palm', 1.05],
      [-14, -18, 'rain', 1.15], [8, -18, 'palm', 1.0],
      [-28, 2, 'rain', 1.2], [30, 1, 'rain', 1.18],
      [-10, 24, 'frangipani', 1.05], [10, 24, 'palm', 1.1],
      [-7, -24, 'palm', 0.92], [-30, -14, 'palm', 1.2], [30, -16, 'rain', 1.22],
    ];
    for (const [tx, tz, kind, sc] of trees) {
      const tree = createTreeModel(kind, sc);
      tree.position.set(tx, 0, tz);
      this.worldGroup.add(tree);
    }

    const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 });
    for (let i = 0; i < 6; i++) {
      const cg = new THREE.Group();
      for (const [cx, cy, cz, r] of [[0, 0, 0, 2.2], [1.8, -0.3, 0.2, 1.5], [-1.7, -0.2, -0.2, 1.6]] as [number, number, number, number][]) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat);
        m.position.set(cx, cy, cz);
        cg.add(m);
      }
      cg.position.set(-40 + i * 16, 18 + (i % 3) * 2.5, -24 - (i % 2) * 14);
      this.worldGroup.add(cg);
      this.clouds.push(cg);
    }

    return ground;
  }

  private buildParticles(): void {
    const geo = new THREE.SphereGeometry(0.14, 7, 6);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 0.8 });
    }
  }

  private spawnBurst(origin: THREE.Vector3, colorHex: string, count = 10): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life > 0) continue;
      p.mesh.visible = true;
      p.mesh.position.set(origin.x, origin.y + 1.2, origin.z);
      (p.mesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1;
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.4;
      p.vel.set(Math.cos(a) * spd, 2.6 + Math.random() * 2.2, Math.sin(a) * spd);
      p.life = 0.65 + Math.random() * 0.25;
      p.maxLife = p.life;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  public spawnBurstAtPlayer(colorHex: string): void {
    this.spawnBurst(this.playerPos, colorHex, 12);
  }

  public spawnBurstAtGarden(colorHex: string): void {
    this.spawnBurst(GARDEN_POS, colorHex, 12);
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if(phase!=='playing'){this.gesture.reset();this.virtualKeys.clear();this.keys.clear();}
    if(phase==='title'||phase==='gameover'){this.cancelInteractionSelection();}
    if (phase === 'playing' && this.playerRig) {
      this.playerRig.root.visible = true;
    }
  }

  public resetPlayerPosition(): void {
    this.playerPos.set(0, 0, 5.6);
    this.resetCamera();
    this.cancelInteractionSelection();
    this.portal=null;this.routePoints=[];this.routeGoal=null;
    this.savedOutdoorPos.copy(this.playerPos);
    this.playerHeading = 0;
    this.walkTarget = null;
    this.pendingAutoOpen = null;
    this.lastNearbyKey = '';
  }

  public teleportToLandmark(id: LandmarkId): void {
    const def = WORLD_LANDMARKS[id];
    if (!def) return;
    this.cancelInteractionSelection();
    this.walkTarget = null;
    this.pendingAutoOpen = null;this.portal=null;this.routeGoal=null;this.routePoints=[];
    this.playerPos.set(def.doorPos[0], 0, def.doorPos[1]);
    this.lastNearbyKey = '';
    this.spawnBurstAtPlayer('#f2c14e');
  }

  public syncState(state: LifeState): void {
    const mk=state.memorials.map(m=>m.id).join('|');if(mk!==this.memorialKey&&this.graves){this.memorialKey=mk;syncCemetery(this.graves,state.memorials);}
    this.playerAge=state.age;this.activeHome=playerHome(state);this.insideKind=state.insideInterior?.kind??null;
    // Interior toggle!
    const interiorKey = state.insideInterior
      ? `${state.insideInterior.kind}-${state.insideInterior.neighbourId ?? ''}-${state.houseTier}`
      : '';
    if (interiorKey !== this.currentInteriorKey) {
      this.cancelInteractionSelection();
      const wasInside = this.currentInteriorKey !== '';
      this.currentInteriorKey = interiorKey;
      while (this.interiorGroup.children.length > 0) {
        this.interiorGroup.remove(this.interiorGroup.children[0]);
      }
      if (state.insideInterior) {
        if (!wasInside) this.savedOutdoorPos.copy(this.playerPos);
        this.worldGroup.visible = false;
        this.interiorGroup.visible = true;
        const room=createInteriorRoom(state.insideInterior.kind,state.houseTier,this.textures);this.interiorGroup.add(room);
        if(state.insideInterior.kind==='home'||state.insideInterior.kind==='neighbour'){
          const home=state.insideInterior.kind==='home'?this.activeHome:this.npcs.find(n=>n.id===state.insideInterior?.neighbourId)?.homeId;
          let index=0;
          for(const a of [...this.npcs,...this.familyActors,...this.childActors]){
            if(a.homeId!==home || !a.indoors)continue;
            const replica=a.rig.root.clone(true);replica.visible=true;replica.position.set(-4+(index%3)*1.4,0,1.7+Math.floor(index/3)*.7);replica.rotation.y=0;room.add(replica);index++;
          }
          for(const dep of this.dependents){if(dep.caregiver==='player'||[...this.npcs,...this.familyActors].some(a=>a.id===dep.caregiver&&a.homeId===home&&a.indoors)){const baby=dep.root.clone(true);baby.visible=true;baby.position.set(-1.5+index*.55,dep.age<1?.75:0,2.2);room.add(baby);index++;}}
        }
        this.playerPos.set(0, 0, 3.6);this.playerHeading=Math.PI;this.camYaw=.28;this.camera.position.set(4.0,10.4,14.5);this.camera.lookAt(0,1,-.4);
        this.walkTarget = null;
        this.pendingAutoOpen = null;
      } else {
        this.worldGroup.visible = true;
        this.interiorGroup.visible = false;
        const threshold=this.threshold(this.lastDoor),out=this.approach(this.lastDoor);
        if(wasInside&&threshold&&out){this.playerPos.copy(threshold);this.openDoor(this.lastDoor,4);this.portal={id:'emerge',stage:'threshold',target:out,callback:()=>{}};}
        else {this.playerPos.copy(this.savedOutdoorPos);this.clampOutOfColliders(this.playerPos);}
      }
      this.routePoints=[];this.routeGoal=null;this.walkTarget=null;
      this.lastNearbyKey = '';
    }

    // House tier
    if (this.currentHouseTier !== state.houseTier) {
      this.currentHouseTier = state.houseTier;
      if (this.playerHouseGroup) this.worldGroup.remove(this.playerHouseGroup);
      const house = createHouseModel(state.houseTier, this.textures);
      house.position.copy(PLAYER_HOUSE_POS);
      this.worldGroup.add(house);
      this.playerHouseGroup = house;this.doors.set('house',house);
    }

    // Car tier (tier 0 = EMPTY driveway for B40!)
    if (this.currentCarTier !== state.carTier) {
      this.currentCarTier = state.carTier;
      if (this.playerCarGroup) this.worldGroup.remove(this.playerCarGroup);
      const car = createCarModel(state.carTier, this.textures.contactShadow);
      car.position.copy(DRIVEWAY_CAR_POS);
      this.worldGroup.add(car);
      this.playerCarGroup = car;
    }

    // Dynamic garden bed plot count (2, 4, 6, 8 plots!)
    if (this.currentGardenCount !== state.garden.length) {
      this.currentGardenCount = state.garden.length;
      if (this.gardenRoot) this.worldGroup.remove(this.gardenRoot);
      const { root, plotMeshes } = createGardenBed(this.textures, state.garden.length);
      root.position.copy(GARDEN_POS);
      this.worldGroup.add(root);
      this.gardenRoot = root;
      this.gardenPlotMeshes = plotMeshes;
      this.gardenKey = '';
    }

    const gKey = state.garden.map((p) => `${p.cropId ?? '-'}:${Math.floor(p.progress / 25)}`).join('|');
    if (gKey !== this.gardenKey) {
      this.gardenKey = gKey;
      syncGardenPlotMeshes(this.gardenPlotMeshes, state.garden);
    }

    // Player avatar + coconut marker
    const ageBucket = state.age < 1 ? 'b' : state.age < 4 ? 'st' : state.age <= 5 ? 't' : state.age <= 12 ? 'c' : state.age <= 17 ? 'tn' : state.age >= 65 ? 's' : 'a';
    const infantGuardian=state.age<4?(state.family.find(f=>f.relation==='mother'&&f.alive)??state.family.find(f=>f.relation==='father'&&f.alive)??state.family.find(f=>f.alive&&f.age>=18)):undefined;
    const playerKey = `${state.playerName}-${state.gender}-${state.skinTone}-${state.outfitColor}-${ageBucket}-${infantGuardian?.id??''}`;
    if (playerKey !== this.currentPlayerKey) {
      this.currentPlayerKey = playerKey;
      if (this.playerRig) {this.scene.remove(this.playerRig.root);this.disposeActor(this.playerRig.root);}
      const rig = createCutePerson({
        gender: state.gender,
        skinTone: state.skinTone,
        outfitColor: state.outfitColor,
        hairColor: state.hairColor,
        age: state.age,
        ride: state.ride,
        shadowTex: this.textures.contactShadow,
      });
      this.currentRide = state.ride;
      this.rideSpeedMult = RIDES.find((r) => r.id === state.ride)?.speedMult ?? 1.0;

      const marker = createPlumbob();
      const ageScale = state.age < 1 ? .43 : state.age < 4 ? .52 : state.age <= 5 ? 0.6 : state.age <= 12 ? 0.78 : state.age <= 17 ? 0.92 : 1.0;
      this.plumbobBaseY = 1.565 * ageScale + 0.24;
      marker.position.y = this.plumbobBaseY;
      rig.root.add(marker);
      this.plumbob = marker;

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.54, 0.68, 28),
        new THREE.MeshBasicMaterial({ color: '#45b87c', transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      rig.root.add(ring);
      this.playerRing = ring;

      this.scene.add(rig.root);
      this.playerRig = rig;
      if(state.age<4) {
        const mom=infantGuardian;
        const carrier=createCutePerson({gender:mom?.gender??'girl',age:mom?.age??30,skinTone:mom?.skinTone??state.skinTone,outfitColor:mom?.outfitColor??'#c97e89',hairColor:mom?.hairColor??state.hairColor,shadowTex:this.textures.contactShadow});
        rig.root.add(carrier.body);rig.body.visible=false;
        const infant=state.age===0?this.makeBaby(state.outfitColor,state.skinTone):this.makeStroller(state.outfitColor,state.skinTone);
        infant.position.set(0,state.age===0?.88:0,.55);rig.root.add(infant);
      }
    } else if (this.playerRig && this.currentRide !== state.ride) {
      this.currentRide = state.ride;
      this.rideSpeedMult = RIDES.find((r) => r.id === state.ride)?.speedMult ?? 1.0;
      applyRideVisual(this.playerRig.rideGroup, state.ride);
      this.playerRig.body.position.y = state.ride === 'motor' ? .38 : state.ride === 'bike' ? 0.26 : state.ride === 'scooter' ? 0.16 : 0;
    }

    const ageKey=(age:number)=>age<1?'baby':age<4?'stroller':age<7?'small':age<13?'child':age<18?'teen':age>=65?'senior':'adult';
    const key=[state.playerName,state.gender,ageKey(state.age),this.activeHome,state.family.map(f=>f.id+':'+f.alive+':'+ageKey(f.age)).join(','),state.neighbours.filter(n=>!n.onlineOnly&&n.alive!==false).map(n=>n.id+':'+ageKey(n.age)+':'+n.name+':'+Boolean(n.onlineOnly)).join(','),state.spouses.map(sp=>sp.id+':'+sp.neighbourId).join(','),state.children.filter(c=>c.alive!==false&&!c.movedOut&&!c.adoptedOut).map(c=>c.id+':'+ageKey(c.age)).join(',')].join('|');
    if(key!==this.householdKey){
      this.householdKey=key;
      const old=new Map([...this.familyActors,...this.npcs,...this.childActors].map(a=>[a.id,{pos:a.rig.root.position.clone(),home:a.homeId}]));
      for(const a of [...this.familyActors,...this.npcs,...this.childActors]){this.worldGroup.remove(a.rig.root);this.disposeActor(a.rig.root);}
      for(const d of this.dependents){this.worldGroup.remove(d.root);this.disposeActor(d.root);}
      this.dependents=[];
      const make=(data:{id:string;name:string;gender:'guy'|'girl';skinTone:string;hairColor:string;outfitColor:string;age:number},homeId:string,routine:string,isFamily=false):NpcActor=>{
        const safe=nearestOpen(homePoint(homeId),HOUSE_COLLIDERS),prev=old.get(data.id);
        const spot=routine==='home'?new THREE.Vector2(safe[0],safe[1]+1.5):routineWaypoint(routine);
        const sequence=data.id.split('').reduce((sum,ch)=>(sum*31+ch.charCodeAt(0))>>>0,0);
        const startAtRoutine=!prev&&!isFamily&&routine!=='home'&&sequence%5<2;
        const origin=startAtRoutine?[spot.x,spot.y]:safe;
        const start=prev?nearestOpen([prev.pos.x,prev.pos.z],HOUSE_COLLIDERS):nearestOpen([origin[0]+(Math.random()-.5)*3.6,origin[1]+(Math.random()-.5)*3.4],HOUSE_COLLIDERS);
        const rig=createCutePerson({...data,shadowTex:this.textures.contactShadow});
        rig.root.position.set(start[0],0,start[1]);this.worldGroup.add(rig.root);
        const moved=!!prev&&prev.home!==homeId;const entrance=this.approach(homeId);
        return {id:data.id,name:data.name,rig,home:new THREE.Vector2(...safe),altSpot:spot,target:new THREE.Vector2(...safe),waitTimer:2+Math.random()*3,walkPhase:0,homeId,route:moved&&entrance?route(start,[entrance.x,entrance.z],HOUSE_COLLIDERS):[],isFamily,destination:moved?'home':'routine'};
      };
      this.familyActors=state.family.filter(f=>f.alive && f.id!==infantGuardian?.id).map(f=>make(f,'house',f.routine,true));
      this.npcs=state.neighbours.filter(n=>!n.onlineOnly&&n.alive!==false).map(n=>{
        const sp=state.spouses.find(a=>a.neighbourId===n.id||a.name===n.name);
        return make(n,sp?spouseHome(state,sp):neighbourHome(n),sp?'home':n.routine);
      });
      this.childActors=[];
      state.children.filter(c=>c.alive!==false&&!c.movedOut&&!c.adoptedOut).forEach((c,i)=>{
        const {home,actor}=childCaregiver(state,c);
        if(childMobility(c.age)==='walking') this.childActors.push(make(c,home,c.age>=7&&c.age<=17?'school':'park',true));
        else {const root=childMobility(c.age)==='carried'?this.makeBaby(c.outfitColor,c.skinTone):this.makeStroller(c.outfitColor,c.skinTone);
          this.worldGroup.add(root);this.dependents.push({root,caregiver:actor,age:c.age,index:i});}
      });
    }

    // Stray cats & dogs
    if (this.petActors.length !== state.pets.length) {
      for (const pa of this.petActors) this.worldGroup.remove(pa.rig.root);
      this.petActors = state.pets.map((p) => {
        const rig = createCutePetModel({
          species: p.species,
          furColor: p.furColor,
          accentColor: p.accentColor,
          adopted: p.adopted,
          shadowTex: this.textures.contactShadow,
        });
        rig.root.position.set(p.homePos[0], 0, p.homePos[1]);
        this.worldGroup.add(rig.root);
        return {
          id: p.id,
          name: p.name,
          species: p.species,
          adopted: p.adopted,
          rig,
          home: new THREE.Vector2(p.homePos[0], p.homePos[1]),
          target: new THREE.Vector2(p.homePos[0], p.homePos[1]),
          waitTimer: 1 + Math.random() * 3,
          walkPhase: Math.random() * 6,
        };
      });
    } else {
      state.pets.forEach((p, idx) => {
        const actor = this.petActors[idx];
        if (!actor) return;
        actor.rig.collar.visible = p.adopted;
        if (p.adopted && !actor.adopted) {
          actor.adopted = true;
          actor.home.set(p.homePos[0], p.homePos[1]);
          actor.target.set(p.homePos[0], p.homePos[1]);
        }
      });
    }

    // Farm cows & goats
    if (this.farmActors.length !== state.farmAnimals.length) {
      for (const fa of this.farmActors) this.worldGroup.remove(fa.root);
      this.farmActors = state.farmAnimals.map((a) => {
        const root = createFarmAnimalModel(a.species, a.color, a.accentColor, this.textures.contactShadow);
        root.position.set(a.homePos[0], 0, a.homePos[1]);
        this.worldGroup.add(root);
        return {
          id: a.id,
          name: a.name,
          species: a.species,
          root,
          home: new THREE.Vector2(a.homePos[0], a.homePos[1]),
          target: new THREE.Vector2(a.homePos[0], a.homePos[1]),
          waitTimer: 2 + Math.random() * 4,
        };
      });
    }

  }

  private disposeActor(root:THREE.Object3D){const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
  private makeBaby(color:string,skin:string): THREE.Group {
    const g=new THREE.Group();const wrap=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.28,5,10),new THREE.MeshStandardMaterial({color}));
    wrap.rotation.z=Math.PI/2;g.add(wrap);
    const face=new THREE.Mesh(new THREE.SphereGeometry(.15,12,8),new THREE.MeshStandardMaterial({color:skin}));face.position.set(.21,.04,.02);g.add(face);
    return g;
  }
  private makeStroller(color:string,skin:string): THREE.Group {
    const g=new THREE.Group();const box=(w:number,h:number,d:number,x:number,y:number,z:number,col:string)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:col,roughness:.8}));m.position.set(x,y,z);g.add(m);};
    box(.65,.3,.78,0,.52,0,color);box(.62,.45,.24,0,.81,-.24,color);box(.6,.1,.1,0,.92,-.42,'#554c4b');
    for(const x of [-.3,.3])for(const z of [-.28,.28]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.10,10),new THREE.MeshStandardMaterial({color:'#39363a'}));w.rotation.z=Math.PI/2;w.position.set(x,.15,z);g.add(w);}
    const b=this.makeBaby(color,skin);b.position.set(0,.72,.06);b.rotation.y=Math.PI/2;g.add(b);return g;
  }
  private approach(id:string): THREE.Vector3 | null {
    const h=this.doors.get(id);if(!h||h.userData.doorLocalZ===undefined)return null;
    const out=h.localToWorld(new THREE.Vector3(0,0,h.userData.doorLocalZ+1.55));
    const safe=nearestOpen([out.x,out.z],HOUSE_COLLIDERS);return new THREE.Vector3(safe[0],0,safe[1]);
  }
  private threshold(id:string):THREE.Vector3|null {
    const h=this.doors.get(id);if(!h||h.userData.doorLocalZ===undefined)return null;
    return h.localToWorld(new THREE.Vector3(0,0,h.userData.doorLocalZ-.22));
  }
  private openDoor(id:string,seconds=2.5){this.doorOpenUntil.set(id,this.clock.elapsedTime+seconds);}
  public requestEntrance(kind:InteriorKind,neighbourId:string|undefined,callback:()=>void) {
    if(this.portal)return;
    const id=kind==='home'?this.activeHome:kind==='neighbour'?(this.npcs.find(n=>n.id===neighbourId)?.homeId??neighbourId??''):kind;
    const target=this.approach(id);if(!target){callback();return;}
    this.cancelInteractionSelection();this.walkTarget=null;this.routeGoal=null;
    this.lastDoor=id;this.portal={id,stage:'approach',target,callback};
  }
  public requestExit(callback:()=>void) {
    if(this.portal)return;
    this.cancelInteractionSelection();this.walkTarget=null;this.routeGoal=null;
    this.portal={id:'exit',stage:'threshold',target:new THREE.Vector3(0,0,4.25),callback};
  }
  private outdoorDirection(target:THREE.Vector3):THREE.Vector3 {
    if(!this.routeGoal||this.routeGoal.distanceTo(target)>.95||!this.routePoints.length){
      this.routeGoal=target.clone();this.routePoints=route([this.playerPos.x,this.playerPos.z],[target.x,target.z],this.interiorGroup.visible?this.interiorRects():HOUSE_COLLIDERS);
    }
    while(this.routePoints.length&&Math.hypot(this.routePoints[0][0]-this.playerPos.x,this.routePoints[0][1]-this.playerPos.z)<.28)this.routePoints.shift();
    const next=this.routePoints[0];return next?new THREE.Vector3(next[0]-this.playerPos.x,0,next[1]-this.playerPos.z):new THREE.Vector3();
  }
  public getEntityPosition(kind: NearbyInteractable['kind'], id: string): THREE.Vector3 | null {
    if (kind === 'garden') return GARDEN_POS.clone().add(new THREE.Vector3(2.0, 0, 0.2));
    if (kind === 'house') return this.approach(this.activeHome)??HOUSE_DOOR_POS.clone();
    if (kind === 'car') return DRIVEWAY_CAR_POS.clone().add(new THREE.Vector3(-1.8, 0, 0.6));
    if (kind === 'neighbour') {
      const npc = this.npcs.find((n) => n.id === id);
      return npc ? (npc.indoors?this.approach(npc.homeId??'')??npc.rig.root.position.clone():npc.rig.root.position.clone()) : null;
    }
    if (kind === 'family') {
      const fam = this.familyActors.find((f) => f.id === id);
      return fam ? (fam.indoors?this.approach(fam.homeId??'')??fam.rig.root.position.clone():fam.rig.root.position.clone()) : null;
    }
    if (kind === 'pet') {
      const pa = this.petActors.find((p) => p.id === id);
      return pa ? pa.rig.root.position.clone() : null;
    }
    if (kind === 'farm') {
      const fa = this.farmActors.find((a) => a.id === id);
      return fa ? fa.root.position.clone() : null;
    }
    if (kind === 'neighbour_house') {
      const nh = NEIGHBOUR_HOUSES.find((h) => h.id === id);
      return nh ? new THREE.Vector3(nh.doorPos[0], 0, nh.doorPos[1]) : null;
    }
    if (kind === 'landmark') {
      const lm = WORLD_LANDMARKS[id as LandmarkId];
      return lm ? new THREE.Vector3(lm.doorPos[0], 0, lm.doorPos[1]) : null;
    }
    return null;
  }

  /** Explicitly pin the chosen target; proximity changes cannot replace an open card. */
  public openInteraction(target:Pick<NearbyInteractable,'kind'|'id'>,notify=true):boolean {
    if(this.interiorGroup.visible||this.portal||this.phase!=='playing')return false;
    const exact=this.computeNearby(target);
    if(!exact)return false;
    this.activeInteraction=exact;
    this.pendingAutoOpen=null;this.pendingInteractionSeconds=0;
    this.walkTarget=null;this.routeGoal=null;this.routePoints=[];
    if(notify){this.keys.clear();this.virtualKeys.clear();}
    this.lastNearbyKey=`${exact.kind}:${exact.id}:${exact.label}`;
    if(notify)this.callbacks.onArriveInteractable?.(exact);
    return true;
  }

  public isInteracting():boolean{return this.activeInteraction!==null;}

  /** Closing a menu releases the conversation, but not a newly requested walking route. */
  public endInteraction(notify=false):void {
    const had=!!this.activeInteraction;
    this.activeInteraction=null;
    if(had&&notify)this.callbacks.onInteractionEnd?.();
  }

  public cancelInteractionSelection():void {
    this.endInteraction(true);
    if(this.pendingAutoOpen){this.walkTarget=null;this.routeGoal=null;this.routePoints=[];}
    this.pendingAutoOpen=null;this.pendingInteractionSeconds=0;
  }

  private isHeld(kind:NearbyInteractable['kind'],id:string):boolean {
    const match=(target:Pick<NearbyInteractable,'kind'|'id'>|null)=>target?.kind===kind&&target.id===id;
    return match(this.activeInteraction)||match(this.pendingAutoOpen);
  }

  public walkToInteractable(kind: NearbyInteractable['kind'], id: string): void {
    if(this.interiorGroup.visible||this.portal||this.phase!=='playing')return;
    const pos = this.getEntityPosition(kind, id);
    if (!pos) return;
    this.cancelInteractionSelection();
    // Open the selected entity, not whichever actor happens to be closest.
    if(this.openInteraction({kind,id}))return;
    this.pendingAutoOpen={kind,id};this.pendingInteractionSeconds=0;
    this.walkTarget = new THREE.Vector3(
      THREE.MathUtils.clamp(pos.x,-44,44),0,THREE.MathUtils.clamp(pos.z,-44,33)
    );
    this.routeGoal=null;this.routePoints=[];
  }

  public isAutoWalking(): boolean {
    return this.pendingAutoOpen !== null;
  }

  public rotateCamera(direction:-1|1){
    this.camYaw+=direction*Math.PI/5;if(this.interiorGroup.visible)this.camYaw=THREE.MathUtils.clamp(this.camYaw,-.85,.85);
  }
  public zoomCamera(direction:-1|1){this.camDist=boundedZoom(this.camDist,direction===-1?.83:1.20);}
  public resetCamera(){this.camYaw=.24;this.camPitch=.5;this.camDist=this.camera.aspect<.8?19:15.6;}
  public setVirtualMove(direction:'up'|'down'|'left'|'right',pressed:boolean){
    const map={up:'arrowup',down:'arrowdown',left:'arrowleft',right:'arrowright'} as const;
    if(pressed)this.virtualKeys.add(map[direction]);else this.virtualKeys.delete(map[direction]);
  }
  private isPressed(key:string){return this.keys.has(key)||this.virtualKeys.has(key);}
  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('lostpointercapture',this.onPointerCancel);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if(isTyping(e.target))return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    this.keys.add(k);
  };
  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());
  private onBlur = () => {this.keys.clear();this.virtualKeys.clear();this.gesture.reset();};

  private onPointerDown = (e:PointerEvent)=>{
    if(this.phase!=='playing'||(e.pointerType==='mouse'&&e.button!==0))return;
    this.gesture.start(e.pointerId,{x:e.clientX,y:e.clientY});
    try{this.renderer.domElement.setPointerCapture(e.pointerId);}catch{/* pointer already ended */}
    if(e.pointerType==='touch')e.preventDefault();
  };
  private onPointerMove = (e:PointerEvent)=>{
    if(this.phase!=='playing')return;
    const d=this.gesture.move(e.pointerId,{x:e.clientX,y:e.clientY},e.pointerType==='touch');
    this.camYaw+=d.yaw;
    if(this.interiorGroup.visible)this.camYaw=THREE.MathUtils.clamp(this.camYaw,-.85,.85);
    else this.camPitch=boundedPitch(this.camPitch+d.pitch);
    this.camDist=boundedZoom(this.camDist,d.zoomFactor);
  };
  private onPointerCancel=(e:PointerEvent)=>{this.gesture.end(e.pointerId,true);};
  private onPointerUp = (e: PointerEvent) => {
    const tap=this.gesture.end(e.pointerId);
    try{if(this.renderer.domElement.hasPointerCapture(e.pointerId))this.renderer.domElement.releasePointerCapture(e.pointerId);}catch{/* released */}
    if(tap&&this.phase==='playing'&&!this.portal){
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      if(this.interiorGroup.visible){
        const hits=this.raycaster.intersectObject(this.interiorGroup,true);
        const action=hits[0]?.object.userData.interiorAction?hits[0]:hits.find(h=>h.object.userData.interiorAction&&h.distance-hits[0].distance<.15);
        if(action){this.callbacks.onInteriorAction?.(action.object.userData.interiorAction);return;}
        const floor=hits.find(h=>h.point.y<.1);if(floor){const pos=nearestOpen([floor.point.x,floor.point.z],this.interiorRects());this.walkTarget=new THREE.Vector3(THREE.MathUtils.clamp(pos[0],-4.8,4.8),0,THREE.MathUtils.clamp(pos[1],-4.3,4.3));this.routeGoal=null;}
        return;
      }
      const targets:Array<{kind:NearbyInteractable['kind'];id:string;root:THREE.Object3D}>=[
        ...this.npcs.map(n=>({kind:'neighbour' as const,id:n.id,root:n.rig.root})),
        ...this.familyActors.map(n=>({kind:'family' as const,id:n.id,root:n.rig.root})),
        ...this.petActors.map(n=>({kind:'pet' as const,id:n.id,root:n.rig.root})),
        ...this.farmActors.map(n=>({kind:'farm' as const,id:n.id,root:n.root})),
      ].filter(t=>t.root.visible);
      const actorHits=this.raycaster.intersectObjects(targets.map(t=>t.root),true);
      if(actorHits.length){
        const hit=actorHits[0];
        const walls=this.raycaster.intersectObjects([...this.doors.values()],true);
        if(!walls.length||hit.distance<=walls[0].distance){
          let obj:THREE.Object3D|null=hit.object;
          while(obj){const target=targets.find(t=>t.root===obj);if(target){this.walkToInteractable(target.kind,target.id);return;}obj=obj.parent;}
        }
      }
      const hits = this.raycaster.intersectObject(this.groundPlane);
      if (hits.length > 0) {
        const pt = hits[0].point;
        this.cancelInteractionSelection();
        const safe=nearestOpen([THREE.MathUtils.clamp(pt.x,-44,44),THREE.MathUtils.clamp(pt.z,-44,33)],HOUSE_COLLIDERS);
        this.walkTarget=new THREE.Vector3(safe[0],0,safe[1]);this.routeGoal=null;
      }
    }
  };
  private onWheel = (e: WheelEvent) => {
    this.camDist = boundedZoom(this.camDist,Math.exp(e.deltaY*.001));
  };
  private onContextLost = (e: Event) => e.preventDefault();

  private handleResize(): void {
    const w = this.container.clientWidth || 1280;
    const h = this.container.clientHeight || 720;
    this.camera.aspect = w / h;
    this.camera.fov=this.camera.aspect<.8?54:44;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private clampOutOfColliders(pos: THREE.Vector3): void {
    if (this.interiorGroup.visible) {
      pos.x = THREE.MathUtils.clamp(pos.x, -4.8, 4.8);
      pos.z = THREE.MathUtils.clamp(pos.z, -4.3, 4.3);
      const safe=nearestOpen([pos.x,pos.z],this.interiorRects());pos.x=THREE.MathUtils.clamp(safe[0],-4.8,4.8);pos.z=THREE.MathUtils.clamp(safe[1],-4.3,4.3);
      return;
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -45, 45);
    pos.z = THREE.MathUtils.clamp(pos.z, -45, 34);
    const pad = 0.6;
    for (const c of HOUSE_COLLIDERS) {
      if (pos.x > c.minX - pad && pos.x < c.maxX + pad && pos.z > c.minZ - pad && pos.z < c.maxZ + pad) {
        const dLeft = Math.abs(pos.x - (c.minX - pad));
        const dRight = Math.abs(pos.x - (c.maxX + pad));
        const dTop = Math.abs(pos.z - (c.minZ - pad));
        const dBottom = Math.abs(pos.z - (c.maxZ + pad));
        const m = Math.min(dLeft, dRight, dTop, dBottom);
        if (m === dBottom) pos.z = c.maxZ + pad;
        else if (m === dTop) pos.z = c.minZ - pad;
        else if (m === dLeft) pos.x = c.minX - pad;
        else pos.x = c.maxX + pad;
      }
    }
  }

  private updatePlayer(dt: number): void {
    if (!this.playerRig) return;

    let moveX = 0;
    let moveZ = 0;
    if (this.phase === 'playing') {
      const f = (this.isPressed('w') || this.isPressed('arrowup') ? 1 : 0) -
        (this.isPressed('s') || this.isPressed('arrowdown') ? 1 : 0);
      const r = (this.isPressed('d') || this.isPressed('arrowright') ? 1 : 0) -
        (this.isPressed('a') || this.isPressed('arrowleft') ? 1 : 0);
      if(this.portal){
        const p=this.portal,delta=p.target.clone().sub(this.playerPos);delta.y=0;
        if(delta.length()<.32){
          if(p.stage==='approach'){
            this.openDoor(p.id,4);const threshold=this.threshold(p.id);
            if(threshold){p.stage='threshold';p.target=threshold;this.routeGoal=null;this.routePoints=[];}
            else {this.portal=null;p.callback();}
          } else {
            this.portal=null;this.routeGoal=null;this.routePoints=[];
            if(p.id!=='exit'&&p.id!=='emerge'){const out=this.approach(p.id);if(out)this.playerPos.copy(out);this.openDoor(p.id,2);}
            p.callback();
          }
        }else{const direction=p.stage==='approach'||p.id==='exit'?this.outdoorDirection(p.target):delta;if(direction.lengthSq()>.001){direction.normalize();moveX=direction.x;moveZ=direction.z;}}
      } else if (f !== 0 || r !== 0) {
        this.cancelInteractionSelection();
        this.walkTarget = null;this.routeGoal=null;this.routePoints=[];
        const sinY = Math.sin(this.camYaw);
        const cosY = Math.cos(this.camYaw);
        moveX = -sinY * f + cosY * r;
        moveZ = -cosY * f - sinY * r;
      } else if (this.pendingAutoOpen) {
        const arr=this.pendingAutoOpen;
        this.pendingInteractionSeconds+=dt;
        const liveTarget=this.getEntityPosition(arr.kind,arr.id);
        if(!liveTarget||this.pendingInteractionSeconds>60){
          this.cancelInteractionSelection();
        }else{
          this.walkTarget=liveTarget;
          _dir.subVectors(liveTarget,this.playerPos);_dir.y=0;
          const stopDist=arr.kind==='landmark'||arr.kind==='house'?1.1:1.5;
          if(this.openInteraction(arr)){
            // The named target is in reach. No need to chase closer.
          }else if(_dir.length()<=stopDist){
            // If the chosen resident is indoors, wait at the door while they finish exiting.
            // Do not substitute a nearby bystander or drop the request.
          }else{
            const d=this.outdoorDirection(liveTarget).normalize();moveX=d.x;moveZ=d.z;
          }
        }
      } else if (this.walkTarget) {
        _dir.subVectors(this.walkTarget, this.playerPos);
        _dir.y = 0;
        if (_dir.lengthSq() > 0.16) {
          const d=this.outdoorDirection(this.walkTarget).normalize();moveX=d.x;moveZ=d.z;
        } else {
          this.walkTarget = null;
        }
      }
    }

    const len = Math.hypot(moveX, moveZ);
    const moving = len > 0.01;
    if (moving) {
      moveX /= len;
      moveZ /= len;
      const speed = (this.portal?2.4:this.playerAge<4?3.6:5.8) * (this.interiorGroup.visible ? 1.0 : this.rideSpeedMult);
      this.playerPos.x += moveX * speed * dt;
      this.playerPos.z += moveZ * speed * dt;
      if(!this.portal||this.portal.stage!=='threshold'||this.portal.id==='exit')this.clampOutOfColliders(this.playerPos);
      const targetAngle = Math.atan2(moveX, moveZ);
      let diff = targetAngle - this.playerHeading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerHeading += diff * (1 - Math.exp(-12 * dt));
      this.playerWalkDist += speed * dt;

      this.stepTimer -= dt;
      if (this.stepTimer <= 0 && this.currentRide === 'none') {
        sound.playStep();
        this.stepTimer = 0.34;
        this.callbacks.onWalkStep?.();
      }
    }

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerHeading;

    const stride = this.currentRide === 'none' && moving ? Math.sin(this.playerWalkDist * 2.8) : 0;
    this.playerRig.leftFoot.position.z = 0.04 + stride * 0.18;
    this.playerRig.rightFoot.position.z = 0.04 - stride * 0.18;
    this.playerRig.leftArm.rotation.x = -stride * 0.4;
    this.playerRig.rightArm.rotation.x = stride * 0.4;
    const rideLift = this.currentRide === 'motor' ? .38 : this.currentRide === 'bike' ? 0.26 : this.currentRide === 'scooter' ? 0.16 : 0;
    this.playerRig.body.position.y = rideLift + (moving && this.currentRide === 'none' ? Math.abs(stride) * 0.09 : Math.sin(this.clock.elapsedTime * 2.4) * 0.02);

    if (this.plumbob) {
      this.plumbob.position.y = this.plumbobBaseY + rideLift + Math.sin(this.clock.elapsedTime * 3.1) * 0.09;
      this.plumbob.rotation.y += dt * 1.45;
    }
    if (this.playerRing) {
      const s = 1 + Math.sin(this.clock.elapsedTime * 2.8) * 0.05;
      this.playerRing.scale.set(s, s, 1);
    }

    let nearby:NearbyInteractable|null=null;
    if(!this.interiorGroup.visible&&!this.portal){
      if(this.activeInteraction){
        nearby=this.computeNearby(this.activeInteraction);
        if(!nearby)this.endInteraction(true);
      }
      if(!nearby)nearby=this.computeNearby();
    }else this.endInteraction(true);
    if (this.interactRing) {
      if (nearby) {
        let tx = 0; let tz = 0; let sc = 1.0;
        const pos = this.getEntityPosition(nearby.kind, nearby.id);
        if (pos) { tx = pos.x; tz = pos.z; }
        if (nearby.kind === 'garden') { tx = GARDEN_POS.x; tz = GARDEN_POS.z; sc = 2.6; }
        else if (nearby.kind === 'car') { tx = DRIVEWAY_CAR_POS.x; tz = DRIVEWAY_CAR_POS.z; sc = 2.0; }
        else if (nearby.kind === 'pet') sc = 0.72;
        else if (nearby.kind === 'farm') sc = 1.25;
        else if (nearby.kind === 'landmark') sc = 1.85;
        else sc = 1.05;
        this.interactRing.position.set(tx, 0.055, tz);
        const pulse = 1 + Math.sin(this.clock.elapsedTime * 4.5) * 0.08;
        this.interactRing.scale.setScalar(sc * pulse);
        this.interactRing.visible = true;
      } else {
        this.interactRing.visible = false;
      }
    }

    const key = nearby ? `${nearby.kind}:${nearby.id}:${nearby.label}` : '';
    if (key !== this.lastNearbyKey) {
      this.lastNearbyKey = key;
      this.callbacks.onNearbyChange(nearby);
    }
  }

  private computeNearby(only?:Pick<NearbyInteractable,'kind'|'id'>): NearbyInteractable | null {
    let best: NearbyInteractable | null = null;
    let bestScore = Infinity;
    const consider = (dist: number, radius: number, item: NearbyInteractable) => {
      if ((!only||(item.kind===only.kind&&item.id===only.id))&&dist < radius && dist < bestScore) {
        bestScore = dist;
        best = item;
      }
    };

    const activeDoor=this.approach(this.activeHome)??HOUSE_DOOR_POS;
    consider(Math.hypot(this.playerPos.x - activeDoor.x, this.playerPos.z - activeDoor.z), 3.1, { kind: 'house', id: 'house', label:this.activeHome==='house'?'Pintu Rumah':'Rumah Pasangan' });
    consider(Math.hypot(this.playerPos.x - DRIVEWAY_CAR_POS.x, this.playerPos.z - DRIVEWAY_CAR_POS.z), 3.4, { kind: 'car', id: 'car', label: 'Garaj / Kereta' });
    consider(Math.hypot(this.playerPos.x - GARDEN_POS.x, this.playerPos.z - GARDEN_POS.z), 3.6, { kind: 'garden', id: 'garden', label: 'Kebun Laman' });

    for (const lm of Object.values(WORLD_LANDMARKS)) {
      if (lm.id === 'house' || lm.id === 'car' || lm.id === 'garden') continue;
      consider(
        Math.hypot(this.playerPos.x - lm.doorPos[0], this.playerPos.z - lm.doorPos[1]),
        lm.radius,
        { kind: 'landmark', id: lm.id, label: lm.name },
      );
    }

    for (const nh of NEIGHBOUR_HOUSES) {
      if(nh.id===this.activeHome)continue;
      consider(
        Math.hypot(this.playerPos.x - nh.doorPos[0], this.playerPos.z - nh.doorPos[1]),
        2.9,
        { kind: 'neighbour_house', id: nh.id, label: nh.label },
      );
    }

    for (const f of this.familyActors) {
      if(!f.rig.root.visible)continue;
      consider(
        Math.hypot(this.playerPos.x - f.rig.root.position.x, this.playerPos.z - f.rig.root.position.z),
        2.9,
        { kind: 'family', id: f.id, label: f.name },
      );
    }
    for (const npc of this.npcs) {
      if(!npc.rig.root.visible)continue;
      consider(
        Math.hypot(this.playerPos.x - npc.rig.root.position.x, this.playerPos.z - npc.rig.root.position.z),
        3.0,
        { kind: 'neighbour', id: npc.id, label: npc.name },
      );
    }
    for (const pa of this.petActors) {
      consider(
        Math.hypot(this.playerPos.x - pa.rig.root.position.x, this.playerPos.z - pa.rig.root.position.z),
        2.9,
        { kind: 'pet', id: pa.id, label: `${pa.name} (${pa.species === 'cat' ? 'Kucing' : 'Anjing'})` },
      );
    }
    for (const fa of this.farmActors) {
      consider(
        Math.hypot(this.playerPos.x - fa.root.position.x, this.playerPos.z - fa.root.position.z),
        2.8,
        { kind: 'farm', id: fa.id, label: `${fa.name} (${fa.species === 'cow' ? 'Lembu' : 'Kambing'})` },
      );
    }
    return best;
  }

  private updateNpcs(dt: number, elapsed: number): void {
    // Animate moving Bas Taman along main road!
    if (this.busMesh && !this.interiorGroup.visible) {
      if (this.busPauseTimer > 0) {
        this.busPauseTimer -= dt;
      } else {
        const prevX = this.busX;
        this.busX += dt * 4.8;
        if (prevX < 7.8 && this.busX >= 7.8) {
          this.busX = 7.8;
          this.busPauseTimer = 3.2; // Pause at Bus Stand!
        }
        if (this.busX > 42) this.busX = -42;
      }
      this.busMesh.position.x = this.busX;
    }

    for(const v of this.traffic){
      const [a,b]=v.points;const len=Math.hypot(b[0]-a[0],b[1]-a[1]);v.distance=(v.distance+v.speed*dt)%len;
      const t=v.distance/len;v.root.position.set(a[0]+(b[0]-a[0])*t,0,a[1]+(b[1]-a[1])*t);v.root.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);
    }
    for(const [id,h] of this.doors){const hinge=h.userData.doorPivot as THREE.Group|undefined;if(hinge){const open=(this.doorOpenUntil.get(id)??0)>elapsed;hinge.rotation.y=THREE.MathUtils.lerp(hinge.rotation.y,open?-Math.PI*.52:0,Math.min(1,dt*7));}}
    const animatePeople=(list:NpcActor[],kind:'neighbour'|'family'|'child')=>{
      for(const npc of list){
        const pos=npc.rig.root.position;
        const held=kind!=='child'&&this.isHeld(kind,npc.id);
        if(npc.indoors){
          if(held)npc.waitTimer=Math.min(npc.waitTimer,.25);
          npc.waitTimer-=dt;
          if(npc.waitTimer<=0){const threshold=this.threshold(npc.homeId??'');const out=this.approach(npc.homeId??'');
            if(threshold&&out){pos.copy(threshold);npc.rig.root.visible=true;npc.indoors=false;npc.departing=true;npc.entryTarget=out;this.openDoor(npc.homeId!,4);}
            else{npc.indoors=false;npc.rig.root.visible=true;}
          }
          continue;
        }
        if(held&&(!npc.entryTarget||this.activeInteraction?.id===npc.id)){
          const dx=this.playerPos.x-pos.x,dz=this.playerPos.z-pos.z;
          if(Math.hypot(dx,dz)>.05)npc.rig.root.rotation.y=Math.atan2(dx,dz);
          npc.rig.leftFoot.position.z=.04;npc.rig.rightFoot.position.z=.04;
          npc.rig.body.position.y=Math.sin(elapsed*2.2+npc.home.x)*.012;
          continue;
        }
        let waypoint:THREE.Vector3|undefined;
        if(npc.entryTarget)waypoint=npc.entryTarget;
        else if(npc.route?.length)waypoint=new THREE.Vector3(npc.route[0][0],0,npc.route[0][1]);
        if(waypoint){
          const dx=waypoint.x-pos.x,dz=waypoint.z-pos.z,dist=Math.hypot(dx,dz);
          if(dist>.16){const speed=Math.min(dist,1.8*dt);pos.x+=dx/dist*speed;pos.z+=dz/dist*speed;npc.rig.root.rotation.y=Math.atan2(dx,dz);npc.walkPhase+=dt*8;const sw=Math.sin(npc.walkPhase);npc.rig.leftFoot.position.z=.04+sw*.14;npc.rig.rightFoot.position.z=.04-sw*.14;npc.rig.body.position.y=Math.abs(sw)*.06;continue;}
          if(npc.entryTarget){
            npc.entryTarget=undefined;
            if(npc.departing){npc.departing=false;npc.destination='home';npc.waitTimer=1;continue;}
            else{npc.indoors=true;npc.rig.root.visible=false;npc.waitTimer=4+Math.random()*6;continue;}
          }else npc.route!.shift();
          if(npc.route?.length)continue;
          if(npc.destination==='home'&&npc.homeId){const t=this.threshold(npc.homeId);if(t){npc.entryTarget=t;this.openDoor(npc.homeId,6);continue;}}
        }
        npc.rig.body.position.y=Math.sin(elapsed*2.2+npc.home.x)*.02;npc.waitTimer-=dt;
        if(npc.waitTimer<=0){
          const goHome=npc.destination!=='home'&&!!npc.homeId;
          npc.destination=goHome?'home':'routine';
          const target=goHome?this.approach(npc.homeId!) : new THREE.Vector3(npc.altSpot.x+(Math.random()-.5)*1.7,0,npc.altSpot.y+(Math.random()-.5)*1.6);
          if(target)npc.route=route([pos.x,pos.z],[target.x,target.z],HOUSE_COLLIDERS);
          npc.waitTimer=3+Math.random()*4;
        }
      }
    };
    animatePeople(this.npcs,'neighbour');animatePeople(this.familyActors,'family');animatePeople(this.childActors,'child');
    for(const dep of this.dependents){
      const caregiver=dep.caregiver==='player'?this.playerRig?.root:[...this.npcs,...this.familyActors].find(a=>a.id===dep.caregiver)?.rig.root;
      if(!caregiver){dep.root.visible=false;continue;}
      dep.root.visible=caregiver.visible;
      const angle=caregiver.rotation.y,offset=dep.age<1?.27:.72;
      dep.root.position.copy(caregiver.position);dep.root.position.x+=Math.sin(angle)*offset+Math.cos(angle)*(dep.index%2?.2:-.2);dep.root.position.z+=Math.cos(angle)*offset-Math.sin(angle)*(dep.index%2?.2:-.2);
      dep.root.position.y=dep.age<1?.87:0;dep.root.rotation.y=angle;
    }

    for (const pa of this.petActors) {
      const pos = pa.rig.root.position;
      const dx = pa.target.x - pos.x;
      const dz = pa.target.y - pos.z;
      const dist = Math.hypot(dx, dz);
      pa.rig.tail.rotation.y = Math.sin(elapsed * (pa.species === 'dog' ? 9.5 : 3.8) + pa.home.x) * (pa.species === 'dog' ? 0.55 : 0.3);
      if(this.isHeld('pet',pa.id)){
        const x=this.playerPos.x-pos.x,z=this.playerPos.z-pos.z;
        if(Math.hypot(x,z)>.05)pa.rig.root.rotation.y=Math.atan2(x,z);
        pa.rig.body.position.y=0;
        continue;
      }
      if (dist > 0.18) {
        const spd = pa.species === 'dog' ? 2.1 : 1.35;
        pos.x += (dx / dist) * spd * dt;
        pos.z += (dz / dist) * spd * dt;
        pa.rig.root.rotation.y = Math.atan2(dx, dz);
        pa.walkPhase += dt * (pa.species === 'dog' ? 11 : 7);
        pa.rig.body.position.y = Math.abs(Math.sin(pa.walkPhase)) * 0.065;
      } else {
        pa.waitTimer -= dt;
        if (pa.waitTimer <= 0) {
          pa.waitTimer = 2.0 + Math.random() * 3.5;
          const roam = pa.adopted ? 3.2 : 4.2;
          pa.target.set(
            THREE.MathUtils.clamp(pa.home.x + (Math.random() - 0.5) * roam * 2, -20, 20),
            THREE.MathUtils.clamp(pa.home.y + (Math.random() - 0.5) * roam * 2, 1.8, 22),
          );
        }
      }
    }

    for (const fa of this.farmActors) {
      const pos = fa.root.position;
      const dx = fa.target.x - pos.x;
      const dz = fa.target.y - pos.z;
      const dist = Math.hypot(dx, dz);
      if(this.isHeld('farm',fa.id)){
        const x=this.playerPos.x-pos.x,z=this.playerPos.z-pos.z;
        if(Math.hypot(x,z)>.05)fa.root.rotation.y=Math.atan2(x,z);
        continue;
      }
      if (dist > 0.18) {
        pos.x += (dx / dist) * 0.75 * dt;
        pos.z += (dz / dist) * 0.75 * dt;
        fa.root.rotation.y = Math.atan2(dx, dz);
      } else {
        fa.waitTimer -= dt;
        if (fa.waitTimer <= 0) {
          fa.waitTimer = 3.0 + Math.random() * 5.0;
          fa.target.set(
            WORLD_LANDMARKS.farm.pos[0] + (Math.random() - 0.5) * 6.5,
            WORLD_LANDMARKS.farm.pos[1] + (Math.random() - 0.5) * 5.2,
          );
        }
      }
    }

    for (const c of this.clouds) {
      c.position.x += dt * 0.85;
      if (c.position.x > 58) c.position.x = -58;
    }

    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 6.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = p.life / p.maxLife;
    }
  }

  private updateCamera(dt: number): void {
    if (this.phase === 'title') {
      this.titleAngle += dt * 0.12;
      const r = 25;
      _vec3A.set(Math.sin(this.titleAngle * 0.7) * r * 0.65 + 4, 12.2, Math.cos(this.titleAngle * 0.7) * r * 0.45 + 15);
      this.camera.position.lerp(_vec3A, 1 - Math.exp(-3 * dt));
      this.camera.lookAt(0, 2.2, 2.0);
      return;
    }

    if (this.interiorGroup.visible) {
      const angle=THREE.MathUtils.clamp(this.camYaw,-.85,.85);
      const factor=THREE.MathUtils.clamp(this.camDist/15.6,.72,1.55);
      _vec3A.set(Math.sin(angle)*14.8*factor,10.4*factor,Math.cos(angle)*14.8*factor+1.0);
      this.camera.position.lerp(_vec3A, 1 - Math.exp(-7 * dt));
      this.camera.lookAt(0, 1.0, -0.4);
      return;
    }

    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist;
    _vec3A.set(
      this.playerPos.x + Math.sin(this.camYaw) * horiz,
      this.playerPos.y + vert + 1.2,
      this.playerPos.z + Math.cos(this.camYaw) * horiz,
    );
    _vec3B.set(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z);
    this.camera.position.lerp(_vec3A, 1 - Math.exp(-7 * dt));
    this.camera.lookAt(_vec3B);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.phase !== 'paused') {
      this.updatePlayer(dt);
      this.updateNpcs(dt, elapsed);
    }
    this.updateCamera(dt);
    this.camera.updateMatrixWorld();
    if(this.airplane)positionFlyover(this.airplane,this.camera,elapsed,!this.interiorGroup.visible&&this.phase!=='paused');

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel',this.onPointerCancel);
    this.renderer.domElement.removeEventListener('lostpointercapture',this.onPointerCancel);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
