import * as THREE from 'three';

export interface RenderProfile {
  supported: boolean;
  software: boolean;
  mobile: boolean;
  reducedMotion: boolean;
}

export function detectRenderProfile(): RenderProfile {
  if (typeof window === 'undefined') {
    return { supported: false, software: true, mobile: false, reducedMotion: false };
  }

  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const mobile =
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');

  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { antialias: true }) ||
      canvas.getContext('webgl', { antialias: true });
    if (!gl) {
      return { supported: false, software: true, mobile, reducedMotion };
    }

    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');

    const software = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    return { supported: true, software, mobile, reducedMotion };
  } catch {
    return { supported: false, software: true, mobile, reducedMotion };
  }
}

/**
 * Generates radial concentric micro-lathe brushed titanium roughness/bump map.
 * Kept in linear color space (NoColorSpace) as a surface data map.
 */
export function createRadialBrushedMetalMap(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#7e7e82';
  ctx.fillRect(0, 0, size, size);

  for (let r = 6; r < 256; r += 1.25) {
    const shade = 92 + Math.floor(Math.random() * 72);
    ctx.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, 0.38)`;
    ctx.lineWidth = 0.65 + Math.random() * 0.85;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle radial machine tool pass marks
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
    ctx.lineTo(cx + Math.cos(a) * 252, cy + Math.sin(a) * 252);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso || 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates fine technical woven carbon-fiber bump/roughness map.
 */
export function createCarbonWeaveMap(maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#525258';
  ctx.fillRect(0, 0, size, size);

  const cell = 8;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const diag = ((x + y) / cell) % 2 === 0;
      ctx.fillStyle = diag ? '#6c6c74' : '#3a3a42';
      ctx.fillRect(x, y, cell - 1, cell - 1);
      ctx.fillStyle = diag ? '#868692' : '#4a4a52';
      ctx.fillRect(x + 1, y + 1, cell - 3, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = Math.min(8, maxAniso || 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-contrast 2048px calibrated azimuth dial plate texture.
 */
export function createPrecisionDialTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 80, cx, cy, 985);
  grad.addColorStop(0, '#16161c');
  grad.addColorStop(0.45, '#0c0c10');
  grad.addColorStop(0.82, '#07070a');
  grad.addColorStop(1, '#040406');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 985, 0, Math.PI * 2);
  ctx.fill();

  // Hairline Cartesian telemetry grid inside chamber
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1.5;
  const step = 160;
  for (let pos = cx - step * 5; pos <= cx + step * 5; pos += step) {
    ctx.beginPath();
    ctx.moveTo(pos, cy - 920);
    ctx.lineTo(pos, cy + 920);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 920, pos);
    ctx.lineTo(cx + 920, pos);
    ctx.stroke();
  }

  // Concentric range circles
  const radii = [200, 390, 580, 770, 885, 932, 968];
  radii.forEach((r, idx) => {
    ctx.strokeStyle =
      idx === radii.length - 1
        ? 'rgba(255, 255, 255, 0.25)'
        : idx === 3
        ? 'rgba(225, 29, 116, 0.36)'
        : 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = idx === radii.length - 1 ? 2.5 : 1.5;
    ctx.setLineDash(idx === 1 || idx === 4 ? [8, 12] : []);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // 360 degree precision vernier graduations
  for (let i = 0; i < 360; i++) {
    const angle = (i / 360) * Math.PI * 2;
    const isCardinal = i % 90 === 0;
    const isMajor = i % 30 === 0;
    const isMedium = i % 10 === 0;
    const isMinor = i % 5 === 0;
    const inner = isCardinal
      ? 856
      : isMajor
      ? 874
      : isMedium
      ? 890
      : isMinor
      ? 902
      : 912;
    const outer = 924;

    ctx.strokeStyle = isCardinal
      ? 'rgba(225, 29, 116, 0.96)'
      : isMajor
      ? 'rgba(244, 244, 248, 0.72)'
      : isMedium
      ? 'rgba(255, 255, 255, 0.34)'
      : 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = isCardinal ? 4.5 : isMajor ? 2.8 : isMedium ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
  }

  // Engraved azimuth numerals
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const tx = cx + Math.cos(rad) * 822;
    const ty = cy + Math.sin(rad) * 822;
    ctx.fillStyle =
      deg % 90 === 0 ? 'rgba(244, 244, 248, 0.78)' : 'rgba(255, 255, 255, 0.36)';
    ctx.fillText(String(deg).padStart(3, '0'), tx, ty);
  }

  // Principal axis crosshairs
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 855, cy);
  ctx.lineTo(cx + 855, cy);
  ctx.moveTo(cx, cy - 855);
  ctx.lineTo(cx, cy + 855);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAniso || 1);
  texture.needsUpdate = true;
  return texture;
}

export function createParticleGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.32, 'rgba(232, 232, 240, 0.58)');
  grad.addColorStop(1, 'rgba(232, 232, 240, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 250);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.94)');
  grad.addColorStop(0.54, 'rgba(225, 29, 116, 0.08)');
  grad.addColorStop(0.76, 'rgba(8, 8, 12, 0.42)');
  grad.addColorStop(1, 'rgba(5, 5, 7, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
