// Every screen has its own address, so a reload or a shared link opens the same screen.
// cloudflare/routes.js lists the same paths for the Worker and public/sitemap.xml lists them for search engines;
// tests/routes.test.ts keeps all three in step.

export const PATHS = {
  landing: '/',
  home: '/home',
  scanner: '/scan',
  dashboard: '/dashboard',
  calculator: '/calculator',
  chatbot: '/chat',
  globe: '/globe',
  guide: '/guide',
  database: '/materials',
  marketplace: '/marketplace',
  about: '/about',
  contact: '/contact',
  data: '/your-data',
} as const;

export type View = keyof typeof PATHS;

export const TITLES: Record<View, [title: string, description: string]> = {
  landing: ['Plastivize: what is this plastic, and what can I do with it?', 'Take a photo of a plastic item to see what it is probably made of, then learn how to recycle or reuse it. Runs in your browser.'],
  home: ['Home', 'All of Plastivize: scanner, recycling guide, calculator, globe, chat and your progress.'],
  scanner: ['Scan plastic', 'Photograph a plastic item. A small model trained on open photos suggests the resin type, then you check the number in the triangle.'],
  dashboard: ['Your progress', 'Items scanned, estimated CO₂ saved and badges, kept in this browser only.'],
  calculator: ['Footprint calculator', 'Estimate how much plastic you use each month from your bottles, bags and tubs.'],
  chatbot: ['Ask about plastic', 'Questions about plastic and recycling, answered from written notes with sources.'],
  globe: ['Plastic waste globe', 'Published plastic waste figures (OECD, Our World in Data) for the place you pick.'],
  guide: ['Recycling guide', 'How to recycle each common plastic type, with notes for some countries.'],
  database: ['Materials', 'Plastic alternatives and their properties, with sources.'],
  marketplace: ['Rewards', 'Example upcycled items you can unlock with Eco-Points. For fun: points are counted only in this browser.'],
  about: ['How Plastivize works', 'The scanner, its training data, its test results and its limits.'],
  contact: ['Contact', 'How to report a problem or suggest an improvement.'],
  data: ['Your data', 'Everything Plastivize keeps in this browser, and one button to delete it.'],
};

const BY_PATH = new Map(Object.entries(PATHS).map(([view, path]) => [path as string, view as View]));

/** The screen at a path (a trailing slash is allowed), or null for an unknown path. */
export function pageOf(pathname: string): View | null {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return BY_PATH.get(p || '/') ?? null;
}

/** Tab title for a path: the landing title, "Screen · Plastivize", or the not-found title. */
export function titleOf(pathname: string): string {
  const view = pageOf(pathname);
  if (view === 'landing') return TITLES.landing[0];
  return `${view ? TITLES[view][0] : 'Page not found'} · Plastivize`;
}

/** Sets the tab title and the meta description for the current address. */
export function applyPageMeta(pathname: string) {
  document.title = titleOf(pathname);
  const view = pageOf(pathname);
  document.querySelector('meta[name="description"]')?.setAttribute('content', view ? TITLES[view][1] : 'There is nothing at this address.');
}
