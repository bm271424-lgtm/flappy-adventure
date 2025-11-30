
export enum GameStatus {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER'
}

export type BirdCategory = 'basic' | 'elemental' | 'material' | 'monster' | 'special' | 'legendary';

export interface Bird {
  id: string;
  name: string;
  category: BirdCategory;
  color: string;
  textureColor?: string;
  eyeColor?: string;
  emoji: string;
  cost: number;
  unlockType: 'coins' | 'diamonds';
  description: string;
  gravityScale: number; // 1.0 is normal
  speedBonus: number; // 0 is normal
  coinMultiplier: number;
  isLegendary?: boolean;
}

export interface BlockTheme {
    main: string;
    detail: string;
    outline: string;
    top: string;
}

export interface GameMap {
  id: string;
  name: string;
  cost: number;
  background: string; // Tailwind class
  blockTheme: BlockTheme;
  pipeTheme: BlockTheme;
  coinTheme: 'gold' | 'silver' | 'ruby' | 'emerald';
  gravityMultiplier: number;
  baseSpeed: number;
  gapSize: number;
}

export interface UserProgress {
  coins: number;
  diamonds: number;
  highScores: Record<string, number>; // mapId -> score
  unlockedBirds: string[];
  unlockedMaps: string[];
  selectedBirdId: string;
  selectedMapId: string;
  maxLevelReached: number;
}

export interface LevelRules {
    gravityMultiplier?: number;
    gapSizeMultiplier?: number; // Replaces windStrength for precision levels
    visibilityRadius?: number; // for dark levels
    boss?: {
        name: string;
        maxHealth: number;
        projectileSpeed: number;
        shootInterval: number;
        spriteColor: string;
    };
    timeLimit?: number; // For coin hunt or time attack
}

export interface Level {
    id: number;
    name: string;
    description: string;
    mapId: string;
    type: 'standard' | 'boss' | 'precision' | 'coin_hunt' | 'dark' | 'storm' | 'gravity' | 'final_boss' | 'time_attack';
    targetValue: number; // Score for standard/precision, Coins for hunt, Seconds for time attack survival
    reward: number; // Coins reward
    diamondReward: number;
    rules: LevelRules;
}

export type ViewState = 'MENU' | 'GAME' | 'SHOP_CHARS' | 'SHOP_MAPS' | 'LEVEL_SELECT';
