import * as THREE from 'three';
import {addHingedDoor, doorwayShell} from './door';
import { CARS, CROPS, HOUSES } from '../game/content';
import type { CarTier, GardenPlot, Gender, HouseTier, RideType } from '../game/types';
import type { WorldTextures } from './textures';

export interface PersonRig {
  root: THREE.Group;
  body: THREE.Group;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  rideGroup: THREE.Group;
}

export function createContactShadow(
  tex: THREE.CanvasTexture,
  radius: number,
  opacity = 0.45,
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}

export function createCutePerson(opts: {
  gender: Gender;
  skinTone: string;
  outfitColor: string;
  hairColor: string;
  age?: number;
  ride?: RideType;
  shadowTex: THREE.CanvasTexture;
}): PersonRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  root.add(createContactShadow(opts.shadowTex, 0.56, 0.42));

  const age = opts.age ?? 22;
  const ageScale = age < 1 ? 0.43 : age < 4 ? 0.52 : age <= 5 ? 0.6 : age <= 12 ? 0.78 : age <= 17 ? 0.92 : 1.0;
  body.scale.setScalar(ageScale);

  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinTone,
    roughness: 0.62,
    metalness: 0.0,
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    color: opts.outfitColor,
    roughness: 0.85,
    metalness: 0.02,
  });
  const hairColor = age >= 65 ? '#c4c2be' : opts.hairColor;
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.82,
    metalness: 0.05,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#1e1916',
    roughness: 0.12,
    metalness: 0.1,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: '#f08b92',
    roughness: 0.7,
    transparent: true,
    opacity: 0.65,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#3c352f',
    roughness: 0.48,
    metalness: 0.08,
  });

  // Rounded bean torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.34, 8, 16), outfitMat);
  torso.position.y = 0.62;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Little collar / dress flare for girls
  if (opts.gender === 'girl') {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.4, 0.3, 14),
      outfitMat,
    );
    skirt.position.y = 0.43;
    skirt.castShadow = true;
    body.add(skirt);
  } else {
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.325, 0.325, 0.06, 16),
      shoeMat,
    );
    belt.position.y = 0.5;
    body.add(belt);
  }

  // Cute oversized rounded head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), skinMat);
  head.position.y = 1.18;
  head.scale.set(1.04, 0.96, 1.0);
  head.castShadow = true;
  body.add(head);

  // Hair / Tudung / Cap silhouette
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.355, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCap.position.y = 1.21;
  hairCap.rotation.x = -0.18;
  hairCap.castShadow = true;
  body.add(hairCap);

  if (opts.gender === 'girl') {
    // Cute rounded bob / bun in back
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), hairMat);
    bun.position.set(0, 1.22, -0.32);
    body.add(bun);
  } else {
    // Soft tuft / fringe
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), hairMat);
    tuft.position.set(0.08, 1.44, 0.16);
    tuft.scale.set(1.4, 0.65, 1);
    body.add(tuft);
  }

  // Glossy eyes & tiny highlights
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), eyeMat);
  leftEye.position.set(-0.12, 1.17, 0.31);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.12;
  body.add(leftEye, rightEye);

  // Rosy cheeks
  const leftBlush = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), blushMat);
  leftBlush.position.set(-0.2, 1.1, 0.27);
  leftBlush.scale.set(1.2, 0.62, 0.45);
  const rightBlush = leftBlush.clone();
  rightBlush.position.x = 0.2;
  body.add(leftBlush, rightBlush);

  // Cute tiny smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI),
    eyeMat,
  );
  smile.position.set(0, 1.11, 0.315);
  smile.rotation.z = Math.PI;
  body.add(smile);

  // Rounded stubby arms
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.22, 6, 10);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.38, 0.72, 0);
  leftArm.rotation.z = 0.28;
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.38, 0.72, 0);
  rightArm.rotation.z = -0.28;
  rightArm.castShadow = true;
  body.add(leftArm, rightArm);

  // Rounded feet / shoes
  const footGeo = new THREE.SphereGeometry(0.115, 10, 8);
  const leftFoot = new THREE.Mesh(footGeo, shoeMat);
  leftFoot.position.set(-0.14, 0.1, 0.04);
  leftFoot.scale.set(0.95, 0.78, 1.32);
  leftFoot.castShadow = true;
  const rightFoot = new THREE.Mesh(footGeo, shoeMat);
  rightFoot.position.set(0.14, 0.1, 0.04);
  rightFoot.scale.set(0.95, 0.78, 1.32);
  rightFoot.castShadow = true;
  body.add(leftFoot, rightFoot);

  if (age < 1) {
    torso.visible=false; leftArm.visible=false; rightArm.visible=false;
    leftFoot.visible=false; rightFoot.visible=false;
    const wrap=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.43,8,12),new THREE.MeshStandardMaterial({color:'#f4b5bb',roughness:.88}));
    wrap.position.set(0,.62,0); body.add(wrap);
    const band=new THREE.Mesh(new THREE.BoxGeometry(.66,.11,.64),new THREE.MeshStandardMaterial({color:'#f8e4c5'}));
    band.position.set(0,.62,0); band.rotation.z=.22; body.add(band);
  }

  // Optional bike/scooter mount
  const rideGroup = new THREE.Group();
  root.add(rideGroup);
  if (opts.ride && opts.ride !== 'none') {
    applyRideVisual(rideGroup, opts.ride);
    body.position.y = opts.ride === 'motor' ? .38 : opts.ride === 'bike' ? 0.26 : 0.16;
  }

  return { root, body, leftFoot, rightFoot, leftArm, rightArm, rideGroup };
}

