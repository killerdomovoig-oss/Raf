import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import gsap from 'gsap';
import {
  createParticleGlowTexture,
  createRadialBrushedMetalMap,
  type RenderProfile,
} from './radarTextures';
import { createQuantumCoreMaterial } from './radarShaders';

interface AstrolabeCoreProps {
  scanning: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  profile: RenderProfile;
}

const SCRATCH_OBJ = new THREE.Object3D();

export function AstrolabeCore({ scanning, pointerRef, profile }: AstrolabeCoreProps) {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Group>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const ticksRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const motionRef = useRef({
    speed: scanning ? 2.25 : 1.0,
    scale: profile.reducedMotion ? 1.0 : 0.88,
  });

  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const brushedMap = useMemo(() => createRadialBrushedMetalMap(maxAniso), [maxAniso]);
  const particleTexture = useMemo(() => createParticleGlowTexture(), []);
  const coreShaderMat = useMemo(() => createQuantumCoreMaterial(), []);

  useEffect(() => {
    return () => {
      brushedMap.dispose();
      particleTexture.dispose();
      coreShaderMat.dispose();
    };
  }, [brushedMap, particleTexture, coreShaderMat]);

  const particleGeometry = useMemo(() => {
    const count = profile.mobile ? 32 : 52;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 1.25 + Math.random() * 1.3;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return geo;
  }, [profile.mobile]);

  useEffect(() => () => particleGeometry.dispose(), [particleGeometry]);

  // 12 precision orbital calibration lugs on outer metallic ring
  useEffect(() => {
    if (!ticksRef.current) return;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      SCRATCH_OBJ.position.set(Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0);
      SCRATCH_OBJ.rotation.set(0, 0, a);
      SCRATCH_OBJ.scale.set(1, 1, 1);
      SCRATCH_OBJ.updateMatrix();
      ticksRef.current.setMatrixAt(i, SCRATCH_OBJ.matrix);
    }
    ticksRef.current.instanceMatrix.needsUpdate = true;
    ticksRef.current.computeBoundingSphere();
  }, []);

  useEffect(() => {
    if (profile.reducedMotion) return;
    const ms = motionRef.current;
    const ctx = gsap.context(() => {
      gsap.fromTo(ms, { scale: 0.86 }, { scale: 1, duration: 1.0, ease: 'power3.out' });
    });
    return () => ctx.revert();
  }, [profile.reducedMotion]);

  useEffect(() => {
    const ms = motionRef.current;
    if (profile.reducedMotion) {
      ms.speed = scanning ? 2.25 : 1.0;
      return;
    }
    const tween = gsap.to(ms, {
      speed: scanning ? 2.25 : 1.0,
      duration: 0.75,
      ease: 'power2.out',
    });
    return () => {
      tween.kill();
    };
  }, [scanning, profile.reducedMotion]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const ms = motionRef.current;

    if (!profile.reducedMotion) {
      coreShaderMat.uniforms.uTime.value = t;
    }
    coreShaderMat.uniforms.uScanBoost.value = THREE.MathUtils.damp(
      coreShaderMat.uniforms.uScanBoost.value,
      scanning ? 1.55 : 1.0,
      6,
      dt
    );

    if (groupRef.current) {
      groupRef.current.scale.setScalar(ms.scale);
      groupRef.current.rotation.x = THREE.MathUtils.damp(
        groupRef.current.rotation.x,
        pointerRef.current.y * 0.24,
        4.8,
        dt
      );
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        pointerRef.current.x * 0.34 + (profile.reducedMotion ? 0.35 : t * 0.14),
        4.8,
        dt
      );
    }

    if (!profile.reducedMotion) {
      if (ring1Ref.current) ring1Ref.current.rotation.z += dt * 0.45 * ms.speed;
      if (ring2Ref.current) ring2Ref.current.rotation.x -= dt * 0.36 * ms.speed;
      if (ring3Ref.current) ring3Ref.current.rotation.y += dt * 0.54 * ms.speed;
      if (particlesRef.current) particlesRef.current.rotation.y -= dt * 0.06;
    }
  });

  const coreContent = (
    <group ref={groupRef}>
      {/* Custom GLSL Quantum Fresnel Resonance Sphere */}
      <mesh>
        <sphereGeometry args={[0.62, 64, 48]} />
        <primitive object={coreShaderMat} attach="material" />
      </mesh>

      {/* Optical Sapphire Glass Envelope */}
      <mesh renderOrder={4}>
        <sphereGeometry args={[0.84, 64, 48]} />
        <meshPhysicalMaterial
          color="#e2e4ec"
          metalness={0.04}
          roughness={0.035}
          clearcoat={1}
          clearcoatRoughness={0.025}
          ior={1.72}
          reflectivity={0.98}
          transparent
          opacity={0.14}
          depthWrite={false}
        />
      </mesh>

      {/* Outer Brushed Titanium Gimbal + 12 Calibrated Lugs */}
      <group ref={ring1Ref} rotation={[Math.PI / 3, 0.2, 0]}>
        <mesh>
          <torusGeometry args={[1.22, 0.025, 32, 140]} />
          <meshPhysicalMaterial
            color="#4c4c58"
            metalness={0.96}
            roughness={0.15}
            roughnessMap={brushedMap}
            anisotropy={0.8}
          />
        </mesh>
        <instancedMesh ref={ticksRef} args={[undefined, undefined, 12]}>
          <boxGeometry args={[0.055, 0.022, 0.048]} />
          <meshStandardMaterial color="#b8b8c4" metalness={0.98} roughness={0.14} />
        </instancedMesh>
      </group>

      {/* Satin Platinum Equatorial Gimbal */}
      <mesh ref={ring2Ref} rotation={[-Math.PI / 4, Math.PI / 5, 0]}>
        <torusGeometry args={[1.44, 0.018, 32, 140]} />
        <meshPhysicalMaterial color="#b4b4c0" metalness={0.97} roughness={0.12} anisotropy={0.8} />
      </mesh>

      {/* Surgical Crimson Emitter Ring */}
      <mesh ref={ring3Ref} rotation={[Math.PI / 2.2, -0.4, 0]}>
        <torusGeometry args={[1.64, 0.009, 24, 140]} />
        <meshStandardMaterial
          color="#ff6ca9"
          emissive="#e11d74"
          emissiveIntensity={1.65}
          roughness={0.18}
        />
      </mesh>

      <points ref={particlesRef} geometry={particleGeometry}>
        <pointsMaterial
          size={0.045}
          map={particleTexture}
          transparent
          opacity={0.48}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );

  if (profile.reducedMotion) {
    return coreContent;
  }

  return (
    <Float speed={1.5} rotationIntensity={0.08} floatIntensity={0.18}>
      {coreContent}
    </Float>
  );
}
