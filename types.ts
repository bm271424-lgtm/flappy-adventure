
export enum GameStatus {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER'
}

export type AbilityType = 'damage' | 'shield' | 'freeze' | 'slow' | 'clear' | 'heal';

export interface BirdAbility {
    name: string;
    description: string;
    type: AbilityType;
    value: number; // Damage amount, Duration in frames, or Multiplier
    cooldown: number; // In frames (60 = 1 sec)
}

export interface Bird {
  id: string;
  name: string;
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
  ability?: BirdAbility;
  maxHP: number; // Added for squad health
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
  squad: string[]; // List of up to 5 bird IDs for rapid switching
}

export interface LevelRules {
    gravityMultiplier?: number;
    gapSizeMultiplier?: number;
    visibilityRadius?: number; 
    boss?: {
        name: string;
        maxHealth: number;
        projectileSpeed: number;
        shootInterval: number;
        spriteColor: string;
    };
    timeLimit?: number; 
}

export interface Level {
    id: number;
    name: string;
    description: string;
    mapId: string;
    type: 'standard' | 'boss' | 'precision' | 'coin_hunt' | 'dark' | 'storm' | 'gravity' | 'final_boss' | 'time_attack';
    targetValue: number; 
    reward: number; 
    diamondReward: number;
    rules: LevelRules;
}

export type ViewState = 'MENU' | 'GAME' | 'SHOP_CHARS' | 'SHOP_MAPS' | 'LEVEL_SELECT' | 'SQUAD_SELECT';
