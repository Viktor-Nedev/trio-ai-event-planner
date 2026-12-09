import type { CSSProperties } from 'react';

/** Generated artwork that exists in src/assets/img is picked up at build time; anything missing falls back to SVG. */
const files = import.meta.glob('../assets/img/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const IMG: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace('.webp', ''), url]),
);

type MascotId = 'mastermind' | 'workhorse' | 'advocate';
const FILE: Record<MascotId, string> = { mastermind: 'mastermind', workhorse: 'workhorse', advocate: 'devils-advocate' };

/** True when the optional action pose for this agent has been generated. */
export const hasPose = (id: MascotId) => !!IMG[`${FILE[id]}-active`];

export function Mascot({ id, className, style, active }: { id: MascotId; className?: string; style?: CSSProperties; active?: boolean }) {
  // An optional "<name>-active" action pose is shown while that agent is working.
  const src = (active && IMG[`${FILE[id]}-active`]) || IMG[FILE[id]];
  if (src) return <img src={src} alt="" className={`mascot-img ${className ?? ''}`} style={style} draggable={false} />;
  return (
    <svg viewBox="0 0 200 220" className={`mascot-svg ${className ?? ''}`} style={style} aria-hidden>
      {id === 'mastermind' && <Owl />}
      {id === 'workhorse' && <Horse />}
      {id === 'advocate' && <Imp />}
    </svg>
  );
}

const Eye = ({ x, y, r = 15, look = 3 }: { x: number; y: number; r?: number; look?: number }) => (
  <g className="eye">
    <circle cx={x} cy={y} r={r} fill="#fff8ec" />
    <circle cx={x + look} cy={y + 1} r={r * 0.52} fill="#1b1030" />
    <circle cx={x + look + r * 0.2} cy={y - r * 0.22} r={r * 0.17} fill="#fff" />
  </g>
);