export function applyRideVisual(rideGroup: THREE.Group, ride: RideType): void {
  while (rideGroup.children.length > 0) {
    rideGroup.remove(rideGroup.children[0]);
  }
  if (ride === 'none') return;

  const metalMat = new THREE.MeshStandardMaterial({
    color: ride === 'motor' ? '#466d91' : ride === 'bike' ? '#2e8a70' : '#df7249',
    roughness: 0.28,
    metalness: 0.55,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#22262a',
    roughness: 0.88,
    metalness: 0.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#dce2e8',
    roughness: 0.18,
    metalness: 0.9,
  });

  if (ride === 'bike') {
    const wheelGeo = new THREE.TorusGeometry(0.26, 0.048, 8, 18);
    const front = new THREE.Mesh(wheelGeo, tireMat);
    front.rotation.y = Math.PI / 2;
    front.position.set(0, 0.28, 0.54);
    front.castShadow = true;
    const rear = front.clone();
    rear.position.z = -0.5;
    rideGroup.add(front, rear);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 1.04), metalMat);
    frame.position.set(0, 0.44, 0.02);
    rideGroup.add(frame);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8), chromeMat);
    stem.position.set(0, 0.65, 0.45);
    stem.rotation.x = -0.18;
    rideGroup.add(stem);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.56, 8), tireMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.92, 0.4);
    rideGroup.add(bar);
  } else if (ride==='motor') {
    const wheelGeo=new THREE.CylinderGeometry(.27,.27,.14,16);
    for(const z of [-.6,.65]){const wheel=new THREE.Mesh(wheelGeo,tireMat);wheel.rotation.z=Math.PI/2;wheel.position.set(0,.27,z);rideGroup.add(wheel);}
    const part=(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;rideGroup.add(m);return m;};
    part(.32,.26,1.04,0,.44,0,metalMat);part(.32,.15,.62,0,.69,-.2,tireMat);
    part(.36,.42,.32,0,.75,.45,metalMat);part(.62,.07,.08,0,1,.43,chromeMat);
    part(.18,.11,.04,0,.88,.64,new THREE.MeshStandardMaterial({color:'#fff0c9',emissive:'#ffe39d',emissiveIntensity:.3}));
    part(.25,.1,.32,0,.54,-.68,new THREE.MeshStandardMaterial({color:'#bb655b'}));
  } else {
    // Electric scooter!
    const wheelGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14);
    const front = new THREE.Mesh(wheelGeo, tireMat);
    front.rotation.z = Math.PI / 2;
    front.position.set(0, 0.16, 0.5);
    front.castShadow = true;
    const rear = front.clone();
    rear.position.z = -0.46;
    rideGroup.add(front, rear);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.96), metalMat);
    deck.position.set(0, 0.2, 0.02);
    deck.castShadow = true;
    rideGroup.add(deck);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.22), metalMat);
    nose.position.set(0, 0.42, 0.42);
    nose.rotation.x = -0.15;
    rideGroup.add(nose);

    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffdf7e', emissiveIntensity: 0.7 }),
    );
    lamp.position.set(0, 0.58, 0.52);
    rideGroup.add(lamp);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.58, 8), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.96, 0.34);
    rideGroup.add(bar);
  }
}

