
import { Level, LevelRules } from '../types';
import { MAPS } from '../constants';

export const generateLevel = (id: number): Level => {
    // Cycle through 100 maps, changing every 10 levels
    // Level 1-10 -> Map 0
    // Level 11-20 -> Map 1
    const mapIndex = Math.floor((id - 1) / 10) % MAPS.length;
    const map = MAPS[mapIndex];

    // Determine Level Type
    let type: Level['type'] = 'standard';
    let description = "Reach the target score.";
    let rules: LevelRules = {};
    let targetValue = 10 + Math.floor(id * 1.5); // Default score goal
    
    // Game Mode Rotation
    if (id % 100 === 0) {
        type = 'final_boss';
        description = "ULTIMATE BOSS BATTLE!";
        targetValue = 60 + (id * 0.1); // Survive time
        rules.boss = {
            name: `Titan of ${map.name}`,
            maxHealth: 500 + (id * 2),
            projectileSpeed: 5 + (id * 0.02),
            shootInterval: 20,
            spriteColor: '#ff0000'
        };
    } else if (id % 10 === 0) {
        type = 'boss';
        description = "Defeat the Area Boss!";
        targetValue = 30 + (id * 0.05);
        rules.boss = {
            name: `Guardian of ${map.name}`,
            maxHealth: 100 + id,
            projectileSpeed: 3 + (id * 0.01),
            shootInterval: Math.max(30, 80 - (id * 0.1)),
            spriteColor: map.pipeTheme.detail
        };
    } else if (id % 8 === 0) {
        type = 'time_attack';
        description = "Survive against the clock at high speed!";
        targetValue = 45; // Survive 45 seconds
        rules.gravityMultiplier = 1.3;
        // Increase base speed indirectly via App logic or here if we added a speed multiplier
    } else if (id % 5 === 0) {
        type = 'coin_hunt';
        description = "Collect coins before time runs out!";
        targetValue = 10 + Math.floor(id / 3); 
        rules.timeLimit = 60;
    } else if (id % 7 === 0) {
        type = 'precision';
        description = "Tight gaps! Watch your head.";
        targetValue = 10 + Math.floor(id / 2);
        rules.gapSizeMultiplier = 0.6; // Very tight
    } else if (id % 4 === 0 && mapIndex > 10) {
        type = 'storm';
        description = "Heavy Storm! Visibility Reduced.";
        rules.visibilityRadius = 120;
    } else if (id % 6 === 0) {
        type = 'gravity';
        description = "Heavy Gravity Zone.";
        rules.gravityMultiplier = 1.5;
    }

    const reward = 50 + (id * 5);
    const diamondReward = (type === 'boss' || type === 'final_boss') ? Math.max(1, Math.floor(id / 20)) : 0;

    return {
        id,
        name: `Level ${id}`,
        description,
        mapId: map.id,
        type,
        targetValue,
        reward,
        diamondReward,
        rules
    };
};
