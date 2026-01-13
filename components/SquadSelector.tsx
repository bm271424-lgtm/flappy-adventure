import React, { useState } from 'react';
import { Bird } from '../types';
import { Heart, Check } from 'lucide-react';
import { audio } from '../services/audioService';

interface SquadSelectorProps {
  unlockedBirds: Bird[];
  onConfirm: (squadIds: string[]) => void;
  onCancel: () => void;
}

export const SquadSelector: React.FC<SquadSelectorProps> = ({ unlockedBirds, onConfirm, onCancel }) => {
  const [selected, setSelected] = useState<string[]>([]);
  
  // Players must select 5 birds, or ALL their birds if they have fewer than 5
  const maxSelectable = Math.min(5, unlockedBirds.length);

  const toggleBird = (id: string) => {
      if (selected.includes(id)) {
          setSelected(selected.filter(x => x !== id));
      } else if (selected.length < 5) {
          setSelected([...selected, id]);
          audio.playClick();
      }
  };

  const isSelectionComplete = selected.length === maxSelectable;

  return (
    <div className="absolute inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-6 font-minecraft">
      <div className="bg-[#c6c6c6] border-4 border-[#555] p-6 w-full max-w-4xl shadow-2xl flex flex-col h-[85vh]">
          <div className="text-center mb-6">
              <h2 className="text-4xl text-red-600 drop-shadow-md uppercase tracking-tighter">BATTLE SQUAD READY?</h2>
              <p className="text-gray-700 text-lg">
                  {unlockedBirds.length >= 5 
                    ? "Pick 5 birds for the battle!" 
                    : `Pick all ${unlockedBirds.length} birds for the battle!`}
              </p>
              <div className="text-2xl mt-2 font-bold text-blue-700">
                  SELECTED: {selected.length} / {maxSelectable}
              </div>
          </div>

          <div className="flex-1 overflow-y-auto bg-[#8b8b8b] border-2 border-[#373737] p-4 custom-scrollbar grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {unlockedBirds.map(bird => {
                  const isSelected = selected.includes(bird.id);
                  return (
                      <button 
                        key={bird.id}
                        onClick={() => toggleBird(bird.id)}
                        className={`relative p-3 border-2 flex flex-col items-center gap-2 transition-all ${isSelected ? 'bg-yellow-500 border-white scale-105 shadow-[0_0_10px_#fff]' : 'bg-[#7c7c7c] border-[#373737] hover:bg-[#999]'}`}
                      >
                          <span className="text-4xl drop-shadow-md">{bird.emoji}</span>
                          <span className="text-sm font-bold truncate w-full text-center text-white drop-shadow-[1px_1px_0_#000]">{bird.name}</span>
                          <div className="flex gap-1">
                              {[...Array(bird.maxHP)].map((_, i) => (
                                  <Heart key={i} size={10} className="fill-red-500 text-red-600" />
                              ))}
                          </div>
                          {bird.ability && (
                              <div className="text-[10px] text-white bg-black/40 px-1 uppercase tracking-tight">{bird.ability.name}</div>
                          )}
                          {isSelected && (
                              <div className="absolute -top-2 -right-2 bg-blue-600 rounded-full p-1 border-2 border-white shadow-md">
                                  <Check size={14} className="text-white" />
                              </div>
                          )}
                      </button>
                  );
              })}
          </div>

          <div className="mt-6 flex gap-4">
              <button 
                onClick={onCancel}
                className="flex-1 bg-gray-500 border-2 border-[#b8b8b8] border-b-[#373737] border-r-[#373737] py-4 text-white text-2xl hover:bg-gray-400 active:border-t-[#373737]"
              >
                  CANCEL
              </button>
              <button 
                onClick={() => isSelectionComplete && onConfirm(selected)}
                disabled={!isSelectionComplete}
                className={`flex-1 py-4 text-white text-2xl border-2 border-[#b8b8b8] border-b-[#373737] border-r-[#373737] transition-all
                    ${isSelectionComplete 
                        ? 'bg-green-600 hover:bg-green-500 border-green-300 shadow-[0_4px_0_#14532d]' 
                        : 'bg-gray-400 border-gray-500 opacity-50 cursor-not-allowed text-gray-200'}`}
              >
                  START BATTLE
              </button>
          </div>
      </div>
    </div>
  );
};