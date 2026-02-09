import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import LoaderUI from './LoaderUI';

const REDIRECT_URL = 'https://klusurabhi.in';
const LOAD_DURATION_MS = 5000;
const HOLD_AT_100_MS = 800;

export default function SimpleLoader() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let rafId;

    const tick = () => {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / LOAD_DURATION_MS, 1);
      const easeT = 1 - Math.pow(1 - t, 1.5);
      setProgress(Math.round(easeT * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          window.location.href = REDIRECT_URL;
        }, HOLD_AT_100_MS);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="fixed inset-0 z-50 min-h-screen w-full bg-surabhi-dark">
      {/* Fully dark background with subtle enhancements */}
      {/* Base - fully dark */}
      <div className="absolute inset-0 bg-surabhi-dark" />
      
      {/* Very subtle animated gradient orbs */}
      <motion.div
        className="absolute top-1/4 left-1/4 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-red-950/6 via-red-950/3 to-transparent blur-[160px]"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.2, 0.3, 0.2],
          x: [0, 30, 0],
          y: [0, -30, 0],
        }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-1/3 right-1/4 w-[500px] h-[500px] rounded-full bg-gradient-to-tl from-red-950/6 via-red-950/3 to-transparent blur-[150px]"
        animate={{
          scale: [1.1, 1, 1.1],
          opacity: [0.15, 0.25, 0.15],
          x: [0, -25, 0],
          y: [0, 25, 0],
        }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      />
      
      {/* Very subtle grid pattern */}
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
      
      {/* Very subtle radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_50%_45%,rgba(220,38,38,0.03),transparent_70%)]" />
      
      {/* Subtle noise texture */}
      <div
        className="absolute inset-0 opacity-[0.01] mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          backgroundSize: '200px 200px',
        }}
      />
      
      {/* Dark vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse 100% 80% at 50% 50%, transparent 30%, rgba(10,10,11,0.95) 100%)',
        }}
      />
      
      <LoaderUI progress={progress} />
    </div>
  );
}
