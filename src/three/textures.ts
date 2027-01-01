import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export interface WorldTextures {
  grass: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  soil: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createWorldTextures(maxAnisotropy: number): WorldTextures {
  // Grass texture (rich tropical sunlit green)
  const [grassC, grassCtx] = makeCanvas(256, 256);
  grassCtx.fillStyle = '#79a764';
  grassCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const shade = Math.random();
    grassCtx.fillStyle =
      shade < 0.35
        ? 'rgba(87, 133, 70, 0.24)'
        : shade < 0.7
          ? 'rgba(126, 177, 97, 0.25)'
          : 'rgba(157, 193, 117, 0.20)';
    grassCtx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 5);
  }
  const grass = new THREE.CanvasTexture(grassC);
  grass.colorSpace = THREE.SRGBColorSpace;
  grass.wrapS = THREE.RepeatWrapping;
  grass.wrapT = THREE.RepeatWrapping;
  grass.repeat.set(14, 14);
  grass.anisotropy = maxAnisotropy;

  // Asphalt texture
  const [asphC, asphCtx] = makeCanvas(256, 256);
  asphCtx.fillStyle = '#69747b';
  asphCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const v = 83 + Math.floor(Math.random() * 22);
    asphCtx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    asphCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphalt = new THREE.CanvasTexture(asphC);
  asphalt.colorSpace = THREE.SRGBColorSpace;
  asphalt.wrapS = THREE.RepeatWrapping;
  asphalt.wrapT = THREE.RepeatWrapping;
  asphalt.repeat.set(4, 4);
  asphalt.anisotropy = maxAnisotropy;

  // Sidewalk paver texture
  const [swC, swCtx] = makeCanvas(256, 256);
  swCtx.fillStyle = '#e1d5c3';
  swCtx.fillRect(0, 0, 256, 256);
  swCtx.strokeStyle = 'rgba(131, 114, 98, 0.19)';
  swCtx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    swCtx.beginPath();
    swCtx.moveTo(0, y);
    swCtx.lineTo(256, y);
    swCtx.stroke();
    const offset = (y / 64) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      swCtx.beginPath();
      swCtx.moveTo(x, y);
      swCtx.lineTo(x, y + 64);
      swCtx.stroke();
    }
  }
  const sidewalk = new THREE.CanvasTexture(swC);
  sidewalk.colorSpace = THREE.SRGBColorSpace;
  sidewalk.wrapS = THREE.RepeatWrapping;
  sidewalk.wrapT = THREE.RepeatWrapping;
  sidewalk.repeat.set(8, 8);
  sidewalk.anisotropy = maxAnisotropy;

  // Terracotta / shingled roof bump texture (linear)
  const [roofC, roofCtx] = makeCanvas(128, 128);
  roofCtx.fillStyle = '#b0b0b0';
  roofCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    roofCtx.fillStyle = '#555555';
    roofCtx.fillRect(0, y + 13, 128, 3);
    for (let x = 0; x < 128; x += 16) {
      roofCtx.fillStyle = '#e6e6e6';
      roofCtx.fillRect(x + 2, y + 2, 12, 10);
    }
  }
  const roofTile = new THREE.CanvasTexture(roofC);
  roofTile.wrapS = THREE.RepeatWrapping;
  roofTile.wrapT = THREE.RepeatWrapping;
  roofTile.repeat.set(3, 2);
  roofTile.anisotropy = maxAnisotropy;

  // Soil texture
  const [soilC, soilCtx] = makeCanvas(128, 128);
  soilCtx.fillStyle = '#593a24';
  soilCtx.fillRect(0, 0, 128, 128);
  for (let y = 8; y < 128; y += 22) {
    soilCtx.fillStyle = '#402818';
    soilCtx.fillRect(0, y, 128, 8);
  }
  for (let i = 0; i < 650; i++) {
    soilCtx.fillStyle = Math.random() < 0.5 ? '#704d33' : '#3a2416';
    soilCtx.fillRect(Math.random() * 128, Math.random() * 128, 3, 2);
  }
  const soil = new THREE.CanvasTexture(soilC);
  soil.colorSpace = THREE.SRGBColorSpace;
  soil.anisotropy = maxAnisotropy;

  // Radial contact shadow disc
  const [shC, shCtx] = makeCanvas(128, 128);
  const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(30, 38, 28, 0.52)');
  grad.addColorStop(0.55, 'rgba(30, 38, 28, 0.22)');
  grad.addColorStop(1, 'rgba(30, 38, 28, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shC);

  return {
    grass,
    asphalt,
    sidewalk,
    roofTile,
    soil,
    contactShadow,
    dispose: () => {
      grass.dispose();
      asphalt.dispose();
      sidewalk.dispose();
      roofTile.dispose();
      soil.dispose();
      contactShadow.dispose();
    },
  };
}