function Owl() {
  return (
    <g>
      <ellipse cx="100" cy="206" rx="52" ry="8" fill="#000" opacity=".18" />
      <path d="M60 64 L48 30 L80 52 Z M140 64 L152 30 L120 52 Z" fill="#c9731a" />
      <path d="M100 40 C152 40 168 92 166 136 C164 182 136 202 100 202 C64 202 36 182 34 136 C32 92 48 40 100 40 Z" fill="#ffb43a" />
      <path d="M100 98 C130 98 142 128 140 156 C138 184 122 196 100 196 C78 196 62 184 60 156 C58 128 70 98 100 98 Z" fill="#fff1dc" />
      <path d="M72 128 q8 6 16 0 M92 146 q8 6 16 0 M112 128 q8 6 16 0 M82 166 q8 6 16 0 M102 166 q8 6 16 0" stroke="#f0c58c" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M36 120 C18 140 22 170 44 178 C48 150 46 134 36 120 Z" fill="#e8961f" />
      <path d="M164 120 C190 112 196 92 188 80 C176 96 168 104 160 108 Z" fill="#e8961f" />
      <circle cx="76" cy="80" r="22" fill="none" stroke="#a9762d" strokeWidth="5" />
      <circle cx="124" cy="80" r="22" fill="none" stroke="#a9762d" strokeWidth="5" />
      <path d="M98 80 h4" stroke="#a9762d" strokeWidth="5" />
      <Eye x={76} y={80} r={16} />
      <Eye x={124} y={80} r={16} />
      <path d="M92 98 L108 98 L100 112 Z" fill="#ff6a4d" />
      <path d="M30 78 q-6 14 6 22" stroke="#2a1a44" strokeWidth="4" fill="none" />
      <circle cx="38" cy="102" r="5" fill="#2a1a44" />
      <rect x="128" y="150" width="58" height="16" rx="8" fill="#8fd6ff" transform="rotate(-18 157 158)" />
      <path d="M80 200 v8 M90 200 v8 M110 200 v8 M120 200 v8" stroke="#c9731a" strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

function Horse() {
  return (
    <g>
      <ellipse cx="100" cy="208" rx="56" ry="8" fill="#000" opacity=".18" />
      <path d="M58 150 C56 120 76 108 100 108 C124 108 144 120 142 150 L140 196 L60 196 Z" fill="#3fe0a5" />
      <rect x="62" y="170" width="76" height="10" fill="#8a5a2b" />
      <rect x="92" y="168" width="16" height="14" rx="3" fill="#ffb43a" />
      <path d="M78 110 L78 150 M122 110 L122 150" stroke="#27b57f" strokeWidth="6" />
      <path d="M70 34 C66 18 76 10 84 22 Z M118 22 C126 10 136 18 130 34 Z" fill="#c98b5a" />
      <path d="M100 26 C140 26 150 62 146 92 C142 118 128 134 100 134 C72 134 58 118 54 92 C50 62 60 26 100 26 Z" fill="#f6e2c4" />
      <path d="M70 104 C70 92 84 86 100 86 C116 86 130 92 130 104 C130 124 118 134 100 134 C82 134 70 124 70 104 Z" fill="#c98b5a" />
      <ellipse cx="88" cy="110" rx="5" ry="7" fill="#5a3520" />
      <ellipse cx="112" cy="110" rx="5" ry="7" fill="#5a3520" />
      <path d="M86 124 q14 10 28 0" stroke="#5a3520" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M100 26 C88 20 80 30 86 44 C92 34 96 34 100 40 C104 30 112 30 116 40 C120 28 112 20 100 26 Z" fill="#8a4b23" />
      <Eye x={80} y={66} r={13} look={2} />
      <Eye x={120} y={66} r={13} look={2} />
      <path d="M52 44 C52 14 148 14 148 44 L156 46 C160 52 40 52 44 46 Z" fill="#ff8a2a" />
      <rect x="94" y="14" width="12" height="30" rx="5" fill="#ffb43a" />
      <rect x="136" y="128" width="40" height="52" rx="6" fill="#fff1dc" transform="rotate(10 156 154)" />
      <path d="M144 142 h22 M144 152 h22 M144 162 h14" stroke="#c98b5a" strokeWidth="3" transform="rotate(10 156 154)" />
      <path d="M74 196 v10 M126 196 v10" stroke="#5a3520" strokeWidth="10" strokeLinecap="round" />
    </g>
  );
}

function Imp() {
  return (
    <g>
      <ellipse cx="96" cy="208" rx="50" ry="8" fill="#000" opacity=".18" />
      <path d="M140 170 C176 172 178 130 160 126 C170 140 166 156 150 158" stroke="#e04a35" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M152 120 l16 4 -10 12 Z" fill="#e04a35" />
      <path d="M62 52 C54 30 60 16 72 14 C68 28 72 40 80 48 Z M130 52 C138 30 132 16 120 14 C124 28 120 40 112 48 Z" fill="#fff1dc" />
      <path d="M96 40 C144 40 156 84 154 128 C152 176 128 202 96 202 C64 202 40 176 38 128 C36 84 48 40 96 40 Z" fill="#ff6a4d" />
      <path d="M78 150 l18 10 18 -10 v14 l-18 -10 -18 10 Z" fill="#1b1030" />
      <path d="M62 74 q14 -10 26 0" stroke="#7a1e14" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M106 68 q14 -14 28 -4" stroke="#7a1e14" strokeWidth="5" fill="none" strokeLinecap="round" />
      <Eye x={76} y={92} r={12} look={2} />
      <path d="M84 126 q14 8 30 -4" stroke="#7a1e14" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="122" cy="94" r="30" fill="#8fd6ff" opacity=".35" />
      <Eye x={122} y={94} r={22} look={3} />
      <circle cx="122" cy="94" r="30" fill="none" stroke="#c9922f" strokeWidth="8" />
      <path d="M144 116 L172 150" stroke="#8a5a2b" strokeWidth="12" strokeLinecap="round" />
      <rect x="22" y="132" width="10" height="44" rx="4" fill="#d81f2a" transform="rotate(-24 27 154)" />
      <path d="M76 200 v8 M116 200 v8" stroke="#c43a28" strokeWidth="9" strokeLinecap="round" />
    </g>
  );
}

const PROP_EMOJI: Record<string, string> = {
  'prop-balloon': '🎈', 'prop-ticket': '🎟️', 'prop-gift': '🎁', 'prop-calendar': '🗓️', 'prop-coins': '🪙',
  'type-fest': '🎪', 'type-workshop': '🛠️', 'type-birthday': '🎂', 'type-wedding': '💍', 'type-conference': '🎤', 'type-meetup': '☕',
};

export function Prop({ id, className, style }: { id: string; className?: string; style?: CSSProperties }) {
  const src = IMG[id];
  if (src) return <img src={src} alt="" className={`prop-img ${className ?? ''}`} style={style} draggable={false} />;
  return <span className={`prop-emoji ${className ?? ''}`} style={style} aria-hidden>{PROP_EMOJI[id] ?? '✨'}</span>;
}
