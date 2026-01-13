
import { Level, LevelRules } from '../types';
import { MAPS } from '../constants';

const WORLD_LEVELS_RAW = [
    "Awakening, Leaf Coins, Wind Trail, Vine Swing, Fog Path, Fake Gaps, Bee Swarm, Branch Maze, Survival, Forest Guardian"
];

const getLevelData = (worldIndex: number, levelIndex: number): string => {
    if (worldIndex >= WORLD_LEVELS_RAW.length) return `Level ${levelIndex + 1}`;
    const levels = WORLD_LEVELS_RAW[worldIndex].split(',').map(s => s.trim());
    return levels[levelIndex] || `Level ${levelIndex + 1}`;
};

export const generateLevel = (id: number): Level => {
    const rawMapIndex = Math.floor((id - 1) / 10);
    const mapIndex = rawMapIndex % MAPS.length;
    const map = MAPS[mapIndex];
    const localLevelIndex = (id - 1) % 10;
    
    const levelName = getLevelData(rawMapIndex, localLevelIndex);

    let type: Level['type'] = 'standard';
    let description = "Reach the target score.";
    let rules: LevelRules = {};
    let targetValue = 10 + Math.floor(id * 1.5);

    if (localLevelIndex === 9) {
        type = (id % 100 === 0) ? 'final_boss' : 'boss';
        description = type === 'final_boss' ? "ULTIMATE BOSS BATTLE!" : "Defeat the Area Boss!";
        targetValue = 60 + (id * 0.1); 
        rules.boss = {
            name: levelName,
            maxHealth: type === 'final_boss' ? 1000 + (id * 5) : 100 + (id * 2),
            projectileSpeed: 3 + (id * 0.015),
            shootInterval: Math.max(20, 80 - (id * 0.05)),
            spriteColor: map.pipeTheme.detail
        };
    } 
    else if (localLevelIndex === 8) {
        type = 'time_attack';
        description = "Survive! (Time Attack)";
        targetValue = 45;
        rules.gravityMultiplier = 1.2;
    }
    else {
        if (localLevelIndex === 4) {
             type = 'coin_hunt';
             description = "Collect coins!";
             targetValue = 10 + Math.floor(id / 5);
             rules.timeLimit = 60;
        } 
        else if (localLevelIndex === 6) {
            type = 'gravity';
            description = "Heavy Gravity Zone.";
            rules.gravityMultiplier = 1.4;
        }
    }

    const reward = 50 + (id * 5);
    const diamondReward = (type === 'boss' || type === 'final_boss') ? Math.max(1, Math.floor(id / 20)) : 0;

    return {
        id,
        name: `${levelName}`,
        description,
        mapId: map.id,
        type,
        targetValue,
        reward,
        diamondReward,
        rules
    };
};
