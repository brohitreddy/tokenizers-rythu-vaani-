import { AmbientDust } from './AmbientDust';
import { SproutSplashGlyph } from './BrandMark';

interface IntroSplashProps {
  onEnter: () => void;
}

export function IntroSplash({ onEnter }: IntroSplashProps) {
  return (
    <div className="atmospheric-canvas-splash text-on-background font-body min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      <AmbientDust opacityClass="opacity-60" />

      <main className="relative z-10 w-full max-w-[1280px] px-gutter-md flex flex-col items-center justify-center">
        <button
          type="button"
          onClick={onEnter}
          aria-label="Enter RythuVaani Voice Workspace"
          className="group w-full max-w-[360px] py-gutter-xl flex flex-col items-center gap-gutter-lg text-center transition-all duration-200 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded-xl cursor-pointer"
        >
          {/* Sprout + Wave Glyph with Ambient Halo */}
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center shadow-[0_0_64px_rgba(245,208,118,0.28)]">
            <SproutSplashGlyph />
          </div>

          {/* Tracked-out Uppercase Wordmark + Telugu */}
          <div className="flex flex-col items-center gap-1.5">
            <span className="font-headline text-headline-lg text-on-surface tracking-widest uppercase">
              RYTHUVAANI
            </span>
            <span className="font-telugu text-telugu-lg text-primary">రైతువాణి</span>
          </div>

          {/* Tactile Entry Pill */}
          <div className="enter-pill inline-flex items-center gap-2.5 rounded-full px-6 py-2.5">
            <span className="font-label text-label-sm font-medium uppercase tracking-widest text-gold-core">
              TAP TO ENTER
            </span>
            <span
              className="material-symbols-outlined text-[15px] text-primary transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            >
              arrow_forward
            </span>
          </div>
        </button>
      </main>
    </div>
  );
}
