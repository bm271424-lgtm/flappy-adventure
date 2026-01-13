
import React from 'react';
import { Bird, GameMap, UserProgress } from '../types';
import { Play, Map as MapIcon, Volume2, VolumeX } from 'lucide-react';
import { audio } from '../services/audioService';

interface MainMenuProps {
  progress: UserProgress;
  currentBird: Bird;
  onOpenLevelSelect: () => void;
  onOpenShop: (type: 'chars' | 'maps') => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ progress, currentBird, onOpenLevelSelect, onOpenShop, muted, onToggleMute }) => {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center z-10 p-4 font-minecraft select-none">
      
      {/* Sound Toggle */}
      <button 
        onClick={() => {
            onToggleMute();
            if (muted) audio.playClick(); // Play sound if we just unmuted
        }}
        className="absolute top-safe right-safe m-4 bg-[#7c7c7c] border-2 border-[#b8b8b8] border-b-[#373737] border-r-[#373737] p-3 text-white hover:bg-[#8b8b8b] active:border-t-[#373737]"
      >
        {muted ? <VolumeX size={24} /> : <Volume2 size={24} />}
      </button>

      {/* Title Section */}
      <div className="text-center mb-12 relative w-full px-4">
        <h1 className="text-5xl sm:text-6xl md:text-8xl text-gray-200 drop-shadow-[4px_4px_0_#000] tracking-widest leading-none">
          FLAPPY<br/>ADVENTURE
        </h1>
        <div className="absolute -bottom-6 right-1/4 sm:right-1/3 text-cyan-400 text-lg md:text-2xl animate-bounce drop-shadow-[2px_2px_0_#0e7490] rotate-[-10deg]">
          Minecraft Edition
        </div>
      </div>

      <div className="flex flex-col gap-4 w-full max-w-xs">
        {/* Play Button */}
        <button 
          onClick={() => {
              audio.playClick();
              onOpenLevelSelect();
          }}
          className="group relative bg-[#7c7c7c] border-2 border-[#b8b8b8] border-b-[#373737] border-r-[#373737] p-4 text-white hover:bg-[#8b8b8b] active:border-t-[#373737] active:border-l-[#373737] active:border-b-[#b8b8b8] active:border-r-[#b8b8b8]"
        >
          <div className="flex items-center justify-center gap-3 text-2xl drop-shadow-[2px_2px_0_#000]">
             <Play className="fill-white" /> CAMPAIGN
          </div>
        </button>

        <div className="grid grid-cols-2 gap-4">
            {/* Skins Button */}
            <button 
                onClick={() => {
                    audio.playClick();
                    onOpenShop('chars');
                }}
                className="bg-[#7c7c7c] border-2 border-[#b8b8b8] border-b-[#373737] border-r-[#373737] p-3 text-white hover:bg-[#8b8b8b] active:border-t-[#373737]"
            >
                <div className="flex flex-col items-center gap-1">
                    <span className="text-3xl drop-shadow-md">{currentBird.emoji}</span>
                    <span className="text-lg drop-shadow-[1px_1px_0_#000]">SKINS</span>
                </div>
            </button>
            
            {/* Worlds Button */}
             <button 
                onClick={() => {
                    audio.playClick();
                    onOpenShop('maps');
                }}
                className="bg-[#7c7c7c] border-2 border-[#b8b8b8] border-b-[#373737] border-r-[#373737] p-3 text-white hover:bg-[#8b8b8b] active:border-t-[#373737]"
            >
                <div className="flex flex-col items-center gap-1">
                    <MapIcon size={32} />
                    <span className="text-lg drop-shadow-[1px_1px_0_#000]">WORLDS</span>
                </div>
            </button>
        </div>
      </div>

      <div className="mt-8 flex gap-6 text-xl drop-shadow-md bg-black/30 p-4 rounded border-2 border-white/20">
         <div className="flex items-center gap-2">
            <span className="text-yellow-400">{progress.coins}</span> 🟡
         </div>
         <div className="flex items-center gap-2 border-l border-white/30 pl-6">
            <span className="text-cyan-400">{progress.diamonds}</span> 💎
         </div>
      </div>
      
      <div className="absolute bottom-safe text-white/40 text-sm mb-4">
        Minecraft is a trademark of Mojang. This is a fan game.
      </div>
    </div>
  );
};