import React, { useState, useEffect } from 'react';
import { ViewState, GameStatus, Level } from './types';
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

  const handleStartLevel = (levelId: number) => {
      const level = generateLevel(levelId);
      setActiveLevel(level);
      setGameStatus(GameStatus.PLAYING);
      setView('GAME');
      setCurrentScore(0);
      setSessionCoins(0);
      setRestartKey(prev => prev + 1);
  };

  const handleGameOver = (finalScore: number, finalCoins: number, finalDiamonds: number, isWin: boolean, reason: string = '') => {
    // 1. Calculate Rewards
    let totalCoins = progress.coins + finalCoins;
    let earnedDiamonds = progress.diamonds + finalDiamonds; // Add collected diamonds from session

    let rewardDiamonds = 0; // Bonus from level completion

    if (isWin && activeLevel) {
        totalCoins += activeLevel.reward;
        
        // Bonus Diamond Rewards for winning
        if (activeLevel.diamondReward > 0) {
            rewardDiamonds = activeLevel.diamondReward;
            earnedDiamonds += rewardDiamonds;
            audio.playDiamond();
        }
    }

    // 2. Update Progress
    const currentHigh = progress.highScores[activeMap.id] || 0;
    const newHigh = Math.max(currentHigh, finalScore);
    
    // Unlock Next Level logic
    let newMax = progress.maxLevelReached;
    const newlyUnlockedMaps = [...progress.unlockedMaps];

    if (isWin && activeLevel) {
        // Unlock next level ID
        if (activeLevel.id === progress.maxLevelReached) {
            newMax = activeLevel.id + 1;
        }

        // AUTO-UNLOCK NEXT WORLD on Boss Defeat (Every 10 levels)
        if (activeLevel.id % 10 === 0) {
            const nextMapIndex = Math.floor(activeLevel.id / 10);
            if (nextMapIndex < MAPS.length) {
                const nextMapId = MAPS[nextMapIndex].id;
                if (!newlyUnlockedMaps.includes(nextMapId)) {
                    newlyUnlockedMaps.push(nextMapId);
                }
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

    // 3. Save stats for UI (show total gained in this run)
    // We combine collected + reward for display
    setLastRunStats({ 
        score: finalScore, 
        coins: finalCoins + (isWin && activeLevel ? activeLevel.reward : 0), 
        diamonds: finalDiamonds + rewardDiamonds, 
        isWin, 
        reason 
    });

    // 4. Stop Game
    setGameStatus(GameStatus.GAME_OVER);
  };

  const handlePause = () => {
      if (gameStatus === GameStatus.PLAYING) {
          setGameStatus(GameStatus.PAUSED);
      }
  };

  const handleResume = () => {
      if (gameStatus === GameStatus.PAUSED) {
          setGameStatus(GameStatus.PLAYING);
      }
  };

  const handleRestart = () => {
    setCurrentScore(0);
    setSessionCoins(0);
    setRestartKey(prev => prev + 1);
    setGameStatus(GameStatus.PLAYING);
  };

  const handleNextLevel = () => {
      if (activeLevel) {
          handleStartLevel(activeLevel.id + 1);
      }
  };

  const handleHome = () => {
    setGameStatus(GameStatus.IDLE);
    setView('MENU');
    setActiveLevel(null);
  };

  const handleToggleMute = () => {
      const isMuted = audio.toggleMute();
      setMuted(isMuted);
  };

  const handleUnlock = (item: any, type: 'bird' | 'map') => {
      const costType = type === 'bird' && item.unlockType === 'diamonds' ? 'diamonds' : 'coins';
      
      if (costType === 'diamonds') {
          if (progress.diamonds >= item.cost) {
              setProgress(prev => ({
                  ...prev,
                  diamonds: prev.diamonds - item.cost,
                  unlockedBirds: [...prev.unlockedBirds, item.id],
                  selectedBirdId: item.id
              }));
          }
      } else {
          if (progress.coins >= item.cost) {
             setProgress(prev => {
                const newCoins = prev.coins - item.cost;
                if (type === 'bird') {
                    return {
                        ...prev,
                        coins: newCoins,
                        unlockedBirds: [...prev.unlockedBirds, item.id],
                        selectedBirdId: item.id
                    };
                } else {
                    return {
                        ...prev,
                        coins: newCoins,
                        unlockedMaps: [...prev.unlockedMaps, item.id],
                        selectedMapId: item.id
                    };
                }
             });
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
        />
      )}

      {/* HUD */}
      {view === 'GAME' && gameStatus !== GameStatus.GAME_OVER && activeLevel && (
        <>
            <div className="absolute top-4 w-full flex flex-col items-center pointer-events-none z-10">
                <span className="text-5xl text-white drop-shadow-[2px_2px_0_#000] font-minecraft">{currentScore}</span>
                <span className="text-gray-200 text-lg drop-shadow shadow-black bg-black/30 px-2 rounded">
                    {activeLevel.type === 'coin_hunt' ? `Coins: ${sessionCoins}/${activeLevel.targetValue}` : `Goal: ${activeLevel.targetValue}`}
                </span>
            </div>
            
            <button 
                onClick={handlePause}
                className="absolute top-4 right-4 z-20 bg-[#7c7c7c] border-2 border-[#b8b8b8] border-b-[#373737] border-r-[#373737] p-2 hover:bg-[#8b8b8b] text-white"
            >
                <Menu size={24} />
            </button>
        </>
      )}

      {/* Pause Menu */}
      {gameStatus === GameStatus.PAUSED && (
          <PauseMenu 
            onResume={handleResume}
            onRestart={handleRestart}
            onQuit={handleHome}
            muted={muted}
            onToggleMute={handleToggleMute}
          />
      )}

      {/* Game Result Screen */}
      {gameStatus === GameStatus.GAME_OVER && activeLevel && (
        <GameOver 
            isWin={lastRunStats.isWin}
            score={lastRunStats.score}
            coinsEarned={lastRunStats.coins}
            diamondsEarned={lastRunStats.diamonds}
            mapName={activeMap.name}
            onRestart={handleRestart}
            onHome={handleHome}
            onNextLevel={handleNextLevel}
            hasNextLevel={true} 
        />
      )}

      {/* Menus */}
      {view === 'MENU' && (
        <MainMenu 
          progress={progress}
          currentBird={activeBird}
          onOpenLevelSelect={() => setView('LEVEL_SELECT')}
          onOpenShop={(type) => setView(type === 'chars' ? 'SHOP_CHARS' : 'SHOP_MAPS')}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {view === 'LEVEL_SELECT' && (
          <LevelSelect 
             progress={progress}
             onSelectLevel={handleStartLevel}
             onClose={() => setView('MENU')}
          />
      )}

      {(view === 'SHOP_CHARS' || view === 'SHOP_MAPS') && (
        <Shop 
          type={view === 'SHOP_CHARS' ? 'chars' : 'maps'}
          progress={progress}
          onClose={() => setView('MENU')}
          onSelect={(id, type) => handleSelect(id, type)}
          onUnlock={(item, type) => handleUnlock(item, type)}
        />
      )}
    </div>
  );
}