export function createHouseModel(
  tier: HouseTier,
  textures: WorldTextures,
  overrideRoof?: string,
  overrideWall?: string,
): THREE.Group {
  const def = HOUSES[tier];
  const group = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({
    color: overrideWall ?? def.wallColor,
    roughness: 0.88,
    metalness: 0.0,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: overrideRoof ?? def.roofColor,
    roughness: 0.58,
    metalness: 0.08,
    bumpMap: textures.roofTile,
    bumpScale: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: tier >= 4 ? '#2e363d' : '#c8b89d',
    roughness: 0.65,
    metalness: tier >= 4 ? 0.35 : 0.0,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#6b472b',
    roughness: 0.6,
    metalness: 0.05,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#88b6cc',
    roughness: 0.14,
    metalness: 0.35,
    emissive: '#3b5f73',
    emissiveIntensity: 0.15,
  });

  const width = tier === 0 ? 4.2 : tier === 1 ? 6.0 : tier === 2 ? 7.2 : tier === 3 ? 8.6 : 10.2;
  const depth = tier === 0 ? 3.7 : tier === 1 ? 5.0 : tier === 2 ? 5.8 : tier === 3 ? 6.4 : 7.0;
  const floorH = tier === 0 ? 2.45 : 2.9;

  // Stone foundation slab (raised slightly on wooden stilts for B40 shack!)
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.5, tier === 0 ? 0.42 : 0.28, depth + 0.8),
    new THREE.MeshStandardMaterial({ color: tier === 0 ? '#6e523a' : '#c9c2b6', roughness: 0.94 }),
  );
  base.position.set(0, tier === 0 ? 0.21 : 0.14, 0.2);
  base.receiveShadow = true;
  group.add(base);

  if (tier === 0) {
    // Weathered plank accents & corrugated zinc roof patches for humble B40 home
    const plankMat = new THREE.MeshStandardMaterial({ color: '#785a40', roughness: 0.95 });
    for (let i = -1.2; i <= 1.2; i += 0.6) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.08, depth + 0.08), plankMat);
      strip.position.y = 1.65 + i * 0.5; strip.scale.z=.035; strip.position.z=-depth/2;
      group.add(strip);
    }
    const patch = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.14, 1.3),
      new THREE.MeshStandardMaterial({ color: '#9c785c', roughness: 0.8, metalness: 0.3 }),
    );
    patch.position.set(0.8, 3.65, 0.6);
    patch.rotation.z = -0.25;
    group.add(patch);
  }

  // Main floor with a genuine front entry opening.
  doorwayShell(group,width,floorH,depth,.28,wallMat,1.12,2.0);

  // Second storey for tier >= 2
  if (tier >= 2) {
    const upW = tier >= 4 ? width - 0.8 : width - 0.5;
    const upD = depth - 0.6;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(upW, floorH * 0.92, upD), wallMat);
    upper.position.set(tier >= 4 ? -0.2 : 0, 0.28 + floorH + (floorH * 0.92) / 2, -0.25);
    upper.castShadow = true;
    upper.receiveShadow = true;
    group.add(upper);

    // Trim belt
    const belt = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.22, depth + 0.2), trimMat);
    belt.position.set(0, 0.28 + floorH, 0);
    group.add(belt);

    // Balcony railing
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(upW * 0.58, 0.72, 0.12),
      new THREE.MeshStandardMaterial({ color: '#dce6ec', roughness: 0.18, metalness: 0.4 }),
    );
    rail.position.set(0.4, 0.28 + floorH + 0.42, upD / 2 - 0.1);
    group.add(rail);

    // Upper windows
    const winPositions = [-upW * 0.28, 0, upW * 0.28];
    for (const wx of winPositions) {
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.14), windowMat);
      wMesh.position.set(wx, 0.28 + floorH + 1.4, upD / 2 - 0.22);
      group.add(wMesh);
    }
  }

  // Roof shape
  const roofY = tier >= 2 ? 0.28 + floorH + floorH * 0.92 : 0.28 + floorH;
  if (tier === 4) {
    // Modern tropical T1 flat overhang + floating sky deck
    const slab = new THREE.Mesh(new THREE.BoxGeometry(width + 1.3, 0.38, depth + 1.4), roofMat);
    slab.position.set(0, roofY + 0.19, 0.1);
    slab.castShadow = true;
    group.add(slab);

    const glassAtrium = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.4, 3.0),
      new THREE.MeshStandardMaterial({ color: '#8ac2d9', roughness: 0.08, metalness: 0.45 }),
    );
    glassAtrium.position.set(1.6, roofY + 1.0, -0.5);
    group.add(glassAtrium);

    const skyRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, 3.6), roofMat);
    skyRoof.position.set(1.6, roofY + 1.8, -0.5);
    group.add(skyRoof);

    // Pool deck beside mansion
    const pool = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.12, 2.2),
      new THREE.MeshStandardMaterial({ color: '#39a7c4', roughness: 0.12, metalness: 0.2 }),
    );
    pool.position.set(width / 2 - 1.5, 0.26, depth / 2 + 1.5);
    group.add(pool);
  } else {
    // Classic Malaysian pitched hip roof
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(width, depth) * 0.72, tier >= 2 ? 2.5 : 2.1, 4),
      roofMat,
    );
    cone.rotation.y = Math.PI / 4;
    cone.scale.set(1.06, 1, depth / width + 0.08);
    cone.position.y = roofY + (tier >= 2 ? 1.2 : 1.0);
    cone.castShadow = true;
    group.add(cone);
  }

  // Front Porch / Awning + Pillars
  const porchW = tier === 0 ? 3.2 : width * 0.56;
  const awning = new THREE.Mesh(new THREE.BoxGeometry(porchW, 0.18, 2.1), roofMat);
  awning.position.set(0, 0.28 + 2.45, depth / 2 + 0.95);
  awning.rotation.x = 0.08;
  awning.castShadow = true;
  group.add(awning);

  const pillarGeo = new THREE.BoxGeometry(tier >= 3 ? 0.34 : 0.2, 2.45, tier >= 3 ? 0.34 : 0.2);
  const pLeft = new THREE.Mesh(pillarGeo, trimMat);
  pLeft.position.set(-porchW / 2 + 0.25, 0.28 + 1.22, depth / 2 + 1.8);
  const pRight = pLeft.clone();
  pRight.position.x = porchW / 2 - 0.25;
  pLeft.castShadow = true;
  pRight.castShadow = true;
  group.add(pLeft, pRight);

  // Hinged front door and frame.
  addHingedDoor(group,1.05,1.98,.28,depth/2+.08,woodMat,trimMat);

  // Ground floor windows
  const wLeft = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 0.16), windowMat);
  wLeft.position.set(-width * 0.31, 0.28 + 1.55, depth / 2 + 0.05);
  const wRight = wLeft.clone();
  wRight.position.x = width * 0.31;
  group.add(wLeft, wRight);

  // Window frames
  const frameGeo = new THREE.BoxGeometry(1.44, 0.12, 0.22);
  const sillL = new THREE.Mesh(frameGeo, trimMat);
  sillL.position.set(-width * 0.31, 0.28 + 0.94, depth / 2 + 0.08);
  const sillR = sillL.clone();
  sillR.position.x = width * 0.31;
  group.add(sillL, sillR);

  return group;
}

