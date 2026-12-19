/** Soft sky / cream backdrop with floating clouds and a gentle ocean horizon. */
const CLOUDS = [
  { top: "8%", w: 220, h: 64, dur: 90, delay: -10, o: 0.75 },
  { top: "22%", w: 150, h: 46, dur: 120, delay: -70, o: 0.6 },
  { top: "5%", w: 280, h: 80, dur: 150, delay: -120, o: 0.55 },
  { top: "34%", w: 180, h: 52, dur: 105, delay: -40, o: 0.5 },
];

export function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #cfe8f6 0%, #e8f4fb 28%, #fbf7ee 62%, #f5eedb 100%)",
        }}
      />
      <div
        className="absolute -top-32 right-[8%] h-[420px] w-[420px] rounded-full opacity-60 blur-3xl"
        style={{ background: "radial-gradient(circle, #fff1c2 0%, rgba(255,241,194,0) 70%)" }}
      />
      {CLOUDS.map((c, i) => (
        <div
          key={i}
          className="absolute left-0 animate-cloud"
          style={{ top: c.top, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s`, opacity: c.o }}
        >
          <div className="relative" style={{ width: c.w, height: c.h }}>
            <div className="absolute bottom-0 left-0 right-0 rounded-full bg-white blur-[2px]" style={{ height: c.h * 0.6 }} />
            <div className="absolute rounded-full bg-white" style={{ width: c.h * 0.95, height: c.h * 0.95, left: c.w * 0.18, bottom: c.h * 0.22 }} />
            <div className="absolute rounded-full bg-white" style={{ width: c.h * 1.2, height: c.h * 1.2, left: c.w * 0.42, bottom: c.h * 0.15 }} />
          </div>
        </div>
      ))}
      <svg className="absolute bottom-0 left-0 h-48 w-[200%] animate-wave opacity-60" viewBox="0 0 1440 200" preserveAspectRatio="none">
        <path d="M0 120 L120 90 L240 125 L360 85 L480 120 L600 92 L720 128 L840 88 L960 122 L1080 94 L1200 126 L1320 90 L1440 120 V200 H0Z" fill="#bfe0f3" opacity=".55" />
        <path d="M0 150 L140 125 L280 155 L420 122 L560 152 L700 126 L840 156 L980 124 L1120 154 L1260 128 L1440 150 V200 H0Z" fill="#8fc3e6" opacity=".4" />
      </svg>
    </div>
  );
}
