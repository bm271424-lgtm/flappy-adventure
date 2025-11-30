import React, { useEffect, useState } from 'react';
import { generateTip } from '../services/geminiService';
import { Star, ArrowRight, RotateCcw, Gem } from 'lucide-react';
import { audio } from '../services/audioService';

interface GameOverProps {
  isWin: boolean;
  score: number;
  coinsEarned: number;
  diamondsEarned: number;
  mapName: string;
  onRestart: () => void;
  onHome: () => void;
  onNextLevel: () => void;
  hasNextLevel: boolean;
}

export const GameOver: React.FC<GameOverProps> = ({ 
    isWin, score, coinsEarned, diamondsEarned, mapName, 
    onRestart, onHome, onNextLevel, hasNextLevel 
}) => {
  const [aiTip, setAiTip] = useState<string>("");
  const [loadingTip, setLoadingTip] = useState(false);

  useEffect(() => {
    const fetchTip = async () => {
        setLoadingTip(true);
        const tip = await generateTip(mapName, score);
        setAiTip(tip);
        setLoadingTip(false);
    };
    if (!isWin) fetchTip();
  }, [mapName, score, isWin]);

  return (
    <div className={`absolute inset-0 z-50 flex flex-col items-center justify-center p-6 animate-in fade-in duration-1000 font-minecraft ${isWin ? 'bg-[#0a481e]/90' : 'bg-[#480a0a]/90'}`}>
      
      {isWin ? (
        <>
            <h2 className="text-6xl md:text-8xl text-yellow-300 mb-4 drop-shadow-[4px_4px_0_#000] text-center">
                LEVEL<br/>COMPLETE!
            </h2>
            <div className="flex gap-2 mb-8 animate-pulse">
                <Star className="fill-yellow-400 text-yellow-600 w-12 h-12" />
                <Star className="fill-yellow-400 text-yellow-600 w-12 h-12" />
                <Star className="fill-yellow-400 text-yellow-600 w-12 h-12" />
            </div>
        </>
      ) : (
        <h2 className="text-6xl md:text-8xl text-red-500 mb-4 drop-shadow-[4px_4px_0_#000]">
            YOU DIED!
        </h2>
      )}

      <div className="text-white text-3xl mb-8 drop-shadow-[2px_2px_0_#000]">
        Score: {score}
      </div>

      <div className="flex flex-col gap-3 w-full max-w-md">
         {/* Action Buttons */}
         {isWin && hasNextLevel && (
            <button 
                onClick={() => {
                    audio.playClick();
                    onNextLevel();
                }}
                className="bg-[#22c55e] border-2 border-[#86efac] border-b-[#14532d] border-r-[#14532d] py-3 text-white text-2xl hover:bg-[#16a34a] active:border-t-[#14532d] flex items-center justify-center gap-2"
            >
                Next Level <ArrowRight />
            </button>
         )}

         <button 
            onClick={() => {
                audio.playClick();
                onRestart();
            }}
            className="bg-[#7c7c7c] border-2 border-white/20 border-b-[#373737] border-r-[#373737] py-3 text-white text-2xl hover:bg-[#8b8b8b] active:border-t-[#373737] active:border-l-[#373737] flex items-center justify-center gap-2"
        >
            <RotateCcw /> {isWin ? 'Replay Level' : 'Try Again'}
        </button>
        
        <button 
            onClick={() => {
                audio.playClick();
                onHome();
            }}
            className="bg-[#7c7c7c] border-2 border-white/20 border-b-[#373737] border-r-[#373737] py-3 text-white text-2xl hover:bg-[#8b8b8b] active:border-t-[#373737] active:border-l-[#373737]"
        >
            Main Menu
        </button>
      </div>

      <div className="mt-8 text-center bg-black/30 p-4 rounded border-2 border-white/10 w-full max-w-md">
          <div className="text-gray-300 text-xl flex justify-between px-4 mb-2">
              <span>Coins:</span>
              <span className="text-yellow-400">+{coinsEarned} 🟡</span>
          </div>
          {isWin && diamondsEarned > 0 && (
              <div className="text-cyan-300 text-xl flex justify-between px-4 border-t border-white/10 pt-2">
                  <span className="flex items-center gap-2"><Gem size={20} /> Boss Loot:</span>
                  <span className="text-cyan-400">+{diamondsEarned} 💎</span>
              </div>
          )}
      </div>

      {!isWin && (
          <div className="mt-8 max-w-lg text-center min-h-[3rem]">
            {loadingTip ? (
                <span className="text-gray-500 animate-pulse">Generating world info...</span>
            ) : (
                <span className="text-white italic text-lg drop-shadow-md">
                    "{aiTip}"
                </span>
            )}
          </div>
      )}
    </div>
  );
};
