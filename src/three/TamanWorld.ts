import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { sound } from '../game/audio';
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
  onWalkStep?: () => void;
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

const HOUSE_COLLIDERS: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [
  { minX: -5.0, maxX: 5.0, minZ: -6.2, maxZ: 1.4 },
  { minX: -23.5, maxX: -14.5, minZ: -10.5, maxZ: -1.5 },
  { minX: -23.5, maxX: -14.5, minZ: 4.0, maxZ: 12.5 },
  { minX: 14.0, maxX: 22.0, minZ: -13.0, maxZ: -5.0 },
  { minX: 14.0, maxX: 22.0, minZ: 0.5, maxZ: 8.5 },
  { minX: -7.5, maxX: 3.5, minZ: -27.2, maxZ: -20.8 }, // school
  { minX: 12.0, maxX: 21.0, minZ: -24.2, maxZ: -18.0 }, // library
  { minX: -30.0, maxX: -17.0, minZ: -21.5, maxZ: -15.5 }, // shoplot
  { minX: 19.6, maxX: 28.4, minZ: 16.5, maxZ: 24.5 }, // masjid
  { minX: 21.6, maxX: 29.4, minZ: -7.5, maxZ: -1.5 }, // police
  { minX: 22.5, maxX: 30.5, minZ: 4.5, maxZ: 10.5 }, // court
];