export function createCarModel(
  tier: CarTier,
  shadowTex: THREE.CanvasTexture,
  overrideColor?: string,
): THREE.Group {
  const def = CARS[tier];
  const group = new THREE.Group();
  if (tier === 0) return group; // B40 starts with NO car!
  group.add(createContactShadow(shadowTex, tier >= 2 ? 2.1 : 1.75, 0.36));

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: overrideColor ?? def.color,
    roughness: tier >= 3 ? 0.2 : 0.34,
    metalness: tier >= 3 ? 0.65 : 0.32,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#2d3f4d',
    roughness: 0.08,
    metalness: 0.55,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1f2326', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#d8dfe6', roughness: 0.22, metalness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#fff6d1',
    emissive: '#ffdf88',
    emissiveIntensity: 0.5,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#d64545',
    emissive: '#992222',
    emissiveIntensity: 0.35,
  });

  const bodyL = tier === 1 ? 3.7 : tier === 2 ? 4.2 : tier === 3 ? 4.3 : 4.35;
  const bodyW = tier === 2 ? 1.88 : tier === 4 ? 1.98 : 1.72;
  const bodyH = tier === 4 ? 0.56 : tier === 2 ? 0.8 : 0.68;
  const cabinH = tier === 4 ? 0.44 : tier === 2 ? 0.72 : 0.58;
  const cabinL = tier === 2 ? 2.55 : tier === 4 ? 1.65 : 2.0;

  // Main chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyL), paintMat);
  chassis.position.y = 0.34 + bodyH / 2;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Cabin upper
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.86, cabinH, cabinL), paintMat);
  cabin.position.set(0, 0.34 + bodyH + cabinH / 2 - 0.04, tier === 4 ? -0.15 : -0.12);
  cabin.castShadow = true;
  group.add(cabin);

  // Glass beltline wrap
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW * 0.89, cabinH * 0.68, cabinL * 0.86),
    glassMat,
  );
  glass.position.copy(cabin.position);
  glass.position.y -= 0.03;
  group.add(glass);

  // Mercedes-style chrome grille & star hood ornament for tier 3 & 4!
  if (tier >= 3) {
    const grille = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.46, 0.26, 0.1), rimMat);
    grille.position.set(0, 0.34 + bodyH * 0.48, bodyL / 2 + 0.03);
    const starRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 16), rimMat);
    starRing.position.set(0, 0.34 + bodyH * 0.48, bodyL / 2 + 0.09);
    const hoodOrnament = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 6, 14), rimMat);
    hoodOrnament.position.set(0, 0.34 + bodyH + 0.09, bodyL / 2 - 0.18);
    group.add(grille, starRing, hoodOrnament);
  }
  // Rear spoiler for tier 4 flagship
  if (tier === 4) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.94, 0.08, 0.32), rimMat);
    wing.position.set(0, 0.34 + bodyH + 0.3, -bodyL / 2 + 0.25);
    group.add(wing);
  }

  // Wheels + rims
  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 14);
  const rGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.26, 10);
  const wx = bodyW / 2 - 0.02;
  const wz = bodyL * 0.32;
  const coords: [number, number][] = [
    [-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz],
  ];
  for (const [x, z] of coords) {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.32, z);
    w.castShadow = true;
    const r = new THREE.Mesh(rGeo, rimMat);
    r.rotation.z = Math.PI / 2;
    r.position.set(x, 0.32, z);
    group.add(w, r);
  }

  // Headlights & taillights
  const hlGeo = new THREE.BoxGeometry(0.36, 0.16, 0.08);
  const hlL = new THREE.Mesh(hlGeo, headMat);
  hlL.position.set(-bodyW * 0.32, 0.34 + bodyH * 0.56, bodyL / 2 + 0.02);
  const hlR = hlL.clone();
  hlR.position.x = bodyW * 0.32;
  const tlL = new THREE.Mesh(hlGeo, tailMat);
  tlL.position.set(-bodyW * 0.32, 0.34 + bodyH * 0.56, -bodyL / 2 - 0.02);
  const tlR = tlL.clone();
  tlR.position.x = bodyW * 0.32;
  group.add(hlL, hlR, tlL, tlR);

  return group;
}

