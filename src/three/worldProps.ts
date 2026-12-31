import * as THREE from 'three';
import {addHingedDoor, doorwayShell} from './door';
import {createCutePerson} from './models';
import type { InteriorKind } from '../game/types';
import type { WorldTextures } from './textures';

function makeSignTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.fillStyle = fg;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignBoard(text: string, bg: string, fg: string, w = 3.2, h = 0.8): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    map: makeSignTexture(text, bg, fg),
    roughness: 0.55,
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), mat);
  m.castShadow = true;
  return m;
}

export function createSchoolBuilding(textures: WorldTextures): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f7f3e6', roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#3b6f94', roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#b5543f', roughness: 0.62, bumpMap: textures.roofTile, bumpScale: 0.04 });
  const winMat = new THREE.MeshStandardMaterial({ color: '#8ac2db', roughness: 0.18, metalness: 0.35 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.3, 6.2), new THREE.MeshStandardMaterial({ color: '#cbc3b4', roughness: 0.9 }));
  base.position.y = 0.15;
  base.receiveShadow = true;
  g.add(base);

  doorwayShell(g,10.6,4.6,5.4,.3,wallMat,2.2,2.3);
  const stripe=new THREE.Mesh(new THREE.BoxGeometry(10.7,.35,.12),trimMat);stripe.position.set(0,2.85,2.72);g.add(stripe);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.1, 2.3, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.06, 1, 0.58);
  roof.position.y = 6.0;
  roof.castShadow = true;
  g.add(roof);

  addHingedDoor(g,2.1,2.2,.3,2.75,trimMat,trimMat);

  // Windows
  for (const wx of [-3.6, -2.0, 2.0, 3.6]) {
    for (const wy of [1.5, 3.65]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.0, 0.14), winMat);
      w.position.set(wx, wy, 2.72);
      g.add(w);
    }
  }

  // Flagpole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 6.5, 8), new THREE.MeshStandardMaterial({ color: '#e2e6ea', metalness: 0.8 }));
  pole.position.set(-6.4, 3.25, 3.4);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.05), new THREE.MeshStandardMaterial({ color: '#d94545', roughness: 0.7 }));
  flag.position.set(-5.75, 6.0, 3.4);
  g.add(pole, flag);

  const sign = makeSignBoard('SEKOLAH HARMONI', '#2c5b82', '#fff8e7', 4.6, 0.92);
  sign.position.set(0, 4.95, 2.86);
  g.add(sign);

  return g;
}

export function createLibraryBuilding(): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#efe8d5', roughness: 0.86 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#46735d', roughness: 0.62 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8a5d3b', roughness: 0.72 });
  const winMat = new THREE.MeshStandardMaterial({ color: '#a2d2df', roughness: 0.14, metalness: 0.35 });

  doorwayShell(g,8.6,4.2,5.4,0,wallMat,1.7,2.35);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.6, 6.2), roofMat);
  roof.position.y = 4.45;
  roof.castShadow = true;
  g.add(roof);

  const skylight = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.85, 2.4), winMat);
  skylight.position.y = 5.1;
  g.add(skylight);

  // Tall reading windows
  for (const wx of [-2.8, 2.8]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.5, 0.16), winMat);
    w.position.set(wx, 1.9, 2.74);
    g.add(w);
  }

  addHingedDoor(g,1.6,2.3,0,2.74,woodMat,woodMat);

  const sign = makeSignBoard('PERPUSTAKAAN', '#38634d', '#fff8e7', 4.0, 0.82);
  sign.position.set(0, 3.65, 2.82);
  g.add(sign);

  return g;
}

