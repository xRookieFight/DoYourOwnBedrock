export function DefaultPanoramaScene() {
  return (
    <svg
      viewBox="0 0 3840 1080"
      width="3840"
      height="1080"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      style={{ display: 'block', width: '3840px', height: '1080px', flex: '0 0 3840px' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4f8de3" />
          <stop offset="48%" stopColor="#85bcf4" />
          <stop offset="76%" stopColor="#c5e3fb" />
          <stop offset="100%" stopColor="#e5f0d8" />
        </linearGradient>
        <linearGradient id="mc-sun-glow" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#fff7c2" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#ffd77a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="mc-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2f74b5" />
          <stop offset="100%" stopColor="#1e4f82" />
        </linearGradient>
      </defs>

      <rect width="3840" height="1080" fill="url(#mc-sky)" />

      {/* Square voxel sun */}
      <rect x="2720" y="110" width="160" height="160" fill="url(#mc-sun-glow)" opacity="0.55" />
      <rect x="2756" y="146" width="88" height="88" fill="#fff9d6" />
      <rect x="2768" y="158" width="64" height="64" fill="#ffffff" />

      {/* Blocky drifting clouds (tiled symmetrically near left and right edges for seamless loop) */}
      <g fill="#ffffff" opacity="0.88">
        <rect x="120" y="130" width="240" height="36" />
        <rect x="168" y="106" width="144" height="24" />
        <rect x="640" y="190" width="320" height="40" />
        <rect x="700" y="162" width="190" height="28" />
        <rect x="1280" y="120" width="280" height="36" />
        <rect x="1340" y="96" width="160" height="24" />
        <rect x="1920" y="176" width="340" height="40" />
        <rect x="2000" y="148" width="180" height="28" />
        <rect x="2420" y="124" width="200" height="32" />
        <rect x="3120" y="168" width="300" height="38" />
        <rect x="3180" y="142" width="170" height="26" />
        <rect x="3600" y="130" width="240" height="36" />
      </g>
      <g fill="#d5e7f8" opacity="0.72">
        <rect x="120" y="166" width="240" height="12" />
        <rect x="640" y="230" width="320" height="14" />
        <rect x="1280" y="156" width="280" height="12" />
        <rect x="1920" y="216" width="340" height="14" />
        <rect x="3120" y="206" width="300" height="12" />
      </g>

      {/* Distant misty blocky mountain range */}
      <g fill="#7fa2bf">
        <rect x="0" y="520" width="220" height="260" />
        <rect x="140" y="460" width="200" height="320" />
        <rect x="280" y="410" width="180" height="370" />
        <rect x="420" y="470" width="240" height="310" />
        <rect x="760" y="510" width="220" height="270" />
        <rect x="920" y="420" width="210" height="360" />
        <rect x="1080" y="370" width="180" height="410" />
        <rect x="1220" y="450" width="260" height="330" />
        <rect x="1640" y="500" width="240" height="280" />
        <rect x="1820" y="430" width="220" height="350" />
        <rect x="2000" y="490" width="260" height="290" />
        <rect x="2400" y="520" width="240" height="260" />
        <rect x="2560" y="440" width="200" height="340" />
        <rect x="2720" y="490" width="260" height="290" />
        <rect x="3080" y="460" width="220" height="320" />
        <rect x="3240" y="390" width="190" height="390" />
        <rect x="3400" y="460" width="240" height="320" />
        <rect x="3620" y="520" width="220" height="260" />
      </g>

      {/* Snow caps on high peaks */}
      <g fill="#eef6fc">
        <rect x="280" y="410" width="180" height="36" />
        <rect x="310" y="446" width="120" height="20" />
        <rect x="1080" y="370" width="180" height="42" />
        <rect x="1110" y="412" width="110" height="24" />
        <rect x="3240" y="390" width="190" height="38" />
        <rect x="3270" y="428" width="120" height="20" />
      </g>

      {/* Midground pine forest hills */}
      <g fill="#4f7c4a">
        <rect x="0" y="620" width="520" height="220" />
        <rect x="200" y="580" width="320" height="260" />
        <rect x="520" y="650" width="440" height="190" />
        <rect x="960" y="600" width="520" height="240" />
        <rect x="1160" y="560" width="260" height="280" />
        <rect x="1480" y="640" width="520" height="200" />
        <rect x="2000" y="610" width="480" height="230" />
        <rect x="2480" y="650" width="460" height="190" />
        <rect x="2940" y="590" width="480" height="250" />
        <rect x="3420" y="620" width="420" height="220" />
      </g>

      {/* Water valley */}
      <rect x="0" y="760" width="3840" height="320" fill="url(#mc-water)" />
      <g fill="#4a93d4" opacity="0.45">
        <rect x="240" y="790" width="180" height="14" />
        <rect x="780" y="830" width="220" height="14" />
        <rect x="1460" y="804" width="260" height="14" />
        <rect x="2180" y="844" width="200" height="14" />
        <rect x="2720" y="786" width="280" height="16" />
        <rect x="3340" y="824" width="220" height="14" />
      </g>

      {/* Foreground stepped voxel grass and dirt cliffs */}
      <g>
        {/* Left/Right seamless ridge */}
        <rect x="0" y="740" width="380" height="340" fill="#6b4b32" />
        <rect x="0" y="740" width="380" height="34" fill="#599837" />
        <rect x="0" y="740" width="380" height="12" fill="#72b546" />
        <rect x="380" y="810" width="260" height="270" fill="#60432c" />
        <rect x="380" y="810" width="260" height="32" fill="#528e33" />

        {/* Central terraced island */}
        <rect x="860" y="790" width="420" height="290" fill="#6b4b32" />
        <rect x="860" y="790" width="420" height="34" fill="#5b9c39" />
        <rect x="940" y="740" width="260" height="50" fill="#6b4b32" />
        <rect x="940" y="740" width="260" height="26" fill="#6eb043" />

        {/* Right wooded headland */}
        <rect x="1660" y="760" width="520" height="320" fill="#62452e" />
        <rect x="1660" y="760" width="520" height="34" fill="#569436" />
        <rect x="1780" y="704" width="280" height="56" fill="#62452e" />
        <rect x="1780" y="704" width="280" height="26" fill="#6db044" />

        {/* Far-right bluff matching left edge height */}
        <rect x="2620" y="800" width="460" height="280" fill="#674830" />
        <rect x="2620" y="800" width="460" height="34" fill="#5a9938" />
        <rect x="3300" y="775" width="240" height="305" fill="#60432c" />
        <rect x="3300" y="775" width="240" height="30" fill="#528e33" />
        <rect x="3460" y="740" width="380" height="340" fill="#6b4b32" />
        <rect x="3460" y="740" width="380" height="34" fill="#599837" />
        <rect x="3460" y="740" width="380" height="12" fill="#72b546" />
      </g>

      {/* Blocky voxel oak and spruce trees */}
      {[
        { x: 140, y: 740, type: 'oak' },
        { x: 990, y: 740, type: 'spruce' },
        { x: 1120, y: 740, type: 'oak' },
        { x: 1840, y: 704, type: 'spruce' },
        { x: 1960, y: 704, type: 'oak' },
        { x: 2740, y: 800, type: 'oak' },
        { x: 2920, y: 800, type: 'spruce' },
        { x: 3600, y: 740, type: 'oak' },
      ].map((tree) =>
        tree.type === 'oak' ? (
          <g key={`${tree.x}-${tree.y}`}>
            <rect x={tree.x - 16} y={tree.y - 96} width="32" height="96" fill="#593c24" />
            <rect x={tree.x - 64} y={tree.y - 168} width="128" height="80" fill="#3b7a2c" />
            <rect x={tree.x - 44} y={tree.y - 208} width="88" height="44" fill="#4f993a" />
            <rect x={tree.x - 44} y={tree.y - 168} width="44" height="36" fill="#61ad47" opacity="0.65" />
          </g>
        ) : (
          <g key={`${tree.x}-${tree.y}`}>
            <rect x={tree.x - 14} y={tree.y - 84} width="28" height="84" fill="#4a321e" />
            <rect x={tree.x - 56} y={tree.y - 124} width="112" height="48" fill="#2c5938" />
            <rect x={tree.x - 42} y={tree.y - 172} width="84" height="48" fill="#346943" />
            <rect x={tree.x - 24} y={tree.y - 216} width="48" height="44" fill="#3e7c50" />
          </g>
        ),
      )}

      {/* Subtle atmospheric horizon haze */}
      <rect x="0" y="640" width="3840" height="120" fill="#d9eeff" opacity="0.16" />
    </svg>
  );
}

export function VoxelAvatar({ width, height }: { width: number; height: number }) {
  return (
    <svg
      viewBox="0 0 160 280"
      style={{
        width: '100%',
        height: '100%',
        maxWidth: `${width}px`,
        maxHeight: `${height}px`,
        display: 'block',
        filter: 'drop-shadow(0 18px 20px rgba(0, 0, 0, 0.45))',
      }}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Ground shadow pedestal */}
      <ellipse cx="80" cy="258" rx="54" ry="12" fill="rgba(0, 0, 0, 0.36)" />

      {/* Legs */}
      <rect x="52" y="172" width="26" height="78" fill="#2c313e" />
      <rect x="82" y="172" width="26" height="78" fill="#222630" />
      <rect x="52" y="236" width="26" height="14" fill="#4e3828" />
      <rect x="82" y="236" width="26" height="14" fill="#3f2d20" />

      {/* Torso */}
      <rect x="48" y="96" width="64" height="78" fill="#2f7d4a" />
      <rect x="48" y="96" width="64" height="10" fill="#42985c" />
      <rect x="98" y="96" width="14" height="78" fill="#24623a" />
      <rect x="48" y="156" width="64" height="10" fill="#48362a" />
      <rect x="74" y="156" width="12" height="10" fill="#dab44a" />

      {/* Left arm */}
      <rect x="24" y="96" width="24" height="36" fill="#2f7d4a" />
      <rect x="24" y="132" width="24" height="46" fill="#e0b892" />
      <rect x="24" y="96" width="6" height="36" fill="#42985c" />

      {/* Right arm */}
      <rect x="112" y="96" width="24" height="36" fill="#24623a" />
      <rect x="112" y="132" width="24" height="46" fill="#cca27c" />

      {/* Head */}
      <rect x="48" y="32" width="64" height="64" fill="#e0b892" />
      <rect x="98" y="32" width="14" height="64" fill="#cca27c" />

      {/* Hair */}
      <rect x="48" y="32" width="64" height="16" fill="#2c2634" />
      <rect x="48" y="48" width="10" height="10" fill="#2c2634" />
      <rect x="102" y="48" width="10" height="10" fill="#221d29" />

      {/* Eyes */}
      <rect x="58" y="58" width="14" height="8" fill="#f2f4f8" />
      <rect x="65" y="58" width="7" height="8" fill="#2a9460" />
      <rect x="88" y="58" width="14" height="8" fill="#f2f4f8" />
      <rect x="88" y="58" width="7" height="8" fill="#2a9460" />

      {/* Subtle mouth */}
      <rect x="72" y="76" width="16" height="4" fill="#b48a6a" />
    </svg>
  );
}

export function VoxelCardArt() {
  return (
    <svg
      viewBox="0 0 320 140"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      style={{ width: '100%', height: '100%', display: 'block' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mc-card-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3c5a" />
          <stop offset="100%" stopColor="#35688f" />
        </linearGradient>
      </defs>
      <rect width="320" height="140" fill="url(#mc-card-sky)" />
      <rect x="240" y="18" width="32" height="32" fill="#ffe694" />
      <rect x="30" y="28" width="64" height="14" fill="#ffffff" opacity="0.45" />
      <rect x="140" y="20" width="78" height="16" fill="#ffffff" opacity="0.35" />
      <rect x="0" y="88" width="140" height="52" fill="#386b35" />
      <rect x="110" y="74" width="130" height="66" fill="#4c8c3d" />
      <rect x="210" y="84" width="110" height="56" fill="#2e5932" />
      <rect x="148" y="42" width="24" height="32" fill="#583c24" />
      <rect x="128" y="24" width="64" height="28" fill="#5da642" />
    </svg>
  );
}
