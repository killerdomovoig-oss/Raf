import * as THREE from 'three';

const SWEEP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SWEEP_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uScanBoost;
  uniform float uHover;
  uniform float uPulseProgress;
  uniform vec2 uPulseOrigin;
  uniform vec3 uColorHot;
  uniform vec3 uColorTrail;
  uniform vec3 uColorSilver;
  varying vec2 vUv;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float radius = length(centered);
    if (radius > 0.985 || radius < 0.11) discard;

    float angle = atan(centered.y, centered.x);
    float sweepAngle = mod(uTime, 6.2831853);
    float diff = mod(sweepAngle - angle + 6.2831853, 6.2831853);

    // Sweeping phosphor persistence sector
    float arcWidth = mix(0.92, 1.25, clamp(uScanBoost - 0.95, 0.0, 1.0));
    float trail = 0.0;
    if (diff < arcWidth) {
      trail = pow(1.0 - (diff / arcWidth), 2.8);
    }

    // Crisp leading optical laser edge
    float lead = smoothstep(0.022, 0.0, diff);

    // Harmonic concentric interference wave inside swept arc
    float wave = 0.72 + 0.28 * sin(radius * 46.0 - uTime * 2.4);

    // Fine radial reticle echo revealed inside sweep trail
    float polarGrid = smoothstep(0.96, 1.0, abs(sin(angle * 18.0))) * 0.16;

    float radialFade = smoothstep(0.11, 0.23, radius) * smoothstep(0.985, 0.88, radius);

    // Interactive acoustic ping ring triggered on click/scan pulse
    float pulseAlpha = 0.0;
    if (uPulseProgress > 0.0 && uPulseProgress < 1.0) {
      float dPulse = length(centered - uPulseOrigin);
      float ringRadius = uPulseProgress * 1.45;
      float ringBand = smoothstep(0.055, 0.0, abs(dPulse - ringRadius));
      float innerEcho = smoothstep(0.03, 0.0, abs(dPulse - max(0.0, ringRadius - 0.16))) * 0.45;
      pulseAlpha = (ringBand + innerEcho) * (1.0 - uPulseProgress) * 0.85;
    }

    float baseGlow = (trail * 0.24 * wave + trail * polarGrid + lead * 0.96) * radialFade * uScanBoost;
    float hoverRim = smoothstep(0.93, 0.975, radius) * smoothstep(0.985, 0.975, radius) * uHover * 0.35;

    float totalAlpha = baseGlow + pulseAlpha * radialFade + hoverRim;

    vec3 beamCol = mix(uColorTrail, uColorHot, clamp(lead * 1.3 + trail * 0.38, 0.0, 1.0));
    vec3 finalCol = mix(beamCol, uColorSilver, clamp(lead * 0.45 + hoverRim, 0.0, 0.65));

    gl_FragColor = vec4(finalCol, clamp(totalAlpha, 0.0, 0.92));
  }
`;

const CONE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CONE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uScanBoost;
  uniform vec3 uColorHot;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    float angle = vUv.x * 6.2831853;
    float sweepAngle = mod(uTime, 6.2831853);
    float diff = mod(sweepAngle - angle + 6.2831853, 6.2831853);

    float sector = 0.0;
    if (diff < 0.62) {
      sector = pow(1.0 - (diff / 0.62), 2.6);
    }
    float edge = smoothstep(0.022, 0.0, diff);

    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), viewDir)), 1.6);

    float heightFade = smoothstep(1.0, 0.14, vUv.y) * smoothstep(0.0, 0.22, vUv.y);
    float alpha = (sector * 0.15 + edge * 0.44) * heightFade * (0.65 + 0.55 * fresnel) * uScanBoost;

    gl_FragColor = vec4(uColorHot, clamp(alpha, 0.0, 0.56));
  }
`;

const QUANTUM_CORE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const QUANTUM_CORE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uScanBoost;
  uniform vec3 uColorCore;
  uniform vec3 uColorAccent;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 n = normalize(vNormalView);
    vec3 v = normalize(vViewPos);
    float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.8);

    // Harmonic meridian & latitude lattice bands
    float lat = sin(vLocalPos.y * 26.0 - uTime * 2.2);
    float lon = sin(atan(vLocalPos.z, vLocalPos.x) * 10.0 + uTime * 1.4);
    float band = smoothstep(0.84, 0.99, abs(lat * lon));

    vec3 col = mix(uColorCore, uColorAccent, clamp(fresnel * 0.92 + band * 0.55 * uScanBoost, 0.0, 1.0));
    float alpha = clamp(0.45 + fresnel * 0.55 + band * 0.25, 0.0, 0.96);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createSweepDiskMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScanBoost: { value: 1.0 },
      uHover: { value: 0.0 },
      uPulseProgress: { value: 0.0 },
      uPulseOrigin: { value: new THREE.Vector2(0, 0) },
      uColorHot: { value: new THREE.Color('#ff5ea0') },
      uColorTrail: { value: new THREE.Color('#e11d74') },
      uColorSilver: { value: new THREE.Color('#f2f2f7') },
    },
    vertexShader: SWEEP_VERTEX_SHADER,
    fragmentShader: SWEEP_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function createSweepConeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScanBoost: { value: 1.0 },
      uColorHot: { value: new THREE.Color('#e11d74') },
    },
    vertexShader: CONE_VERTEX_SHADER,
    fragmentShader: CONE_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function createQuantumCoreMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScanBoost: { value: 1.0 },
      uColorCore: { value: new THREE.Color('#0c0c12') },
      uColorAccent: { value: new THREE.Color('#e11d74') },
    },
    vertexShader: QUANTUM_CORE_VERTEX_SHADER,
    fragmentShader: QUANTUM_CORE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
  });
}
