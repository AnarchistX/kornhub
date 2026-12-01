// Marble styles: cosmetic only, unlocked by total glitter.
export interface MarbleStyle {
  id: string;
  name: string;
  core: string;
  glow: string;
  need: number;
}

export const STYLES: MarbleStyle[] = [
  { id: 'pearl', name: 'Pearl', core: '#fffaf0', glow: '#ffe2b8', need: 0 },
  { id: 'ruby', name: 'Ruby', core: '#ffd6dd', glow: '#ff4d6d', need: 15000 },
  { id: 'sapphire', name: 'Sapphire', core: '#dbe6ff', glow: '#4f7dff', need: 40000 },
  { id: 'emerald', name: 'Emerald', core: '#dcffe9', glow: '#33d67a', need: 80000 },
  { id: 'gold', name: 'Gold', core: '#fff3c8', glow: '#ffbf2e', need: 150000 },
  { id: 'rainbow', name: 'Rainbow', core: '#ffffff', glow: 'rainbow', need: 300000 },
  { id: 'starry', name: 'Starry', core: '#2c2456', glow: '#c9b8ff', need: 600000 },
];

export const styleById = (id: string) => STYLES.find((s) => s.id === id) ?? STYLES[0];
