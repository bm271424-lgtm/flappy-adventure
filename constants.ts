
import { Bird, GameMap, UserProgress, BlockTheme, BirdCategory } from './types';

export const DEFAULT_CONFIG = {
  gravity: 0.25,
  jumpStrength: -6.5,
  spawnRate: 100, // Frames between pipes
  groundHeight: 80,
};

export const INITIAL_PROGRESS: UserProgress = {
  coins: 0,
  diamonds: 0,
  highScores: {},
  unlockedBirds: ['bird_0'],
  unlockedMaps: ['map_0'],
  selectedBirdId: 'bird_0',
  selectedMapId: 'map_0',
  maxLevelReached: 1,
};

// --- PROCEDURAL GENERATION HELPERS ---

// Generate Birds
const generateBirds = (): Bird[] => {
  const birds: Bird[] = [];
  
  const categories: {cat: BirdCategory, count: number, startCost: number, currency: 'coins' | 'diamonds'}[] = [
      { cat: 'basic', count: 10, startCost: 100, currency: 'coins' },
      { cat: 'elemental', count: 10, startCost: 500, currency: 'coins' },
      { cat: 'material', count: 10, startCost: 1000, currency: 'coins' },
      { cat: 'monster', count: 10, startCost: 2000, currency: 'coins' },
      { cat: 'special', count: 15, startCost: 5000, currency: 'coins' },
      { cat: 'legendary', count: 15, startCost: 5, currency: 'diamonds' },
  ];

  const emojis: Record<string, string[]> = {
      basic: ['🐤', '🐦', '🦜', '🦢', '🦩', '🕊️', '🦅', '🦆', '🦉', '🐧'],
      elemental: ['🔥', '💧', '⚡', '❄️', '🌋', '🌪️', '🌱', '☀️', '🌑', '☠️'],
      material: ['🪙', '💎', '🔩', '❇️', '🔴', '⚫', '🪨', '🔮', '🧊', '💡'],
      monster: ['🧟', '💀', '🧨', '👾', '👺', '👻', '🧪', '🦇', '🧛', '🐲'],
      special: ['🤖', '🏴‍☠️', '🥷', '👼', '😈', '🧙', '🤴', '👸', '🤡', '🎅', '🎃', '🐣', '💻', '⚔️', '🛡️'],
      legendary: ['🦅', '🌌', '🪐', '⏳', '🌩️', '👤', '👹', '🥶', '🔆', '💀', '🐉', '🌋', '⛈️', '🕳️', '♾️']
  };

  const colors: Record<string, string[]> = {
      basic: ['#fbbf24', '#60a5fa', '#f87171', '#4ade80', '#facc15', '#f8fafc', '#1e293b', '#c084fc', '#fb923c', '#f472b6'],
      elemental: ['#ef4444', '#06b6d4', '#eab308', '#3b82f6', '#ea580c', '#a3a3a3', '#16a34a', '#fde047', '#525252', '#86198f'],
      material: ['#ffd700', '#22d3ee', '#94a3b8', '#10b981', '#ef4444', '#0f172a', '#334155', '#a78bfa', '#cffafe', '#22c55e'],
      monster: ['#166534', '#d1d5db', '#15803d', '#1e1b4b', '#f59e0b', '#f3f4f6', '#84cc16', '#4c0519', '#312e81', '#4c1d95'],
      special: ['#9ca3af', '#991b1b', '#111827', '#fef3c7', '#7f1d1d', '#6d28d9', '#eab308', '#db2777', '#dc2626', '#ef4444', '#f97316', '#a5f3fc', '#0ea5e9', '#be123c', '#854d0e'],
      legendary: ['#fbbf24', '#4c1d95', '#312e81', '#fbbf24', '#eab308', '#171717', '#ef4444', '#0ea5e9', '#fef08a', '#111827', '#059669', '#b91c1c', '#60a5fa', '#000000', '#c026d3']
  };

  let globalId = 0;

  categories.forEach(group => {
      for(let i=0; i<group.count; i++) {
          const emoji = emojis[group.cat][i % emojis[group.cat].length];
          const color = colors[group.cat][i % colors[group.cat].length];
          const name = `${group.cat.charAt(0).toUpperCase() + group.cat.slice(1)} Bird ${i+1}`;
          
          birds.push({
              id: `bird_${globalId}`,
              name: name,
              category: group.cat,
              color: color,
              emoji: emoji,
              cost: i === 0 && group.cat === 'basic' ? 0 : group.startCost + (i * (group.currency === 'coins' ? 100 : 2)),
              unlockType: group.currency,
              description: `A unique ${group.cat} bird.`,
              gravityScale: 0.9 + (Math.random() * 0.2),
              speedBonus: Math.floor(Math.random() * 3),
              coinMultiplier: 1 + (globalId * 0.05),
              isLegendary: group.cat === 'legendary'
          });
          globalId++;
      }
  });

  return birds;
};

