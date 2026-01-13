
import React, { useState, useMemo } from 'react';
import { Bird, GameMap, UserProgress } from '../types';
import { BIRDS, MAPS } from '../constants';
import { Box, Sparkles, Lock, Users } from 'lucide-react';
import { generateLore } from '../services/geminiService';

interface ShopProps {
  type: 'chars' | 'maps';
  progress: UserProgress;
  onClose: () => void;
  onSelect: (id: string, type: 'bird' | 'map') => void;
  onUnlock: (item: Bird | GameMap, type: 'bird' | 'map') => void;
  onToggleSquad?: (birdId: string) => void;
}

export const Shop: React.FC<ShopProps> = ({ type, progress, onClose, onSelect, onUnlock, onToggleSquad }) => {
  const [lore, setLore] = useState<Record<string, string>>({});
  const [loadingLore, setLoadingLore] = useState<string | null>(null);

  const items = useMemo(() => {
      if (type === 'maps') return MAPS;
      return BIRDS;
  }, [type]);

  const unlockedIds = type === 'chars' ? progress.unlockedBirds : progress.unlockedMaps;
  const selectedId = type === 'chars' ? progress.selectedBirdId : progress.selectedMapId;
  const squad = progress.squad || [];

  const handleLoreRequest = async (item: Bird | GameMap) => {
    if (lore[item.id]) return;
    setLoadingLore(item.id);
    const text = await generateLore(item.name, type === 'chars' ? 'bird' : 'map');
    setLore(prev => ({ ...prev, [item.id]: text }));
    setLoadingLore(null);
  };

  return (
    <div className="absolute inset-0 bg-[#000000]/80 z-20 flex items-center justify-center p-4 font-minecraft pb-safe">
      <div className="bg-[#c6c6c6] p-2 border-4 border-[#555555] rounded-none w-full max-w-4xl h-[90vh] md:h-[80vh] flex flex-col shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-4 px-2 text-[#404040]">
          <div className="flex items-center gap-4">
              <h2 className="text-2xl md:text-3xl tracking-wide uppercase">{type === 'chars' ? 'Skin Select' : 'World Select'}</h2>
              {type === 'chars' && (
                  <div className="text-sm bg-gray-700 text-white px-2 py-1 rounded flex items-center gap-2">
                      <Users size={16} /> Squad: <span className="text-yellow-400">{squad.length}/5</span>
                  </div>
              )}
          </div>
          <button onClick={onClose} className="hover:text-red-600">
             <div className="bg-[#8b8b8b] border-2 border-[#373737] w-8 h-8 flex items-center justify-center text-white font-bold">X</div>
          </button>
        </div>

        {/* Grid */}
        <div className="flex-1 bg-[#8b8b8b] border-2 border-[#373737] overflow-y-auto p-4 custom-scrollbar" style={{ touchAction: 'pan-y' }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => {
                    const isUnlocked = unlockedIds.includes(item.id);
                    const isSelected = selectedId === item.id;
                    const isInSquad = type === 'chars' && squad.includes(item.id);
                    const squadIndex = type === 'chars' ? squad.indexOf(item.id) + 1 : 0;
                    
                    let canAfford = false;
                    let costType = 'coins';
                    
                    if (type === 'chars') {
                         const bird = item as Bird;
                         costType = bird.unlockType === 'diamonds' ? 'diamonds' : 'coins';
                         canAfford = costType === 'diamonds' ? progress.diamonds >= bird.cost : progress.coins >= bird.cost;
                    }

                    const mapIndex = type === 'maps' ? parseInt(item.id.split('_')[1]) : 0;

                    return (
                        <div 
                            key={item.id}
                            className={`relative bg-[#8b8b8b] p-2 border-2 ${isSelected ? 'border-yellow-400 bg-[#a0a0a0]' : 'border-[#373737] hover:bg-[#999]'}`}
                        >
                            {isInSquad && (
                                <div className="absolute top-2 right-2 bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border border-white z-10">
                                    {squadIndex}
                                </div>
                            )}

                            <div className="flex gap-3">
                                {/* Icon */}
                                <div className={`w-16 h-16 bg-[#777] border-2 border-[#373737] flex items-center justify-center text-4xl`}>
                                    {type === 'chars' ? (item as Bird).emoji : <Box size={32} color={(item as GameMap).blockTheme.top} />}
                                </div>
                                
                                <div className="flex-1 flex flex-col justify-between text-white">
                                    <div className={`text-lg leading-tight`}>{item.name}</div>
                                    <div className="text-xs text-gray-300">
                                         {type === 'chars' ? 'Character' : `World ${mapIndex + 1}`}
                                    </div>
                                    
                                    <div className="mt-1 flex gap-2">
                                        {isUnlocked ? (
                                            <>
                                                <button 
                                                    onClick={() => onSelect(item.id, type === 'chars' ? 'bird' : 'map')}
                                                    disabled={isSelected}
                                                    className={`flex-1 text-sm py-1 border-2 border-[#373737] ${isSelected ? 'bg-green-700' : 'bg-[#555] hover:bg-[#666]'}`}
                                                >
                                                    {isSelected ? 'ACTIVE' : 'SELECT'}
                                                </button>
                                                {type === 'chars' && onToggleSquad && (
                                                    <button 
                                                        onClick={() => onToggleSquad(item.id)}
                                                        className={`px-2 py-1 border-2 border-[#373737] text-sm ${isInSquad ? 'bg-blue-600' : 'bg-[#444] hover:bg-[#555]'}`}
                                                        title={isInSquad ? "Remove from Squad" : "Add to Squad"}
                                                    >
                                                        {isInSquad ? '-' : '+'}
                                                    </button>
                                                )}
                                            </>
                                        ) : (
                                            type === 'chars' ? (
                                                <button 
                                                    onClick={() => onUnlock(item, 'bird')}
                                                    disabled={!canAfford}
                                                    className={`w-full text-sm py-1 border-2 border-[#373737] flex items-center justify-center gap-2 ${canAfford ? 'bg-yellow-600' : 'bg-[#444] text-[#888]'}`}
                                                >
                                                    {item.cost} {costType === 'diamonds' ? '💎' : '🟡'}
                                                </button>
                                            ) : (
                                                <div className="w-full text-xs py-1 flex items-center gap-1 text-gray-400">
                                                    <Lock size={12} /> Complete World {mapIndex}
                                                </div>
                                            )
                                        )}
                                    </div>
                                </div>
                            </div>
                            
                            {/* Lore Button */}
                             <div className="mt-2 text-xs text-[#ddd] italic border-t border-[#666] pt-1">
                                {lore[item.id] ? (
                                    <span>"{lore[item.id]}"</span>
                                ) : (
                                    <button 
                                        onClick={() => handleLoreRequest(item)}
                                        className="text-purple-300 flex items-center gap-1 hover:underline"
                                    >
                                        <Sparkles size={10} /> AI Lore
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>

        <div className="mt-2 flex justify-between items-center px-2 text-[#404040] text-xl">
             <div>Wallet</div>
             <div className="flex gap-4">
                 <div className="flex items-center gap-2 bg-[#8b8b8b] border-2 border-[#373737] px-3 py-1 text-white">
                     <span>{progress.coins}</span> 🟡
                 </div>
                 <div className="flex items-center gap-2 bg-[#8b8b8b] border-2 border-[#373737] px-3 py-1 text-white">
                     <span>{progress.diamonds}</span> 💎
                 </div>
             </div>
        </div>
      </div>
    </div>
  );
};