export function createTreeModel(
  kind: 'rain' | 'palm' | 'frangipani',
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#705136', roughness: 0.92 });
  const leafPalette =
    kind === 'rain' ? ['#4a8f49', '#5aa653', '#3e7a40'] : ['#529e4a', '#64b357'];

  if (kind === 'palm') {
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16 - i * 0.015, 0.21 - i * 0.015, 0.92, 9),
        trunkMat,
      );
      seg.position.set(Math.sin(i * 0.36) * 0.24, 0.44 + i * 0.85, 0);
      seg.rotation.z = -0.08 * (i - 1);
      seg.castShadow = true;
      g.add(seg);
    }
    const topX = Math.sin(4 * 0.36) * 0.24 + 0.14;
    const topY = 4.32;
    // Coconuts cluster under crown
    const nutMat = new THREE.MeshStandardMaterial({ color: '#6b4724', roughness: 0.78 });
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2;
      const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), nutMat);
      nut.position.set(topX + Math.cos(a) * 0.18, topY - 0.18, Math.sin(a) * 0.18);
      g.add(nut);
    }
    // Arched multi-segment tropical fronds
    const frondMat = new THREE.MeshStandardMaterial({ color: '#398a3c', roughness: 0.72 });
    const tipMat = new THREE.MeshStandardMaterial({ color: '#4da34a', roughness: 0.7 });
    for (let f = 0; f < 7; f++) {
      const pivot = new THREE.Group();
      pivot.position.set(topX, topY, 0);
      pivot.rotation.y = (f / 7) * Math.PI * 2;

      const inner = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 1.45, 4),
        frondMat,
      );
      inner.rotation.x = Math.PI / 2 - 0.22;
      inner.scale.set(1.0, 1.0, 0.22);
      inner.position.set(0, 0.2, 0.68);
      inner.castShadow = true;
      pivot.add(inner);

      const outer = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 1.55, 4),
        tipMat,
      );
      outer.rotation.x = Math.PI / 2 + 0.42;
      outer.scale.set(1.0, 1.0, 0.2);
      outer.position.set(0, 0.04, 1.85);
      outer.castShadow = true;
      pivot.add(outer);

      g.add(pivot);
    }
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.2, 8), trunkMat);
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    g.add(trunk);

    const offsets: [number, number, number, number][] = [
      [0, 2.9, 0, 1.45],
      [-0.85, 2.55, 0.35, 1.05],
      [0.85, 2.6, -0.35, 1.0],
      [0.15, 2.65, 0.85, 0.95],
    ];
    offsets.forEach(([ox, oy, oz, rad], idx) => {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rad, 1),
        new THREE.MeshStandardMaterial({
          color: leafPalette[idx % leafPalette.length],
          roughness: 0.85,
        }),
      );
      puff.position.set(ox, oy, oz);
      puff.scale.set(1.08, 0.82, 1.04);
      puff.castShadow = true;
      puff.receiveShadow = true;
      g.add(puff);
    });

    if (kind === 'frangipani') {
      const flowerMat = new THREE.MeshStandardMaterial({ color: '#fff3d6', roughness: 0.65 });
      for (let i = 0; i < 6; i++) {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), flowerMat);
        const a = (i / 6) * Math.PI * 2;
        fl.position.set(Math.cos(a) * 1.1, 3.3 + (i % 2) * 0.25, Math.sin(a) * 1.0);
        g.add(fl);
      }
    }
  }

  g.scale.setScalar(scale);
  return g;
}

