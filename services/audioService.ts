class AudioService {
    private ctx: AudioContext | null = null;
    private muted: boolean = false;
  
    init() {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }
  
    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }
  
    playTone(freq: number, type: OscillatorType, duration: number, vol: number = 0.1) {
      if (this.muted || !this.ctx) return;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    }
  
    playJump() {
      this.playTone(400, 'square', 0.1, 0.05);
    }
  
    playCoin() {
      this.playTone(1200, 'sine', 0.15, 0.05);
      setTimeout(() => this.playTone(1800, 'sine', 0.3, 0.05), 50);
    }

    playDiamond() {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.linearRampToValueAtTime(1200, now + 0.1);
        osc.frequency.linearRampToValueAtTime(2000, now + 0.3);
        
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.5);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(now + 0.5);
    }
  
    playHit() {
      this.playTone(100, 'sawtooth', 0.3, 0.1);
    }
  
    playBossRoar() {
        this.playTone(80, 'sawtooth', 1.5, 0.2);
    }

    playWin() {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'square';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.05, now + i*0.1);
            gain.gain.exponentialRampToValueAtTime(0.01, now + i*0.1 + 0.3);
            osc.connect(gain);
            gain.connect(this.ctx!.destination);
            osc.start(now + i*0.1);
            osc.stop(now + i*0.1 + 0.3);
        });
    }

    playClick() {
        this.playTone(800, 'sine', 0.05, 0.02);
    }
  }
  
  export const audio = new AudioService();
  