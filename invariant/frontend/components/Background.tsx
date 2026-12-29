// Ambient light and film grain behind every app page.
export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-[260px] left-[180px] h-[560px] w-[900px] rounded-full bg-[radial-gradient(closest-side,rgb(124_104_255/0.16),transparent)]" />
      <div className="absolute -bottom-[300px] -right-[200px] h-[600px] w-[800px] rounded-full bg-[radial-gradient(closest-side,rgb(255_92_92/0.06),transparent)]" />
      <svg className="absolute inset-0 h-full w-full opacity-[0.05] mix-blend-overlay">
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" /></filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </div>
  );
}