export function createGardenBed(textures: WorldTextures, plotCount = 6): {
  root: THREE.Group;
  plotMeshes: THREE.Group[];
} {
  const root = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8f6038', roughness: 0.78 });
  const soilMat = new THREE.MeshStandardMaterial({
    map: textures.soil,
    color: 0xffffff,
    roughness: 0.96,
  });

  const cols = plotCount <= 2 ? 2 : plotCount <= 4 ? 2 : plotCount <= 6 ? 3 : 4;
  const rows = Math.ceil(plotCount / cols);
  const bedW = cols * 1.38 + 0.6;
  const bedD = rows * 1.2 + 0.55;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(bedW, 0.34, bedD), woodMat);
  frame.position.y = 0.17;
  frame.receiveShadow = true;
  frame.castShadow = true;
  root.add(frame);

  const soilSlab = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.3, 0.1, bedD - 0.3), soilMat);
  soilSlab.position.y = 0.33;
  soilSlab.receiveShadow = true;
  root.add(soilSlab);

  const plotMeshes: THREE.Group[] = [];
  for (let i = 0; i < plotCount; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const pg = new THREE.Group();
    pg.position.set(
      (col - (cols - 1) / 2) * 1.32,
      0.38,
      (row - (rows - 1) / 2) * 1.15,
    );
    root.add(pg);
    plotMeshes.push(pg);
  }

  return { root, plotMeshes };
}

export function syncGardenPlotMeshes(
  plotMeshes: THREE.Group[],
  garden: GardenPlot[],
): void {
  garden.forEach((plot, idx) => {
    const grp = plotMeshes[idx];
    if (!grp) return;
    while (grp.children.length > 0) grp.remove(grp.children[0]);
    if (!plot.cropId) return;

    const crop = CROPS.find((c) => c.id === plot.cropId);
    if (!crop) return;

    const stage = plot.progress < 40 ? 0 : plot.progress < 100 ? 1 : 2;
    const leafMat = new THREE.MeshStandardMaterial({ color: '#4f9e46', roughness: 0.8 });
    const fruitMat = new THREE.MeshStandardMaterial({
      color: crop.color,
      roughness: stage === 2 ? 0.45 : 0.72,
      emissive: stage === 2 ? crop.color : '#000000',
      emissiveIntensity: stage === 2 ? 0.16 : 0,
    });

    if (stage === 0) {
      for (const ox of [-0.14, 0.14]) {
        const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 7), leafMat);
        sprout.position.set(ox, 0.14, 0);
        grp.add(sprout);
      }
    } else if (stage === 1) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), leafMat);
      bush.position.y = 0.24;
      bush.castShadow = true;
      grp.add(bush);
    } else {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), leafMat);
      bush.position.y = 0.28;
      bush.castShadow = true;
      grp.add(bush);
      const bloom = new THREE.Mesh(
        crop.id === 'melon'
          ? new THREE.SphereGeometry(0.24, 10, 8)
          : new THREE.DodecahedronGeometry(0.2, 0),
        fruitMat,
      );
      bloom.position.set(0.06, 0.52, 0.04);
      bloom.castShadow = true;
      grp.add(bloom);
    }
  });
}

export function createGazebo(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: '#d8cfbe', roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7d5434', roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#b85c42', roughness: 0.6 });

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.28, 6), baseMat);
  floor.position.y = 0.14;
  floor.receiveShadow = true;
  g.add(floor);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.5, 8), woodMat);
    p.position.set(Math.cos(a) * 2.2, 1.5, Math.sin(a) * 2.2);
    p.castShadow = true;
    g.add(p);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.65, 6), roofMat);
  roof.position.y = 3.55;
  roof.castShadow = true;
  g.add(roof);

  return g;
}