// Generate Maps
const generateMaps = (): GameMap[] => {
    const maps: GameMap[] = [];
    const themes = [
        { name: 'Nature', bg: ['#87CEEB', '#22c55e', '#bef264', '#166534'], block: '#654321' },
        { name: 'Fire', bg: ['#450a0a', '#7f1d1d', '#991b1b', '#b91c1c'], block: '#27272a' },
        { name: 'Ice', bg: ['#eff6ff', '#dbeafe', '#bfdbfe', '#93c5fd'], block: '#64748b' },
        { name: 'Dark', bg: ['#020617', '#0f172a', '#1e293b', '#334155'], block: '#0f172a' },
        { name: 'Magic', bg: ['#2e1065', '#4c1d95', '#5b21b6', '#6d28d9'], block: '#4c1d95' },
        { name: 'City', bg: ['#18181b', '#27272a', '#3f3f46', '#52525b'], block: '#3f3f46' },
        { name: 'Castle', bg: ['#f0f9ff', '#e0f2fe', '#bae6fd', '#7dd3fc'], block: '#9ca3af' },
        { name: 'Desert', bg: ['#fffbeb', '#fef3c7', '#fde68a', '#fcd34d'], block: '#d97706' },
        { name: 'Ocean', bg: ['#ecfeff', '#cffafe', '#a5f3fc', '#67e8f9'], block: '#0891b2' },
        { name: 'Odd', bg: ['#fdf4ff', '#fae8ff', '#f5d0fe', '#f0abfc'], block: '#c026d3' }
    ];

    for (let i = 0; i < 100; i++) {
        const themeIdx = Math.floor(i / 10); // Change theme every 10 maps
        const theme = themes[themeIdx % themes.length];
        const subIdx = i % 10;
        
        const bgColor = theme.bg[subIdx % theme.bg.length];
        
        maps.push({
            id: `map_${i}`,
            name: `${theme.name} Zone ${subIdx + 1}`,
            cost: i === 0 ? 0 : i * 50,
            background: `bg-[${bgColor}]`, // Dynamic Tailwind class might need safelist or style injection, using style in GameCanvas
            blockTheme: {
                main: theme.block,
                detail: adjustColor(theme.block, -20),
                outline: '#000000',
                top: adjustColor(theme.block, 40)
            },
            pipeTheme: {
                main: adjustColor(theme.block, 10),
                detail: adjustColor(theme.block, -10),
                outline: '#000000',
                top: adjustColor(theme.block, 50)
            },
            coinTheme: i % 4 === 0 ? 'ruby' : i % 3 === 0 ? 'emerald' : i % 2 === 0 ? 'silver' : 'gold',
            gravityMultiplier: 1 + (Math.floor(i/10) * 0.05),
            baseSpeed: 3 + (i * 0.05),
            gapSize: Math.max(140, 180 - (i * 0.5))
        });
    }
    return maps;
};

// Simple color helper to darken/lighten hex
function adjustColor(color: string, amount: number) {
    return color; // Simplified for stability, in real app use a library or proper hex math
}

export const BIRDS = generateBirds();
export const MAPS = generateMaps();
