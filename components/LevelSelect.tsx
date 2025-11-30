import React, { useMemo } from 'react';
import { UserProgress } from '../types';
import { generateLevel } from '../services/levelGenerator';
import { Lock, Check, Zap, EyeOff, Skull, Crosshair, Timer, ArrowUp } from 'lucide-react';

interface LevelSelectProps {
  progress: UserProgress;
  onSelectLevel: (levelId: number) => void;
  onClose: () => void;
}

export const LevelSelect: React.FC<LevelSelectProps> = ({ progress, onSelectLevel, onClose }) => {
  // Generate list of levels up to max reached + 3 (preview)
  const levels = useMemo(() => {
      const list = [];
      const limit = Math.max(10, progress.maxLevelReached + 2);
      for (let i = 1; i <= limit; i++) {
          list.push(generateLevel(i));
      }
      return list;
  }, [progress.maxLevelReached]);

  const getIcon = (type: string) => {
      switch(type) {
          case 'boss': return <Skull className="text-red-500" />;
          case 'storm': return <Zap className="text-yellow-300" />;
          case 'dark': return <EyeOff className="text-gray-400" />;
          case 'precision': return <Crosshair className="text-blue-300" />;
          case 'coin_hunt': return <Timer className="text-green-300" />;
          case 'gravity': return <ArrowUp className="text-purple-300" />;
          default: return <div className="w-6 h-6 bg-white/20 rounded-full" />;
      }
  };

  return (
    <div className="absolute inset-0 bg-black/80 z-20 flex items-center justify-center p-4 font-minecraft">
      <div className="bg-[#c6c6c6] p-2 border-4 border-[#555555] w-full max-w-2xl h-[80vh] flex flex-col shadow-2xl">
        
        <div className="flex items-center justify-between mb-4 px-2 text-[#404040]">
          <h2 className="text-3xl tracking-wide">Select Level</h2>
          <button onClick={onClose} className="hover:text-red-600">
             <div className="bg-[#8b8b8b] border-2 border-[#373737] w-8 h-8 flex items-center justify-center text-white font-bold">X</div>
          </button>
        </div>

        <div className="flex-1 bg-[#8b8b8b] border-t-2 border-l-2 border-[#373737] border-b-2 border-white overflow-y-auto p-4 flex flex-col gap-4">
            {levels.map((level) => {
                const isLocked = level.id > progress.maxLevelReached;
                const isCompleted = level.id < progress.maxLevelReached;

                return (
                    <button 
                        key={level.id}
                        onClick={() => !isLocked && onSelectLevel(level.id)}
                        disabled={isLocked}
                        className={`relative w-full text-left p-4 border-2 border-b-[#373737] border-r-[#373737] 
                            ${isLocked 
                                ? 'bg-[#555] border-[#333] text-[#777] cursor-not-allowed' 
                                : 'bg-[#7c7c7c] hover:bg-[#8b8b8b] text-white active:border-t-[#373737]'}`}
                    >
                        <div className="flex justify-between items-center">
                            <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-3">
                                    <span className="text-2xl drop-shadow-md">#{level.id} {level.name}</span>
                                    {isCompleted && <Check className="text-green-400" size={24} />}
                                    {getIcon(level.type)}
                                </div>
                                <div className="text-[#d4d4d4] text-sm">
                                    {level.description}
                                </div>
                                <div className="text-yellow-300 text-sm flex items-center gap-1">
                                    Reward: {level.reward} <div className="w-2 h-2 bg-yellow-400 border border-yellow-700 inline-block"/>
                                </div>
                            </div>

                            {isLocked ? (
                                <Lock size={32} />
                            ) : (
                                <div className="px-4 py-2 bg-black/20 rounded">
                                    GO
                                </div>
                            )}
                        </div>
                    </button>
                );
            })}
        </div>
      </div>
    </div>
  );
};