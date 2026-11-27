import * as THREE from 'three';

export function createFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#141920';
  ctx.fillRect(0, 0, size, size);

  // Subtle brushed metal tile grid
  ctx.strokeStyle = '#1F2733';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);

  ctx.strokeStyle = '#1A212C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // Micro corner rivets
  ctx.fillStyle = '#2A3444';
  for (const rx of [16, size - 16]) {
    for (const ry of [16, size - 16]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.anisotropy = maxAnisotropy;

  // Grayscale bump map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  bCtx.strokeStyle = '#303030';
  bCtx.lineWidth = 6;
  bCtx.strokeRect(2, 2, size - 4, size - 4);
  bCtx.strokeStyle = '#555555';
  bCtx.lineWidth = 2;
  bCtx.beginPath();
  bCtx.moveTo(size / 2, 0);
  bCtx.lineTo(size / 2, size);
  bCtx.moveTo(0, size / 2);
  bCtx.lineTo(size, size / 2);
  bCtx.stroke();

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(16, 16);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createWallPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181F28';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#252F3D';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, size - 12, size - 12);

  // Clean horizontal acoustic ribs
  ctx.fillStyle = '#1E2733';
  for (let y = 32; y < size - 32; y += 28) {
    ctx.fillRect(22, y, size - 44, 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSignTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F141B';
  ctx.fillRect(0, 0, 768, 160);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 756, 148);

  ctx.fillStyle = accentHex;
  ctx.fillRect(22, 24, 10, 112);

  ctx.fillStyle = '#F0F4F8';
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText(title, 50, 70, 690);

  ctx.fillStyle = '#9FB0C3';
  ctx.font = '600 21px monospace';
  ctx.fillText(subtitle, 50, 118, 690);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createScreenTexture(
  zoneNumber: number,
  methodName: string,
  completed: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0A0E14';
  ctx.fillRect(0, 0, 384, 256);

  const accent = completed ? '#76B900' : '#38BDF8';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 368, 240);

  ctx.fillStyle = accent;
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`ZONE 0${zoneNumber} TERMINAL`, 26, 48);

  ctx.fillStyle = '#F0F4F8';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`${methodName}()`, 26, 104);

  ctx.fillStyle = completed ? '#A3E635' : '#FCD34D';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(completed ? 'STATUS: ONLINE' : 'STATUS: NEEDS DEBUG', 26, 158);

  ctx.fillStyle = '#9FB0C3';
  ctx.font = '18px sans-serif';
  ctx.fillText('Press [F] or Click to Open', 26, 212);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
