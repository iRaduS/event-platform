const ART =
  'radial-gradient(ellipse 60% 50% at 22% 30%, var(--img-1), transparent 70%), ' +
  'radial-gradient(ellipse 55% 60% at 80% 62%, var(--img-2), transparent 70%), ' +
  'radial-gradient(ellipse 40% 35% at 58% 12%, var(--img-3), transparent 70%), ' +
  'repeating-linear-gradient(135deg, rgba(255,255,255,.035) 0 1px, transparent 1px 10px), #030303';

/** The local poster: original art from the theme's image tokens, so it works offline. */
export function PortalPoster() {
  return (
    <div aria-hidden="true" className="absolute inset-0" style={{ background: ART }}>
      <svg
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        <g fill="none" stroke="var(--text)" strokeOpacity="0.14">
          <ellipse cx="820" cy="300" rx="420" ry="120" transform="rotate(-14 820 300)" />
          <ellipse cx="820" cy="300" rx="300" ry="84" transform="rotate(-14 820 300)" />
        </g>
        <circle cx="820" cy="300" r="64" fill="var(--accent)" fillOpacity="0.22" />
        <circle cx="1120" cy="214" r="6" fill="var(--accent)" />
        <circle cx="540" cy="372" r="4" fill="var(--text)" fillOpacity="0.6" />
      </svg>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.25)_0%,rgba(0,0,0,.1)_35%,rgba(0,0,0,.9)_100%)]" />
    </div>
  );
}