function routineWaypoint(routine: string): THREE.Vector2 {
  switch (routine) {
    case 'school': return new THREE.Vector2(-2.0, -18.2);
    case 'library': return new THREE.Vector2(16.5, -16.5);
    case 'gerai': return new THREE.Vector2(-16.8, 17.5);
    case 'bus': return new THREE.Vector2(7.8, 14.2);
    case 'stall': return new THREE.Vector2(-8.6, 14.2);
    case 'shop': return new THREE.Vector2(-21.5, -14.2);
    case 'masjid': return new THREE.Vector2(20.5, 17.6);
    case 'police': return new THREE.Vector2(21.2, -4.5);
    case 'court': return new THREE.Vector2(22.2, 7.5);
    case 'park': return new THREE.Vector2(0, 20.5);
    case 'driver': return new THREE.Vector2(14.0, 4.5);
    default: return new THREE.Vector2(0, 7.5);
  }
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
  private currentFamilyKey = '';
  private currentChildrenCount = -1;
  private currentInteriorKey = '';
  private childRigs: PersonRig[] = [];
  private npcs: NpcActor[] = [];
  private familyActors: NpcActor[] = [];
  private petActors: PetActor[] = [];
  private farmActors: FarmActor[] = [];
  private clouds: THREE.Group[] = [];

  private busMesh: THREE.Group | null = null;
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
  private dragging = false;
  private dragStartX = 0;
  private dragMoved = false;
  private lastPointerX = 0;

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
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#a6d4eb');
    this.scene.fog = new THREE.Fog('#b8dcf0', 48, 118);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.4;
    pmrem.dispose();

    const w = container.clientWidth || 1280;
    const h = container.clientHeight || 720;
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.2, 200);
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
    const hemi = new THREE.HemisphereLight('#a8daf7', '#4d7338', 0.56);
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffebbd', 1.32);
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
      const dist = 62 + (i % 3) * 8;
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
      const sideRoad = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 54), roadMat);
      sideRoad.rotation.x = -Math.PI / 2;
      sideRoad.position.set(rx, 0.025, -5);
      this.worldGroup.add(sideRoad);
    }

    for (let x = -38; x <= 38; x += 3.8) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.22), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.055, 11.5);
      this.worldGroup.add(dash);
    }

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
      this.worldGroup.add(h);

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
    this.worldGroup.add(school);

    const library = createLibraryBuilding();
    library.position.set(WORLD_LANDMARKS.library.pos[0], 0, WORLD_LANDMARKS.library.pos[1]);
    this.worldGroup.add(library);

    const shoplot = createShoplotRow();
    shoplot.position.set(WORLD_LANDMARKS.shoplot.pos[0], 0, WORLD_LANDMARKS.shoplot.pos[1]);
    this.worldGroup.add(shoplot);

    const masjid = createMasjidBuilding();
    masjid.position.set(WORLD_LANDMARKS.masjid.pos[0], 0, WORLD_LANDMARKS.masjid.pos[1]);
    this.worldGroup.add(masjid);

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
    bus.position.set(-18, 0, 11.5);
    bus.rotation.y = Math.PI / 2;
    this.worldGroup.add(bus);
    this.busMesh = bus;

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
      [-14, -18, 'rain', 1.15], [14, -14, 'palm', 1.0],
      [-28, 2, 'rain', 1.2], [30, 1, 'rain', 1.18],
      [-10, 24, 'frangipani', 1.05], [10, 24, 'palm', 1.1],
      [2, -13, 'palm', 0.92], [-30, -14, 'palm', 1.2], [30, -16, 'rain', 1.22],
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
    if (phase === 'playing' && this.playerRig) {
      this.playerRig.root.visible = true;
    }
  }

  public resetPlayerPosition(): void {
    this.playerPos.set(0, 0, 7.8);
    this.savedOutdoorPos.copy(this.playerPos);
    this.playerHeading = 0;
    this.walkTarget = null;
    this.pendingAutoOpen = null;
    this.lastNearbyKey = '';
  }

  public teleportToLandmark(id: LandmarkId): void {
    const def = WORLD_LANDMARKS[id];
    if (!def) return;
    this.walkTarget = null;
    this.pendingAutoOpen = null;
    this.playerPos.set(def.doorPos[0], 0, def.doorPos[1]);
    this.lastNearbyKey = '';
    this.spawnBurstAtPlayer('#f2c14e');
  }

  public syncState(state: LifeState): void {
    // Interior toggle!
    const interiorKey = state.insideInterior
      ? `${state.insideInterior.kind}-${state.insideInterior.neighbourId ?? ''}-${state.houseTier}`
      : '';
    if (interiorKey !== this.currentInteriorKey) {
      const wasInside = this.currentInteriorKey !== '';
      this.currentInteriorKey = interiorKey;
      while (this.interiorGroup.children.length > 0) {
        this.interiorGroup.remove(this.interiorGroup.children[0]);
      }
      if (state.insideInterior) {
        if (!wasInside) this.savedOutdoorPos.copy(this.playerPos);
        this.worldGroup.visible = false;
        this.interiorGroup.visible = true;
        this.interiorGroup.add(createInteriorRoom(state.insideInterior.kind, state.houseTier));
        this.playerPos.set(0, 0, 1.8);
        this.walkTarget = null;
        this.pendingAutoOpen = null;
      } else {
        this.worldGroup.visible = true;
        this.interiorGroup.visible = false;
        this.playerPos.copy(this.savedOutdoorPos);
      }
      this.lastNearbyKey = '';
    }

    // House tier
    if (this.currentHouseTier !== state.houseTier) {
      this.currentHouseTier = state.houseTier;
      if (this.playerHouseGroup) this.worldGroup.remove(this.playerHouseGroup);
      const house = createHouseModel(state.houseTier, this.textures);
      house.position.copy(PLAYER_HOUSE_POS);
      this.worldGroup.add(house);
      this.playerHouseGroup = house;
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
    const ageBucket = state.age <= 5 ? 't' : state.age <= 12 ? 'c' : state.age <= 17 ? 'tn' : state.age >= 65 ? 's' : 'a';
    const playerKey = `${state.playerName}-${state.gender}-${state.skinTone}-${state.outfitColor}-${ageBucket}`;
    if (playerKey !== this.currentPlayerKey) {
      this.currentPlayerKey = playerKey;
      if (this.playerRig) this.scene.remove(this.playerRig.root);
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
      const ageScale = state.age <= 5 ? 0.6 : state.age <= 12 ? 0.78 : state.age <= 17 ? 0.92 : 1.0;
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
    } else if (this.playerRig && this.currentRide !== state.ride) {
      this.currentRide = state.ride;
      this.rideSpeedMult = RIDES.find((r) => r.id === state.ride)?.speedMult ?? 1.0;
      applyRideVisual(this.playerRig.rideGroup, state.ride);
      this.playerRig.body.position.y = state.ride === 'bike' ? 0.26 : state.ride === 'scooter' ? 0.16 : 0;
    }

    // Spawn family members (Ayah, Ibu, adik-beradik!)
    const fKey = `${state.playerName}-${state.family.map((f) => f.id).join(',')}`;
    if (fKey !== this.currentFamilyKey) {
      this.currentFamilyKey = fKey;
      for (const fa of this.familyActors) this.worldGroup.remove(fa.rig.root);
      this.familyActors = [];
      for (const member of state.family) {
        if (!member.alive) continue;
        const rig = createCutePerson({
          gender: member.gender,
          skinTone: member.skinTone,
          outfitColor: member.outfitColor,
          hairColor: member.hairColor,
          age: member.age,
          shadowTex: this.textures.contactShadow,
        });
        rig.root.position.set(member.homePos[0], 0, member.homePos[1]);
        this.worldGroup.add(rig.root);
        this.familyActors.push({
          id: member.id,
          name: member.name,
          rig,
          home: new THREE.Vector2(member.homePos[0], member.homePos[1]),
          altSpot: routineWaypoint(member.routine),
          target: new THREE.Vector2(member.homePos[0], member.homePos[1]),
          waitTimer: 2 + Math.random() * 3,
          walkPhase: Math.random() * 6,
          isFamily: true,
        });
      }
    }

    // Children
    if (this.currentChildrenCount !== state.children.length) {
      this.currentChildrenCount = state.children.length;
      for (const r of this.childRigs) this.worldGroup.remove(r.root);
      this.childRigs = [];
      state.children.forEach((child, idx) => {
        const rig = createCutePerson({
          gender: child.gender,
          skinTone: child.skinTone,
          outfitColor: child.outfitColor,
          hairColor: child.hairColor,
          age: Math.max(4, Math.min(12, child.age || 4)),
          shadowTex: this.textures.contactShadow,
        });
        rig.root.position.set(-1.5 + idx * 1.1, 0, 3.3 + (idx % 2) * 0.9);
        this.worldGroup.add(rig.root);
        this.childRigs.push(rig);
      });
    }

    // Neighbours with autonomous routines!
    if (this.npcs.length === 0 || this.npcs[0].name !== state.neighbours[0]?.name) {
      for (const actor of this.npcs) this.worldGroup.remove(actor.rig.root);
      this.npcs = state.neighbours.map((n) => {
        const rig = createCutePerson({
          gender: n.gender,
          skinTone: n.skinTone,
          outfitColor: n.outfitColor,
          hairColor: n.hairColor,
          age: n.age,
          shadowTex: this.textures.contactShadow,
        });
        rig.root.position.set(n.homePos[0], 0, n.homePos[1]);
        this.worldGroup.add(rig.root);
        return {
          id: n.id,
          name: n.name,
          rig,
          home: new THREE.Vector2(n.homePos[0], n.homePos[1]),
          altSpot: routineWaypoint(n.routine),
          target: routineWaypoint(n.routine),
          waitTimer: 1 + Math.random() * 4,
          walkPhase: Math.random() * Math.PI * 2,
        };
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

    this.lastNearbyKey = '';
  }

  public getEntityPosition(kind: NearbyInteractable['kind'], id: string): THREE.Vector3 | null {
    if (kind === 'garden') return GARDEN_POS.clone().add(new THREE.Vector3(2.0, 0, 0.2));
    if (kind === 'house') return HOUSE_DOOR_POS.clone();
    if (kind === 'car') return DRIVEWAY_CAR_POS.clone().add(new THREE.Vector3(-1.8, 0, 0.6));
    if (kind === 'neighbour') {
      const npc = this.npcs.find((n) => n.id === id);
      return npc ? npc.rig.root.position.clone() : null;
    }
    if (kind === 'family') {
      const fam = this.familyActors.find((f) => f.id === id);
      return fam ? fam.rig.root.position.clone() : null;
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

  public walkToInteractable(kind: NearbyInteractable['kind'], id: string): void {
    const pos = this.getEntityPosition(kind, id);
    if (!pos) return;
    this.pendingAutoOpen = { kind, id };
    this.walkTarget = new THREE.Vector3(
      THREE.MathUtils.clamp(pos.x, -30, 30),
      0,
      THREE.MathUtils.clamp(pos.z, -24, 30),
    );
    const dist = Math.hypot(this.playerPos.x - pos.x, this.playerPos.z - pos.z);
    if (dist < 2.9) {
      const nearby = this.computeNearby();
      if (nearby && nearby.kind === kind && nearby.id === id) {
        this.walkTarget = null;
        this.pendingAutoOpen = null;
        this.callbacks.onArriveInteractable?.(nearby);
      }
    }
  }

  public isAutoWalking(): boolean {
    return this.pendingAutoOpen !== null;
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    this.keys.add(k);
  };
  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());
  private onBlur = () => this.keys.clear();

  private onPointerDown = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;
    this.dragging = true;
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.lastPointerX = e.clientX;
  };
  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastPointerX;
    if (Math.abs(e.clientX - this.dragStartX) > 6) this.dragMoved = true;
    this.lastPointerX = e.clientX;
    this.camYaw -= dx * 0.0065;
  };
  private onPointerUp = (e: PointerEvent) => {
    if (!this.dragging) return;
    this.dragging = false;
    if (!this.dragMoved && this.phase === 'playing' && !this.interiorGroup.visible) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObject(this.groundPlane);
      if (hits.length > 0) {
        const pt = hits[0].point;
        this.pendingAutoOpen = null;
        this.walkTarget = new THREE.Vector3(
          THREE.MathUtils.clamp(pt.x, -30, 30),
          0,
          THREE.MathUtils.clamp(pt.z, -24, 30),
        );
      }
    }
  };
  private onWheel = (e: WheelEvent) => {
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.012, 8.5, 28);
  };
  private onContextLost = (e: Event) => e.preventDefault();

  private handleResize(): void {
    const w = this.container.clientWidth || 1280;
    const h = this.container.clientHeight || 720;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private clampOutOfColliders(pos: THREE.Vector3): void {
    if (this.interiorGroup.visible) {
      pos.x = THREE.MathUtils.clamp(pos.x, -4.8, 4.8);
      pos.z = THREE.MathUtils.clamp(pos.z, -3.6, 3.6);
      return;
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -31, 31);
    pos.z = THREE.MathUtils.clamp(pos.z, -24, 31);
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
      const f = (this.keys.has('w') || this.keys.has('arrowup') ? 1 : 0) -
        (this.keys.has('s') || this.keys.has('arrowdown') ? 1 : 0);
      const r = (this.keys.has('d') || this.keys.has('arrowright') ? 1 : 0) -
        (this.keys.has('a') || this.keys.has('arrowleft') ? 1 : 0);
      if (f !== 0 || r !== 0) {
        this.walkTarget = null;
        this.pendingAutoOpen = null;
        const sinY = Math.sin(this.camYaw);
        const cosY = Math.cos(this.camYaw);
        moveX = -sinY * f + cosY * r;
        moveZ = -cosY * f - sinY * r;
      } else if (this.pendingAutoOpen) {
        const liveTarget = this.getEntityPosition(this.pendingAutoOpen.kind, this.pendingAutoOpen.id);
        if (liveTarget) {
          this.walkTarget = liveTarget;
          _dir.subVectors(liveTarget, this.playerPos);
          _dir.y = 0;
          const stopDist = this.pendingAutoOpen.kind === 'landmark' || this.pendingAutoOpen.kind === 'house' ? 1.1 : 1.5;
          if (_dir.length() > stopDist) {
            _dir.normalize();
            moveX = _dir.x;
            moveZ = _dir.z;
          } else {
            const arr = this.pendingAutoOpen;
            this.pendingAutoOpen = null;
            this.walkTarget = null;
            const nearbyNow = this.computeNearby();
            if (nearbyNow && nearbyNow.kind === arr.kind && nearbyNow.id === arr.id) {
              this.callbacks.onArriveInteractable?.(nearbyNow);
            }
          }
        } else {
          this.pendingAutoOpen = null;
        }
      } else if (this.walkTarget) {
        _dir.subVectors(this.walkTarget, this.playerPos);
        _dir.y = 0;
        if (_dir.lengthSq() > 0.16) {
          _dir.normalize();
          moveX = _dir.x;
          moveZ = _dir.z;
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
      const speed = 5.8 * (this.interiorGroup.visible ? 1.0 : this.rideSpeedMult);
      this.playerPos.x += moveX * speed * dt;
      this.playerPos.z += moveZ * speed * dt;
      this.clampOutOfColliders(this.playerPos);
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
    const rideLift = this.currentRide === 'bike' ? 0.26 : this.currentRide === 'scooter' ? 0.16 : 0;
    this.playerRig.body.position.y = rideLift + (moving && this.currentRide === 'none' ? Math.abs(stride) * 0.09 : Math.sin(this.clock.elapsedTime * 2.4) * 0.02);

    if (this.plumbob) {
      this.plumbob.position.y = this.plumbobBaseY + rideLift + Math.sin(this.clock.elapsedTime * 3.1) * 0.09;
      this.plumbob.rotation.y += dt * 1.45;
    }
    if (this.playerRing) {
      const s = 1 + Math.sin(this.clock.elapsedTime * 2.8) * 0.05;
      this.playerRing.scale.set(s, s, 1);
    }

    const nearby = this.interiorGroup.visible ? null : this.computeNearby();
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

  private computeNearby(): NearbyInteractable | null {
    let best: NearbyInteractable | null = null;
    let bestScore = Infinity;
    const consider = (dist: number, radius: number, item: NearbyInteractable) => {
      if (dist < radius && dist < bestScore) {
        bestScore = dist;
        best = item;
      }
    };

    consider(Math.hypot(this.playerPos.x - HOUSE_DOOR_POS.x, this.playerPos.z - HOUSE_DOOR_POS.z), 3.1, { kind: 'house', id: 'house', label: 'Pintu Rumah' });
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
      consider(
        Math.hypot(this.playerPos.x - nh.doorPos[0], this.playerPos.z - nh.doorPos[1]),
        2.9,
        { kind: 'neighbour_house', id: nh.id, label: nh.label },
      );
    }

    for (const f of this.familyActors) {
      consider(
        Math.hypot(this.playerPos.x - f.rig.root.position.x, this.playerPos.z - f.rig.root.position.z),
        2.9,
        { kind: 'family', id: f.id, label: f.name },
      );
    }
    for (const npc of this.npcs) {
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

    const animatePeople = (list: NpcActor[]) => {
      for (const npc of list) {
        const pos = npc.rig.root.position;
        const dx = npc.target.x - pos.x;
        const dz = npc.target.y - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.25) {
          const spd = 1.6;
          pos.x += (dx / dist) * spd * dt;
          pos.z += (dz / dist) * spd * dt;
          npc.rig.root.rotation.y = Math.atan2(dx, dz);
          npc.walkPhase += dt * 7;
          const sw = Math.sin(npc.walkPhase);
          npc.rig.leftFoot.position.z = 0.04 + sw * 0.14;
          npc.rig.rightFoot.position.z = 0.04 - sw * 0.14;
          npc.rig.body.position.y = Math.abs(sw) * 0.08;
        } else {
          npc.rig.body.position.y = Math.sin(elapsed * 2.2 + npc.home.x) * 0.025;
          npc.waitTimer -= dt;
          if (npc.waitTimer <= 0) {
            npc.waitTimer = 3.2 + Math.random() * 5.0;
            // Alternate between home and routine spot (school, library, gerai, bus stand, masjid!)
            const goAlt = Math.random() < 0.6;
            const dest = goAlt ? npc.altSpot : npc.home;
            npc.target.set(
              dest.x + (Math.random() - 0.5) * 3.0,
              dest.y + (Math.random() - 0.5) * 2.5,
            );
          }
        }
      }
    };
    animatePeople(this.npcs);
    animatePeople(this.familyActors);

    this.childRigs.forEach((cr, idx) => {
      cr.body.position.y = Math.abs(Math.sin(elapsed * 3.4 + idx * 1.4)) * 0.1;
    });

    for (const pa of this.petActors) {
      const pos = pa.rig.root.position;
      const dx = pa.target.x - pos.x;
      const dz = pa.target.y - pos.z;
      const dist = Math.hypot(dx, dz);
      pa.rig.tail.rotation.y = Math.sin(elapsed * (pa.species === 'dog' ? 9.5 : 3.8) + pa.home.x) * (pa.species === 'dog' ? 0.55 : 0.3);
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
      _vec3A.set(this.playerPos.x * 0.35 + Math.sin(this.camYaw) * 9.5, 6.8, Math.cos(this.camYaw) * 9.5 + 1.2);
      this.camera.position.lerp(_vec3A, 1 - Math.exp(-7 * dt));
      this.camera.lookAt(0, 1.3, -0.5);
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
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
