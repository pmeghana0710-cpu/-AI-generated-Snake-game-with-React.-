/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, AlertTriangle, Terminal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const TRACKS = [
  { id: 1, title: 'SYNTH_WAVE_01[AI].MP3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'NEURAL_LINK_02[AI].MP3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'CYBER_PUNK_03[AI].MP3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3' }
];

const GRID_SIZE = 20;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export default function App() {
  const [currentTrack, setCurrentTrack] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Snake State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGlitching, setIsGlitching] = useState(false);
  
  // Game loop state
  const snakeRef = useRef([{ x: 10, y: 10 }]);
  const foodRef = useRef({ x: 5, y: 5 });
  const dirRef = useRef({ x: 0, y: -1 });
  const nextDirRef = useRef({ x: 0, y: -1 });
  const particlesRef = useRef<Particle[]>([]);

  // Handle Audio
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log('Audio play error:', e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrack, volume]);
  
  const togglePlay = () => setIsPlaying(!isPlaying);
  const nextTrack = () => setCurrentTrack((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrack((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
  
  const triggerGlitch = () => {
    setIsGlitching(true);
    setTimeout(() => setIsGlitching(false), 200);
  };

  // Game Loop
  useEffect(() => {
     let animationFrameId: number;
     let lastTime = 0;
     const speed = 100; // ms per move - fast for high energy

     const spawnFood = (snakeBody: any[]) => {
       let newFood;
       while (true) {
         newFood = {
           x: Math.floor(Math.random() * GRID_SIZE),
           y: Math.floor(Math.random() * GRID_SIZE)
         };
         if (!snakeBody.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
           break;
         }
       }
       return newFood;
     };

     const createParticles = (x: number, y: number, color: string) => {
        const newParticles: Particle[] = [];
        for (let i = 0; i < 20; i++) {
           newParticles.push({
             x, y,
             vx: (Math.random() - 0.5) * 10,
             vy: (Math.random() - 0.5) * 10,
             life: 0,
             maxLife: Math.random() * 20 + 10,
             color
           });
        }
        particlesRef.current.push(...newParticles);
     };

     const updateGame = (time: number) => {
        animationFrameId = requestAnimationFrame(updateGame);

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear canvas
        ctx.fillStyle = '#050505'; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const cellSize = canvas.width / GRID_SIZE;

        // draw grid lines
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= GRID_SIZE; i++) {
            ctx.beginPath();
            ctx.moveTo(i * cellSize, 0);
            ctx.lineTo(i * cellSize, canvas.height);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i * cellSize);
            ctx.lineTo(canvas.width, i * cellSize);
            ctx.stroke();
        }

        // draw food with pulse
        ctx.fillStyle = '#ff00ff';
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ff00ff';
        const pulse = Math.sin(time / 150) * 2;
        ctx.fillRect(foodRef.current.x * cellSize + 2 - pulse, foodRef.current.y * cellSize + 2 - pulse, cellSize - 4 + pulse * 2, cellSize - 4 + pulse * 2);

        // draw snake
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00ffff';
        snakeRef.current.forEach((segment, index) => {
           if (index === 0) {
             ctx.fillStyle = '#ffffff'; 
           } else {
             ctx.fillStyle = '#00ffff';
           }
           ctx.fillRect(segment.x * cellSize + 1, segment.y * cellSize + 1, cellSize - 2, cellSize - 2);
        });
        
        // draw and update particles (JUICE)
        ctx.shadowBlur = 0;
        particlesRef.current.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.life++;
            ctx.fillStyle = p.color;
            ctx.globalAlpha = 1 - (p.life / p.maxLife);
            ctx.fillRect(p.x, p.y, cellSize / 3, cellSize / 3);
        });
        ctx.globalAlpha = 1.0;
        particlesRef.current = particlesRef.current.filter(p => p.life < p.maxLife);

        if (gameOver) {
            return;
        }

        if (time - lastTime < speed) return;
        lastTime = time;

        const snake = [...snakeRef.current];
        const head = { ...snake[0] };
        
        dirRef.current = nextDirRef.current;
        head.x += dirRef.current.x;
        head.y += dirRef.current.y;

        // Collision logic with walls
        if (head.x < 0) head.x = GRID_SIZE - 1;
        if (head.x >= GRID_SIZE) head.x = 0;
        if (head.y < 0) head.y = GRID_SIZE - 1;
        if (head.y >= GRID_SIZE) head.y = 0;

        // Collision with self
        if (snake.some(s => s.x === head.x && s.y === head.y)) {
          setGameOver(true);
          triggerGlitch();
          createParticles(head.x * cellSize + cellSize / 2, head.y * cellSize + cellSize / 2, '#ff0000');
          return;
        }

        snake.unshift(head);

        // Eat food
        if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
           setScore(s => s + 10);
           createParticles(head.x * cellSize + cellSize / 2, head.y * cellSize + cellSize / 2, '#ff00ff');
           foodRef.current = spawnFood(snake);
           triggerGlitch();
        } else {
           snake.pop();
        }

        snakeRef.current = snake;
     };

     animationFrameId = requestAnimationFrame(updateGame);

     const handleKeyDown = (e: KeyboardEvent) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
            e.preventDefault();
        }
        const dir = dirRef.current;
        switch (e.key) {
           case 'ArrowUp': if (dir.y !== 1) nextDirRef.current = { x: 0, y: -1 }; break;
           case 'ArrowDown': if (dir.y !== -1) nextDirRef.current = { x: 0, y: 1 }; break;
           case 'ArrowLeft': if (dir.x !== 1) nextDirRef.current = { x: -1, y: 0 }; break;
           case 'ArrowRight': if (dir.x !== -1) nextDirRef.current = { x: 1, y: 0 }; break;
           case ' ': if (gameOver) resetGame(); break;
        }
     };

     window.addEventListener('keydown', handleKeyDown);

     return () => {
       window.removeEventListener('keydown', handleKeyDown);
       cancelAnimationFrame(animationFrameId);
     };

  }, [gameOver]);

  // Handle resetting the game
  const resetGame = () => {
     snakeRef.current = [{ x: 10, y: 10 }];
     dirRef.current = { x: 0, y: -1 };
     nextDirRef.current = { x: 0, y: -1 };
     foodRef.current = { x: 5, y: 5 };
     setScore(0);
     setGameOver(false);
     particlesRef.current = [];
     triggerGlitch();
  };

  return (
    <div id="neuro-snake-app" className="min-h-screen crt-flicker flex flex-col items-center justify-center p-4 relative">
      <div id="scanlines-overlay" className="scanlines"></div>
      
      <header id="app-header" className="mb-8 z-10 text-center">
        <motion.h1 
          id="app-title"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-6xl tracking-widest font-bold"
        >
            <span className="glitch" data-text="NEURO_SNAKE">NEURO_SNAKE</span>
        </motion.h1>
        <motion.p 
          id="app-version"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-2 text-magenta-500 tracking-widest text-sm font-bold"
        >
            V 2.0.0 // PROTOCOL ONLINE
        </motion.p>
      </header>

      <div id="main-content" className="flex flex-col lg:flex-row gap-8 w-full max-w-5xl z-10 relative">
        
        {/* Game UI */}
        <motion.div 
            id="game-panel"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className={`flex-1 flex flex-col border border-cyan-500 bg-black shadow-[0_0_15px_rgba(0,255,255,0.2)] ${isGlitching ? 'screen-tear' : ''}`}
        >
            <div id="game-status-bar" className="flex justify-between items-center px-4 py-3 bg-cyan-950 border-b border-cyan-500">
                <span id="score-display" className="text-xl">SYNAPSE_LINK: <span className="text-white">{score.toString().padStart(4, '0')}</span></span>
                <span id="status-display" className={`font-bold flex items-center gap-2 ${gameOver ? 'text-red-500 animate-pulse' : 'text-magenta-500'}`}>
                    {gameOver ? <><AlertTriangle size={18} /> BIOS_DISCONNECT</> : <><Terminal size={18} /> LINK_ACTIVE</>}
                </span>
            </div>
            
            <div id="game-canvas-container" className="relative w-full aspect-square bg-[#050505]">
                <canvas 
                    id="game-canvas"
                    ref={canvasRef} 
                    width={800} 
                    height={800} 
                    className="w-full h-full object-contain"
                />
                
                <AnimatePresence>
                    {gameOver && (
                        <motion.div 
                            id="game-over-screen"
                            initial={{ opacity: 0, filter: 'blur(10px)' }}
                            animate={{ opacity: 1, filter: 'blur(0px)' }}
                            exit={{ opacity: 0, filter: 'blur(10px)' }}
                            className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center px-4 text-center border-4 border-red-600 border-dashed"
                        >
                            <h2 id="fatal-error-text" className="text-4xl text-red-500 mb-6 font-bold glitch" data-text="FATAL_ERROR">FATAL_ERROR</h2>
                            <p className="text-magenta-500 mb-8 max-w-sm">BIOLOGICAL INTERFACE FAILURE DESTABILIZED NEURAL CORE.</p>
                            <button 
                                id="reboot-btn"
                                onClick={resetGame}
                                className="border-2 border-red-500 px-8 py-4 text-xl text-red-500 hover:bg-red-500 hover:text-black transition-colors shadow-[0_0_15px_rgba(255,0,0,0.5)] cursor-pointer focus:outline-none flex items-center gap-2"
                            >
                                <Terminal size={24} /> REBOOT_SYSTEM [SPACE]
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            <div id="game-instructions" className="p-3 text-xs text-cyan-600 text-center border-t border-cyan-900 bg-black tracking-widest">
                [INPUT_METHOD: ARROW KEYS // OVERRIDE: SPACE]
            </div>
        </motion.div>

        {/* Audio Player Sidebar */}
        <motion.div 
           id="audio-panel"
           initial={{ opacity: 0, x: 20 }}
           animate={{ opacity: 1, x: 0 }}
           transition={{ duration: 0.4, delay: 0.2 }}
           className="lg:w-80 border border-magenta-500 flex flex-col bg-black shadow-[0_0_15px_rgba(255,0,255,0.2)]"
        >
           <div id="audio-header" className="p-4 bg-magenta-950 border-b border-magenta-500">
               <h2 id="audio-title" className="text-2xl text-magenta-300 font-bold tracking-widest">SENSORY_MODULE</h2>
           </div>
           
           <div id="audio-controls-container" className="p-6 flex flex-col gap-6 flex-1">
             <div id="now-playing-container" className={`border border-cyan-700 bg-[rgba(0,255,255,0.05)] p-4 relative transition-transform ${isGlitching ? 'translate-x-1' : ''}`}>
               <div id="now-processing-label" className="text-xs text-cyan-500 mb-2">NOW PROCESSING:</div>
               <div id="now-processing-display" className="text-xl text-white truncate shadow-[0_0_5px_white]">
                  {TRACKS[currentTrack].title}
               </div>
               {isPlaying && (
                  <div id="audio-visualizer" className="absolute top-2 right-2 flex gap-1 items-end h-3">
                     <div className="w-1 h-full bg-cyan-400 animate-pulse" style={{animationDelay: '0ms'}}></div>
                     <div className="w-1 h-2/3 bg-cyan-400 animate-pulse" style={{animationDelay: '100ms'}}></div>
                     <div className="w-1 h-full bg-cyan-400 animate-pulse" style={{animationDelay: '200ms'}}></div>
                  </div>
               )}
             </div>

             <div id="playback-controls" className="flex justify-center items-center gap-6 mt-2">
                 <button id="prev-track-btn" onClick={prevTrack} className="text-cyan-400 hover:text-white hover:scale-110 transition-transform cursor-pointer focus:outline-none">
                     <SkipBack size={36} />
                 </button>
                 <button id="play-pause-btn" onClick={togglePlay} className="border-2 border-cyan-400 rounded-full p-4 text-cyan-400 hover:bg-cyan-400 hover:text-black transition-colors cursor-pointer shadow-[0_0_10px_rgba(0,255,255,0.3)] focus:outline-none">
                     {isPlaying ? <Pause size={36} /> : <Play size={36} fill="currentColor" />}
                 </button>
                 <button id="next-track-btn" onClick={nextTrack} className="text-cyan-400 hover:text-white hover:scale-110 transition-transform cursor-pointer focus:outline-none">
                     <SkipForward size={36} />
                 </button>
             </div>

             <div id="volume-control-container" className="mt-4 flex items-center gap-4 bg-black/50 p-2 rounded border border-gray-800">
                <Volume2 size={24} className="text-cyan-500" />
                <input 
                   id="volume-slider"
                   type="range" 
                   min="0" 
                   max="1" 
                   step="0.01" 
                   value={volume} 
                   onChange={(e) => setVolume(parseFloat(e.target.value))} 
                   className="flex-1 focus:outline-none cursor-pointer"
                />
             </div>

             <div id="terminal-log" className="mt-auto text-xs text-magenta-700 border-t border-magenta-900 pt-4 font-mono leading-relaxed opacity-80">
               &gt; INJECTING_NEURAL_AUDIO... <br/>
               &gt; {TRACKS.length} FILES VERIFIED. <br/>
               &gt; AUDIO STREAM: {isPlaying ? 'CONNECTED' : 'DISCONNECTED'}. <br/>
               &gt; END OF LOG.
             </div>
           </div>
        </motion.div>
      </div>
      
      <audio 
         id="background-audio"
         ref={audioRef} 
         src={TRACKS[currentTrack].url} 
         onEnded={nextTrack}
         preload="auto"
      />
    </div>
  );
}
