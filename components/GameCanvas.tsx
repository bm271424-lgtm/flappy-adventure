
import React, { useEffect, useRef, useCallback, useState } from 'react';
import { Bird, GameMap, GameStatus, BlockTheme, Level } from '../types';
import { DEFAULT_CONFIG } from '../constants';
import { audio } from '../services/audioService';

interface GameCanvasProps {
  bird: Bird;
  map: GameMap;
  level: Level;
  status: GameStatus;
  onGameOver: (score: number, coins: number, diamonds: number, win: boolean, reason?: string) => void;
  onScoreUpdate: (score: number) => void;
  onCoinUpdate: (coins: number) => void;
  onPause: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface Projectile {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
}

interface Cloud {
    x: number;
    y: number;
    w: number;
    h: number;
    speed: number;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  bird,
  map,
  level,
  status,
  onGameOver,
  onScoreUpdate,
  onCoinUpdate,
  onPause
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const [showBossWarning, setShowBossWarning] = useState(false);
  
  const gameStateRef = useRef({
    birdY: 300,
    birdVelocity: 0,
    pipes: [] as { x: number; topHeight: number; passed: boolean }[],
    coins: [] as { x: number; y: number; collected: boolean; rotation: number; type: 'coin' | 'diamond' }[],
    projectiles: [] as Projectile[],
    particles: [] as Particle[],
    clouds: [] as Cloud[],
    groundOffset: 0,
    score: 0,
    sessionCoins: 0,
    sessionDiamonds: 0,
    frames: 0,
    timeElapsed: 0, 
    bossHealth: level.rules.boss?.maxHealth || 100,
    bossY: 300,
    bossDir: 1,
    lightningAlpha: 0,
    shakeX: 0,
    shakeY: 0,
  });

  // Reset Game Logic
  const resetGame = useCallback(() => {
    const initialClouds: Cloud[] = [];
    for(let i=0; i<6; i++) {
        initialClouds.push({
            x: Math.random() * window.innerWidth,
            y: 50 + Math.random() * (window.innerHeight * 0.3),
            w: 60 + Math.random() * 80, 
            h: 30 + Math.random() * 20,
            speed: 0.1 + Math.random() * 0.2
        });
    }

    gameStateRef.current = {
      birdY: window.innerHeight / 2,
      birdVelocity: 0,
      pipes: [],
      coins: [],
      projectiles: [],
      particles: [],
      clouds: initialClouds,
      groundOffset: 0,
      score: 0,
      sessionCoins: 0,
      sessionDiamonds: 0,
      frames: 0,
      timeElapsed: 0,
      bossHealth: level.rules.boss?.maxHealth || 100,
      bossY: window.innerHeight / 2,
      bossDir: 1,
      lightningAlpha: 0,
      shakeX: 0,
      shakeY: 0,
    };
    onScoreUpdate(0);
    onCoinUpdate(0);
    
    if (level.type === 'boss' || level.type === 'final_boss') {
        setShowBossWarning(true);
        audio.playBossRoar();
        setTimeout(() => setShowBossWarning(false), 3000);
    } else {
        setShowBossWarning(false);
    }
  }, [level, onScoreUpdate, onCoinUpdate]);

  useEffect(() => {
    if (status === GameStatus.PLAYING && gameStateRef.current.frames === 0) {
      resetGame();
    }
  }, [status, resetGame]);

