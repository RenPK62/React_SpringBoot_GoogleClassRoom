export const BANNERS = [
  { id: "forest", gradient: "from-emerald-800 via-teal-800 to-emerald-950" },
  { id: "cobalt", gradient: "from-blue-700 via-indigo-800 to-slate-900" },
  { id: "crimson", gradient: "from-rose-700 via-red-800 to-rose-950" },
  { id: "amber", gradient: "from-amber-600 via-orange-700 to-stone-900" },
  { id: "violet", gradient: "from-violet-700 via-purple-800 to-slate-900" },
  { id: "cyan", gradient: "from-cyan-700 via-sky-800 to-slate-900" },
] as const;

export const CARD_SHAPES = ["circles", "waves", "grid", "diagonal"] as const;
export type CardShape = (typeof CARD_SHAPES)[number];

interface BannerConfig {
  colorId: string;
  shape: CardShape;
}

const THEME_KEY = "classroom_banner_themes";

export function loadBannerMap(): Record<number, BannerConfig> {
  try {
    return JSON.parse(localStorage.getItem(THEME_KEY) || "{}");
  } catch {
    return {};
  }
}

export function assignRandomBanner(classroomId: number): Record<number, BannerConfig> {
  const current = loadBannerMap();
  const color = BANNERS[Math.floor(Math.random() * BANNERS.length)].id;
  const shape = CARD_SHAPES[Math.floor(Math.random() * CARD_SHAPES.length)];
  const next = { ...current, [classroomId]: { colorId: color, shape } };
  localStorage.setItem(THEME_KEY, JSON.stringify(next));
  return next;
}

export function getBannerStyle(
  classroomId: number,
  map: Record<number, BannerConfig>
): { gradient: string; shape: CardShape } {
  const entry = map[classroomId];
  const colorId = entry?.colorId ?? BANNERS[classroomId % BANNERS.length].id;
  const shape = entry?.shape ?? CARD_SHAPES[classroomId % CARD_SHAPES.length];
  const gradient = BANNERS.find((b) => b.id === colorId)?.gradient ?? BANNERS[0].gradient;
  return { gradient, shape };
}