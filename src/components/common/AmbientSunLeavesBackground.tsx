import React from 'react';

interface AmbientSunLeavesBackgroundProps {
  isDark?: boolean;
}

/**
 * Full-viewport ambient background switching between sunlit daytime canopy
 * (with anti-glare frosted veil, dynamic sunbeams, and rustling side canopies)
 * and starry moonlit night canopy (with lunar rays, drifting clouds, and swaying foliage).
 */
export const AmbientSunLeavesBackground: React.FC<AmbientSunLeavesBackgroundProps> = ({ isDark = false }) => {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      {!isDark ? (
        /* =========================================================
           ☀️ DAYTIME MODE: Sunlit Sky & Green Canopy + Anti-Glare
           ========================================================= */
        <>
          {/* 1. Base daytime canopy photo */}
          <img
            src="/bg-day-canopy.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700"
            loading="eager"
            decoding="async"
          />

          {/* 2. Rustling left tree canopy strip (stronger wind breeze animation) */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              maskImage: 'linear-gradient(to right, black 0%, black 24%, transparent 45%)',
              WebkitMaskImage: 'linear-gradient(to right, black 0%, black 24%, transparent 45%)',
            }}
          >
            <img
              src="/bg-day-canopy.jpg"
              alt=""
              className="w-full h-full object-cover object-center origin-left animate-canopy-rustle-left"
              loading="eager"
              decoding="async"
            />
          </div>

          {/* 3. Rustling right tree canopy strip (counter-phase breeze) */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              maskImage: 'linear-gradient(to left, black 0%, black 25%, transparent 46%)',
              WebkitMaskImage: 'linear-gradient(to left, black 0%, black 25%, transparent 46%)',
            }}
          >
            <img
              src="/bg-day-canopy.jpg"
              alt=""
              className="w-full h-full object-cover object-center origin-right animate-canopy-rustle-right"
              loading="eager"
              decoding="async"
            />
          </div>

          {/* 4. Dynamic sunbeams aligned directly over the sun (~38% X, ~2% Y) */}
          <div
            className="absolute inset-0 mix-blend-screen animate-sun-rays-day"
            style={{
              transformOrigin: '38% 4%',
              background:
                'conic-gradient(from 142deg at 38% 4%, transparent 0deg, rgba(255,255,255,0.42) 8deg, transparent 18deg, rgba(254,249,195,0.34) 27deg, transparent 38deg, rgba(255,255,255,0.46) 48deg, transparent 60deg, rgba(254,243,199,0.28) 70deg, transparent 84deg)',
              maskImage: 'radial-gradient(ellipse 75% 85% at 38% 5%, black 5%, rgba(0,0,0,0.45) 48%, transparent 82%)',
              WebkitMaskImage: 'radial-gradient(ellipse 75% 85% at 38% 5%, black 5%, rgba(0,0,0,0.45) 48%, transparent 82%)',
            }}
          />

          {/* Soft breathing solar halo right at sun origin */}
          <div
            className="absolute -top-24 left-[22%] w-[44vw] max-w-[540px] aspect-square rounded-full animate-ambient-sunglow"
            style={{
              background:
                'radial-gradient(circle, rgba(255,255,255,0.65) 0%, rgba(254,249,195,0.28) 42%, transparent 72%)',
            }}
          />

          {/* 5. Light semi-transparent veil so canopy stays vivid while softening glare behind text */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 85% 78% at 50% 48%, rgba(244,248,246,0.28) 0%, rgba(244,248,246,0.18) 58%, rgba(236,245,240,0.10) 100%)',
            }}
          />
        </>
      ) : (
        /* =========================================================
           🌙 NIGHTTIME MODE: Moonlit Canopy, Drifting Clouds & Leaves
           ========================================================= */
        <>
          {/* 1. Base nighttime canopy photo */}
          <img
            src="/bg-night-canopy.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700"
            loading="eager"
            decoding="async"
          />

          {/* 2. Rustling left night canopy strip */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              maskImage: 'linear-gradient(to right, black 0%, black 24%, transparent 44%)',
              WebkitMaskImage: 'linear-gradient(to right, black 0%, black 24%, transparent 44%)',
            }}
          >
            <img
              src="/bg-night-canopy.jpg"
              alt=""
              className="w-full h-full object-cover object-center origin-left animate-canopy-rustle-left"
              loading="eager"
              decoding="async"
            />
          </div>

          {/* 3. Rustling right night canopy strip */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              maskImage: 'linear-gradient(to left, black 0%, black 25%, transparent 45%)',
              WebkitMaskImage: 'linear-gradient(to left, black 0%, black 25%, transparent 45%)',
            }}
          >
            <img
              src="/bg-night-canopy.jpg"
              alt=""
              className="w-full h-full object-cover object-center origin-right animate-canopy-rustle-right"
              loading="eager"
              decoding="async"
            />
          </div>

          {/* 4. Drifting translucent clouds across the night sky */}
          <div
            className="absolute inset-x-[-15%] top-[24%] h-[28vh] animate-night-cloud-1"
            style={{
              background:
                'radial-gradient(ellipse 35% 45% at 28% 55%, rgba(148,163,184,0.22) 0%, transparent 72%), radial-gradient(ellipse 40% 50% at 68% 45%, rgba(186,230,253,0.18) 0%, transparent 74%)',
            }}
          />
          <div
            className="absolute inset-x-[-15%] top-[44%] h-[30vh] animate-night-cloud-2"
            style={{
              background:
                'radial-gradient(ellipse 42% 48% at 45% 50%, rgba(125,211,252,0.14) 0%, transparent 72%), radial-gradient(ellipse 32% 42% at 78% 60%, rgba(148,163,184,0.18) 0%, transparent 75%)',
            }}
          />

          {/* 5. Dynamic moonlight beams aligned with the full moon (~39.5% X, ~14% Y) */}
          <div
            className="absolute inset-0 mix-blend-screen animate-moon-rays-night"
            style={{
              transformOrigin: '39.5% 14%',
              background:
                'conic-gradient(from 144deg at 39.5% 14%, transparent 0deg, rgba(224,242,254,0.26) 8deg, transparent 18deg, rgba(186,230,253,0.20) 28deg, transparent 40deg, rgba(224,242,254,0.28) 50deg, transparent 62deg, rgba(167,243,208,0.14) 72deg, transparent 86deg)',
              maskImage: 'radial-gradient(ellipse 70% 80% at 39.5% 14%, black 6%, rgba(0,0,0,0.45) 48%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse 70% 80% at 39.5% 14%, black 6%, rgba(0,0,0,0.45) 48%, transparent 80%)',
            }}
          />

          {/* Lunar halo pulse */}
          <div
            className="absolute top-[2%] left-[25%] w-[30vw] max-w-[360px] aspect-square rounded-full animate-ambient-sunglow"
            style={{
              background:
                'radial-gradient(circle, rgba(224,242,254,0.34) 0%, rgba(125,211,252,0.14) 46%, transparent 74%)',
            }}
          />

          {/* 6. Deep dark scrim to preserve contrast for dark mode cards & emerald neon accents */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 85% 78% at 50% 48%, rgba(7,14,10,0.56) 0%, rgba(7,14,10,0.40) 62%, rgba(4,10,7,0.32) 100%)',
            }}
          />
        </>
      )}
    </div>
  );
};
