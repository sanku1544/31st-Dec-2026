import { useMemo } from 'react';

const MOOD_EMOJIS = {
  default: ['💖', '💕', '🌸', '✨', '💗', '💌'],
  yes: ['😊', '🥰', '💖', '🎉', '✨', '💘', '🌹'],
  no: ['🥺', '💭', '🌙', '☁️', '💜', '🫂'],
  friends: ['🤝', '😊', '🌼', '✨', '☕', '💛'],
  more: ['😏', '💕', '✨', '🦋', '💫', '💖'],
  opinion: ['💭', '🌸', '✍️', '✨', '🦋', '💜'],
};

const FLOAT_SEEDS = [
  { left: 4, size: 1.35, duration: 13, delay: 0.2 },
  { left: 11, size: 1.05, duration: 16, delay: 4.1 },
  { left: 19, size: 1.55, duration: 14, delay: 1.8 },
  { left: 26, size: 1.1, duration: 18, delay: 7.2 },
  { left: 34, size: 1.3, duration: 15, delay: 3.0 },
  { left: 42, size: 0.95, duration: 19, delay: 8.5 },
  { left: 49, size: 1.5, duration: 12, delay: 0.8 },
  { left: 57, size: 1.15, duration: 17, delay: 5.4 },
  { left: 65, size: 1.4, duration: 14, delay: 2.3 },
  { left: 73, size: 1.0, duration: 16, delay: 6.7 },
  { left: 81, size: 1.6, duration: 13, delay: 1.1 },
  { left: 88, size: 1.2, duration: 18, delay: 4.8 },
  { left: 94, size: 1.3, duration: 15, delay: 9.0 },
  { left: 29, size: 1.25, duration: 17, delay: 10.4 },
  { left: 69, size: 1.1, duration: 15, delay: 11.2 },
];

const SPARKLES = [
  { top: 12, left: 16, delay: 0, duration: 3.2 },
  { top: 20, left: 84, delay: 0.8, duration: 2.8 },
  { top: 38, left: 9, delay: 1.5, duration: 3.6 },
  { top: 44, left: 91, delay: 0.4, duration: 3.0 },
  { top: 68, left: 18, delay: 2.1, duration: 3.4 },
  { top: 76, left: 80, delay: 1.1, duration: 2.9 },
  { top: 14, left: 52, delay: 1.9, duration: 3.8 },
  { top: 84, left: 46, delay: 0.6, duration: 3.1 },
];

export default function AmbientBackground({ mood = 'default' }) {
  const floaters = useMemo(() => {
    const palette = MOOD_EMOJIS[mood] || MOOD_EMOJIS.default;
    return FLOAT_SEEDS.map((seed, index) => ({
      ...seed,
      id: index,
      emoji: palette[index % palette.length],
    }));
  }, [mood]);

  return (
    <div className="ambient-layer" data-mood={mood} aria-hidden="true">
      <div className="ambient-orb orb-1" />
      <div className="ambient-orb orb-2" />
      <div className="ambient-orb orb-3" />

      {SPARKLES.map((s, i) => (
        <span
          key={i}
          className="ambient-sparkle"
          style={{
            top: `${s.top}%`,
            left: `${s.left}%`,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}

      {floaters.map((item) => (
        <span
          key={`${mood}-${item.id}`}
          className="ambient-floater"
          style={{
            left: `${item.left}%`,
            fontSize: `${item.size}rem`,
            animationDuration: `${item.duration}s`,
            animationDelay: `${item.delay}s`,
          }}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
}