export function createHospitalBuilding(): THREE.Group {
 const g=new THREE.Group(),wall=new THREE.MeshStandardMaterial({color:'#edf7f5',roughness:.82}),teal=new THREE.MeshStandardMaterial({color:'#368e99'}),glass=new THREE.MeshStandardMaterial({color:'#86c6d7',roughness:.3});
 doorwayShell(g,8.8,4.4,5.6,0,wall,2.1,2.4);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(9.2,.4,6),teal);roof.position.y=4.6;g.add(roof);
 for(const x of [-2.9,2.9]){const w=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.7,.14),glass);w.position.set(x,2,2.83);g.add(w);}
 addHingedDoor(g,2,2.3,0,2.86,teal,teal);
 const sign=makeSignBoard('HOSPITAL HARMONI','#267f8a','#fff9ee',5,.85);sign.position.set(0,3.6,2.94);g.add(sign);
 for(const [w,h] of [[.24,.9],[.9,.24]]){const cross=new THREE.Mesh(new THREE.BoxGeometry(w,h,.12),new THREE.MeshStandardMaterial({color:'#c64c52'}));cross.position.set(0,4.95,2.35);g.add(cross);}
 return g;
}

export function createShoplotRow(): THREE.Group {
  const g = new THREE.Group();
  const colors = ['#f4d9c6', '#dce8dc', '#f2e8c9'];
  const awnings = ['#c95747', '#3a7ca5', '#4b8f64'];

  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 4.2;
    const unit = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 5.2, 5.0),
      new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.85 }),
    );
    unit.position.set(x, 2.6, 0);
    unit.castShadow = true;
    unit.receiveShadow = true;
    g.add(unit);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.18, 1.5),
      new THREE.MeshStandardMaterial({ color: awnings[i], roughness: 0.65 }),
    );
    awning.position.set(x, 2.25, 3.15);
    awning.rotation.x = 0.22;
    awning.castShadow = true;
    g.add(awning);

    const shopWin = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.55, 0.12),
      new THREE.MeshStandardMaterial({ color: '#9ecbe0', roughness: 0.16, metalness: 0.25 }),
    );
    shopWin.position.set(x, 1.15, 2.52);
    g.add(shopWin);

    const upWin = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.1, 0.12),
      new THREE.MeshStandardMaterial({ color: '#83adc2', roughness: 0.2 }),
    );
    upWin.position.set(x, 3.8, 2.52);
    g.add(upWin);
  }

  const sign = makeSignBoard('KEDAI RUNCIT', '#2d4761', '#fff4d4', 3.6, 0.72);
  sign.position.set(0, 2.85, 2.6);
  g.add(sign);

  return g;
}

export function createMasjidBuilding(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f9f7f2', roughness: 0.82 });
  const domeMat = new THREE.MeshStandardMaterial({ color: '#2b8a76', roughness: 0.35, metalness: 0.28 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e6b84c', roughness: 0.24, metalness: 0.85 });

  const hall = new THREE.Mesh(new THREE.BoxGeometry(8.0, 3.8, 7.2), whiteMat);
  hall.position.y = 1.9;
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.25, 8.4), new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.88 }));
  deck.position.y = 0.125;
  deck.receiveShadow = true;
  g.add(deck);

  // Main emerald dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), domeMat);
  dome.position.y = 3.65;
  dome.castShadow = true;
  g.add(dome);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.1, 8), goldMat);
  spire.position.y = 6.35;
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16, Math.PI * 1.4), goldMat);
  crescent.position.y = 7.0;
  crescent.rotation.z = 0.6;
  g.add(spire, crescent);

  // Minaret tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 7.2, 12), whiteMat);
  tower.position.set(-4.1, 3.6, 2.2);
  tower.castShadow = true;
  const miniDome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), domeMat);
  miniDome.position.set(-4.1, 7.15, 2.2);
  g.add(tower, miniDome);

  // Arch entrance
  const arch = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 0.22), domeMat);
  arch.position.set(0, 1.2, 3.62);
  g.add(arch);

  const sign = makeSignBoard('MASJID AL-HARMONI', '#216b5b', '#fff8e0', 4.4, 0.78);
  sign.position.set(0, 3.25, 3.7);
  g.add(sign);

  return g;
}

