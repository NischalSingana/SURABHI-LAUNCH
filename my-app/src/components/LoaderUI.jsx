import { motion } from 'framer-motion';

export default function LoaderUI({ progress }) {
  return (
    <div
      className="loader-ui absolute inset-0 flex flex-col items-center justify-center px-6"
      style={{ zIndex: 20 }}
    >
      {/* Content block – centered, slightly raised */}
      <div className="flex flex-col items-center w-full max-w-md -mt-16 sm:-mt-24">
        {/* Branding */}
        <motion.p
          className="font-display text-xs uppercase tracking-[0.3em] text-red-400/90 mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.4 }}
        >
          KL University · Surabhi 2026
        </motion.p>

        {/* Percentage – larger, with glow */}
        <motion.div
          className="font-display text-5xl sm:text-6xl md:text-7xl font-bold text-white mb-4 drop-shadow-lg"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <motion.span
            className="inline-block bg-gradient-to-b from-white to-zinc-300 bg-clip-text text-transparent"
            animate={{ opacity: [0.9, 1.15, 0.9] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            {progress}%
          </motion.span>
        </motion.div>

        {/* Progress bar – thicker, more visible */}
        <motion.div
          className="w-full h-2 rounded-full bg-zinc-800/90 overflow-hidden border border-zinc-700/50 shadow-inner"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.4 }}
        >
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-red-800 via-red-600 to-red-500 shadow-lg shadow-red-500/30"
            initial={{ width: '0%' }}
            animate={{ width: `${progress}%` }}
            transition={{ type: 'tween', duration: 0.12 }}
          />
        </motion.div>

        {/* Message – clearer */}
        <motion.p
          className="mt-5 text-sm sm:text-base text-zinc-400 font-medium"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.4 }}
        >
          Taking you to Surabhi 2026…
        </motion.p>

        {/* Subtle ornament */}
        <motion.div
          className="flex items-center gap-2 mt-6 opacity-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          transition={{ delay: 0.5, duration: 0.4 }}
          aria-hidden
        >
          <span className="h-px w-6 bg-red-500/60 rounded-full" />
          <span className="w-1 h-1 rounded-full bg-red-500/70" />
          <span className="h-px w-6 bg-red-500/60 rounded-full" />
        </motion.div>
      </div>
    </div>
  );
}
