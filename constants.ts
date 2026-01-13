
import { Bird, GameMap, UserProgress } from './types';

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
  squad: ['bird_0'],
};

export const BIRDS: Bird[] = [
  {
    id: 'bird_0',
    name: "Chrono-Sentinel",
    color: '#92400e',
    eyeColor: '#3b82f6',
    emoji: '⚙️',
    cost: 0,
    unlockType: 'coins',
    description: "A gear-driven guardian of the steam age.",
    gravityScale: 1.0,
    speedBonus: 0,
    coinMultiplier: 1,
    maxHP: 3,
    ability: { name: "Steam Blast", description: "Vaporize obstacles nearby", type: 'damage', value: 10, cooldown: 180 }
  }
];

export const MAPS: GameMap[] = [
  {
    id: 'map_0',
    name: "Aether-Steam Foundry",
    cost: 0,
    background: 'bg-[#2b1b17]', // Deep industrial mahogany/brown
    blockTheme: {
      main: '#451a03',
      detail: '#92400e',
      outline: '#000000',
      top: '#facc15'
    },
    pipeTheme: {
      main: '#78350f',
      detail: '#92400e',
      outline: '#1e1b1e',
      top: '#facc15'
    },
    coinTheme: 'gold',
    gravityMultiplier: 1.0,
    baseSpeed: 3.5,
    gapSize: 180
  }
];
