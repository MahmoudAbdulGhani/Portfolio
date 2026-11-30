export interface ShareProject { slug: string; name: string; description?: string | null; github?: string | null; published?: boolean; showOnPortfolio?: boolean }
export interface ShareCard { url: string; title: string; description: string; image: string; alt: string; type: string }
export const origin: string, owner: string, cardDirectory: string, cardWidth: number, cardHeight: number;
export const art: Record<string, { lines: string[]; caption: string; alt: string }>;
export const staticPaths: string[];
export function isFeaturedShare(slug: string | null): boolean;
export function staticCard(path: string): ShareCard | null;
export function projectCard(project?: ShareProject | null): ShareCard | null;
export function socialTags(card: ShareCard): Record<string, string>;