export function createGeraiMakan(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#4f555c', metalness: 0.6 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#c94a3d', roughness: 0.65 });
  const tableMat = new THREE.MeshStandardMaterial({ color: '#e6be58', roughness: 0.6 });
  const counterMat = new THREE.MeshStandardMaterial({ color: '#efe5d4', roughness: 0.7 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 4.8), new THREE.MeshStandardMaterial({ color: '#c7bdb0', roughness: 0.9 }));
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  g.add(floor);

  for (const [px, pz] of [[-2.9, -2.1], [2.9, -2.1], [-2.9, 2.1], [2.9, 2.1]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), poleMat);
    p.position.set(px, 1.38, pz);
    g.add(p);
  }

  const canopy = new THREE.Mesh(new THREE.ConeGeometry(4.6, 1.25, 4), roofMat);
  canopy.rotation.y = Math.PI / 4;
  canopy.scale.set(1.12, 1, 0.85);
  canopy.position.y = 3.25;
  canopy.castShadow = true;
  g.add(canopy);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 1.0), counterMat);
  counter.position.set(0, 0.65, -1.4);
  counter.castShadow = true;
  g.add(counter);

  for (const tx of [-1.4, 1.4]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 1.1), tableMat);
    t.position.set(tx, 0.52, 0.95);
    t.castShadow = true;
    g.add(t);
  }

  const sign = makeSignBoard('GERAI MAMAK', '#b83f33', '#fff7e0', 3.4, 0.7);
  sign.position.set(0, 2.45, 2.35);
  g.add(sign);

  return g;
}

export function createNasiLemakStall(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9c6c41', roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#458f41', roughness: 0.68 });
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: '#d97634', roughness: 0.62 });

  const table = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 1.2), woodMat);
  table.position.y = 0.48;
  table.castShadow = true;
  g.add(table);

  // Banana leaf baskets
  for (const bx of [-0.65, 0.0, 0.65]) {
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.16, 10), leafMat);
    basket.position.set(bx, 1.04, 0);
    g.add(basket);
  }

  // Big bright roadside umbrella
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 8), new THREE.MeshStandardMaterial({ color: '#e6e8ec', metalness: 0.6 }));
  pole.position.y = 1.45;
  const umb = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.68, 8), umbrellaMat);
  umb.position.y = 2.85;
  umb.castShadow = true;
  g.add(pole, umb);

  const sign = makeSignBoard('NASI LEMAK RM2', '#d97634', '#fff9eb', 2.4, 0.56);
  sign.position.set(0, 0.58, 0.64);
  g.add(sign);

  return g;
}

export function createBusStand(): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#3b4f61', metalness: 0.55, roughness: 0.35 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#e0a938', roughness: 0.48 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 2.2), new THREE.MeshStandardMaterial({ color: '#cfc5b2', roughness: 0.9 }));
  pad.position.y = 0.07;
  pad.receiveShadow = true;
  g.add(pad);

  for (const px of [-1.75, 1.75]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 8), frameMat);
    p.position.set(px, 1.28, -0.75);
    g.add(p);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 2.3), roofMat);
  roof.position.set(0, 2.52, -0.1);
  roof.rotation.x = 0.12;
  roof.castShadow = true;
  g.add(roof);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.44, 0.52), new THREE.MeshStandardMaterial({ color: '#7d5434', roughness: 0.72 }));
  bench.position.set(0, 0.32, -0.35);
  bench.castShadow = true;
  g.add(bench);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 8), frameMat);
  post.position.set(2.35, 1.4, 0.2);
  const sign = makeSignBoard('BAS', '#e0a938', '#2b241d', 0.95, 0.6);
  sign.position.set(2.35, 2.65, 0.2);
  g.add(post, sign);

  return g;
}

export function createTownBus(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#f2b838', roughness: 0.36, metalness: 0.22 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#2b5e85', roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#2f495c', roughness: 0.12, metalness: 0.5 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1f2326', roughness: 0.88 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.05, 6.2), bodyMat);
  body.position.y = 1.42;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.39, 0.38, 6.22), stripeMat);
  stripe.position.y = 1.05;
  g.add(stripe);

  const windows = new THREE.Mesh(new THREE.BoxGeometry(2.41, 0.72, 5.2), glassMat);
  windows.position.set(0, 1.82, 0.15);
  g.add(windows);

  const windFront = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.88, 0.12), glassMat);
  windFront.position.set(0, 1.78, 3.09);
  g.add(windFront);

  const wGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12);
  for (const [wx, wz] of [[-1.12, 1.9], [1.12, 1.9], [-1.12, -1.9], [1.12, -1.9]]) {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.42, wz);
    g.add(w);
  }

  return g;
}

