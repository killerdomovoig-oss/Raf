import React, { Component, Suspense, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { detectRenderProfile, type RenderProfile } from './radarTextures';
import { RadarMachine, type RadarBlipInput } from './RadarMachine';
import { AstrolabeCore } from './AstrolabeCore';

export type { RadarBlipInput };

interface RadarViewport3DProps {
  variant?: 'radar' | 'prism';
  scanning?: boolean;
  blips?: RadarBlipInput[];
  className?: string;
  interactiveTilt?: boolean;
  enableScrollChoreography?: boolean;
  onAzimuthChange?: (deg: number) => void;
  onPing?: () => void;
}

function StudioEnvironment({ profile }: { profile: RenderProfile }) {
  const res = profile.software || profile.mobile ? 128 : 256;
  return (
    <>
      <Environment resolution={res} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 0.35]}>
          {/* Overhead broad studio softbox */}
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#f5f6fb"
            position={[0, 5, 1]}
            scale={[10, 4, 1]}
            target={[0, 0, 0]}
          />
          {/* Left cool titanium rim strip */}
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#cfd4e2"
            position={[-5, 2, -2]}
            scale={[6, 2, 1]}
            target={[0, 0, 0]}
          />
          {/* Right sharp specular edge bar */}
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#ffffff"
            position={[5, 1.5, 2]}
            scale={[4, 1.5, 1]}
            target={[0, 0, 0]}
          />
          {/* Restrained architectural crimson reflection slit */}
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#e11d74"
            position={[-4, -1.2, -3]}
            scale={[5, 0.6, 1]}
            target={[0, 0, 0]}
          />
        </group>
      </Environment>

      <ambientLight intensity={0.14} color="#181820" />
      <directionalLight
        position={[4.8, 7.2, 4.2]}
        intensity={2.4}
        color="#f5f5fa"
        castShadow={!profile.software && !profile.mobile}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-3.6, 5.0, -3.8]} intensity={1.05} color="#d4d4dc" />
      <pointLight position={[-3.6, 1.4, -2.4]} intensity={4.8} distance={10} color="#e11d74" />
      <hemisphereLight args={['#d8d8e2', '#070709', 0.3]} />
    </>
  );
}

function PostEffects({ profile }: { profile: RenderProfile }) {
  if (profile.software || profile.reducedMotion) return null;
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={0.86}
        luminanceSmoothing={0.22}
        intensity={profile.mobile ? 0.32 : 0.45}
        radius={0.55}
      />
      <Vignette eskil={false} offset={0.28} darkness={0.44} />
    </EffectComposer>
  );
}

class CanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function SvgRadarFallback({ variant }: { variant: 'radar' | 'prism' }) {
  return (
    <div className="w-full h-full flex items-center justify-center relative overflow-hidden">
      <svg viewBox="0 0 240 240" className="w-56 h-56 opacity-90" fill="none" aria-hidden="true">
        <circle cx="120" cy="120" r="98" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1" />
        <circle
          cx="120"
          cy="120"
          r="70"
          stroke="#FFFFFF"
          strokeOpacity="0.1"
          strokeDasharray="4 6"
        />
        <circle cx="120" cy="120" r="42" stroke="#E11D74" strokeOpacity="0.4" />
        {variant === 'radar' ? (
          <>
            <path d="M120 120 L195 62 A95 95 0 0 1 215 120 Z" fill="#E11D74" fillOpacity="0.14" />
            <line x1="120" y1="120" x2="195" y2="62" stroke="#E11D74" strokeWidth="1.5" />
          </>
        ) : (
          <circle cx="120" cy="120" r="56" stroke="#D4D4DC" strokeWidth="1.2" />
        )}
        <circle cx="120" cy="120" r="4" fill="#E11D74" />
      </svg>
    </div>
  );
}

export function RadarViewport3D({
  variant = 'radar',
  scanning = false,
  blips = [],
  className = '',
  interactiveTilt = true,
  enableScrollChoreography = false,
  onAzimuthChange,
  onPing,
}: RadarViewport3DProps) {
  const [profile, setProfile] = useState<RenderProfile>(() => detectRenderProfile());
  const pointerRef = useRef({ x: 0, y: 0 });
  const hoveredRef = useRef(false);
  const scrollRef = useRef(0);

  // Dynamically track prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      setProfile((prev) => ({ ...prev, reducedMotion: mq.matches }));
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Passive scroll progress tracking for scroll-driven 3D depth choreography
  useEffect(() => {
    if (!enableScrollChoreography || typeof window === 'undefined') {
      scrollRef.current = 0;
      return;
    }
    const updateScroll = () => {
      const progress = Math.max(0, Math.min(1, window.scrollY / 820));
      scrollRef.current = progress;
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, [enableScrollChoreography]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveTilt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const handlePointerEnter = () => {
    if (interactiveTilt) hoveredRef.current = true;
  };

  const handlePointerLeave = () => {
    hoveredRef.current = false;
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  const fallback = <SvgRadarFallback variant={variant} />;

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={`relative w-full h-full select-none ${
        variant === 'radar' ? 'cursor-crosshair' : ''
      } ${className}`}
    >
      {!profile.supported ? (
        fallback
      ) : (
        <CanvasErrorBoundary fallback={fallback}>
          <Canvas
            shadows={!profile.software && !profile.mobile}
            dpr={profile.software ? 1 : profile.mobile ? [1, 1.5] : [1, 2]}
            camera={{
              position: variant === 'radar' ? [0, 2.9, 4.55] : [0, 0.35, 4.15],
              fov: 35,
              near: 0.1,
              far: 45,
            }}
            gl={{
              antialias: !profile.software,
              alpha: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.15,
              powerPreference: 'high-performance',
            }}
            style={{ background: 'transparent' }}
          >
            <fog attach="fog" args={['#050507', 7, 18]} />
            <Suspense fallback={null}>
              <StudioEnvironment profile={profile} />
              {variant === 'radar' ? (
                <RadarMachine
                  scanning={scanning}
                  blips={blips}
                  pointerRef={pointerRef}
                  hoveredRef={hoveredRef}
                  scrollRef={scrollRef}
                  profile={profile}
                  onAzimuthChange={onAzimuthChange}
                  onPing={onPing}
                />
              ) : (
                <AstrolabeCore
                  scanning={scanning}
                  pointerRef={pointerRef}
                  profile={profile}
                />
              )}
              <PostEffects profile={profile} />
            </Suspense>
          </Canvas>
        </CanvasErrorBoundary>
      )}
    </div>
  );
}