  // Input Handling
  const jump = useCallback(() => {
    if (status !== GameStatus.PLAYING) return;
    const gMult = level.rules.gravityMultiplier || 1;
    gameStateRef.current.birdVelocity = DEFAULT_CONFIG.jumpStrength * gMult;
    audio.playJump();
  }, [status, level]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') jump();
      if (e.code === 'Escape') onPause();
    };
    const handleTouch = (e: TouchEvent) => {
        if ((e.target as HTMLElement).tagName !== 'BUTTON') jump();
    };
    const handleMouseDown = (e: MouseEvent) => {
        if ((e.target as HTMLElement).tagName !== 'BUTTON') jump();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouch);
    window.addEventListener('mousedown', handleMouseDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouch);
      window.removeEventListener('mousedown', handleMouseDown);
    };
  }, [jump, onPause]);

  // --- RENDERING HELPERS ---

  const drawBlock = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, theme: BlockTheme) => {
    ctx.fillStyle = theme.main;
    ctx.fillRect(x, y, size, size);
    
    ctx.fillStyle = theme.detail;
    const p = size / 4;
    ctx.fillRect(x + p, y + p, p, p);
    ctx.fillRect(x + p*3, y + p*2, p, p);
    
    if (theme.top !== theme.main) {
        ctx.fillStyle = theme.top;
        ctx.fillRect(x, y, size, size/4);
    }
    
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, size, size);
  };

  const drawSky = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const isNight = level.type === 'dark' || map.name.includes('Dark') || map.name.includes('Space') || map.name.includes('Void');
      
      const celestialSize = 70;
      const celestialX = width - 150;
      const celestialY = 80;
      const centerX = celestialX + celestialSize / 2;
      const centerY = celestialY + celestialSize / 2;

      if (isNight) {
        ctx.fillStyle = '#Fefefe';
        ctx.beginPath();
        ctx.arc(centerX, centerY, celestialSize / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#e0e0e0';
        ctx.beginPath();
        ctx.arc(centerX - 10, centerY - 5, 8, 0, Math.PI * 2);
        ctx.arc(centerX + 15, centerY + 10, 6, 0, Math.PI * 2);
        ctx.arc(centerX + 5, centerY - 15, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FFFF00';
        ctx.beginPath();
        ctx.arc(centerX, centerY, celestialSize / 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'rgba(255, 255, 0, 0.2)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, (celestialSize / 2) + 15, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isNight ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.8)';
      gameStateRef.current.clouds.forEach(c => {
          const r = c.h / 1.5; 
          ctx.beginPath();
          ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
          ctx.arc(c.x + c.w * 0.3, c.y - r * 0.5, r * 1.3, 0, Math.PI * 2);
          ctx.arc(c.x + c.w * 0.7, c.y - r * 0.2, r * 1.1, 0, Math.PI * 2);
          ctx.arc(c.x + c.w, c.y, r * 0.9, 0, Math.PI * 2);
          ctx.fill();
      });
  };

  const drawAdvancedVoxelBird = (ctx: CanvasRenderingContext2D, x: number, y: number, velocity: number, birdDef: Bird, frame: number) => {
      ctx.save();
      ctx.translate(x, y);

      const rot = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, (velocity * 0.1)));
      if (level.rules.gravityMultiplier === -1) ctx.scale(1, -1);
      ctx.rotate(rot);

      const s = 4;

      // Body
      ctx.fillStyle = birdDef.color;
      ctx.fillRect(-5*s, -4*s, 10*s, 8*s);
      
      // Face
      ctx.fillStyle = birdDef.textureColor || birdDef.color;
      ctx.fillRect(0, -4*s, 5*s, 8*s);

      // Eyes
      ctx.fillStyle = 'white';
      ctx.fillRect(1*s, -2*s, 3*s, 3*s); 
      
      ctx.fillStyle = birdDef.eyeColor || 'black';
      ctx.fillRect(3*s, -1*s, 1*s, 1*s);

      // Beak
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(4*s, 0, 4*s, 3*s);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(4*s, 2*s, 4*s, 1*s);

      // Wings
      const flap = Math.sin(frame * 0.8);
      const wingOffset = flap * 3 * s;
      
      ctx.fillStyle = birdDef.textureColor || birdDef.color;
      ctx.fillRect(-3*s, 0 + wingOffset, 6*s, 4*s);
      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-3*s, 0 + wingOffset, 6*s, 4*s);

      // Feet
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-1*s, 4*s, 2*s, 2*s);

      // Tail
      const tailBob = Math.cos(frame * 0.5) * s;
      ctx.fillStyle = birdDef.textureColor || birdDef.color;
      ctx.fillRect(-7*s, -1*s + tailBob, 2*s, 4*s);

      if (birdDef.isLegendary) {
          ctx.strokeStyle = birdDef.color;
          ctx.lineWidth = 2;
          ctx.shadowColor = birdDef.color;
          ctx.shadowBlur = 15;
          ctx.strokeRect(-6*s, -5*s, 12*s, 10*s);
      }

      ctx.restore();
  };

  const drawPixelCoin = (ctx: CanvasRenderingContext2D, x: number, y: number, theme: GameMap['coinTheme'], rotation: number, type: 'coin' | 'diamond') => {
      ctx.save();
      ctx.translate(x, y);
      
      const widthScale = Math.abs(Math.cos(rotation));
      ctx.scale(widthScale, 1);

      const s = 15; 

      if (type === 'diamond') {
          const cOutline = '#0e7490';
          const cMain = '#06b6d4';
          const cHighlight = '#67e8f9';
          
          ctx.fillStyle = cOutline;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s, 0);
          ctx.fill();

          ctx.fillStyle = cMain;
          const m = 3;
          ctx.beginPath();
          ctx.moveTo(0, -s+m);
          ctx.lineTo(s-m, 0);
          ctx.lineTo(0, s-m);
          ctx.lineTo(-s+m, 0);
          ctx.fill();

          ctx.fillStyle = cHighlight;
          ctx.fillRect(-s/4, -s/4, s/2, s/2);

      } else {
          const cOutline = '#B45309'; 
          const cMain = '#F59E0B';    
          const cHighlight = '#FCD34D'; 

          ctx.fillStyle = cOutline;
          ctx.beginPath();
          ctx.fillRect(-s/2, -s, s, s*2); 
          ctx.fillRect(-s, -s/2, s*2, s); 
          ctx.fillRect(-s*0.8, -s*0.8, s*1.6, s*1.6); 
          
          ctx.fillStyle = cMain;
          const m = 3; 
          ctx.fillRect(-(s-m)/2, -(s-m), (s-m), (s-m)*2);
          ctx.fillRect(-(s-m), -(s-m)/2, (s-m)*2, (s-m));
          ctx.fillRect(-(s-m)*0.8, -(s-m)*0.8, (s-m)*1.6, (s-m)*1.6);

          ctx.fillStyle = cHighlight;
          ctx.fillRect(-s/4, -s/4, s/2, s/2);
          
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(-s/2, -s/2, s/4, s/4);
      }

      ctx.restore();
  };

  const drawBoss = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string) => {
      const size = level.type === 'final_boss' ? 120 : 80;
      ctx.save();
      ctx.translate(x, y);
      const floatY = Math.sin(gameStateRef.current.frames * 0.1) * 10;
      ctx.translate(0, floatY);

      ctx.shadowColor = color;
      ctx.shadowBlur = 30;

      ctx.fillStyle = color;
      ctx.fillRect(-size/2, -size/2, size, size);
      
      ctx.fillStyle = 'black';
      ctx.fillRect(-size/4, -size/4, size/2, size/8); 
      ctx.fillStyle = 'red';
      ctx.fillRect(-size/5, -size/5, size/10, size/10); 
      ctx.fillRect(size/10, -size/5, size/10, size/10); 

      ctx.fillStyle = 'black';
      ctx.fillRect(-size/4, size/4, size/2, size/4); 
      
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 4;
      ctx.strokeRect(-size/2, -size/2, size, size);
      ctx.restore();
  };

  // --- GAME LOOP ---

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.imageSmoothingEnabled = false;

    const render = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const { width, height } = canvas;
      const state = gameStateRef.current;
      const blockSize = 40;
      const groundY = height - 80;
      const isBossMode = level.type === 'boss' || level.type === 'final_boss';
      
      // Calculate effective gap size
      const effectiveGapSize = Math.floor(map.gapSize * (level.rules.gapSizeMultiplier || 1));

      if (status === GameStatus.PLAYING) {
        state.frames++;
        if (state.frames % 60 === 0) state.timeElapsed++;

        // GRAVITY & MOVEMENT
        const gravity = DEFAULT_CONFIG.gravity * bird.gravityScale * (level.rules.gravityMultiplier || 1);
        state.birdVelocity += gravity;
        state.birdY += state.birdVelocity;

        // BOUNDS
        if (state.birdY + 20 >= groundY) {
            audio.playHit();
            onGameOver(state.score, state.sessionCoins, state.sessionDiamonds, false, "Hit Ground");
        }
        if (state.birdY < 0) { state.birdY = 0; state.birdVelocity = 0; }

        // WIN CONDITIONS
        if (!isBossMode) {
             if (level.type === 'coin_hunt') {
                if (state.sessionCoins >= level.targetValue) {
                    audio.playWin();
                    onGameOver(state.score, state.sessionCoins, state.sessionDiamonds, true, "Coins Collected!");
                }
                if (level.rules.timeLimit && state.timeElapsed >= level.rules.timeLimit) {
                    onGameOver(state.score, state.sessionCoins, state.sessionDiamonds, false, "Time's Up!");
                }
             } else if (level.type === 'time_attack') {
                 if (state.timeElapsed >= level.targetValue) {
                     audio.playWin();
                     onGameOver(state.score, state.sessionCoins, state.sessionDiamonds, true, "Time Survived!");
                 }
             } else if (state.score >= level.targetValue) {
                audio.playWin();
                onGameOver(state.score, state.sessionCoins, state.sessionDiamonds, true, "Level Complete!");
             }
        } else {
             if (state.timeElapsed >= level.targetValue) {
                 audio.playWin();
                 onGameOver(state.score, state.sessionCoins, state.sessionDiamonds, true, "Boss Defeated!");
             }
        }

        const speedAcceleration = Math.min(6, state.frames * 0.001); 
        const pipeSpeed = map.baseSpeed + bird.speedBonus + speedAcceleration;

        // SPAWNING
        const dynamicSpawnRate = Math.max(60, DEFAULT_CONFIG.spawnRate - (level.id * 0.5) - (speedAcceleration * 5)); 
        
        if (!isBossMode && state.frames % Math.floor(dynamicSpawnRate) === 0) {
          const minPipe = 80;
          const maxPipe = height - 80 - effectiveGapSize - 80;
          let topHeight = Math.floor(Math.random() * (maxPipe - minPipe + 1)) + minPipe;
          topHeight = Math.floor(topHeight / blockSize) * blockSize;
          
          state.pipes.push({ x: width, topHeight, passed: false });
          
          const isDiamond = Math.random() < 0.1;

          state.coins.push({ 
              x: width + 20, 
              y: topHeight + (effectiveGapSize / 2), 
              collected: false, 
              rotation: 0,
              type: isDiamond ? 'diamond' : 'coin'
          });
        }
        
        // Update Clouds
        state.clouds.forEach(c => {
            c.x -= c.speed;
            if (c.x + c.w + 100 < 0) { 
                c.x = width;
                c.y = 50 + Math.random() * (height * 0.3);
            }
        });

        // BOSS LOGIC
        if (isBossMode && level.rules.boss) {
            if (state.frames % level.rules.boss.shootInterval === 0) {
                state.projectiles.push({
                    x: width - 100,
                    y: state.bossY,
                    vx: -level.rules.boss.projectileSpeed,
                    vy: (state.birdY - state.bossY) * 0.015,
                    size: level.type === 'final_boss' ? 50 : 30
                });
            }
            state.bossY += 3 * state.bossDir;
            if (state.bossY < 100 || state.bossY > height - 200) state.bossDir *= -1;
            state.bossHealth = Math.max(0, 100 - ((state.timeElapsed / level.targetValue) * 100));
        }

        // UPDATES & COLLISIONS
        state.groundOffset = (state.groundOffset - pipeSpeed) % blockSize;

        for (let i = state.pipes.length - 1; i >= 0; i--) {
          const p = state.pipes[i];
          p.x -= pipeSpeed;
          const pipeWidth = blockSize * 1.5;
          const bSize = 30; 
          const bLeft = 100 - (bSize/2);
          const bRight = 100 + (bSize/2);
          const bTop = state.birdY - (bSize/2);
          const bBottom = state.birdY + (bSize/2);

          if (bRight > p.x && bLeft < p.x + pipeWidth) {
              if (bTop < p.topHeight || bBottom > p.topHeight + effectiveGapSize) {
                  audio.playHit();
                  onGameOver(state.score, state.sessionCoins, state.sessionDiamonds, false, "Hit Wall");
              }
          }

          if (!p.passed && p.x + pipeWidth < bLeft) {
            p.passed = true;
            state.score += 1;
            onScoreUpdate(state.score);
          }
          if (p.x < -100) state.pipes.splice(i, 1);
        }

        for (let i = state.projectiles.length - 1; i >= 0; i--) {
            const p = state.projectiles[i];
            p.x += p.vx;
            p.y += p.vy;
            const dx = 100 - p.x;
            const dy = state.birdY - p.y;
            if (Math.sqrt(dx*dx + dy*dy) < (34 + p.size)/2) {
                audio.playHit();
                onGameOver(state.score, state.sessionCoins, state.sessionDiamonds, false, "Incinerated");
            }
            if (p.x < -50) state.projectiles.splice(i, 1);
        }

        for (let i = state.coins.length - 1; i >= 0; i--) {
          const c = state.coins[i];
          c.x -= pipeSpeed;
          c.rotation += 0.1;
          const dx = 100 - c.x;
          const dy = state.birdY - c.y;
          if (!c.collected && Math.sqrt(dx*dx + dy*dy) < 30) { 
            c.collected = true;
            if (c.type === 'diamond') {
                state.sessionDiamonds += 1;
                audio.playDiamond();
            } else {
                state.sessionCoins += 1 * bird.coinMultiplier;
                audio.playCoin();
                onCoinUpdate(state.sessionCoins);
            }
          }
        }
        state.coins = state.coins.filter(c => !c.collected && c.x > -50);
      }

      // --- DRAWING ---
      ctx.clearRect(0, 0, width, height);
      
      // Use map's background color if possible (this is a fallback as styling is mostly CSS)
      // We rely on App.tsx to set the wrapper class, but we can fill basic BG here to prevent trails
      // ctx.fillStyle = '#87CEEB'; // fallback
      // ctx.fillRect(0,0,width,height);

      drawSky(ctx, width, height);

      ctx.save();
      if (level.type === 'storm' && Math.random() < 0.1) {
          ctx.translate((Math.random()-0.5)*10, (Math.random()-0.5)*10);
      }

      const pipeWidth = blockSize * 1.5;
      state.pipes.forEach(p => {
        let y = p.topHeight - blockSize;
        while (y > -blockSize) { drawBlock(ctx, p.x, y, blockSize, map.pipeTheme); y -= blockSize; }
        drawBlock(ctx, p.x - 2, p.topHeight - 20, pipeWidth + 4, map.pipeTheme); 

        let bottomY = p.topHeight + effectiveGapSize;
        y = bottomY;
        while (y < height) { drawBlock(ctx, p.x, y, blockSize, map.pipeTheme); y += blockSize; }
        drawBlock(ctx, p.x - 2, bottomY, pipeWidth + 4, map.pipeTheme);
      });

      const tilesX = Math.ceil(width / blockSize) + 1;
      for (let i = -1; i < tilesX; i++) {
          const x = (i * blockSize) + state.groundOffset;
          drawBlock(ctx, x, groundY, blockSize, map.blockTheme);
          drawBlock(ctx, x, groundY + blockSize, blockSize, map.blockTheme);
      }

      state.coins.forEach(c => {
          drawPixelCoin(ctx, c.x, c.y, map.coinTheme, c.rotation, c.type);
      });

      state.projectiles.forEach(p => {
          ctx.fillStyle = level.rules.boss?.spriteColor || 'red';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
      });

      if (isBossMode && level.rules.boss) {
          drawBoss(ctx, width - 150, state.bossY, level.rules.boss.spriteColor);
          const barW = width * 0.6;
          const barX = (width - barW) / 2;
          ctx.fillStyle = 'black'; ctx.fillRect(barX-2, 60-2, barW+4, 24);
          ctx.fillStyle = 'red'; ctx.fillRect(barX, 60, barW * (state.bossHealth/100), 20);
          ctx.fillStyle = 'white'; ctx.font = '20px VT323'; ctx.fillText(level.rules.boss.name, barX, 55);
      }

      drawAdvancedVoxelBird(ctx, 100, state.birdY, state.birdVelocity, bird, state.frames);

      if (level.type === 'dark' || level.type === 'storm') {
           const r = level.rules.visibilityRadius || 150;
           ctx.globalCompositeOperation = 'destination-in';
           const grad = ctx.createRadialGradient(100, state.birdY, 50, 100, state.birdY, r);
           grad.addColorStop(0, 'rgba(0,0,0,1)');
           grad.addColorStop(1, 'rgba(0,0,0,0)');
           ctx.fillStyle = grad;
           ctx.fillRect(0,0,width,height);
           ctx.globalCompositeOperation = 'source-over';
      }

      ctx.restore();

      if (status === GameStatus.PLAYING) {
        requestRef.current = requestAnimationFrame(render);
      } else if (status === GameStatus.PAUSED) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0,0,width,height);
      }
    };

    requestRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(requestRef.current);
  }, [bird, map, level, status, onGameOver, onScoreUpdate, onCoinUpdate]);

  return (
    <>
        <canvas
        ref={canvasRef}
        className="absolute top-0 left-0 w-full h-full block"
        style={{ touchAction: 'none' }}
        />
        {/* Pause button moved to App.tsx to prevent conflicts */}
        {showBossWarning && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-30 animate-pulse pointer-events-none">
                <div className="text-center">
                    <h1 className="text-8xl text-red-600 font-minecraft drop-shadow-[4px_4px_0_#000]">BOSS WARNING</h1>
                    <p className="text-4xl text-white font-minecraft">LEVEL {level.id}</p>
                </div>
            </div>
        )}
    </>
  );
};