export function createPoliceStation(): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#eef3f8', roughness: 0.82 });
  const blueMat = new THREE.MeshStandardMaterial({ color: '#244675', roughness: 0.55 });
  const barMat = new THREE.MeshStandardMaterial({ color: '#333840', metalness: 0.78, roughness: 0.3 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.0, 5.6), wallMat);
  body.position.y = 2.0;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const topBand = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.75, 5.9), blueMat);
  topBand.position.y = 4.25;
  g.add(topBand);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.2), blueMat);
  door.position.set(0, 1.1, 2.84);
  g.add(door);

  // Visible barred lokap window on side
  const cellBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 0.14), new THREE.MeshStandardMaterial({ color: '#1b2026', roughness: 0.9 }));
  cellBack.position.set(-2.3, 1.9, 2.8);
  g.add(cellBack);
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6), barMat);
    bar.position.set(-2.3 + i * 0.32, 1.9, 2.88);
    g.add(bar);
  }

  const sign = makeSignBoard('BALAI POLIS', '#1e3c66', '#ffffff', 3.8, 0.78);
  sign.position.set(0, 3.35, 2.9);
  g.add(sign);

  return g;
}

export function createCourthouse(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#f2eadb', roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#8f6c47', roughness: 0.62 });

  const steps = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.45, 6.8), new THREE.MeshStandardMaterial({ color: '#cfc7b8', roughness: 0.9 }));
  steps.position.y = 0.225;
  steps.receiveShadow = true;
  g.add(steps);

  const body = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.4, 5.4), stoneMat);
  body.position.y = 2.65;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Classical white columns
  for (const cx of [-2.8, -1.0, 1.0, 2.8]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.1, 10), stoneMat);
    col.position.set(cx, 2.5, 3.05);
    col.castShadow = true;
    g.add(col);
  }

  // Pediment roof
  const ped = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.0, 4), trimMat);
  ped.rotation.y = Math.PI / 4;
  ped.scale.set(1.18, 1, 0.78);
  ped.position.y = 5.75;
  ped.castShadow = true;
  g.add(ped);

  const sign = makeSignBoard('MAHKAMAH', '#5e4327', '#fff5dc', 3.6, 0.78);
  sign.position.set(0, 4.85, 3.15);
  g.add(sign);

  return g;
}

export function createPlayground(): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#e0634e', roughness: 0.42, metalness: 0.25 });
  const blueMat = new THREE.MeshStandardMaterial({ color: '#4c94c9', roughness: 0.4 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9c6e44', roughness: 0.76 });

  // Cute slide
  const slideStairs = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.9), metalMat);
  slideStairs.position.set(-2.6, 0.9, -1.2);
  slideStairs.castShadow = true;
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 2.6), blueMat);
  chute.position.set(-2.6, 0.95, 0.35);
  chute.rotation.x = 0.62;
  chute.castShadow = true;
  g.add(slideStairs, chute);

  // Cute swing frame
  for (const sx of [1.6, 4.0]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), metalMat);
    leg.position.set(sx, 1.25, -0.5);
    g.add(leg);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 8), metalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(2.8, 2.5, -0.5);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.36), woodMat);
  seat.position.set(2.8, 0.75, -0.5);
  g.add(bar, seat);

  return g;
}

