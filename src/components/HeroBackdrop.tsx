export default function HeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="hero-base absolute inset-0" />

      <div className="hero-glow hero-glow--emerald absolute -left-40 -top-40 h-[38rem] w-[38rem]" />
      <div className="hero-glow hero-glow--cyan absolute -right-36 -top-32 h-[34rem] w-[34rem]" />
      <div className="hero-glow hero-glow--card absolute right-[-2%] top-[2%] h-[48rem] w-[50rem]" />

      <div className="hero-grid absolute inset-0" />
      <div className="hero-grid hero-grid--coarse absolute inset-0" />

      <div className="hero-curves absolute inset-0">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="none" className="h-full w-full">
          <defs>
            <linearGradient id="hero-curve-a" x1="0" y1="0.15" x2="1" y2="0.85">
              <stop
                offset="0"
                style={{ stopColor: "rgb(var(--hero-emerald))", stopOpacity: 0.9 }}
              />
              <stop
                offset="0.55"
                style={{ stopColor: "rgb(var(--hero-cyan))", stopOpacity: 0.65 }}
              />
              <stop
                offset="1"
                style={{ stopColor: "rgb(var(--hero-emerald))", stopOpacity: 0.12 }}
              />
            </linearGradient>
            <linearGradient id="hero-curve-b" x1="1" y1="0" x2="0" y2="1">
              <stop
                offset="0"
                style={{ stopColor: "rgb(var(--hero-cyan))", stopOpacity: 0.7 }}
              />
              <stop
                offset="1"
                style={{ stopColor: "rgb(var(--hero-emerald))", stopOpacity: 0.08 }}
              />
            </linearGradient>
          </defs>

          <g fill="none" strokeLinecap="round">
            <path
              d="M -120 640 C 220 470, 430 720, 780 610 S 1230 380, 1560 530"
              stroke="url(#hero-curve-a)"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
              opacity={0.95}
            />
            <path
              d="M -120 692 C 260 540, 470 792, 840 682 S 1260 470, 1560 612"
              stroke="url(#hero-curve-b)"
              strokeWidth={1}
              strokeDasharray="0.5 14"
              vectorEffect="non-scaling-stroke"
              opacity={0.85}
            />
            <path
              d="M 1120 -100 C 1020 160, 1220 300, 1120 540 S 1010 800, 1080 1020"
              stroke="url(#hero-curve-b)"
              strokeWidth={1.2}
              vectorEffect="non-scaling-stroke"
              opacity={0.8}
            />
            <path
              d="M 0 900 C 160 780, 320 862, 520 982"
              stroke="url(#hero-curve-a)"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              opacity={0.65}
            />
          </g>
        </svg>
      </div>

      <div className="hero-orbit absolute -right-24 top-[-12rem] h-[46rem] w-[46rem] rounded-full" />
      <div className="hero-orbit hero-orbit--inner absolute -right-16 top-[-8rem] h-[40rem] w-[40rem] rounded-full" />

      <div className="hero-vignette absolute inset-0" />
      <div className="hero-fade absolute inset-0" />
      <div className="hero-scrim absolute inset-0" />
    </div>
  );
}