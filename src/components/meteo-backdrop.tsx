import { Cloud, CloudLightning, CloudRain } from "lucide-react";

/**
 * Animated meteorological backdrop: drifting clouds, pulsing sun,
 * occasional lightning, light rain. Pure CSS animations (no JS).
 */
export function MeteoBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Sun */}
      <div className="absolute right-[8%] top-[6%] animate-sun-pulse">
        <div className="relative h-24 w-24 sm:h-32 sm:w-32">
          <div className="absolute inset-0 rounded-full bg-sun/70 blur-2xl" />
          <div className="absolute inset-3 animate-spin-slow rounded-full bg-gradient-to-br from-sun to-sun/40" />
        </div>
      </div>

      {/* Drifting clouds */}
      <div className="absolute left-0 top-[14%] w-[120%] animate-drift-slow opacity-70">
        <Cloud className="h-20 w-20 text-sky drop-shadow-md" strokeWidth={1.4} />
      </div>
      <div className="absolute left-0 top-[36%] w-[120%] animate-drift opacity-60">
        <Cloud className="h-28 w-28 text-sky drop-shadow-md" strokeWidth={1.2} />
      </div>
      <div className="absolute left-0 top-[60%] w-[120%] animate-drift-slow opacity-50">
        <Cloud className="h-16 w-16 text-sky drop-shadow-md" strokeWidth={1.4} />
      </div>

      {/* Storm cloud with lightning */}
      <div className="absolute right-[18%] top-[42%] animate-float-y opacity-80">
        <div className="relative">
          <CloudLightning className="h-20 w-20 text-storm drop-shadow-lg" strokeWidth={1.4} />
          <div className="absolute inset-0 animate-flash">
            <CloudLightning className="h-20 w-20 text-sun" strokeWidth={1.6} />
          </div>
        </div>
      </div>

      {/* Drifting rain cloud */}
      <div className="absolute left-[10%] top-[70%] animate-float-y opacity-60">
        <div className="relative">
          <CloudRain className="h-16 w-16 text-sky" strokeWidth={1.4} />
          <RainStreaks />
        </div>
      </div>

      {/* Soft gradient wash */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/80" />
    </div>
  );
}

function RainStreaks() {
  return (
    <div className="absolute left-1/2 top-full -translate-x-1/2">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="absolute block h-3 w-px bg-sky/70 animate-rain"
          style={{ left: `${(i - 1) * 6}px`, animationDelay: `${i * 0.3}s` }}
        />
      ))}
    </div>
  );
}
