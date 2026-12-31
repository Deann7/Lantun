import { cn } from "@/lib/utils";

export const KIKI_POSES = [
  "idle",
  "wave",
  "sing",
  "listen",
  "tap",
  "cheer",
  "rest",
] as const;
export type KikiPose = (typeof KIKI_POSES)[number];

interface KikiProps {
  pose?: KikiPose;
  className?: string;
  /** Accessible name. Omit when Kiki is purely decorative. */
  label?: string;
}

const INK = "#3B2A1A";

function Sparkle({
  x,
  y,
  n,
  size = 7,
}: {
  x: number;
  y: number;
  n: number;
  size?: number;
}) {
  const s = size;
  return (
    <path
      className="kiki-sparkle"
      style={{ "--n": n } as React.CSSProperties}
      d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z`}
      fill="#F9C846"
      stroke="#E8A32E"
      strokeWidth="1"
    />
  );
}

function Note({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g className="kiki-note" style={{ "--n": n } as React.CSSProperties}>
      <path
        d={`M${x + 8} ${y} V${y - 16} l9 -3`}
        fill="none"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <ellipse cx={x + 5} cy={y} rx="5" ry="4" fill={INK} />
    </g>
  );
}

/**
 * Kiki the canary, built from the official artwork (idle, happy and cheer frames) as separate
 * layers. Poses only change which layers move; reduced motion leaves a still pose.
 */
export function Kiki({ pose = "idle", className, label }: KikiProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-pose={pose}
      className={cn("kiki size-16 shrink-0 overflow-visible", className)}
    >
      <ellipse
        className="kiki-part kiki-shadow"
        cx="100"
        cy="188"
        rx="46"
        ry="6"
        fill="#5A3A1E"
        opacity="0.12"
      />

      <g className="kiki-part kiki-all">
        <g fill="#E8832E">
          <path
            className="kiki-part kiki-foot-l"
            d="M84 170 q-2 12 -10 16 h22 q-6 -4 -6 -16z"
          />
          <path d="M116 170 q2 12 10 16 h-22 q6 -4 6 -16z" />
        </g>

        <path
          className="kiki-part kiki-wing-l"
          d="M48 108 C30 114 26 138 40 150 C52 146 58 128 56 112Z"
          fill="#EDB22E"
        />
        <path
          className="kiki-part kiki-wing-r"
          d="M152 108 C170 114 174 138 160 150 C148 146 142 128 144 112Z"
          fill="#EDB22E"
        />

        <path d="M95 34 C88 20 98 12 102 24 C106 12 118 18 108 34Z" fill="#F9C846" />
        <path
          d="M100 30 C142 30 160 64 160 102 C160 148 134 174 100 174 C66 174 40 148 40 102 C40 64 58 30 100 30Z"
          fill="#F9C846"
        />
        <ellipse cx="78" cy="62" rx="18" ry="10" fill="#FFF3C4" opacity="0.6" />
        <ellipse cx="100" cy="140" rx="36" ry="26" fill="#FFE28F" />
        <path d="M56 120 Q100 140 144 120 L144 131 Q100 152 56 131Z" fill="#6FBF9B" />
        <path d="M118 136 L132 162 L112 156Z" fill="#5AAE89" />

        <g className="kiki-part kiki-eyes-open">
          <circle cx="82" cy="88" r="7" fill={INK} />
          <circle cx="118" cy="88" r="7" fill={INK} />
          <circle cx="84.5" cy="85.5" r="2.4" fill="#fff" />
          <circle cx="120.5" cy="85.5" r="2.4" fill="#fff" />
        </g>
        <g
          className="kiki-eyes-happy"
          stroke={INK}
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M74 90 q8 -9 16 0" />
          <path d="M110 90 q8 -9 16 0" />
        </g>

        <ellipse cx="68" cy="104" rx="9" ry="5.5" fill="#F4A38C" opacity="0.55" />
        <ellipse cx="132" cy="104" rx="9" ry="5.5" fill="#F4A38C" opacity="0.55" />
        <path
          className="kiki-part kiki-beak"
          d="M91 99 Q100 93 109 99 Q100 111 91 99Z"
          fill="#F28C38"
        />
      </g>

      <g className="kiki-fx kiki-fx-notes">
        <Note x={152} y={44} n={0} />
        <Note x={166} y={66} n={1} />
      </g>

      <g
        className="kiki-fx kiki-fx-waves"
        fill="none"
        stroke={INK}
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path
          className="kiki-wave"
          style={{ "--n": 0 } as React.CSSProperties}
          d="M168 76 q8 12 0 24"
        />
        <path
          className="kiki-wave"
          style={{ "--n": 1 } as React.CSSProperties}
          d="M180 64 q16 24 0 48"
        />
      </g>

      <g className="kiki-fx kiki-fx-zzz" fill={INK} fontSize="20" fontWeight="800">
        <text
          className="kiki-z"
          style={{ "--n": 0 } as React.CSSProperties}
          x="156"
          y="52"
        >
          z
        </text>
        <text
          className="kiki-z"
          style={{ "--n": 1 } as React.CSSProperties}
          x="170"
          y="34"
          fontSize="15"
        >
          z
        </text>
      </g>

      <g className="kiki-fx kiki-fx-sparkles">
        <Sparkle x={26} y={50} n={0} />
        <Sparkle x={176} y={40} n={1} size={9} />
        <Sparkle x={168} y={104} n={2} size={6} />
        <Sparkle x={36} y={20} n={3} size={5} />
      </g>
    </svg>
  );
}
