import React, { useState, useMemo } from 'react';
import { Bird, GameMap, UserProgress, BirdCategory } from '../types';
import { BIRDS, MAPS } from '../constants';
import { Box, Sparkles, Gem } from 'lucide-react';
import { generateLore } from '../services/geminiService';

interface ShopProps {
  type: 'chars' | 'maps';
  progress: UserProgress;
  onClose: () => void;
  onSelect: (id: string, type: 'bird' | 'map') => void;
  onUnlock: (item: Bird | GameMap, type: 'bird' | 'map') => void;
}

const CATEGORIES: BirdCategory[] = ['basic', 'elemental', 'material', 'monster', 'special', 'legendary'];

export const Shop: React.FC<ShopProps> = ({ type, progress, onClose, onSelect, onUnlock }) => {
  const [activeCategory, setActiveCategory] = useState<BirdCategory>('basic');
  const [lore, setLore] = useState<Record<string, string>>({});
  const [loadingLore, setLoadingLore] = useState<string | null>(null);

  const items = useMemo(() => {
      if (type === 'maps') return MAPS;
      return BIRDS.filter(b => b.category === activeCategory);
  }, [type, activeCategory]);

  const unlockedIds = type === 'chars' ? progress.unlockedBirds : progress.unlockedMaps;
  const selectedId = type === 'chars' ? progress.selectedBirdId : progress.selectedMapId;

  const handleLoreRequest = async (item: Bird | GameMap) => {
    if (lore[item.id]) return;
    setLoadingLore(item.id);
    const text = await generateLore(item.name, type === 'chars' ? 'bird' : 'map');
    setLore(prev => ({ ...prev, [item.id]: text }));
    setLoadingLore(null);
  };

  return (
    <div className="absolute inset-0 bg-[#000000]/80 z-20 flex items-center justify-center p-4 font-minecraft">
      <div className="bg-[#c6c6c6] p-2 border-4 border-[#555555] rounded-none w-full max-w-4xl h-[90vh] flex flex-col shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-2 px-2 text-[#404040]">
          <h2 className="text-3xl tracking-wide uppercase">{type === 'chars' ? 'Skin Select' : 'World Select'}</h2>
          <button onClick={onClose} className="hover:text-red-600">
             <div className="bg-[#8b8b8b] border-2 border-[#373737] w-8 h-8 flex items-center justify-center text-white font-bold">X</div>
          </button>
        </div>

        {/* Tabs for Birds */}
        {type === 'chars' && (
            <div className="flex flex-wrap gap-2 px-2 mb-2">
                {CATEGORIES.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`px-3 py-1 text-lg border-2 border-b-0 uppercase ${activeCategory === cat ? 'bg-[#8b8b8b] text-white border-[#373737]' : 'bg-[#555] text-[#aaa] border-transparent hover:bg-[#666]'} ${cat === 'legendary' ? 'text-purple-300' : ''}`}
                    >
                        {cat}
                    </button>
                ))}
            </div>
        )}

        {/* Grid */}
        <div className="flex-1 bg-[#8b8b8b] border-2 border-[#373737] overflow-y-auto p-4 custom-scrollbar">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => {
                    const isUnlocked = unlockedIds.includes(item.id);
                    const isSelected = selectedId === item.id;
                    const isLegendary = (item as Bird).category === 'legendary';
                    const costType = item.unlockType === 'diamonds' ? 'diamonds' : 'coins';
                    const canAfford = costType === 'diamonds' ? progress.diamonds >= item.cost : progress.coins >= item.cost;

                    return (
                        <div 
                            key={item.id}
                            className={`relative bg-[#8b8b8b] p-2 border-2 ${isSelected ? 'border-yellow-400 bg-[#a0a0a0]' : isLegendary ? 'border-purple-500' : 'border-[#373737] hover:bg-[#999]'}`}
                        >
                            <div className="flex gap-3">
                                {/* Icon */}
                                <div className={`w-16 h-16 bg-[#777] border-2 border-[#373737] flex items-center justify-center text-4xl ${isLegendary ? 'animate-pulse shadow-[0_0_10px_#a855f7]' : ''}`}>
                                    {type === 'chars' ? (item as Bird).emoji : <Box size={32} color={(item as GameMap).blockTheme.top} />}
                                </div>
                                
                                <div className="flex-1 flex flex-col justify-between text-white">
                                    <div className={`text-lg leading-tight ${isLegendary ? 'text-purple-200' : ''}`}>{item.name}</div>
                                    <div className="text-xs text-gray-300">
                                         {type === 'chars' ? (item as Bird).category : `World ${parseInt(item.id.split('_')[1]) + 1}`}
                                    </div>
                                    
                                    <div className="mt-1">
                                        {isUnlocked ? (
                                            <button 
                                                onClick={() => onSelect(item.id, type === 'chars' ? 'bird' : 'map')}
                                                disabled={isSelected}
                                                className={`w-full text-sm py-1 border-2 border-[#373737] ${isSelected ? 'bg-green-700' : 'bg-[#555] hover:bg-[#666]'}`}
                                            >
                                                {isSelected ? 'EQUIPPED' : 'EQUIP'}
                                            </button>
                                        ) : (
                                            <button 
                                                onClick={() => onUnlock(item, type === 'chars' ? 'bird' : 'map')}
                                                disabled={!canAfford}
                                                className={`w-full text-sm py-1 border-2 border-[#373737] flex items-center justify-center gap-2 ${canAfford ? 'bg-yellow-600' : 'bg-[#444] text-[#888]'}`}
                                            >
                                                {item.cost} {costType === 'diamonds' ? '💎' : '🟡'}
                                            </button>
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