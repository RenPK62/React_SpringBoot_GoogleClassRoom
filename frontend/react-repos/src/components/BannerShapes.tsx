import type { CardShape } from "../utils/banners";

export function BannerShapes({ shape }: { shape: CardShape }) {
  switch (shape) {
    case "circles":
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-6 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="absolute right-14 top-10 w-16 h-16 rounded-full border-4 border-white/15" />
          <div className="absolute left-1/2 -bottom-6 w-20 h-20 rounded-full bg-white/5" />
        </div>
      );
    case "diagonal":
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-4 -top-6 w-24 h-48 rotate-25 bg-white/10" />
          <div className="absolute right-16 -top-10 w-10 h-48 rotate-25 bg-white/10" />
          <div className="absolute left-6 -bottom-10 w-24 h-24 rotate-45 rounded-xl bg-white/5" />
        </div>
      );
    case "grid":
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute right-3 top-3 grid grid-cols-3 gap-2 opacity-20">
            {Array.from({ length: 9 }).map((_, i) => (
              <span key={i} className="w-3 h-3 rounded-sm bg-white" />
            ))}
          </div>
          <div className="absolute -left-6 -bottom-6 w-24 h-24 rounded-full border-2 border-white/15" />
        </div>
      );
    case "waves":
    default:
      return (
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
          viewBox="0 0 300 120"
          preserveAspectRatio="none"
        >
          <path d="M0,70 C70,30 140,110 300,50 L300,120 L0,120 Z" fill="white" />
          <path d="M0,95 C100,55 200,125 300,80 L300,120 L0,120 Z" fill="white" opacity="0.5" />
        </svg>
      );
  }
}