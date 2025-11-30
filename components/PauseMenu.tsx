import React from 'react';
import { Play, RotateCcw, Home, Volume2, VolumeX } from 'lucide-react';
import { audio } from '../services/audioService';

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({ onResume, onRestart, onQuit, muted, onToggleMute }) => {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm font-minecraft">
      <div className="bg-[#c6c6c6] border-4 border-[#555] p-2 shadow-2xl w-80">
        <h2 className="text-4xl text-center text-[#404040] mb-6 uppercase tracking-wider border-b-2 border-white pb-2">Paused</h2>
        
        <div className="flex flex-col gap-3">
            <button 
                onClick={onResume}
                className="bg-[#22c55e] border-2 border-[#86efac] border-b-[#14532d] border-r-[#14532d] py-3 text-white text-xl hover:bg-[#16a34a] active:border-t-[#14532d] flex items-center justify-center gap-2"
            >
                <Play size={20} /> Resume
            </button>

            <button 
                onClick={onRestart}
                className="bg-[#7c7c7c] border-2 border-[#b8b8b8] border-b-[#373737] border-r-[#373737] py-3 text-white text-xl hover:bg-[#8b8b8b] active:border-t-[#373737] flex items-center justify-center gap-2"
            >
                <RotateCcw size={20} /> Restart
            </button>

            <button 
                onClick={onToggleMute}
                className="bg-[#7c7c7c] border-2 border-[#b8b8b8] border-b-[#373737] border-r-[#373737] py-3 text-white text-xl hover:bg-[#8b8b8b] active:border-t-[#373737] flex items-center justify-center gap-2"
            >
                {muted ? <VolumeX size={20} /> : <Volume2 size={20} />} {muted ? "Unmute" : "Mute"}
            </button>

            <button 
                onClick={() => {
                    if (window.confirm("Quit to Main Menu? Progress in this level will be lost.")) {
                        onQuit();
                    }
                }}
                className="bg-[#ef4444] border-2 border-[#fca5a5] border-b-[#7f1d1d] border-r-[#7f1d1d] py-3 text-white text-xl hover:bg-[#dc2626] active:border-t-[#7f1d1d] flex items-center justify-center gap-2 mt-4"
            >
                <Home size={20} /> Quit Game
            </button>
        </div>
      </div>
    </div>
  );
};