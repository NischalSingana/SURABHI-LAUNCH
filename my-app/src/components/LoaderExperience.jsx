import { Suspense, useMemo, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Float, Stars, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { motion } from 'framer-motion';
import ErrorBoundary from './ErrorBoundary';
import LoaderUI from './LoaderUI';

const REDIRECT_URL = 'https://klusurabhi.in';
const LOAD_DURATION_MS = 5000;
const HOLD_AT_100_MS = 800;

function EmberParticles() {
  const count = 800;
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    return pos;
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.08}
        color="#dc2626"
        transparent
        opacity={0.7}
        sizeAttenuation
        blending={2}
        depthWrite={false}
      />
    </points>
  );
}

function FloatingShape() {
  return (
    <Float speed={2} rotationIntensity={0.4} floatIntensity={1.2}>
      <mesh>
        <torusKnotGeometry args={[1.2, 0.35, 128, 32]} />
        <meshBasicMaterial color="#dc2626" wireframe />
      </mesh>
    </Float>
  );
}

function StageLights() {
  return (
    <group position={[0, 0, -3]}>
      <mesh>
        <planeGeometry args={[20, 12]} />
        <meshBasicMaterial color="#1a0505" transparent opacity={0.6} />
      </mesh>
      <Sparkles
        count={120}
        scale={[20, 12, 4]}
        color="#ef4444"
        size={1.2}
        speed={0.3}
      />
    </group>
  );
}

function Scene() {
  return (
    <>
      <color attach="background" args={['#0a0a0b']} />
      <fog attach="fog" args={['#0a0a0b', 8, 28]} />
      <ambientLight intensity={0.15} />
      <pointLight position={[4, 4, 4]} intensity={2} color="#dc2626" />
      <pointLight position={[-4, -2, 2]} intensity={1} color="#dc2626" />
      <Stars radius={50} depth={50} count={400} factor={2} fade speed={0.5} />
      <EmberParticles />
      <StageLights />
      <FloatingShape />
      <EffectComposer>
        <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} intensity={1.2} />
      </EffectComposer>
    </>
  );
}

export default function LoaderExperience({ onComplete }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let rafId;

    const tick = () => {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / LOAD_DURATION_MS, 1);
      const easeT = 1 - Math.pow(1 - t, 1.5);
      const p = Math.round(easeT * 100);
      setProgress(p);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          if (typeof onComplete === 'function') onComplete();
          else window.location.href = REDIRECT_URL;
        }, HOLD_AT_100_MS);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  const canvasFallback = (
    <div className="absolute inset-0" aria-hidden>
      {/* Fully dark fallback background */}
      <div className="absolute inset-0 bg-surabhi-dark" />
      <motion.div
        className="absolute top-1/4 left-1/4 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-red-950/6 via-red-950/3 to-transparent blur-[160px]"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.2, 0.3, 0.2],
        }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_50%_45%,rgba(220,38,38,0.03),transparent_70%)]" />
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse 100% 80% at 50% 50%, transparent 30%, rgba(10,10,11,0.95) 100%)',
        }}
      />
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 min-h-screen w-full bg-surabhi-dark">
      <ErrorBoundary fallback={canvasFallback}>
        <div className="canvas-container absolute inset-0">
          <Canvas
            camera={{ position: [0, 0, 6], fov: 55 }}
            dpr={[1, 2]}
            gl={{ antialias: true, alpha: false }}
          >
            <Suspense
              fallback={
                <mesh>
                  <boxGeometry args={[1, 1, 1]} />
                  <meshBasicMaterial color="#dc2626" />
                </mesh>
              }
            >
              <Scene />
            </Suspense>
          </Canvas>
        </div>
      </ErrorBoundary>

      <LoaderUI progress={progress} />
    </div>
  );
}