export function createStreetLamp(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#39424a', roughness: 0.4, metalness: 0.72 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: '#fff4d2',
    emissive: '#ffd573',
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.35, 8), poleMat);
  base.position.y = 0.175;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.6, 8), poleMat);
  pole.position.y = 2.0;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), poleMat);
  arm.position.set(0.4, 3.7, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lampMat);
  bulb.position.set(0.75, 3.55, 0);
  g.add(base, pole, arm, bulb);
  return g;
}

export function createFlowerBush(flowerHex = '#e0587c'): THREE.Group {
  const g = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: '#397d3c', roughness: 0.86 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: flowerHex, roughness: 0.62 });

  const puffs: [number, number, number, number][] = [
    [0, 0.34, 0, 0.46],
    [-0.36, 0.28, 0.1, 0.34],
    [0.36, 0.28, -0.08, 0.36],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
    m.position.set(x, y, z);
    m.scale.set(1.15, 0.82, 1.0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 6), flowerMat);
    fl.position.set(Math.cos(a) * 0.38, 0.46 + (i % 2) * 0.1, Math.sin(a) * 0.26);
    g.add(fl);
  }
  return g;
}

export function createPlumbob(): THREE.Group {
  const g = new THREE.Group();

  // Warm brown coconut shell with slight vertical oval shape
  const shellMat = new THREE.MeshStandardMaterial({
    color: '#82502e',
    emissive: '#3b210e',
    emissiveIntensity: 0.22,
    roughness: 0.72,
    metalness: 0.04,
  });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), shellMat);
  shell.scale.set(0.98, 1.1, 0.98);
  g.add(shell);

  // Three classic dark coconut "eyes" on the upper front
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#2e1a0d',
    roughness: 0.82,
    metalness: 0.0,
  });
  const eyeGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const eyeOffsets: Array<[number, number, number]> = [
    [-0.06, 0.06, 0.19],
    [0.06, 0.06, 0.19],
    [0, -0.02, 0.195],
  ];
  for (const [ex, ey, ez] of eyeOffsets) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, ey, ez);
    eye.scale.set(1, 0.9, 0.55);
    g.add(eye);
  }

  // Cute fibrous husk cap & tiny stem at the top
  const huskMat = new THREE.MeshStandardMaterial({
    color: '#5a361e',
    emissive: '#261409',
    emissiveIntensity: 0.15,
    roughness: 0.9,
  });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.05, 10), huskMat);
  cap.position.y = 0.225;
  g.add(cap);

  const leafMat = new THREE.MeshStandardMaterial({
    color: '#6ec74c',
    emissive: '#286117',
    emissiveIntensity: 0.28,
    roughness: 0.55,
  });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.1, 6), huskMat);
  stem.position.set(0, 0.285, 0);
  stem.rotation.z = -0.15;
  g.add(stem);

  // Two cute little tropical leaf tufts
  for (const dir of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), leafMat);
    leaf.position.set(dir * 0.085, 0.275, 0);
    leaf.scale.set(1.4, 0.36, 0.68);
    leaf.rotation.z = dir * -0.32;
    g.add(leaf);
  }

  // Subtle playful tilt so the spinning motion feels extra lively
  g.rotation.z = 0.1;
  return g;
}

export interface PetRig {
  root: THREE.Group;
  body: THREE.Group;
  tail: THREE.Group;
  collar: THREE.Group;
}

