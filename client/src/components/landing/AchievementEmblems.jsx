import { useId } from "react";

/**
 * Bespoke forest-green and antique-gold inline SVG emblems paired with each
 * Achievements carousel slide (clapperboard, laurel handshake, trophy, medal, chronometer).
 */

function LaurelBranch({ flip = false }) {
  const leafPairs = [
    { x: 24, y: 82, r: 34 },
    { x: 18, y: 69, r: 22 },
    { x: 15, y: 56, r: 10 },
    { x: 16, y: 42, r: -4 },
    { x: 21, y: 29, r: -18 },
    { x: 29, y: 18, r: -34 }
  ];

  return (
    <g transform={flip ? "translate(160, 0) scale(-1, 1)" : undefined}>
      {/* Graceful curved stem */}
      <path
        d="M36,92 C21,76 14,56 17,36 C19,25 25,16 33,10"
        fill="none"
        stroke="#B38C3F"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {leafPairs.map((leaf, i) => (
        <g key={i} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.r})`}>
          <path
            d="M0,0 C-5,-4 -9,-10 -5,-16 C-1,-11 3,-5 0,0 Z"
            fill="#C7A24E"
            opacity="0.92"
          />
          <path
            d="M0,1 C5,-2 11,-6 10,-12 C5,-10 1,-5 0,1 Z"
            fill="#A88235"
            opacity="0.88"
          />
        </g>
      ))}
    </g>
  );
}

export function MetricGoldSwoosh({ showSparkle = true }) {
  const uid = useId().replace(/:/g, "");
  const gradId = `achv-swoosh-${uid}`;

  return (
    <svg
      viewBox="0 0 180 62"
      aria-hidden="true"
      className="pointer-events-none absolute -top-2 -left-2 sm:-left-3 w-[112%] h-[118%] overflow-visible"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="90%" x2="100%" y2="10%">
          <stop offset="0%" stopColor="#C59B43" stopOpacity="0" />
          <stop offset="32%" stopColor="#C59B43" stopOpacity="0.58" />
          <stop offset="80%" stopColor="#DFBA63" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#C59B43" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <path
        d="M14,50 C52,55 112,50 152,29 C170,19 166,7 146,8"
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {showSparkle && (
        <path
          d="M148,13 L150,18 L155,20 L150,22 L148,27 L146,22 L141,20 L146,18 Z"
          fill="#CFA64B"
          opacity="0.88"
        />
      )}
    </svg>
  );
}

export function AchievementEmblem({ kind }) {
  const uid = useId().replace(/:/g, "");
  const clapId = `achv-clap-${uid}`;
  const trophyId = `achv-trophy-${uid}`;
  const medalId = `achv-medal-${uid}`;

  switch (kind) {
    case "clapperboard":
      return (
        <svg viewBox="0 0 130 112" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={clapId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#5C6F3B" />
              <stop offset="100%" stopColor="#3B4D29" />
            </linearGradient>
          </defs>
          {/* Open tilted upper clapper arm */}
          <g transform="rotate(-17 20 38)">
            <rect x="16" y="22" width="88" height="16" rx="4" fill="#3D4E2B" />
            <polygon points="28,22 39,22 31,38 20,38" fill="#F7F4EC" />
            <polygon points="49,22 60,22 52,38 41,38" fill="#F7F4EC" />
            <polygon points="70,22 81,22 73,38 62,38" fill="#F7F4EC" />
            <polygon points="91,22 100,22 94,38 83,38" fill="#F7F4EC" />
          </g>
          {/* Main slate body */}
          <rect x="16" y="42" width="94" height="58" rx="8" fill={`url(#${clapId})`} />
          {/* Top bar divider */}
          <rect x="16" y="42" width="94" height="14" rx="4" fill="#465930" />
          <polygon points="28,42 38,42 46,56 36,56" fill="#F7F4EC" opacity="0.92" />
          <polygon points="50,42 60,42 68,56 58,56" fill="#F7F4EC" opacity="0.92" />
          <polygon points="72,42 82,42 90,56 80,56" fill="#F7F4EC" opacity="0.92" />
          {/* Hinge gold rivets */}
          <circle cx="22" cy="49" r="2.2" fill="#D5B260" />
          <circle cx="22" cy="40" r="1.8" fill="#D5B260" />
          {/* Play symbol */}
          <polygon points="56,66 56,88 76,77" fill="#F7F4EC" opacity="0.94" />
        </svg>
      );

    case "handshake":
      return (
        <svg viewBox="0 0 160 110" className="w-full h-full" aria-hidden="true">
          <LaurelBranch />
          <LaurelBranch flip />
          {/* Radiant spark lines above handshake */}
          <line x1="80" y1="16" x2="80" y2="25" stroke="#B68F42" strokeWidth="2" strokeLinecap="round" />
          <line x1="65" y1="20" x2="70" y2="27" stroke="#53663B" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="95" y1="20" x2="90" y2="27" stroke="#53663B" strokeWidth="1.8" strokeLinecap="round" />
          {/* Handshake emblem in forest green */}
          <g fill="none" stroke="#2D412E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M40,48 L56,42 L72,46 C76,42 84,42 89,46 L104,42 L120,48" />
            <path d="M36,62 L49,68 L57,72" />
            <path d="M124,62 L111,68 L98,74" />
            <path d="M74,47 L63,56 C61,58 61,61 64,62 C66,64 69,63 72,61 L82,53" fill="#F7F4EC" />
            <path d="M84,54 L99,66 C101,68 100,72 97,73 C94,75 91,73 88,71 L79,63" />
            <path d="M90,69 C92,72 90,76 87,77 C84,78 81,76 79,74 L72,67" />
            <path d="M82,74 C83,77 81,80 78,80 C76,81 73,79 71,76 L66,72" />
            <path d="M58,69 C60,67 63,67 65,69 C66,71 66,74 63,76 C61,77 58,76 57,74" fill="#F7F4EC" />
            <path d="M64,74 C66,72 69,72 70,74 C72,76 71,79 69,80 C66,81 64,80 63,78" fill="#F7F4EC" />
          </g>
        </svg>
      );

    case "trophy":
      return (
        <svg viewBox="0 0 160 112" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={trophyId} x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#F5DE93" />
              <stop offset="48%" stopColor="#CA9B3E" />
              <stop offset="100%" stopColor="#8E661F" />
            </linearGradient>
          </defs>
          <LaurelBranch />
          <LaurelBranch flip />
          {/* Left & Right handles */}
          <path
            d="M58,29 C45,29 43,49 59,54"
            fill="none"
            stroke="#BD913B"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M102,29 C115,29 117,49 101,54"
            fill="none"
            stroke="#BD913B"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Trophy bowl */}
          <path
            d="M56,22 L104,22 L100,48 C98,62 90,71 80,71 C70,71 62,62 60,48 Z"
            fill={`url(#${trophyId})`}
          />
          {/* Top rim ellipse */}
          <ellipse cx="80" cy="22" rx="24" ry="3.5" fill="#F6E3A1" stroke="#B68A35" strokeWidth="1" />
          {/* Stem & collar */}
          <rect x="75" y="70" width="10" height="14" rx="2" fill="#B58934" />
          <ellipse cx="80" cy="84" rx="14" ry="3.5" fill="#D5AE56" />
          {/* Plinth base */}
          <rect x="61" y="86" width="38" height="11" rx="2.5" fill="#2A3929" />
          <rect x="70" y="89.5" width="20" height="4" rx="1" fill="#D7B15A" />
          {/* Subtle upper star glint */}
          <path d="M92,11 L93.5,14.5 L97,16 L93.5,17.5 L92,21 L90.5,17.5 L87,16 L90.5,14.5 Z" fill="#E3BD61" />
        </svg>
      );

    case "medal":
      return (
        <svg viewBox="0 0 160 112" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={medalId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F2D785" />
              <stop offset="55%" stopColor="#C89B3F" />
              <stop offset="100%" stopColor="#946D24" />
            </linearGradient>
          </defs>
          <LaurelBranch />
          <LaurelBranch flip />
          {/* Dangling forest-olive ribbons */}
          <polygon points="68,62 56,96 67,90 73,99 80,66" fill="#465D36" />
          <polygon points="92,62 104,96 93,90 87,99 80,66" fill="#2F4428" />
          {/* Scalloped gold medal perimeter */}
          <circle cx="80" cy="46" r="24" fill={`url(#${medalId})`} />
          <circle cx="80" cy="46" r="19" fill="#F7F4EC" stroke="#B68B37" strokeWidth="1.6" />
          <circle cx="80" cy="46" r="16" fill="none" stroke="#DFBD69" strokeWidth="0.9" strokeDasharray="2 2" />
          {/* Embossed gold center star */}
          <polygon
            points="80,33 83.8,41.2 92.6,42.3 86.1,48.3 87.8,57.1 80,52.8 72.2,57.1 73.9,48.3 67.4,42.3 76.2,41.2"
            fill="#C79B3F"
            stroke="#9B7426"
            strokeWidth="0.8"
          />
        </svg>
      );

    case "clock":
      return (
        <svg viewBox="0 0 156 110" className="w-full h-full" aria-hidden="true">
          {/* Speed motion trailing lines */}
          <g strokeLinecap="round">
            <line x1="18" y1="38" x2="54" y2="38" stroke="#8C9975" strokeWidth="2.4" opacity="0.6" />
            <line x1="10" y1="52" x2="48" y2="52" stroke="#53663B" strokeWidth="2.6" opacity="0.72" />
            <line x1="22" y1="66" x2="50" y2="66" stroke="#C59B43" strokeWidth="2.4" opacity="0.72" />
            <line x1="30" y1="79" x2="56" y2="79" stroke="#8C9975" strokeWidth="2.2" opacity="0.55" />
          </g>
          {/* Stopwatch stem & gold collar */}
          <rect x="92" y="13" width="14" height="5" rx="2" fill="#465930" />
          <rect x="96" y="18" width="6" height="6" fill="#C79F49" />
          {/* Clock outer olive ring */}
          <circle cx="99" cy="57" r="34" fill="#4D5F33" />
          <circle cx="99" cy="57" r="27.5" fill="#F7F4EC" />
          {/* Cardinal ticks */}
          <line x1="99" y1="33" x2="99" y2="37" stroke="#263D2D" strokeWidth="2" strokeLinecap="round" />
          <line x1="99" y1="77" x2="99" y2="81" stroke="#263D2D" strokeWidth="2" strokeLinecap="round" />
          <line x1="75" y1="57" x2="79" y2="57" stroke="#263D2D" strokeWidth="2" strokeLinecap="round" />
          <line x1="119" y1="57" x2="123" y2="57" stroke="#263D2D" strokeWidth="2" strokeLinecap="round" />
          {/* Hands & gold center pin */}
          <line x1="99" y1="57" x2="99" y2="41" stroke="#263D2D" strokeWidth="3" strokeLinecap="round" />
          <line x1="99" y1="57" x2="112" y2="66" stroke="#263D2D" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="99" cy="57" r="3" fill="#C79F49" />
        </svg>
      );

    default:
      return null;
  }
}
