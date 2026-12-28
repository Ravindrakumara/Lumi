interface HeroWaveProps {
  /** Chat's hero is slightly taller (220 viewBox units) than Lessons'
   * (200) in the mockup - controls both the wave curve and how far down
   * the gradient rect extends. */
  height?: 200 | 220;
}

/** The greeting banner's background: a sunny sky with two teal hills. Purely decorative,
 * absolutely positioned behind the banner's real content. */
export function HeroWave({ height = 220 }: HeroWaveProps) {
  return (
    <svg
      viewBox={`0 0 1000 ${height}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <rect width="1000" height={height} className="fill-sky" />
      <path
        d={`M0,${height - 55} C160,${height - 110} 320,${height - 80} 430,${height - 60} S720,${height - 115} 1000,${height - 80} L1000,${height} L0,${height} Z`}
        className="fill-hill-far"
        opacity="0.55"
      />
      <path
        d={`M0,${height - 28} C220,${height - 68} 360,${height - 25} 540,${height - 32} S840,${height - 72} 1000,${height - 45} L1000,${height} L0,${height} Z`}
        className="fill-hill-far"
        opacity="0.45"
      />
    </svg>
  );
}

/** The waving mascot illustration on the Chat hero, same SVG paths as the
 * mockup's Main.dc.html. */
export function HeroMascot({ size = 128 }: { size?: number }) {
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} className="relative z-10 shrink-0" aria-hidden="true">
      <path
        d="M96 16h46a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10h-9l-8 14-6-14h-23a10 10 0 0 1-10-10V26a10 10 0 0 1 10-10z"
        fill="#ffffff"
      />
      <circle cx="111" cy="39" r="3.6" fill="#17695f" />
      <circle cx="126" cy="39" r="3.6" fill="#17695f" />
      <circle cx="141" cy="39" r="3.6" fill="#17695f" />
      <path d="M38 158c0-27 18-44 39-44s39 17 39 44" fill="#ffffff" />
      <path d="M112 122c11-4 20-15 20-26" stroke="#f4c095" strokeWidth="12" fill="none" strokeLinecap="round" />
      <circle cx="77" cy="82" r="29" fill="#f4c095" />
      <path
        d="M50 76a27 27 0 0 1 54 0c0-4-3-9-9-11-6 6-15 7-23 5-8 4-15 2-17-4-3 4-5 7-5 10z"
        fill="#3f2a1a"
      />
      <circle cx="68" cy="84" r="3" fill="#2c2c33" />
      <circle cx="87" cy="84" r="3" fill="#2c2c33" />
      <path d="M67 94c4 5 15 5 19 0" stroke="#c2410c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** The seated-with-laptop mascot on the Lessons hero, same SVG paths as
 * the mockup's Lessons.dc.html. */
export function HeroMascotLessons({ size = 104 }: { size?: number }) {
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} className="relative z-10 shrink-0" aria-hidden="true">
      <rect x="42" y="98" width="76" height="10" rx="3" fill="#ffffff" opacity="0.9" />
      <path d="M42 98 L80 78 L118 98 L80 108 Z" fill="#ffffff" />
      <path d="M80 78 L80 108" stroke="#d5efea" strokeWidth="1.4" />
      <circle cx="80" cy="52" r="26" fill="#f4c095" />
      <path
        d="M56 47a24 24 0 0 1 48 0c0-4-3-8-8-10-5 5-13 6-20 4-7 4-13 2-15-3-3 3-5 6-5 9z"
        fill="#3f2a1a"
      />
      <circle cx="72" cy="53" r="2.6" fill="#2c2c33" />
      <circle cx="88" cy="53" r="2.6" fill="#2c2c33" />
      <path d="M71 61c3 4 13 4 16 0" stroke="#c2410c" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
