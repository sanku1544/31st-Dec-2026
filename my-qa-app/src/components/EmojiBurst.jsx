import { motion, AnimatePresence } from 'framer-motion';

export default function EmojiBurst({ bursts }) {
  return (
    <div className="burst-layer" aria-hidden="true">
      <AnimatePresence>
        {bursts.map((particle) => (
          <motion.span
            key={particle.id}
            className="burst-emoji"
            initial={{
              left: `${particle.startX}%`,
              top: `${particle.startY}%`,
              opacity: 0,
              scale: 0.4,
              rotate: particle.rotateStart,
            }}
            animate={{
              left: `${particle.endX}%`,
              top: `${particle.endY}%`,
              opacity: [0, 1, 1, 0],
              scale: [0.4, particle.scale, particle.scale * 0.9, 0.5],
              rotate: particle.rotateEnd,
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: particle.duration,
              delay: particle.delay,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ fontSize: `${particle.fontSize}rem` }}
          >
            {particle.emoji}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}