export function createCutePetModel(opts: {
  species: 'cat' | 'dog';
  furColor: string;
  accentColor: string;
  adopted: boolean;
  shadowTex: THREE.CanvasTexture;
}): PetRig {
  const root = new THREE.Group();
  root.add(createContactShadow(opts.shadowTex, 0.42, 0.36));

  const body = new THREE.Group();
  root.add(body);

  const furMat = new THREE.MeshStandardMaterial({ color: opts.furColor, roughness: 0.86 });
  const accentMat = new THREE.MeshStandardMaterial({ color: opts.accentColor, roughness: 0.84 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1e1916', roughness: 0.12, metalness: 0.1 });
  const noseMat = new THREE.MeshStandardMaterial({
    color: opts.species === 'cat' ? '#eb8f9d' : '#2e241f',
    roughness: 0.35,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: '#f2adb6', roughness: 0.78 });

  const isCat = opts.species === 'cat';

  // Plump rounded torso
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(isCat ? 0.19 : 0.22, isCat ? 0.28 : 0.34, 8, 12),
    furMat,
  );
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, isCat ? 0.27 : 0.3, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Soft cream chest tuft
  const chest = new THREE.Mesh(new THREE.SphereGeometry(isCat ? 0.14 : 0.16, 10, 8), accentMat);
  chest.position.set(0, isCat ? 0.28 : 0.31, isCat ? 0.19 : 0.23);
  chest.scale.set(0.9, 0.9, 0.75);
  body.add(chest);

  // 4 tiny paws
  const pawGeo = new THREE.SphereGeometry(isCat ? 0.068 : 0.08, 8, 6);
  const px = isCat ? 0.12 : 0.14;
  const pz = isCat ? 0.15 : 0.19;
  const pawCoords: [number, number][] = [
    [-px, pz], [px, pz], [-px, -pz], [px, -pz],
  ];
  for (const [x, z] of pawCoords) {
    const paw = new THREE.Mesh(pawGeo, accentMat);
    paw.position.set(x, 0.07, z);
    paw.scale.set(0.95, 0.78, 1.15);
    paw.castShadow = true;
    body.add(paw);
  }

  // Adorable rounded head
  const head = new THREE.Mesh(new THREE.SphereGeometry(isCat ? 0.22 : 0.235, 14, 12), furMat);
  head.position.set(0, isCat ? 0.49 : 0.54, isCat ? 0.24 : 0.27);
  head.scale.set(1.06, 0.95, 1.0);
  head.castShadow = true;
  body.add(head);

  if (isCat) {
    // Pointy kitty ears with pink inner triangles
    const earGeo = new THREE.ConeGeometry(0.08, 0.17, 4);
    const leftEar = new THREE.Mesh(earGeo, furMat);
    leftEar.position.set(-0.13, 0.68, 0.22);
    leftEar.rotation.z = 0.25;
    leftEar.rotation.y = Math.PI / 4;
    const rightEar = leftEar.clone();
    rightEar.position.x = 0.13;
    rightEar.rotation.z = -0.25;
    body.add(leftEar, rightEar);

    const innerGeo = new THREE.ConeGeometry(0.042, 0.1, 4);
    const inL = new THREE.Mesh(innerGeo, innerEarMat);
    inL.position.set(-0.13, 0.67, 0.255);
    inL.rotation.z = 0.25;
    const inR = inL.clone();
    inR.position.x = 0.13;
    inR.rotation.z = -0.25;
    body.add(inL, inR);
  } else {
    // Cute floppy puppy ears
    const earGeo = new THREE.CapsuleGeometry(0.068, 0.15, 6, 8);
    const leftEar = new THREE.Mesh(earGeo, accentMat);
    leftEar.position.set(-0.23, 0.51, 0.24);
    leftEar.rotation.z = 0.38;
    const rightEar = leftEar.clone();
    rightEar.position.x = 0.23;
    rightEar.rotation.z = -0.38;
    body.add(leftEar, rightEar);

    // Friendly round snout
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), accentMat);
    snout.position.set(0, 0.49, 0.45);
    snout.scale.set(1.05, 0.78, 0.9);
    body.add(snout);
  }

  // Glossy round eyes
  const eyeGeo = new THREE.SphereGeometry(0.032, 8, 6);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.085, isCat ? 0.51 : 0.57, isCat ? 0.43 : 0.47);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.085;
  body.add(eyeL, eyeR);

  // Little nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(isCat ? 0.025 : 0.038, 8, 6), noseMat);
  nose.position.set(0, isCat ? 0.45 : 0.52, isCat ? 0.455 : 0.53);
  body.add(nose);

  // Animated tail pivot
  const tail = new THREE.Group();
  tail.position.set(0, isCat ? 0.33 : 0.37, isCat ? -0.26 : -0.31);
  const tailMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.042, isCat ? 0.28 : 0.18, 6, 8),
    furMat,
  );
  tailMesh.position.set(0, isCat ? 0.16 : 0.1, isCat ? -0.06 : -0.08);
  tailMesh.rotation.x = isCat ? -0.35 : -0.65;
  tail.add(tailMesh);
  body.add(tail);

  // Adoption collar + shiny golden bell (visible only when adopted!)
  const collar = new THREE.Group();
  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.028, 7, 16),
    new THREE.MeshStandardMaterial({
      color: isCat ? '#d94f68' : '#2f8f88',
      roughness: 0.4,
    }),
  );
  collarRing.rotation.x = Math.PI / 2 - 0.35;
  collarRing.position.set(0, isCat ? 0.39 : 0.42, isCat ? 0.2 : 0.23);
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.85, roughness: 0.22 }),
  );
  bell.position.set(0, isCat ? 0.31 : 0.34, isCat ? 0.33 : 0.37);
  collar.add(collarRing, bell);
  collar.visible = opts.adopted;
  body.add(collar);

  return { root, body, tail, collar };
}
