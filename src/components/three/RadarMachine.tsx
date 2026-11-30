import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Sparkles } from '@react-three/drei';
import gsap from 'gsap';
import {
  createCarbonWeaveMap,
  createContactShadowTexture,
  createParticleGlowTexture,
  createPrecisionDialTexture,
  createRadialBrushedMetalMap,
  type RenderProfile,
} from './radarTextures';
import { createSweepConeMaterial, createSweepDiskMaterial } from './radarShaders';

export interface RadarBlipInput {
  id: string;
  score: number;
  active?: boolean;
}

interface RadarMachineProps {
  scanning: boolean;
  blips: RadarBlipInput[];
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  hoveredRef: React.MutableRefObject<boolean>;
  scrollRef: React.MutableRefObject<number>;
  profile: RenderProfile;
  onAzimuthChange?: (deg: number) => void;
  onPing?: () => void;
}

// Pre-allocated zero-GC math scratch objects
const SCRATCH_OBJ = new THREE.Object3D();
const SCRATCH_COLOR = new THREE.Color();
const SCRATCH_BASE_IDLE = new THREE.Color('#b8b8c6');
const SCRATCH_BASE_ACTIVE = new THREE.Color('#e11d74');
const SCRATCH_HOT = new THREE.Color('#ff5ea0');
const SCRATCH_LOOK = new THREE.Vector3(0, 0, 0);

const BASE_CAMERA_POS = { x: 0, y: 2.9, z: 4.55 };