export function createFarmPaddock(): THREE.Group {
  const g = new THREE.Group();
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#8f633a', roughness: 0.88 });
  const dirtMat = new THREE.MeshStandardMaterial({ color: '#78b058', roughness: 0.96 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.06, 8.2), dirtMat);
  floor.position.y = 0.03;
  floor.receiveShadow = true;
  g.add(floor);

  // Wooden perimeter rails
  const rails: Array<[number, number, number, number]> = [
    [0, -4.0, 9.6, 0.18],
    [0, 4.0, 9.6, 0.18],
    [-4.7, 0, 0.18, 8.2],
    [4.7, 0, 0.18, 8.2],
  ];
  for (const [rx, rz, rw, rd] of rails) {
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.16, rd), fenceMat);
    r1.position.set(rx, 0.52, rz);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.16, rd), fenceMat);
    r2.position.set(rx, 0.95, rz);
    g.add(r1, r2);
  }
  return g;
}

export function createFarmAnimalModel(
  species: 'cow' | 'goat',
  color: string,
  accentColor: string,
  shadowTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();
  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(species === 'cow' ? 0.75 : 0.48, 16),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.025;
  g.add(sh);

  const mainMat = new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const accMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.85 });
  const isCow = species === 'cow';

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(isCow ? 0.85 : 0.52, isCow ? 0.68 : 0.44, isCow ? 1.45 : 0.92),
    mainMat,
  );
  body.position.y = isCow ? 0.78 : 0.54;
  body.castShadow = true;
  g.add(body);

  // Cute spots on cow
  if (isCow) {
    const spot = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.34, 0.52), accMat);
    spot.position.set(0, 0.86, 0.1);
    g.add(spot);
  }

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(isCow ? 0.52 : 0.34, isCow ? 0.48 : 0.34, isCow ? 0.58 : 0.42),
    mainMat,
  );
  head.position.set(0, isCow ? 1.05 : 0.76, isCow ? 0.86 : 0.56);
  head.castShadow = true;
  g.add(head);

  const snout = new THREE.Mesh(
    new THREE.BoxGeometry(isCow ? 0.44 : 0.24, isCow ? 0.22 : 0.18, 0.2),
    new THREE.MeshStandardMaterial({ color: isCow ? '#ebb0b8' : accentColor, roughness: 0.7 }),
  );
  snout.position.set(0, isCow ? 0.96 : 0.69, isCow ? 1.15 : 0.76);
  g.add(snout);

  // Cute little horns
  const hornMat = new THREE.MeshStandardMaterial({ color: '#c4b49a', roughness: 0.65 });
  for (const dir of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.06, isCow ? 0.22 : 0.24, 6), hornMat);
    h.position.set(dir * (isCow ? 0.22 : 0.14), isCow ? 1.36 : 0.98, isCow ? 0.78 : 0.46);
    h.rotation.z = dir * -0.25;
    g.add(h);
  }

  // 4 legs
  const legGeo = new THREE.BoxGeometry(isCow ? 0.18 : 0.12, isCow ? 0.55 : 0.38, isCow ? 0.18 : 0.12);
  const lx = isCow ? 0.28 : 0.16;
  const lz = isCow ? 0.48 : 0.28;
  for (const [x, z] of [[-lx, lz], [lx, lz], [-lx, -lz], [lx, -lz]]) {
    const leg = new THREE.Mesh(legGeo, accMat);
    leg.position.set(x, isCow ? 0.275 : 0.19, z);
    leg.castShadow = true;
    g.add(leg);
  }

  return g;
}

