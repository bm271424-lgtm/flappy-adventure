import React, { useState, useEffect, useCallback } from 'react';
import { ViewState, GameStatus, Level, Bird, GameMap } from './types';
import { loadProgress, saveProgress } from './services/storageService';
import { audio } from './services/audioService';
import { BIRDS, MAPS } from './constants';
import { generateLevel } from './services/levelGenerator';
import { MainMenu } from './components/MainMenu';
import { LevelSelect } from './components/LevelSelect';
import { Shop } from './components/Shop';
import { GameCanvas } from './components/GameCanvas';
import { GameOver } from './components/GameOver';
import { PauseMenu } from './components/PauseMenu';
import { SquadSelector } from './components/SquadSelector';
import { Menu } from 'lucide-react';

export default function App() {
  const [view, setView] = useState<ViewState>('MENU');
  const [gameStatus, setGameStatus] = useState<GameStatus>(GameStatus.IDLE);
  const [progress, setProgress] = useState(loadProgress);
  const [muted, setMuted] = useState(false);
  
  // Game Session State
  const [currentScore, setCurrentScore] = useState(0);
  const [sessionCoins, setSessionCoins] = useState(0);
  const [activeLevel, setActiveLevel] = useState<Level | null>(null);
  const [restartKey, setRestartKey] = useState(0);
  const [battleSquad, setBattleSquad] = useState<string[]>([]);
  
  // Snapshot for Game Over screen
  const [lastRunStats, setLastRunStats] = useState({ score: 0, coins: 0, diamonds: 0, isWin: false, reason: '' });

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
      // Init audio context on first interaction
      const initAudio = () => audio.init();
      window.addEventListener('click', initAudio, { once: true });
      window.addEventListener('keydown', initAudio, { once: true });
  }, []);

  const activeBird = BIRDS.find(b => b.id === progress.selectedBirdId) || BIRDS[0];
  const activeMap = activeLevel 
      ? (MAPS.find(m => m.id === activeLevel.mapId) || MAPS[0]) 
      : (MAPS.find(m => m.id === progress.selectedMapId) || MAPS[0]);

  // Handle switching bird in the active session
  const switchBird = useCallback((nextId: string) => {
      setProgress(prev => ({
          ...prev,
          selectedBirdId: nextId
      }));
      audio.playClick();
  }, []);

  const handleStartLevel = (levelId: number) => {
      const level = generateLevel(levelId);
      setActiveLevel(level);
      
      // Level 10, 20, 30... are boss levels requiring squad selection
      const isBossLevel = level.type === 'boss' || level.type === 'final_boss';
      
      if (isBossLevel) {
          setView('SQUAD_SELECT');
      } else {
          startGameplay(level);
      }
  };

  const startGameplay = (level: Level, customSquad?: string[]) => {
      const squad = customSquad && customSquad.length > 0 ? customSquad : [progress.selectedBirdId];
      setBattleSquad(squad);
      
      // Ensure the first bird in squad is selected
      if (squad[0] !== progress.selectedBirdId) {
          setProgress(prev => ({ ...prev, selectedBirdId: squad[0] }));
      }

      setGameStatus(GameStatus.PLAYING);
      setView('GAME');
      setCurrentScore(0);
      setSessionCoins(0);
      setRestartKey(prev => prev + 1);
  };

  const handleGameOver = (finalScore: number, finalCoins: number, finalDiamonds: number, isWin: boolean, reason: string = '') => {
    let totalCoins = progress.coins + finalCoins;
    let earnedDiamonds = progress.diamonds + finalDiamonds; 
    let rewardDiamonds = 0; 

    if (isWin && activeLevel) {
        totalCoins += activeLevel.reward;
        if (activeLevel.diamondReward > 0) {
            rewardDiamonds = activeLevel.diamondReward;
            earnedDiamonds += rewardDiamonds;
            audio.playDiamond();
        }
    }

    const currentHigh = progress.highScores[activeMap.id] || 0;
    const newHigh = Math.max(currentHigh, finalScore);
    let newMax = progress.maxLevelReached;
    const newlyUnlockedMaps = [...progress.unlockedMaps];

    if (isWin && activeLevel) {
        if (activeLevel.id === progress.maxLevelReached) newMax = activeLevel.id + 1;
        if (activeLevel.id % 10 === 0) {
            const nextMapIndex = activeLevel.id / 10;
            if (nextMapIndex < MAPS.length) {
                const nextMapId = `map_${nextMapIndex}`;
                if (!newlyUnlockedMaps.includes(nextMapId)) newlyUnlockedMaps.push(nextMapId);
            }
        }
    }

    setProgress(prev => ({
        ...prev,
        coins: totalCoins,
        diamonds: earnedDiamonds,
        highScores: { ...prev.highScores, [activeMap.id]: newHigh },
        maxLevelReached: newMax,
        unlockedMaps: newlyUnlockedMaps
    }));

    setLastRunStats({ 
        score: finalScore, 
        coins: finalCoins + (isWin && activeLevel ? activeLevel.reward : 0), 
        diamonds: finalDiamonds + rewardDiamonds, 
        isWin, 
        reason 
    });

    setGameStatus(GameStatus.GAME_OVER);
  };

  const handlePause = () => { if (gameStatus === GameStatus.PLAYING) setGameStatus(GameStatus.PAUSED); };
  const handleResume = () => { if (gameStatus === GameStatus.PAUSED) setGameStatus(GameStatus.PLAYING); };
  const handleRestart = () => {
    setCurrentScore(0); setSessionCoins(0); setRestartKey(prev => prev + 1); setGameStatus(GameStatus.PLAYING);
  };
  const handleNextLevel = () => { if (activeLevel) handleStartLevel(activeLevel.id + 1); };
  const handleHome = () => { setGameStatus(GameStatus.IDLE); setView('MENU'); setActiveLevel(null); };
  const handleToggleMute = () => { const isMuted = audio.toggleMute(); setMuted(isMuted); };

  const handleUnlock = (item: Bird | GameMap, type: 'bird' | 'map') => {
      if (type === 'map' || !('cost' in item)) return;
      const bird = item as Bird;
      const costType = bird.unlockType === 'diamonds' ? 'diamonds' : 'coins';
      
      if (costType === 'diamonds') {
          if (progress.diamonds >= bird.cost) {
              setProgress(prev => ({
                  ...prev,
                  diamonds: prev.diamonds - bird.cost,
                  unlockedBirds: [...prev.unlockedBirds, bird.id],
                  selectedBirdId: bird.id,
                  squad: prev.squad.includes(bird.id) ? prev.squad : (prev.squad.length < 5 ? [...prev.squad, bird.id] : prev.squad)
              }));
          }
      } else {
          if (progress.coins >= bird.cost) {
             setProgress(prev => ({
                ...prev,
                coins: prev.coins - bird.cost,
                unlockedBirds: [...prev.unlockedBirds, bird.id],
                selectedBirdId: bird.id,
                squad: prev.squad.includes(bird.id) ? prev.squad : (prev.squad.length < 5 ? [...prev.squad, bird.id] : prev.squad)
             }));
          }
      }
  };

  const handleSelect = (id: string, type: 'bird' | 'map') => {
      setProgress(prev => ({
          ...prev,
          selectedBirdId: type === 'bird' ? id : prev.selectedBirdId,
          selectedMapId: type === 'map' ? id : prev.selectedMapId
      }));
  };

  return (
    <div className={`relative w-full h-screen overflow-hidden ${activeMap.background}`}>
      {view === 'GAME' && activeLevel && (
        <GameCanvas 
            key={`${activeLevel.id}-${restartKey}`}
            bird={activeBird}
            map={activeMap}
            level={activeLevel}
            status={gameStatus}
            onGameOver={handleGameOver}
            onScoreUpdate={setCurrentScore}
            onCoinUpdate={setSessionCoins}
            onPause={handlePause}
            squadIds={battleSquad}
            onBirdSwitch={switchBird}
        />
      )}
      {view === 'SQUAD_SELECT' && activeLevel && (
          <SquadSelector 
            unlockedBirds={BIRDS.filter(b => progress.unlockedBirds.includes(b.id))}
            onConfirm={(squad) => startGameplay(activeLevel, squad)}
            onCancel={() => setView('LEVEL_SELECT')}
          />
      )}
      {view === 'GAME' && gameStatus !== GameStatus.GAME_OVER && activeLevel && (
        <>
            <div className="absolute top-safe w-full flex flex-col items-center pointer-events-none z-10">
                <span className="text-5xl text-white drop-shadow-[2px_2px_0_#000] font-minecraft">{currentScore}</span>
                <span className="text-gray-200 text-lg drop-shadow shadow-black bg-black/30 px-2 rounded">
                    {activeLevel.type === 'coin_hunt' ? `Coins: ${sessionCoins}/${activeLevel.targetValue}` : `Goal: ${activeLevel.targetValue}`}
                </span>
            </div>
            <button onClick={handlePause} className="absolute top-safe right-safe z-20 bg-[#7c7c7c] border-2 border-[#b8b8b8] border-b-[#373737] border-r-[#373737] p-2 hover:bg-[#8b8b8b] text-white rounded"><Menu size={24} /></button>
        </>
      )}
      {gameStatus === GameStatus.PAUSED && <PauseMenu onResume={handleResume} onRestart={handleRestart} onQuit={handleHome} muted={muted} onToggleMute={handleToggleMute} />}
      {gameStatus === GameStatus.GAME_OVER && activeLevel && <GameOver isWin={lastRunStats.isWin} score={lastRunStats.score} coinsEarned={lastRunStats.coins} diamondsEarned={lastRunStats.diamonds} mapName={activeMap.name} onRestart={handleRestart} onHome={handleHome} onNextLevel={handleNextLevel} hasNextLevel={true} />}
      {view === 'MENU' && <MainMenu progress={progress} currentBird={activeBird} onOpenLevelSelect={() => setView('LEVEL_SELECT')} onOpenShop={(type) => setView(type === 'chars' ? 'SHOP_CHARS' : 'SHOP_MAPS')} muted={muted} onToggleMute={handleToggleMute} />}
      {view === 'LEVEL_SELECT' && <LevelSelect progress={progress} onSelectLevel={handleStartLevel} onClose={() => setView('MENU')} />}
      {(view === 'SHOP_CHARS' || view === 'SHOP_MAPS') && <Shop type={view === 'SHOP_CHARS' ? 'chars' : 'maps'} progress={progress} onClose={() => setView('MENU')} onSelect={(id, type) => handleSelect(id, type)} onUnlock={(item, type) => handleUnlock(item, type)} />}
    </div>
  );
}