export function RadarMachine({
  scanning,
  blips,
  pointerRef,
  hoveredRef,
  scrollRef,
  profile,
  onAzimuthChange,
  onPing,
}: RadarMachineProps) {
  const { gl, camera } = useThree();

  const rootRef = useRef<THREE.Group>(null);
  const outerGimbalRef = useRef<THREE.Group>(null);
  const middleGimbalRef = useRef<THREE.Group>(null);
  const innerApertureRef = useRef<THREE.Group>(null);
  const irisGroupRef = useRef<THREE.Group>(null);
  const emitterArmRef = useRef<THREE.Group>(null);
  const mastCapRef = useRef<THREE.Mesh>(null);
  const calipersRef = useRef<THREE.InstancedMesh>(null);
  const fastenersRef = useRef<THREE.InstancedMesh>(null);
  const gearTeethRef = useRef<THREE.InstancedMesh>(null);
  const blipsRef = useRef<THREE.InstancedMesh>(null);
  const stemsRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const sweepAngleRef = useRef(profile.reducedMotion ? 0.56 : 0);
  const lastReportedDegRef = useRef(-1);

  // GSAP-animated motion channels (zero React state churn)
  const motionStateRef = useRef({
    entranceDrop: profile.reducedMotion ? 0 : 0.45,
    entranceScale: profile.reducedMotion ? 1 : 0.9,
    camIntroZ: profile.reducedMotion ? 0 : 1.35,
    camIntroY: profile.reducedMotion ? 0 : 0.65,
    speedMult: scanning ? 2.45 : 1.0,
    irisAngle: scanning ? 0.42 : 0.14,
    pulseProgress: 0,
    recoil: 0,
  });

  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const dialTexture = useMemo(() => createPrecisionDialTexture(maxAniso), [maxAniso]);
  const brushedMap = useMemo(() => createRadialBrushedMetalMap(maxAniso), [maxAniso]);
  const carbonMap = useMemo(() => createCarbonWeaveMap(maxAniso), [maxAniso]);
  const particleTexture = useMemo(() => createParticleGlowTexture(), []);
  const shadowTexture = useMemo(() => createContactShadowTexture(), []);

  useEffect(() => {
    return () => {
      dialTexture.dispose();
      brushedMap.dispose();
      carbonMap.dispose();
      particleTexture.dispose();
      shadowTexture.dispose();
    };
  }, [dialTexture, brushedMap, carbonMap, particleTexture, shadowTexture]);

  // 1. Machined Titanium Chassis Plinth (128 radial segments)
  const chassisGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.36),
      new THREE.Vector2(2.46, -0.36),
      new THREE.Vector2(2.55, -0.27),
      new THREE.Vector2(2.55, -0.14),
      new THREE.Vector2(2.40, -0.06),
      new THREE.Vector2(2.35, 0.04),
      new THREE.Vector2(2.24, 0.085),
      new THREE.Vector2(2.10, 0.04),
      new THREE.Vector2(2.05, -0.045),
      new THREE.Vector2(0.45, -0.045),
      new THREE.Vector2(0.32, 0.085),
      new THREE.Vector2(0.0, 0.085),
    ];
    return new THREE.LatheGeometry(pts, 128);
  }, []);

  // 2. Central Machined Optical Collimator Spire
  const spireGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.29, 0.08),
      new THREE.Vector2(0.21, 0.14),
      new THREE.Vector2(0.21, 0.25),
      new THREE.Vector2(0.145, 0.30),
      new THREE.Vector2(0.145, 0.44),
      new THREE.Vector2(0.085, 0.49),
      new THREE.Vector2(0.032, 0.58),
      new THREE.Vector2(0.0, 0.58),
    ];
    return new THREE.LatheGeometry(pts, 96);
  }, []);

  // 3. Structural Bevelled Mounting Foot Lugs (ExtrudeGeometry)
  const lugGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.18, 0);
    shape.lineTo(0.18, 0);
    shape.lineTo(0.24, 0.28);
    shape.lineTo(0.14, 0.36);
    shape.lineTo(-0.14, 0.36);
    shape.lineTo(-0.24, 0.28);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 3,
    });
    geo.rotateX(Math.PI / 2);
    return geo;
  }, []);

  // 4. Precision Slotted Lattice Emitter Arm Truss (ExtrudeGeometry with internal aperture)
  const armGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.22, -0.048);
    shape.lineTo(1.96, -0.016);
    shape.lineTo(1.98, 0.016);
    shape.lineTo(-0.22, 0.048);
    shape.closePath();

    // Precision cutout slot inside arm truss for realistic engineering weight relief
    const hole = new THREE.Path();
    hole.moveTo(0.55, -0.018);
    hole.lineTo(1.58, -0.008);
    hole.lineTo(1.58, 0.008);
    hole.lineTo(0.55, 0.018);
    hole.closePath();
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 4,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // 5. Articulated Iris Shutter Blade (ExtrudeGeometry)
  const irisBladeGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.46, 0.035);
    shape.lineTo(0.52, 0.11);
    shape.lineTo(0.16, 0.13);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // 6. Curved Optical Conduit Tubes linking outer gimbal actuators (TubeGeometry)
  const conduitGeometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const span = Math.PI * 0.36;
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const a = 0.14 + t * span;
      const r = 1.88 + Math.sin(t * Math.PI) * 0.06;
      const y = -0.02 + Math.sin(t * Math.PI) * 0.055;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 32, 0.012, 12, false);
  }, []);

  useEffect(() => {
    return () => {
      chassisGeometry.dispose();
      spireGeometry.dispose();
      lugGeometry.dispose();
      armGeometry.dispose();
      irisBladeGeometry.dispose();
      conduitGeometry.dispose();
    };
  }, [
    chassisGeometry,
    spireGeometry,
    lugGeometry,
    armGeometry,
    irisBladeGeometry,
    conduitGeometry,
  ]);

  const sweepMaterial = useMemo(() => createSweepDiskMaterial(), []);
  const coneMaterial = useMemo(() => createSweepConeMaterial(), []);

  useEffect(() => {
    return () => {
      sweepMaterial.dispose();
      coneMaterial.dispose();
    };
  }, [sweepMaterial, coneMaterial]);

  // Populate 36 caliper clamps, 36 hex fasteners, and 72 perimeter gear teeth
  useEffect(() => {
    if (calipersRef.current) {
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        SCRATCH_OBJ.position.set(Math.cos(a) * 2.27, 0.078, Math.sin(a) * 2.27);
        SCRATCH_OBJ.rotation.set(0, -a, 0);
        SCRATCH_OBJ.scale.set(1, 1, 1);
        SCRATCH_OBJ.updateMatrix();
        calipersRef.current.setMatrixAt(i, SCRATCH_OBJ.matrix);
      }
      calipersRef.current.instanceMatrix.needsUpdate = true;
      calipersRef.current.computeBoundingSphere();
    }

    if (fastenersRef.current) {
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        SCRATCH_OBJ.position.set(Math.cos(a) * 2.32, 0.11, Math.sin(a) * 2.32);
        SCRATCH_OBJ.rotation.set(0, 0, 0);
        SCRATCH_OBJ.scale.set(1, 1, 1);
        SCRATCH_OBJ.updateMatrix();
        fastenersRef.current.setMatrixAt(i, SCRATCH_OBJ.matrix);
      }
      fastenersRef.current.instanceMatrix.needsUpdate = true;
      fastenersRef.current.computeBoundingSphere();
    }

    if (gearTeethRef.current) {
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        SCRATCH_OBJ.position.set(Math.cos(a) * 1.865, 0, Math.sin(a) * 1.865);
        SCRATCH_OBJ.rotation.set(0, -a, 0);
        SCRATCH_OBJ.scale.set(1, 1, 1);
        SCRATCH_OBJ.updateMatrix();
        gearTeethRef.current.setMatrixAt(i, SCRATCH_OBJ.matrix);
      }
      gearTeethRef.current.instanceMatrix.needsUpdate = true;
      gearTeethRef.current.computeBoundingSphere();
    }
  }, []);

  // GSAP cinematic entrance timeline
  useEffect(() => {
    if (profile.reducedMotion) return;
    const ms = motionStateRef.current;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ms,
        { entranceDrop: 0.48, entranceScale: 0.9, camIntroZ: 1.45, camIntroY: 0.7 },
        {
          entranceDrop: 0,
          entranceScale: 1,
          camIntroZ: 0,
          camIntroY: 0,
          duration: 1.45,
          ease: 'power3.out',
        }
      );
    });
    return () => ctx.revert();
  }, [profile.reducedMotion]);

  // GSAP state transition when scan boost toggles
  useEffect(() => {
    const ms = motionStateRef.current;
    if (profile.reducedMotion) {
      ms.speedMult = scanning ? 2.45 : 1.0;
      ms.irisAngle = scanning ? 0.42 : 0.14;
      return;
    }
    const tween = gsap.to(ms, {
      speedMult: scanning ? 2.45 : 1.0,
      irisAngle: scanning ? 0.46 : 0.14,
      duration: 0.85,
      ease: 'power3.out',
    });
    return () => {
      tween.kill();
    };
  }, [scanning, profile.reducedMotion]);

  // Trigger interactive GLSL sonar ping + GSAP recoil on click
  const handleDialClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.uv) {
      sweepMaterial.uniforms.uPulseOrigin.value.set(
        (e.uv.x - 0.5) * 2.0,
        (e.uv.y - 0.5) * 2.0
      );
    } else {
      sweepMaterial.uniforms.uPulseOrigin.value.set(0, 0);
    }

    const ms = motionStateRef.current;
    gsap.killTweensOf(ms, 'pulseProgress,recoil');
    gsap.fromTo(
      ms,
      { pulseProgress: 0.01, recoil: 0.05 },
      {
        pulseProgress: 1.0,
        recoil: 0,
        duration: profile.reducedMotion ? 0.01 : 1.35,
        ease: 'power2.out',
      }
    );
    onPing?.();
  };

  // Calibrated polar coordinates for live community blips
  const blipData = useMemo(() => {
    const count = Math.min(18, Math.max(8, blips.length || 10));
    const arr: Array<{ angle: number; radius: number; baseScale: number; active: boolean }> = [];
    for (let i = 0; i < count; i++) {
      const source = blips[i];
      const angle = ((i * 137.508) % 360) * (Math.PI / 180);
      const scoreNorm = source ? Math.max(0.25, Math.min(1, source.score / 100)) : 0.65;
      const radius = 0.58 + (1.0 - scoreNorm * 0.55) * 1.24;
      arr.push({
        angle,
        radius,
        baseScale: source?.active ? 1.18 : 0.86,
        active: Boolean(source?.active),
      });
    }
    return arr;
  }, [blips]);

  // Subtle multi-depth spatial particle field
  const particleGeometry = useMemo(() => {
    const count = profile.mobile ? 48 : 88;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 1.45 + Math.random() * 2.9;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.35) * 2.4;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [profile.mobile]);

  useEffect(() => () => particleGeometry.dispose(), [particleGeometry]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const ms = motionStateRef.current;
    const scrollP = profile.reducedMotion ? 0 : scrollRef.current;

    if (!profile.reducedMotion) {
      sweepAngleRef.current = (sweepAngleRef.current + dt * 0.92 * ms.speedMult) % (Math.PI * 2);
    }

    sweepMaterial.uniforms.uTime.value = sweepAngleRef.current;
    coneMaterial.uniforms.uTime.value = sweepAngleRef.current;
    sweepMaterial.uniforms.uPulseProgress.value = ms.pulseProgress;

    const targetBoost = scanning ? 1.32 : 0.96;
    sweepMaterial.uniforms.uScanBoost.value = THREE.MathUtils.damp(
      sweepMaterial.uniforms.uScanBoost.value,
      targetBoost,
      6,
      dt
    );
    coneMaterial.uniforms.uScanBoost.value = sweepMaterial.uniforms.uScanBoost.value;

    const targetHover = hoveredRef.current ? 1.0 : 0.0;
    sweepMaterial.uniforms.uHover.value = THREE.MathUtils.damp(
      sweepMaterial.uniforms.uHover.value,
      targetHover,
      7,
      dt
    );

    if (onAzimuthChange) {
      const deg = Math.round(((sweepAngleRef.current * 180) / Math.PI) % 360);
      if (Math.abs(deg - lastReportedDegRef.current) >= 3) {
        lastReportedDegRef.current = deg;
        onAzimuthChange(deg);
      }
    }

    // Depth-based camera movement responding to pointer + hover + scroll + GSAP intro
    const hoverPush = hoveredRef.current && !profile.reducedMotion ? -0.32 : 0;
    const targetCamX = pointerRef.current.x * 0.38 + scrollP * 0.32;
    const targetCamY =
      BASE_CAMERA_POS.y -
      pointerRef.current.y * 0.22 +
      ms.camIntroY +
      scrollP * 0.55;
    const targetCamZ =
      BASE_CAMERA_POS.z +
      hoverPush +
      ms.camIntroZ -
      scrollP * 0.35;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4.5, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 4.5, dt);
    SCRATCH_LOOK.set(0, -0.02 - scrollP * 0.14, 0);
    camera.lookAt(SCRATCH_LOOK);

    // Smooth pointer & scroll parallax on the radar installation + recoil damping
    if (rootRef.current) {
      const targetRotX = 0.56 + pointerRef.current.y * 0.14 + scrollP * 0.18;
      const targetRotY =
        pointerRef.current.x * 0.24 +
        (profile.reducedMotion ? 0 : Math.sin(elapsed * 0.26) * 0.04) -
        scrollP * 0.28;
      rootRef.current.rotation.x = THREE.MathUtils.damp(
        rootRef.current.rotation.x,
        targetRotX,
        4.8,
        dt
      );
      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        targetRotY,
        4.8,
        dt
      );
      rootRef.current.position.y = -0.04 - ms.entranceDrop - ms.recoil;
      rootRef.current.scale.setScalar(ms.entranceScale);
    }

    // Physical emitter truss locked synchronously with GLSL beam
    if (emitterArmRef.current) {
      emitterArmRef.current.rotation.y = sweepAngleRef.current;
    }

    // Three counter-rotating gimbal rings with subtle scroll-driven vertical separation
    if (outerGimbalRef.current) {
      if (!profile.reducedMotion) {
        outerGimbalRef.current.rotation.y += dt * 0.18 * ms.speedMult;
        outerGimbalRef.current.rotation.z = Math.sin(elapsed * 0.45) * 0.055;
      }
      outerGimbalRef.current.position.y = THREE.MathUtils.damp(
        outerGimbalRef.current.position.y,
        0.16 + scrollP * 0.11,
        5,
        dt
      );
    }
    if (middleGimbalRef.current) {
      if (!profile.reducedMotion) {
        middleGimbalRef.current.rotation.y -= dt * 0.34 * ms.speedMult;
        middleGimbalRef.current.rotation.x = 0.16 + Math.cos(elapsed * 0.55) * 0.075;
      }
      middleGimbalRef.current.position.y = THREE.MathUtils.damp(
        middleGimbalRef.current.position.y,
        0.23 + scrollP * 0.2,
        5,
        dt
      );
    }
    if (innerApertureRef.current) {
      if (!profile.reducedMotion) {
        innerApertureRef.current.rotation.y += dt * 0.56 * ms.speedMult;
        innerApertureRef.current.rotation.z = -0.14 + Math.sin(elapsed * 0.7) * 0.065;
      }
      innerApertureRef.current.position.y = THREE.MathUtils.damp(
        innerApertureRef.current.position.y,
        0.28 + scrollP * 0.29,
        5,
        dt
      );
    }

    // Articulated 6-blade iris shutter opens on scan boost
    if (irisGroupRef.current) {
      const children = irisGroupRef.current.children;
      for (let i = 0; i < children.length; i++) {
        children[i].rotation.y = (i / children.length) * Math.PI * 2 + ms.irisAngle;
      }
    }

    if (mastCapRef.current && !profile.reducedMotion) {
      const pulse = 1 + Math.sin(elapsed * 3.1) * 0.1;
      mastCapRef.current.scale.setScalar(pulse);
    }

    // Live community beacons & laser projection stems
    if (blipsRef.current && stemsRef.current) {
      for (let i = 0; i < blipData.length; i++) {
        const b = blipData[i];
        const angleDiff = Math.abs(
          Math.atan2(
            Math.sin(sweepAngleRef.current + b.angle),
            Math.cos(sweepAngleRef.current + b.angle)
          )
        );
        const ping = Math.max(0, 1 - angleDiff / 0.48);
        const bx = Math.cos(b.angle) * b.radius;
        const bz = Math.sin(b.angle) * b.radius;
        const h = 0.08 + ping * 0.16;

        SCRATCH_OBJ.position.set(bx, h, bz);
        SCRATCH_OBJ.rotation.set(Math.PI / 2, 0, 0);
        SCRATCH_OBJ.scale.setScalar(b.baseScale * (1 + ping * 0.45));
        SCRATCH_OBJ.updateMatrix();
        blipsRef.current.setMatrixAt(i, SCRATCH_OBJ.matrix);

        SCRATCH_COLOR.copy(b.active ? SCRATCH_BASE_ACTIVE : SCRATCH_BASE_IDLE).lerp(
          SCRATCH_HOT,
          ping * 0.88
        );
        blipsRef.current.setColorAt(i, SCRATCH_COLOR);

        SCRATCH_OBJ.position.set(bx, h * 0.5, bz);
        SCRATCH_OBJ.rotation.set(0, 0, 0);
        SCRATCH_OBJ.scale.set(1, h / 0.1, 1);
        SCRATCH_OBJ.updateMatrix();
        stemsRef.current.setMatrixAt(i, SCRATCH_OBJ.matrix);
      }
      blipsRef.current.instanceMatrix.needsUpdate = true;
      if (blipsRef.current.instanceColor) blipsRef.current.instanceColor.needsUpdate = true;
      stemsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (particlesRef.current && !profile.reducedMotion) {
      particlesRef.current.rotation.y += dt * 0.04;
    }
  });

  return (
    <group>
      <group ref={rootRef} position={[0, -0.04, 0]} rotation={[0.56, 0, 0]}>
        {/* 1. High-Poly Machined Titanium Chassis Plinth */}
        <mesh geometry={chassisGeometry} castShadow={!profile.software} receiveShadow>
          <meshPhysicalMaterial
            color="#15151a"
            metalness={0.92}
            roughness={0.26}
            roughnessMap={brushedMap}
            bumpMap={brushedMap}
            bumpScale={0.008}
            anisotropy={0.7}
            clearcoat={0.25}
            clearcoatRoughness={0.35}
          />
        </mesh>

        {/* 2. Recessed Micro-Carbon Fiber Chamber Ring */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
          <ringGeometry args={[0.34, 2.06, 96]} />
          <meshStandardMaterial
            color="#101014"
            metalness={0.38}
            roughness={0.58}
            roughnessMap={carbonMap}
            bumpMap={carbonMap}
            bumpScale={0.012}
          />
        </mesh>

        {/* 3. Four Heavy Structural Mounting Foot Lugs (ExtrudeGeometry) */}
        {[Math.PI / 4, (Math.PI * 3) / 4, (Math.PI * 5) / 4, (Math.PI * 7) / 4].map(
          (angle, idx) => (
            <mesh
              key={idx}
              geometry={lugGeometry}
              position={[Math.cos(angle) * 2.34, -0.22, Math.sin(angle) * 2.34]}
              rotation={[0, -angle + Math.PI / 2, 0]}
            >
              <meshStandardMaterial
                color="#262630"
                metalness={0.94}
                roughness={0.22}
                roughnessMap={brushedMap}
              />
            </mesh>
          )
        )}

        {/* 4. Calibrated 2048px Vernier Azimuth Reticle Plate (with anti-z-fighting polygonOffset) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
          <circleGeometry args={[2.04, 128]} />
          <meshStandardMaterial
            map={dialTexture}
            roughness={0.62}
            metalness={0.22}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>

        {/* Interactive Hit Surface for Click-to-Ping Radar Pulse */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.042, 0]}
          onClick={handleDialClick}
        >
          <circleGeometry args={[2.05, 64]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* 5. Brushed Chrome Outer Retaining Ring + 36 Calipers & Hex Fasteners */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.072, 0]}>
          <torusGeometry args={[2.16, 0.042, 40, 160]} />
          <meshPhysicalMaterial
            color="#52525e"
            metalness={0.96}
            roughness={0.15}
            roughnessMap={brushedMap}
            anisotropy={0.8}
            clearcoat={0.2}
          />
        </mesh>
        <instancedMesh ref={calipersRef} args={[undefined, undefined, 36]}>
          <boxGeometry args={[0.12, 0.052, 0.075]} />
          <meshStandardMaterial color="#1d1d25" metalness={0.92} roughness={0.24} />
        </instancedMesh>
        <instancedMesh ref={fastenersRef} args={[undefined, undefined, 36]}>
          <cylinderGeometry args={[0.016, 0.016, 0.04, 12]} />
          <meshStandardMaterial color="#d2d2dc" metalness={0.98} roughness={0.12} />
        </instancedMesh>

        {/* 6. Outer Rotating Gimbal Ring + 72 Gear Teeth + 4 Actuators + Curved Optical Conduits */}
        <group ref={outerGimbalRef} position={[0, 0.16, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.82, 0.036, 40, 160]} />
            <meshPhysicalMaterial
              color="#25252e"
              metalness={0.95}
              roughness={0.18}
              roughnessMap={brushedMap}
              anisotropy={0.7}
            />
          </mesh>
          <instancedMesh ref={gearTeethRef} args={[undefined, undefined, 72]}>
            <boxGeometry args={[0.035, 0.028, 0.026]} />
            <meshStandardMaterial color="#767684" metalness={0.96} roughness={0.18} />
          </instancedMesh>
          {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((a, idx) => (
            <group key={idx}>
              <group
                position={[Math.cos(a) * 1.82, 0, Math.sin(a) * 1.82]}
                rotation={[0, -a, 0]}
              >
                <mesh>
                  <boxGeometry args={[0.14, 0.09, 0.18]} />
                  <meshStandardMaterial color="#3c3c48" metalness={0.95} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.052, 0]}>
                  <cylinderGeometry args={[0.024, 0.024, 0.042, 20]} />
                  <meshStandardMaterial
                    color={idx === 0 ? '#ff4f95' : '#90909c'}
                    emissive={idx === 0 ? '#e11d74' : '#000000'}
                    emissiveIntensity={idx === 0 ? 1.8 : 0}
                    metalness={0.75}
                    roughness={0.2}
                  />
                </mesh>
              </group>
              <mesh geometry={conduitGeometry} rotation={[0, a, 0]}>
                <meshStandardMaterial color="#8d8d9a" metalness={0.97} roughness={0.14} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 7. Middle Satin-Platinum Gimbal Ring + Crimson Vernier Counterweight Arc */}
        <group ref={middleGimbalRef} position={[0, 0.23, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.38, 0.025, 36, 144]} />
            <meshPhysicalMaterial
              color="#9a9aa6"
              metalness={0.97}
              roughness={0.13}
              anisotropy={0.85}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.46, 0.016, 24, 96, Math.PI * 0.55]} />
            <meshStandardMaterial
              color="#e11d74"
              metalness={0.85}
              roughness={0.22}
              emissive="#e11d74"
              emissiveIntensity={0.22}
            />
          </mesh>
        </group>

        {/* 8. Inner Obsidian Aperture Ring + 6 Articulated Mechanical Iris Blades */}
        <group ref={innerApertureRef} position={[0, 0.28, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.92, 0.021, 32, 128]} />
            <meshStandardMaterial color="#2a2a33" metalness={0.94} roughness={0.18} />
          </mesh>
          <group ref={irisGroupRef} position={[0, -0.02, 0]}>
            {Array.from({ length: 6 }).map((_, i) => (
              <mesh
                key={i}
                geometry={irisBladeGeometry}
                position={[
                  Math.cos((i / 6) * Math.PI * 2) * 0.36,
                  0,
                  Math.sin((i / 6) * Math.PI * 2) * 0.36,
                ]}
              >
                <meshStandardMaterial
                  color="#26262f"
                  metalness={0.92}
                  roughness={0.24}
                  roughnessMap={brushedMap}
                />
              </mesh>
            ))}
          </group>
        </group>

        {/* 9. Physical Sweeping Slotted Lattice Emitter Arm */}
        <group ref={emitterArmRef} position={[0, 0.095, 0]}>
          <mesh geometry={armGeometry}>
            <meshStandardMaterial color="#767682" metalness={0.96} roughness={0.15} />
          </mesh>
          <mesh position={[1.95, 0.025, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.064, 24]} />
            <meshStandardMaterial
              color="#ff6ca9"
              emissive="#e11d74"
              emissiveIntensity={2.2}
              roughness={0.15}
            />
          </mesh>
        </group>

        {/* 10. Central Optical Collimator Spire + Sapphire Core Sphere */}
        <mesh geometry={spireGeometry} position={[0, 0.04, 0]}>
          <meshStandardMaterial color="#1a1a22" metalness={0.94} roughness={0.22} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.35, 0]}>
          <torusGeometry args={[0.235, 0.008, 24, 96]} />
          <meshStandardMaterial
            color="#ff6ca9"
            emissive="#e11d74"
            emissiveIntensity={2.3}
            roughness={0.14}
          />
        </mesh>
        <mesh ref={mastCapRef} position={[0, 0.64, 0]}>
          <sphereGeometry args={[0.09, 48, 36]} />
          <meshPhysicalMaterial
            color="#101016"
            metalness={0.2}
            roughness={0.04}
            clearcoat={1}
            clearcoatRoughness={0.03}
            ior={1.77}
            transmission={profile.software ? 0 : 0.72}
            thickness={0.4}
            attenuationColor="#e11d74"
            attenuationDistance={0.6}
          />
        </mesh>

        {/* 11. Dual-Layer Volumetric GLSL Scanning Beam */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.038, 0]}>
          <planeGeometry args={[4.02, 4.02]} />
          <primitive object={sweepMaterial} attach="material" />
        </mesh>
        <mesh position={[0, 0.19, 0]}>
          <cylinderGeometry args={[2.0, 0.25, 0.3, 96, 1, true]} />
          <primitive object={coneMaterial} attach="material" />
        </mesh>

        {/* 12. Live Telemetry Ring Beacons & Vertical Laser Projection Stems */}
        <instancedMesh
          ref={blipsRef}
          args={[undefined, undefined, blipData.length]}
          frustumCulled={false}
        >
          <torusGeometry args={[0.045, 0.012, 16, 36]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#e11d74"
            emissiveIntensity={1.45}
            roughness={0.2}
            metalness={0.4}
          />
        </instancedMesh>
        <instancedMesh
          ref={stemsRef}
          args={[undefined, undefined, blipData.length]}
          frustumCulled={false}
        >
          <cylinderGeometry args={[0.005, 0.005, 0.1, 12]} />
          <meshStandardMaterial
            color="#e4e4ec"
            emissive="#e11d74"
            emissiveIntensity={0.9}
            transparent
            opacity={0.78}
          />
        </instancedMesh>

        {/* 13. Curved Sapphire Optical Glass Dome over Mechanics */}
        <mesh position={[0, -0.92, 0]} renderOrder={6}>
          <sphereGeometry args={[2.22, 96, 64, 0, Math.PI * 2, 0, Math.PI * 0.34]} />
          <meshPhysicalMaterial
            color="#dce0ec"
            metalness={0.04}
            roughness={0.035}
            clearcoat={1}
            clearcoatRoughness={0.025}
            ior={1.77}
            reflectivity={0.98}
            transparent
            opacity={0.14}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Spatial Depth Particle Field */}
      <points ref={particlesRef} geometry={particleGeometry}>
        <pointsMaterial
          size={0.042}
          map={particleTexture}
          transparent
          opacity={0.46}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {!profile.software && !profile.reducedMotion && (
        <Sparkles
          count={profile.mobile ? 18 : 34}
          scale={[5.4, 2.2, 5.4]}
          position={[0, 0.4, 0]}
          size={1.25}
          speed={0.28}
          opacity={0.35}
          color="#f4f4f8"
        />
      )}

      {/* Grounded Studio Contact Shadow */}
      {!profile.software && !profile.mobile ? (
        <ContactShadows
          position={[0, -1.35, 0]}
          opacity={0.72}
          scale={7.2}
          blur={2.2}
          far={3.2}
          resolution={256}
          color="#020204"
          frames={1}
        />
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.36, 0]}>
          <planeGeometry args={[6.4, 6.4]} />
          <meshBasicMaterial map={shadowTexture} transparent opacity={0.92} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