export function createInteriorRoom(kind: InteriorKind, houseTier = 1, textures?: WorldTextures): THREE.Group {
  const g = new THREE.Group();
  const floorCol =
    kind === 'hospital' ? '#b6d9d7' : kind === 'jail' ? '#6e7378' : kind === 'school' ? '#c8b89a' : kind === 'library' ? '#9e7550' : kind === 'court' ? '#7a5a3a' : houseTier === 0 ? '#785a3e' : '#d6b992';
  const wallCol =
    kind === 'hospital' ? '#f2faf9' : kind === 'jail' ? '#9ea4ab' : kind === 'school' ? '#e8f0f2' : kind === 'library' ? '#f2ebd9' : kind === 'court' ? '#f0e7d6' : houseTier === 0 ? '#9c8669' : '#f7f1e6';

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(12, 0.25, 10),
    new THREE.MeshStandardMaterial({ color: floorCol, roughness: 0.85 }),
  );
  floor.position.y = -0.125;
  floor.receiveShadow = true;
  g.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.9 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(12, 4.4, 0.35), wallMat);
  backWall.position.set(0, 2.2, -5.0);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.4, 10), wallMat);
  leftWall.position.set(-6.0, 2.2, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.4, 10), wallMat);
  rightWall.position.set(6.0, 2.2, 0);
  g.add(backWall, leftWall, rightWall);

  // The room front is cut away for a playable dollhouse view with a real exit doorway.
  const exitFrame=new THREE.Group(); exitFrame.position.set(0,0,4.68);g.add(exitFrame);
  addHingedDoor(exitFrame,1.25,2.15,0,0,new THREE.MeshStandardMaterial({color:'#946b4d'}),wallMat);
  exitFrame.userData.doorPivot.rotation.y=-Math.PI/2;g.userData.exitPivot=exitFrame.userData.doorPivot;
  const exitSign=makeSignBoard('KELUAR','#3d6251','#fff8ea',1.6,.36);exitSign.position.set(0,2.45,4.65);g.add(exitSign);
  const box=(w:number,h:number,d:number,x:number,y:number,z:number,color:string,action?:string)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.78}));m.position.set(x,y,z);m.castShadow=true;
    if(action)m.userData.interiorAction=action;g.add(m);return m;
  };
  const person=(x:number,z:number,age:number,color:string,heading:number,seated=false)=>{
    if(!textures)return;
    const p=createCutePerson({gender:age<18?'guy':'girl',age,skinTone:'#d6a477',outfitColor:color,hairColor:'#4d3328',shadowTex:textures.contactShadow});
    p.root.position.set(x,seated?.26:0,z);p.root.rotation.y=heading;
    if(seated){p.body.scale.y*=.8;p.leftFoot.position.z=.44;p.rightFoot.position.z=.44;}
    g.add(p.root);
  };
  const chair=(x:number,z:number,color='#56858c',facing=0)=>{
    const base=new THREE.Group();base.position.set(x,0,z);base.rotation.y=facing;
    for(const [w,h,d,yy,zz] of [[.62,.22,.64,.37,0],[.62,.56,.13,.7,-.28],[.09,.38,.09,.19,-.23],[.09,.38,.09,.19,.23]]){
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.85}));m.position.set(0,yy,zz);base.add(m);
    }g.add(base);
  };
  // Furniture per interior kind
  if (kind === 'jail') {
    const barMat = new THREE.MeshStandardMaterial({ color: '#2b3036', metalness: 0.85, roughness: 0.25 });
    for (let x = -4.8; x <= 4.8; x += 0.72) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.0, 8), barMat);
      bar.position.set(x, 2.0, 3.2);
      g.add(bar);
    }
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 1.3), new THREE.MeshStandardMaterial({ color: '#4c5966', roughness: 0.8 }));
    bed.position.set(-3.4, 0.225, -3.4);
    g.add(bed);
  } else if (kind === 'school') {
    const board=box(5.8,2.1,.14,0,2.4,-4.75,'#2a5941','study_school');
    const chalk=makeSignBoard('JOM BELAJAR','#2a5941','#fff8e7',3.6,.55);chalk.position.set(0,2.6,-4.6);g.add(chalk);
    box(2.1,.84,.8,3.4,.42,-3.5,'#986f46');person(-2.8,-3.3,35,'#a85f78',0);
    for(const dx of [-3.2,0,3.2])for(const dz of [-1.5,.75]){
      box(1.6,.68,.86,dx,.34,dz,'#ad8358','study_school');
      box(.46,.07,.34,dx,.73,dz,'#eec878','study_school');
      chair(dx,dz+.85,'#7f9ba5',Math.PI);
      person(dx,dz+.85,9,dx===0?'#436d9a':'#71869e',Math.PI,true);
    }
  } else if (kind === 'library') {
    const colors=['#c86767','#e8bf72','#557b9c','#80a885','#a789b5'];
    for(const sx of [-4.2,-1.4,1.4,4.2]){
      box(2,3.2,.18,sx,1.6,-4.55,'#6b472b');
      for(const sy of [.2,1.12,2.04,2.96])box(2,.12,.78,sx,sy,-4.15,'#845a38');
      for(let row=0;row<3;row++)for(let j=0;j<7;j++){
        const h=.48+(j%3)*.13;const b=box(.21,h,.48,sx-.78+j*.25,.26+row*.92+h/2,-4.11,colors[(row+j)%5],'study_library');b.rotation.z=j%4===0?.12:0;
      }
    }
    box(3.1,.72,1.5,0,.36,.25,'#8f623c');
    box(.7,.08,.46,0,.77,.25,'#eac26c','study_library');
    chair(-2.1,.25,'#7e9a78',Math.PI/2);chair(2.1,.25,'#7e9a78',-Math.PI/2);
    person(2.1,.25,17,'#c37482',-Math.PI/2,true);person(4.7,-2.4,32,'#508777',0);
  } else if (kind === 'hospital') {
    box(3.6,.95,1,0,.48,-3.2,'#438f99','clinic');
    box(.5,.1,.4,.9,.99,-3.15,'#e1eeee','clinic');
    const reception=makeSignBoard('PENDAFTARAN','#39818a','#ffffff',3.4,.66);reception.position.set(0,2.9,-4.7);g.add(reception);
    person(0,-4.05,30,'#e0f1ed',0);
    for(const x of [-4.4,-3.5,3.5,4.4])for(const z of [-.5,1.25])chair(x,z,'#5799a2',x<0?Math.PI/2:-Math.PI/2);
    person(-3.5,1.25,45,'#cf9d64',Math.PI/2,true);
    box(1.6,.45,2.3,4.2,.23,-3,'#dbe8e9');box(1.55,.15,2,4.2,.5,-3,'#7ab5b7');
    const poster=makeSignBoard('KESIHATAN ANDA','#edf7f6','#35838a',2.6,.55);poster.position.set(3.6,2.1,-4.7);g.add(poster);
  } else if (kind === 'court') {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.35, 1.6), new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.65 }));
    bench.position.set(0, 0.675, -3.2);
    bench.castShadow = true;
    g.add(bench);
    const sign = makeSignBoard('MAHKAMAH DAERAH', '#4a321e', '#fff2cc', 4.6, 0.88);
    sign.position.set(0, 3.1, -4.75);
    g.add(sign);
  } else {
    // Cozy home / neighbour living room
    const accentCol =
      kind === 'neighbour' ? '#588a7c' : houseTier >= 3 ? '#3b5875' : houseTier === 0 ? '#a8684d' : '#c96f55';
    const woodDark = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.78 });
    const woodWarm = new THREE.MeshStandardMaterial({ color: '#8f623c', roughness: 0.72 });
    const sofaMat = new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.85 });
    const cushionMat = new THREE.MeshStandardMaterial({ color: '#f5e6cb', roughness: 0.9 });

    // Woven area rug (tikar mengkuang / cozy carpet)
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.04, 3.2),
      new THREE.MeshStandardMaterial({
        color: houseTier === 0 ? '#c4a66a' : houseTier >= 3 ? '#d8c9b0' : '#d6a485',
        roughness: 0.95,
      }),
    );
    rug.position.set(-2.2, 0.02, -0.5);
    rug.receiveShadow = true;
    g.add(rug);

    // Sculpted sofa (seat, backrest, armrests, throw pillows)
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.44, 1.15), sofaMat);
    sofaBase.position.set(-2.5, 0.22, -2.6);
    sofaBase.castShadow = true;
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.62, 0.28), sofaMat);
    sofaBack.position.set(-2.5, 0.66, -3.05);
    sofaBack.castShadow = true;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.64, 1.18), sofaMat);
    armL.position.set(-4.0, 0.34, -2.6);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.64, 1.18), sofaMat);
    armR.position.set(-1.0, 0.34, -2.6);
    const throwL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.18), cushionMat);
    throwL.position.set(-3.45, 0.62, -2.76);
    throwL.rotation.z = 0.12;
    const throwR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.18), new THREE.MeshStandardMaterial({ color: '#e8b96a', roughness: 0.9 }));
    throwR.position.set(-1.55, 0.62, -2.76);
    throwR.rotation.z = -0.1;
    g.add(sofaBase, sofaBack, armL, armR, throwL, throwR);

    // Bed with wooden frame, headboard, mattress, blanket & pillows
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.28, 3.2), woodDark);
    bedFrame.position.set(3.2, 0.14, -2.55);
    bedFrame.castShadow = true;
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.72, 1.15, 0.22), woodDark);
    headboard.position.set(3.2, 0.62, -4.08);
    headboard.castShadow = true;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.32, 2.96), cushionMat);
    mattress.position.set(3.2, 0.42, -2.52);
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(2.54, 0.35, 1.8),
      new THREE.MeshStandardMaterial({ color: kind === 'neighbour' ? '#70a395' : houseTier === 0 ? '#7d9268' : '#b85c6b', roughness: 0.88 }),
    );
    blanket.position.set(3.2, 0.43, -1.9);
    const pillowL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.55), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 }));
    pillowL.position.set(2.65, 0.64, -3.55);
    const pillowR = pillowL.clone();
    pillowR.position.x = 3.75;
    g.add(bedFrame, headboard, mattress, blanket, pillowL, pillowR);

    // Wooden coffee/study table with legs + warm ceramic mug
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 1.1), woodWarm);
    tableTop.position.set(-2.5, 0.62, -0.3);
    tableTop.castShadow = true;
    g.add(tableTop);
    for (const lx of [-3.35, -1.65]) {
      for (const lz of [-0.72, 0.12]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.14), woodDark);
        leg.position.set(lx, 0.28, lz);
        g.add(leg);
      }
    }
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.09, 0.2, 10),
      new THREE.MeshStandardMaterial({ color: '#fff4d6', roughness: 0.4 }),
    );
    mug.position.set(-2.1, 0.79, -0.25);
    g.add(mug);

    // Back wall window with sky glass & wooden frame
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.7, 0.16), woodDark);
    winFrame.position.set(-2.4, 2.55, -4.78);
    const winGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 1.38, 0.18),
      new THREE.MeshStandardMaterial({ color: '#a8d8f0', emissive: '#6ca9c9', emissiveIntensity: 0.25, roughness: 0.2 }),
    );
    winGlass.position.set(-2.4, 2.55, -4.77);
    const winBarV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.2), woodDark);
    winBarV.position.set(-2.4, 2.55, -4.76);
    const winBarH = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 0.2), woodDark);
    winBarH.position.set(-2.4, 2.55, -4.76);
    g.add(winFrame, winGlass, winBarV, winBarH);

    // Framed wall art over the bed
    const artFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 0.12), woodDark);
    artFrame.position.set(3.2, 2.6, -4.78);
    const artCanvas = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 1.0, 0.14),
      new THREE.MeshStandardMaterial({ color: '#f2c179', roughness: 0.8 }),
    );
    artCanvas.position.set(3.2, 2.6, -4.77);
    const artHill = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.4, 0.15),
      new THREE.MeshStandardMaterial({ color: '#5c9168', roughness: 0.85 }),
    );
    artHill.position.set(3.2, 2.3, -4.765);
    g.add(artFrame, artCanvas, artHill);

    // Little potted indoor plant in corner
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.45, 10), new THREE.MeshStandardMaterial({ color: '#b86342', roughness: 0.8 }));
    pot.position.set(-4.8, 0.225, -3.9);
    const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), new THREE.MeshStandardMaterial({ color: '#4d8a55', roughness: 0.78 }));
    foliage.position.set(-4.8, 0.72, -3.9);
    g.add(pot, foliage);

    // Baseboard trim
    const baseBack = new THREE.Mesh(new THREE.BoxGeometry(12, 0.22, 0.4), woodDark);
    baseBack.position.set(0, 0.11, -4.95);
    g.add(baseBack);
  }

  return g;
}
