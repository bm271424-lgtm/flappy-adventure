
import React, { useEffect, useRef, useCallback, useState } from 'react';
import { Bird, GameMap, GameStatus, Level, AbilityType } from '../types';
import { DEFAULT_CONFIG, BIRDS } from '../constants';
import { audio } from '../services/audioService';
import { Zap, Pause, Heart } from 'lucide-react';

interface GameCanvasProps {
  bird: Bird;
  map: GameMap;
  level: Level;
  status: GameStatus;
  onGameOver: (score: number, coins: number, diamonds: number, win: boolean, reason?: string) => void;
  onScoreUpdate: (score: number) => void;
  onCoinUpdate: (coins: number) => void;
  onPause: () => void;
  squadIds?: string[];
  onBirdSwitch?: (nextId: string) => void;
}

interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string; size: number;
  type: 'sparkle' | 'smoke' | 'fire' | 'snow' | 'heal' | 'dark' | 'poison' | 'magic';
}

interface Projectile { x: number; y: number; vx: number; vy: number; size: number; }
interface Cloud { x: number; y: number; w: number; h: number; speed: number; rotation: number; rotSpeed: number; }

export const GameCanvas: React.FC<GameCanvasProps> = ({
  bird, map, level, status, onGameOver, onScoreUpdate, onCoinUpdate, onPause, squadIds = [], onBirdSwitch
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const [showBossWarning, setShowBossWarning] = useState(false);
  
  const [localSquadHP, setLocalSquadHP] = useState<Record<string, number>>({});

  const isBossMode = level.type === 'boss' || level.type === 'final_boss';
  const effectiveSquadIds = squadIds.length > 0 ? squadIds : [bird.id];

  const gameStateRef = useRef({
    birdY: 300,
    birdVelocity: 0,
    birdRotation: 0,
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
    shakeX: 0, shakeY: 0,
    abilityCooldown: 0,
    activeEffect: null as {type: AbilityType, duration: number} | null,
    isGameOver: false,
    squadHP: {} as Record<string, number>,
    invincibilityFrames: 0,
    damageFlash: 0,
    lastSwitchTime: 0
  });

  const triggerGameOver = useCallback((win: boolean, reason: string) => {
    if (gameStateRef.current.isGameOver) return;
    gameStateRef.current.isGameOver = true;
    onGameOver(gameStateRef.current.score, gameStateRef.current.sessionCoins, gameStateRef.current.sessionDiamonds, win, reason);
  }, [onGameOver]);

  const takeDamage = useCallback((amount: number) => {
      const state = gameStateRef.current;
      if (state.invincibilityFrames > 0 || state.activeEffect?.type === 'shield' || state.isGameOver) return;

      const currentHP = state.squadHP[bird.id] || 0;
      const newHP = Math.max(0, currentHP - amount);
      state.squadHP[bird.id] = newHP;
      state.damageFlash = 15;
      state.shakeX = 20;
      audio.playHit();
      
      setLocalSquadHP({...state.squadHP});

      if (newHP <= 0) {
          const index = effectiveSquadIds.indexOf(bird.id);
          let nextId = null;
          for(let i = 1; i < effectiveSquadIds.length; i++) {
              const nextIdx = (index + i) % effectiveSquadIds.length;
              const potentialId = effectiveSquadIds[nextIdx];
              if((state.squadHP[potentialId] || 0) > 0) { nextId = potentialId; break; }
          }

          if (nextId && onBirdSwitch) {
              onBirdSwitch(nextId);
              state.invincibilityFrames = 90;
          } else {
              triggerGameOver(false, isBossMode ? "Chassis Failed" : "Core Breached");
          }
      } else {
          state.invincibilityFrames = 45;
      }
  }, [bird.id, effectiveSquadIds, onBirdSwitch, isBossMode, triggerGameOver]);

  const jump = useCallback(() => {
    if (status !== GameStatus.PLAYING || gameStateRef.current.isGameOver) return;
    const gMult = level.rules.gravityMultiplier || 1;
    gameStateRef.current.birdVelocity = DEFAULT_CONFIG.jumpStrength * gMult;
    audio.playJump();
    
    // Industrial exhaust jump particles
    for(let i=0; i<10; i++) {
        const isSteam = Math.random() > 0.5;
        gameStateRef.current.particles.push({
            x: 100, y: gameStateRef.current.birdY,
            vx: -3 - Math.random() * 3, vy: (Math.random() - 0.5) * 6,
            life: isSteam ? 40 : 20, 
            maxLife: isSteam ? 40 : 20, 
            color: isSteam ? 'rgba(255, 255, 255, 0.6)' : '#d97706', 
            size: isSteam ? 7 : 2, 
            type: isSteam ? 'smoke' : 'sparkle'
        });
    }
  }, [status, level]);

  const resetGame = useCallback(() => {
    const initialClouds: Cloud[] = [];
    for(let i=0; i<6; i++) {
        initialClouds.push({
            x: Math.random() * window.innerWidth, y: 50 + Math.random() * (window.innerHeight * 0.3),
            w: 40 + Math.random() * 60, h: 40 + Math.random() * 60, speed: 0.1 + Math.random() * 0.3,
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.05
        });
    }

    const initialSquadHP: Record<string, number> = {};
    effectiveSquadIds.forEach(id => {
        const bDef = BIRDS.find(x => x.id === id);
        if (bDef) initialSquadHP[id] = bDef.maxHP;
    });

    if (Object.keys(initialSquadHP).length === 0) initialSquadHP[bird.id] = bird.maxHP;

    gameStateRef.current = {
      birdY: window.innerHeight / 2, birdVelocity: 0, birdRotation: 0, pipes: [], coins: [], projectiles: [], particles: [],
      clouds: initialClouds, groundOffset: 0, score: 0, sessionCoins: 0, sessionDiamonds: 0, frames: 0, timeElapsed: 0,
      bossHealth: level.rules.boss?.maxHealth || 100, bossY: window.innerHeight / 2, bossDir: 1, lightningAlpha: 0,
      shakeX: 0, shakeY: 0, abilityCooldown: 0, activeEffect: null, isGameOver: false,
      squadHP: initialSquadHP, invincibilityFrames: 0, damageFlash: 0, lastSwitchTime: 0
    };
    
    setLocalSquadHP(initialSquadHP);
    onScoreUpdate(0); onCoinUpdate(0);
    
    if (isBossMode) {
        setShowBossWarning(true);
        audio.playBossRoar();
        setTimeout(() => setShowBossWarning(false), 3000);
    }
  }, [level, onScoreUpdate, onCoinUpdate, isBossMode, effectiveSquadIds, bird]);

  useEffect(() => {
    if (status === GameStatus.PLAYING && gameStateRef.current.frames === 0) resetGame();
  }, [status, resetGame]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') jump();
      if (e.code === 'Escape') onPause();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [jump, onPause]);

  const drawPixelRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, p: number = 3) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w * p, h * p);
  };

  const drawBlockyBird = (ctx: CanvasRenderingContext2D, bird: Bird, velocity: number) => {
      const p = 3.5; 
      ctx.save();

      const bronze = '#92400e';
      const darkBronze = '#451a03';
      const polishedGold = '#facc15';
      const sapphire = '#3b82f6';
      const slate = '#475569';
      const white = '#ffffff';

      // 1. STEAM EXHAUST
      if (status === GameStatus.PLAYING) {
          const steamOsc = Math.sin(Date.now() / 50) * 3;
          ctx.globalAlpha = 0.4;
          drawPixelRect(ctx, -9*p, (1 + steamOsc)*p, 4, 4, white, p);
          drawPixelRect(ctx, -7*p, (0 - steamOsc)*p, 3, 3, white, p);
          ctx.globalAlpha = 1.0;
      }

      // 2. CHASSIS
      drawPixelRect(ctx, -5*p, -4*p, 11, 10, bronze, p);
      drawPixelRect(ctx, -5*p, -4*p, 11, 2, polishedGold, p);
      
      // Steam Gauge
      drawPixelRect(ctx, -1*p, 0*p, 3, 3, white, p);
      drawPixelRect(ctx, 0*p, 1*p, 1, 1, '#ef4444', p);

      // 3. SAPPHIRE MONOCLE
      drawPixelRect(ctx, 1*p, -6*p, 8, 5, darkBronze, p);
      drawPixelRect(ctx, 3*p, -5*p, 5, 3, sapphire, p);
      const pulse = 0.7 + Math.sin(Date.now() / 200) * 0.3;
      ctx.globalAlpha = pulse;
      drawPixelRect(ctx, 4*p, -4.5*p, 2, 2, white, p);
      ctx.globalAlpha = 1.0;

      // 4. GEAR WINGS
      const flapRate = status === GameStatus.PLAYING ? 60 : 120;
      const flapAngle = Math.sin(Date.now() / flapRate) * 6;
      const wingY = (velocity > 0 ? 3 : -3) + flapAngle;
      drawPixelRect(ctx, -3*p, (wingY - 2)*p, 4, 4, polishedGold, p);
      ctx.globalAlpha = 0.85;
      drawPixelRect(ctx, -8*p, (wingY - 4)*p, 6, 2, '#94a3b8', p);
      drawPixelRect(ctx, -9*p, (wingY - 1)*p, 7, 2, '#64748b', p);
      ctx.globalAlpha = 1.0;

      // 5. IRON BEAK
      drawPixelRect(ctx, 6*p, 1*p, 4, 4, slate, p);
      drawPixelRect(ctx, 7*p, 1.5*p, 2, 1, white, p);

      // 6. OUTLINE
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-5*p, -4*p, 11*p, 10*p);

      ctx.restore();
  };

  const drawSteampunkPipe = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, isTop: boolean) => {
      const p = 4;
      ctx.fillStyle = '#78350f'; // Copper/Bronze Base
      ctx.fillRect(x, y, w, h);
      
      // Shading & Rivets
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(x + w - 14, y, 14, h);
      
      // Vertical Plates
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      for(let ry = 20; ry < h - 20; ry += 60) {
          drawPixelRect(ctx, (x + 10)/p, (y + ry)/p, w/p - 5, 2, 'rgba(0,0,0,0.2)', p);
          drawPixelRect(ctx, (x + 10)/p, (y + ry + 4)/p, 1, 1, '#92400e', p); // Small rivet glint
          drawPixelRect(ctx, (x + w - 20)/p, (y + ry + 4)/p, 1, 1, '#92400e', p);
      }

      // Large Mouth (Coupling)
      const mouthH = 48;
      const mouthW = w + 20;
      const mouthX = x - 10;
      const mouthY = isTop ? (y + h - mouthH) : y;
      
      ctx.fillStyle = '#92400e';
      ctx.fillRect(mouthX, mouthY, mouthW, mouthH);
      
      // Gauge on the coupling
      const gaugeSize = 24;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mouthX + mouthW/2 - gaugeSize/2, mouthY + mouthH/2 - gaugeSize/2, gaugeSize, gaugeSize);
      ctx.fillStyle = '#000';
      ctx.fillRect(mouthX + mouthW/2 - 1, mouthY + mouthH/2, 2, gaugeSize/2 - 4); // Gauge hand
      
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.strokeRect(mouthX, mouthY, mouthW, mouthH);
      
      // Steam Leak from coupling
      if (status === GameStatus.PLAYING && Math.random() < 0.02) {
          gameStateRef.current.particles.push({
              x: mouthX + mouthW/2, y: isTop ? mouthY + mouthH : mouthY,
              vx: (Math.random()-0.5)*4, vy: isTop ? 4 : -4,
              life: 30, maxLife: 30, color: 'rgba(255,255,255,0.4)', size: 8, type: 'smoke'
          });
      }
  };

  const drawGear = (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, rotation: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.fillStyle = color;
      
      // Center disc
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.7, 0, Math.PI * 2);
      ctx.fill();
      
      // Teeth
      const teeth = 8;
      for (let i = 0; i < teeth; i++) {
          ctx.rotate((Math.PI * 2) / teeth);
          ctx.fillRect(-radius * 0.2, -radius, radius * 0.4, radius * 0.4);
      }
      
      // Hole
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const render = () => {
      if (gameStateRef.current.isGameOver) return;
      canvas.width = window.innerWidth; canvas.height = window.innerHeight;
      const { width, height } = canvas;
      const state = gameStateRef.current;
      const groundY = height - 80;
      const effectiveGapSize = Math.floor(map.gapSize * (level.rules.gapSizeMultiplier || 1));

      if (status === GameStatus.PLAYING) {
        state.frames++;
        if (state.invincibilityFrames > 0) state.invincibilityFrames--;
        if (state.damageFlash > 0) state.damageFlash--;

        const gravity = DEFAULT_CONFIG.gravity * bird.gravityScale * (level.rules.gravityMultiplier || 1);
        state.birdVelocity += gravity; 
        state.birdY += state.birdVelocity;
        state.birdRotation = Math.min(Math.PI/4, Math.max(-Math.PI/6, state.birdVelocity * 0.12));

        if (state.birdY + 20 >= groundY) {
            if (isBossMode) { state.birdY = groundY - 21; state.birdVelocity = -4; takeDamage(1); }
            else triggerGameOver(false, "Mechanical Failure");
        }
        if (state.birdY < 0) { state.birdY = 0; state.birdVelocity = 0; }

        if (isBossMode && state.bossHealth <= 0) triggerGameOver(true, "Core Shutdown!");
        else if (!isBossMode && state.score >= level.targetValue) triggerGameOver(true, "Quota Met!");

        const pipeSpeed = map.baseSpeed + bird.speedBonus;
        if (!isBossMode && state.frames % Math.floor(DEFAULT_CONFIG.spawnRate) === 0) {
          let topHeight = 100 + Math.random() * (height - 300 - effectiveGapSize);
          state.pipes.push({ x: width, topHeight, passed: false });
          state.coins.push({ x: width + 20, y: topHeight + (effectiveGapSize / 2), collected: false, rotation: 0, type: Math.random() < 0.1 ? 'diamond' : 'coin' });
        }

        for (let i = state.pipes.length - 1; i >= 0; i--) {
          const p = state.pipes[i]; p.x -= pipeSpeed;
          const bRect = { l: 80, r: 120, t: state.birdY - 15, b: state.birdY + 15 };
          if (bRect.r > p.x && bRect.l < p.x + 60) {
              if (bRect.t < p.topHeight || bRect.b > p.topHeight + effectiveGapSize) {
                  if (isBossMode) { p.x = -200; takeDamage(1); } else triggerGameOver(false, "Impact Detected");
              }
          }
          if (!p.passed && p.x + 60 < 80) { p.passed = true; state.score++; onScoreUpdate(state.score); }
          if (p.x < -100) state.pipes.splice(i, 1);
        }

        state.particles = state.particles.filter(p => { p.x += p.vx; p.y += p.vy; p.life--; return p.life > 0; });
        state.coins = state.coins.filter(c => {
            c.x -= pipeSpeed;
            c.rotation += 0.15;
            if (Math.sqrt((100-c.x)**2 + (state.birdY-c.y)**2) < 30) {
                if (c.type === 'diamond') state.sessionDiamonds++; else state.sessionCoins += bird.coinMultiplier;
                audio.playCoin(); onCoinUpdate(state.sessionCoins); return false;
            }
            return c.x > -50;
        });
      }

      ctx.clearRect(0, 0, width, height);
      if (state.damageFlash > 0) { ctx.fillStyle = `rgba(255,0,0,${state.damageFlash/30})`; ctx.fillRect(0,0,width,height); }
      
      ctx.save();
      if (state.shakeX > 0) { ctx.translate((Math.random()-0.5)*state.shakeX, (Math.random()-0.5)*state.shakeX); state.shakeX *= 0.9; }

      // Background Gears (Clouds replacement)
      state.clouds.forEach(c => {
          drawGear(ctx, c.x, c.y, c.w/2, c.rotation, 'rgba(100, 100, 100, 0.2)');
          if (status === GameStatus.PLAYING) {
              c.x -= c.speed;
              c.rotation += c.rotSpeed;
          }
          if (c.x + c.w < 0) c.x = width;
      });

      // Pipes
      state.pipes.forEach(p => {
          drawSteampunkPipe(ctx, p.x, 0, 60, p.topHeight, true);
          drawSteampunkPipe(ctx, p.x, p.topHeight + effectiveGapSize, 60, height - (p.topHeight + effectiveGapSize), false);
      });

      // Ground (Riveted Plates)
      const groundBlockSize = 80;
      state.groundOffset = (state.groundOffset - (status === GameStatus.PLAYING ? (map.baseSpeed + bird.speedBonus) : 0)) % groundBlockSize;
      for (let gx = state.groundOffset; gx < width + groundBlockSize; gx += groundBlockSize) {
          ctx.fillStyle = '#451a03'; ctx.fillRect(gx, groundY, groundBlockSize, 80); 
          ctx.fillStyle = '#78350f'; ctx.fillRect(gx, groundY, groundBlockSize, 10); // Edge plate
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.fillRect(gx + groundBlockSize - 4, groundY, 4, 80); // Seam
          
          // Rivets on ground
          ctx.fillStyle = '#92400e';
          ctx.fillRect(gx + 10, groundY + 20, 4, 4);
          ctx.fillRect(gx + 10, groundY + 50, 4, 4);
      }

      // Coins (Spinning Cogs)
      state.coins.forEach(c => {
          const color = c.type === 'diamond' ? '#3b82f6' : '#f59e0b';
          drawGear(ctx, c.x, c.y, 14, c.rotation, color);
          ctx.strokeStyle = '#000000'; ctx.lineWidth = 1.5;
          ctx.stroke();
      });

      // Particles
      state.particles.forEach(p => {
          ctx.fillStyle = p.color; ctx.globalAlpha = p.life / p.maxLife;
          ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      ctx.globalAlpha = 1;

      // Bird
      ctx.save();
      ctx.translate(100, state.birdY);
      ctx.rotate(state.birdRotation);
      if (state.invincibilityFrames % 10 < 5) {
          drawBlockyBird(ctx, bird, state.birdVelocity);
      }
      ctx.restore();
      ctx.restore();

      if (status === GameStatus.PLAYING && !state.isGameOver) requestRef.current = requestAnimationFrame(render);
    };

    requestRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(requestRef.current);
  }, [bird, map, level, status, triggerGameOver, onScoreUpdate, onCoinUpdate, takeDamage, isBossMode]);

  return (
    <>
        <canvas 
            ref={canvasRef} 
            className="absolute inset-0 block cursor-pointer" 
            style={{ touchAction: 'none' }} 
            onPointerDown={(e) => { e.preventDefault(); jump(); }}
        />
        {isBossMode && (
            <div className="absolute bottom-safe left-safe p-4 flex flex-wrap gap-2 z-20">
                {effectiveSquadIds.map(id => {
                    const bDef = BIRDS.find(x => x.id === id);
                    const hp = localSquadHP[id] !== undefined ? localSquadHP[id] : (bDef?.maxHP || 1);
                    const isActive = bird.id === id;
                    return (
                        <div key={id} className={`p-2 border-2 flex flex-col items-center min-w-[60px] relative ${isActive ? 'bg-amber-700 border-white scale-110 shadow-lg' : 'bg-gray-800 border-gray-600 opacity-80'} ${hp <= 0 ? 'grayscale opacity-50' : ''}`}>
                            <span className="text-2xl">{bDef?.emoji}</span>
                            <div className="flex gap-0.5 mt-1">{[...Array(bDef?.maxHP || 0)].map((_, i) => <Heart key={i} size={8} className={i < hp ? "fill-red-500 text-red-600" : "text-gray-400 opacity-20"} />)}</div>
                            {hp <= 0 && <div className="absolute inset-0 bg-red-900/40 flex items-center justify-center font-bold text-white text-[10px] uppercase">OFFLINE</div>}
                        </div>
                    );
                })}
            </div>
        )}
        {isBossMode && (
            <div className="absolute top-24 left-1/2 -translate-x-1/2 w-72 h-6 bg-gray-900 border-2 border-white z-20 shadow-xl overflow-hidden">
                <div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${(gameStateRef.current.bossHealth / (level.rules.boss?.maxHealth || 100)) * 100}%` }} />
                <span className="absolute top-0 left-2 text-white text-[10px] font-minecraft uppercase leading-tight drop-shadow-md">{level.rules.boss?.name} [CRITICAL]</span>
            </div>
        )}
    </>
  );
};
