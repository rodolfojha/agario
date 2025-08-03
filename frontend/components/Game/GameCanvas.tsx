import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../providers/AuthProvider';

// Tipos del juego
interface Player {
  id: string;
  x: number;
  y: number;
  size: number;
  targetSize: number;
  color: string;
  name: string;
  value: number;
  isOwn: boolean;
  parts: PlayerPart[];
  speed: number;
  targetX: number;
  targetY: number;
  animationPhase: number;
}

interface PlayerPart {
  id: string;
  x: number;
  y: number;
  size: number;
  targetSize: number;
  value: number;
  mergeTime: number;
  color: string;
}

interface Food {
  id: string;
  x: number;
  y: number;
  size: number;
  color: string;
  value: number;
  pulsePhase: number;
  glowIntensity: number;
}

interface Virus {
  id: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  pulsePhase: number;
}

interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface GameState {
  isPlaying: boolean;
  isPaused: boolean;
  startTime: number;
  currentValue: number;
  initialBet: number;
  gameTime: number;
  maxGameTime: number;
}

interface GameCanvasProps {
  className?: string;
  onGameEnd?: (finalValue: number, wasManualCashOut: boolean) => void;
  onCashOut?: () => void;
  initialBet: number;
}

const GameCanvas: React.FC<GameCanvasProps> = ({
  className = '',
  onGameEnd,
  onCashOut,
  initialBet,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const { user, lockBalance, unlockBalance } = useAuth();
  
  // Configuración del juego
  const CANVAS_WIDTH = 1000;
  const CANVAS_HEIGHT = 700;
  const WORLD_WIDTH = 4000;
  const WORLD_HEIGHT = 3000;
  const MIN_SIZE = 15;
  const MAX_SIZE = 250;
  const SPLIT_COOLDOWN = 3000;
  const MERGE_TIME = 15000;
  const MAX_GAME_TIME = 300000;
  
  // Estados del juego
  const [gameState, setGameState] = useState<GameState>({
    isPlaying: false,
    isPaused: false,
    startTime: 0,
    currentValue: initialBet,
    initialBet,
    gameTime: 0,
    maxGameTime: MAX_GAME_TIME,
  });
  
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [lastSplit, setLastSplit] = useState(0);
  const [showInstructions, setShowInstructions] = useState(true);
  
  // Entidades del juego - Usar refs para mutabilidad
  const playersRef = useRef<Player[]>([]);
  const foodsRef = useRef<Food[]>([]);
  const virusesRef = useRef<Virus[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const ownPlayerRef = useRef<Player | null>(null);

  // Estados para triggers de re-render
  const [players, setPlayers] = useState<Player[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [viruses, setViruses] = useState<Virus[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [ownPlayer, setOwnPlayer] = useState<Player | null>(null);

  // Generar colores atractivos
  const generateColor = (): string => {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', 
      '#DDA0DD', '#F39C12', '#E74C3C', '#9B59B6', '#3498DB',
      '#1ABC9C', '#F1C40F', '#E67E22', '#95A5A6', '#34495E'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  // Generar gradiente radial
  const createRadialGradient = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): CanvasGradient => {
    const gradient = ctx.createRadialGradient(x - size * 0.3, y - size * 0.3, 0, x, y, size);
    gradient.addColorStop(0, '#ffffff80');
    gradient.addColorStop(0.4, color);
    gradient.addColorStop(1, color + '80');
    return gradient;
  };

  // Inicializar juego
  const initializeGame = useCallback(() => {
    // Crear jugador propio
    const playerStartX = WORLD_WIDTH / 2;
    const playerStartY = WORLD_HEIGHT / 2;
    
    const newOwnPlayer: Player = {
      id: user?.id || 'player-own',
      x: playerStartX,
      y: playerStartY,
      size: 25,
      targetSize: 25,
      color: '#3B82F6',
      name: user?.name || 'Tú',
      value: initialBet,
      isOwn: true,
      parts: [],
      speed: 4,
      targetX: playerStartX,
      targetY: playerStartY,
      animationPhase: 0,
    };
    
    ownPlayerRef.current = newOwnPlayer;
    setOwnPlayer(newOwnPlayer);
    
    // Crear otros jugadores (bots)
    const otherPlayers: Player[] = [];
    for (let i = 0; i < 15; i++) {
      const bot: Player = {
        id: `bot-${i}`,
        x: Math.random() * WORLD_WIDTH,
        y: Math.random() * WORLD_HEIGHT,
        size: 20 + Math.random() * 40,
        targetSize: 20 + Math.random() * 40,
        color: generateColor(),
        name: `Bot ${i + 1}`,
        value: 1 + Math.random() * 3,
        isOwn: false,
        parts: [],
        speed: 2 + Math.random() * 2,
        targetX: Math.random() * WORLD_WIDTH,
        targetY: Math.random() * WORLD_HEIGHT,
        animationPhase: Math.random() * Math.PI * 2,
      };
      
      otherPlayers.push(bot);
    }
    
    playersRef.current = otherPlayers;
    setPlayers(otherPlayers);
    
    // Crear comida con efectos
    const newFoods: Food[] = [];
    for (let i = 0; i < 500; i++) {
      const food: Food = {
        id: `food-${i}`,
        x: Math.random() * WORLD_WIDTH,
        y: Math.random() * WORLD_HEIGHT,
        size: 5 + Math.random() * 6,
        color: generateColor(),
        value: 0.005 + Math.random() * 0.025,
        pulsePhase: Math.random() * Math.PI * 2,
        glowIntensity: Math.random(),
      };
      newFoods.push(food);
    }
    
    foodsRef.current = newFoods;
    setFoods(newFoods);
    
    // Crear virus
    const newViruses: Virus[] = [];
    for (let i = 0; i < 20; i++) {
      const virus: Virus = {
        id: `virus-${i}`,
        x: Math.random() * WORLD_WIDTH,
        y: Math.random() * WORLD_HEIGHT,
        size: 60 + Math.random() * 30,
        rotation: 0,
        rotationSpeed: 0.01 + Math.random() * 0.02,
        pulsePhase: Math.random() * Math.PI * 2,
      };
      newViruses.push(virus);
    }
    
    virusesRef.current = newViruses;
    setViruses(newViruses);
    
    // Limpiar partículas
    particlesRef.current = [];
    setParticles([]);
    
    // Configurar estado del juego
    setGameState({
      isPlaying: true,
      isPaused: false,
      startTime: Date.now(),
      currentValue: initialBet,
      initialBet,
      gameTime: 0,
      maxGameTime: MAX_GAME_TIME,
    });
    
    setShowInstructions(false);
    lockBalance(initialBet);
  }, [user, initialBet, lockBalance]);

  // Crear partícula de efecto
  const createParticle = (x: number, y: number, color: string): Particle => {
    return {
      id: `particle-${Date.now()}-${Math.random()}`,
      x,
      y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      size: 2 + Math.random() * 4,
      color,
      life: 60,
      maxLife: 60,
    };
  };

  // Calcular distancia
  const distance = (x1: number, y1: number, x2: number, y2: number): number => {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  };

  // Verificar colisión
  const checkCollision = (obj1: { x: number; y: number; size: number }, obj2: { x: number; y: number; size: number }): boolean => {
    const dist = distance(obj1.x, obj1.y, obj2.x, obj2.y);
    return dist < (obj1.size + obj2.size) / 2.2;
  };

  // Mover jugador suavemente
  const movePlayer = (player: Player) => {
    const speed = Math.max(1.5, player.speed - player.size / 25);
    const dist = distance(player.x, player.y, player.targetX, player.targetY);
    
    if (dist > 3) {
      const angle = Math.atan2(player.targetY - player.y, player.targetX - player.x);
      player.x += Math.cos(angle) * speed;
      player.y += Math.sin(angle) * speed;
      
      // Mantener dentro del mundo
      player.x = Math.max(player.size / 2, Math.min(WORLD_WIDTH - player.size / 2, player.x));
      player.y = Math.max(player.size / 2, Math.min(WORLD_HEIGHT - player.size / 2, player.y));
    }
    
    // Interpolación suave del tamaño
    if (Math.abs(player.size - player.targetSize) > 0.3) {
      player.size += (player.targetSize - player.size) * 0.08;
    }
    
    // Actualizar fase de animación
    player.animationPhase += 0.02;
  };

  // Renderizar jugador con efectos
  const renderPlayer = (ctx: CanvasRenderingContext2D, player: Player) => {
    const screenX = (player.x - camera.x) * camera.zoom;
    const screenY = (player.y - camera.y) * camera.zoom;
    const screenSize = player.size * camera.zoom;
    
    if (screenX < -screenSize || screenX > CANVAS_WIDTH + screenSize ||
        screenY < -screenSize || screenY > CANVAS_HEIGHT + screenSize) {
      return; // Fuera de pantalla
    }
    
    ctx.save();
    
    // Sombra
    ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    ctx.shadowBlur = 15;
    ctx.shadowOffsetX = 5;
    ctx.shadowOffsetY = 5;
    
    // Efecto de respiración para jugador propio
    const breatheScale = player.isOwn ? 1 + Math.sin(player.animationPhase * 2) * 0.03 : 1;
    const finalSize = screenSize * breatheScale;
    
    // Círculo principal con gradiente
    const gradient = createRadialGradient(ctx, screenX, screenY, finalSize / 2, player.color);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(screenX, screenY, finalSize / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Borde brillante para jugador propio
    if (player.isOwn) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    
    // Brillo interior
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(screenX - finalSize * 0.2, screenY - finalSize * 0.2, finalSize * 0.25, 0, Math.PI * 2);
    ctx.fill();
    
    // Nombre del jugador
    const fontSize = Math.max(12, finalSize / 8);
    ctx.font = `bold ${fontSize}px Arial`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.textAlign = 'center';
    
    const nameY = screenY - finalSize / 3;
    ctx.strokeText(player.name, screenX, nameY);
    ctx.fillText(player.name, screenX, nameY);
    
    // Valor para jugador propio
    if (player.isOwn) {
      ctx.font = `bold ${fontSize * 0.8}px Arial`;
      const valueY = nameY + fontSize;
      const valueText = `$${gameState.currentValue.toFixed(3)}`;
      ctx.strokeText(valueText, screenX, valueY);
      ctx.fillText(valueText, screenX, valueY);
    }
    
    ctx.restore();
  };

  // Renderizar comida con efectos
  const renderFood = (ctx: CanvasRenderingContext2D, food: Food) => {
    const screenX = (food.x - camera.x) * camera.zoom;
    const screenY = (food.y - camera.y) * camera.zoom;
    const screenSize = food.size * camera.zoom;
    
    if (screenX < -screenSize || screenX > CANVAS_WIDTH + screenSize ||
        screenY < -screenSize || screenY > CANVAS_HEIGHT + screenSize) {
      return;
    }
    
    ctx.save();
    
    // Efecto de pulso
    const pulseScale = 1 + Math.sin(food.pulsePhase) * 0.15;
    const finalSize = screenSize * pulseScale;
    
    // Sombra sutil
    ctx.shadowColor = food.color;
    ctx.shadowBlur = 8;
    
    // Círculo principal
    ctx.fillStyle = food.color;
    ctx.beginPath();
    ctx.arc(screenX, screenY, finalSize / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Brillo
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(screenX - finalSize * 0.2, screenY - finalSize * 0.2, finalSize * 0.2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
  };

  // Renderizar virus con espinas
  const renderVirus = (ctx: CanvasRenderingContext2D, virus: Virus) => {
    const screenX = (virus.x - camera.x) * camera.zoom;
    const screenY = (virus.y - camera.y) * camera.zoom;
    const screenSize = virus.size * camera.zoom;
    
    if (screenX < -screenSize || screenX > CANVAS_WIDTH + screenSize ||
        screenY < -screenSize || screenY > CANVAS_HEIGHT + screenSize) {
      return;
    }
    
    ctx.save();
    ctx.translate(screenX, screenY);
    ctx.rotate(virus.rotation);
    
    // Sombra
    ctx.shadowColor = 'rgba(0, 100, 0, 0.4)';
    ctx.shadowBlur = 10;
    
    // Cuerpo principal
    const pulseScale = 1 + Math.sin(virus.pulsePhase) * 0.08;
    const baseRadius = (screenSize / 2) * pulseScale;
    
    ctx.fillStyle = '#2d5016';
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
    ctx.fill();
    
    // Espinas
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#4a8028';
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const spikeDistance = baseRadius * 0.8;
      const spikeX = Math.cos(angle) * spikeDistance;
      const spikeY = Math.sin(angle) * spikeDistance;
      
      ctx.beginPath();
      ctx.arc(spikeX, spikeY, baseRadius * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Centro brillante
    ctx.fillStyle = '#66cc33';
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
  };

  // Renderizar partículas
  const renderParticles = (ctx: CanvasRenderingContext2D) => {
    particlesRef.current.forEach(particle => {
      const screenX = (particle.x - camera.x) * camera.zoom;
      const screenY = (particle.y - camera.y) * camera.zoom;
      const alpha = particle.life / particle.maxLife;
      
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(screenX, screenY, particle.size * camera.zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  };

  // Detectar colisiones y comer
  const handleCollisions = () => {
    const currentOwnPlayer = ownPlayerRef.current;
    if (!currentOwnPlayer) return;

    let newValue = gameState.currentValue;
    let sizeIncrease = 0;
    const newParticles: Particle[] = [];

    // Jugador come comida
    const remainingFoods = foodsRef.current.filter(food => {
      if (checkCollision(currentOwnPlayer, food)) {
        // Crear partículas de efecto
        for (let i = 0; i < 3; i++) {
          newParticles.push(createParticle(food.x, food.y, food.color));
        }
        
        sizeIncrease += food.size * 0.4;
        newValue += food.value;
        
        // Crear nueva comida
        const newFood: Food = {
          id: `food-${Date.now()}-${Math.random()}`,
          x: Math.random() * WORLD_WIDTH,
          y: Math.random() * WORLD_HEIGHT,
          size: 5 + Math.random() * 6,
          color: generateColor(),
          value: 0.005 + Math.random() * 0.025,
          pulsePhase: Math.random() * Math.PI * 2,
          glowIntensity: Math.random(),
        };
        
        foodsRef.current.push(newFood);
        return false;
      }
      return true;
    });

    // Jugador come otros jugadores
    const remainingPlayers = playersRef.current.filter(player => {
      if (checkCollision(currentOwnPlayer, player)) {
        if (currentOwnPlayer.size > player.size * 1.15) {
          // Crear partículas dramáticas
          for (let i = 0; i < 8; i++) {
            newParticles.push(createParticle(player.x, player.y, player.color));
          }
          
          sizeIncrease += player.size * 0.6;
          newValue += player.value;
          
          return false;
        }
      }
      return true;
    });

    // Otros jugadores comen al jugador propio
    const canBeEaten = remainingPlayers.some(player => {
      if (checkCollision(currentOwnPlayer, player) && player.size > currentOwnPlayer.size * 1.15) {
        endGame(0, false);
        return true;
      }
      return false;
    });

    if (!canBeEaten) {
      // Aplicar crecimiento suave
      if (sizeIncrease > 0) {
        currentOwnPlayer.targetSize = Math.min(MAX_SIZE, currentOwnPlayer.targetSize + sizeIncrease);
        setGameState(prev => ({ ...prev, currentValue: newValue }));
      }
      
      foodsRef.current = remainingFoods;
      playersRef.current = remainingPlayers;
      particlesRef.current = [...particlesRef.current, ...newParticles];
      
      // Trigger re-renders
      setFoods([...remainingFoods]);
      setPlayers([...remainingPlayers]);
      setParticles([...particlesRef.current]);
    }
  };

  // Loop principal del juego
  const gameLoop = useCallback(() => {
    if (!gameState.isPlaying || gameState.isPaused) return;

    const currentOwnPlayer = ownPlayerRef.current;
    if (!currentOwnPlayer) return;

    const now = Date.now();
    const gameTime = now - gameState.startTime;
    
    if (gameTime >= gameState.maxGameTime) {
      const finalValue = gameState.currentValue * 0.9;
      endGame(finalValue, false);
      return;
    }
    
    setGameState(prev => ({ ...prev, gameTime }));
    
    // Actualizar jugador propio
    const worldMouseX = mouse.x + camera.x;
    const worldMouseY = mouse.y + camera.y;
    currentOwnPlayer.targetX = worldMouseX;
    currentOwnPlayer.targetY = worldMouseY;
    movePlayer(currentOwnPlayer);
    
    // Actualizar cámara
    const newCameraX = currentOwnPlayer.x - CANVAS_WIDTH / 2;
    const newCameraY = currentOwnPlayer.y - CANVAS_HEIGHT / 2;
    const newZoom = Math.max(0.5, Math.min(1.8, 50 / currentOwnPlayer.size));
    
    setCamera({ x: newCameraX, y: newCameraY, zoom: newZoom });
    
    // Mover bots con IA mejorada
    playersRef.current.forEach(bot => {
      // IA: buscar comida cercana o evitar jugadores grandes
      let targetFood: Food | null = null;
      let minDistance = Infinity;
      
      foodsRef.current.forEach(food => {
        const dist = distance(bot.x, bot.y, food.x, food.y);
        if (dist < minDistance && dist < 150) {
          minDistance = dist;
          targetFood = food;
        }
      });
      
      if (targetFood) {
        bot.targetX = targetFood.x;
        bot.targetY = targetFood.y;
      } else if (Math.random() < 0.02) {
        bot.targetX = Math.random() * WORLD_WIDTH;
        bot.targetY = Math.random() * WORLD_HEIGHT;
      }
      
      movePlayer(bot);
    });
    
    // Actualizar comida
    foodsRef.current.forEach(food => {
      food.pulsePhase += 0.08;
    });
    
    // Actualizar virus
    virusesRef.current.forEach(virus => {
      virus.rotation += virus.rotationSpeed;
      virus.pulsePhase += 0.03;
    });
    
    // Actualizar partículas
    particlesRef.current = particlesRef.current.map(particle => ({
      ...particle,
      x: particle.x + particle.vx,
      y: particle.y + particle.vy,
      life: particle.life - 1,
      vx: particle.vx * 0.98,
      vy: particle.vy * 0.98,
    })).filter(particle => particle.life > 0);
    
    handleCollisions();
    
    animationRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, mouse, camera]);

  // Renderizar juego
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Limpiar canvas con gradiente de fondo
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, '#0a0a23');
    gradient.addColorStop(1, '#1a1a3e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    if (!gameState.isPlaying) return;
    
    ctx.save();
    
    // Dibujar grid del mundo
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    
    const startX = Math.floor(camera.x / 50) * 50;
    const startY = Math.floor(camera.y / 50) * 50;
    
    for (let x = startX; x < camera.x + CANVAS_WIDTH / camera.zoom; x += 50) {
      const screenX = (x - camera.x) * camera.zoom;
      ctx.beginPath();
      ctx.moveTo(screenX, 0);
      ctx.lineTo(screenX, CANVAS_HEIGHT);
      ctx.stroke();
    }
    
    for (let y = startY; y < camera.y + CANVAS_HEIGHT / camera.zoom; y += 50) {
      const screenY = (y - camera.y) * camera.zoom;
      ctx.beginPath();
      ctx.moveTo(0, screenY);
      ctx.lineTo(CANVAS_WIDTH, screenY);
      ctx.stroke();
    }
    
    // Dibujar bordes del mundo
    ctx.strokeStyle = '#ff4444';
    ctx.lineWidth = 4;
    const worldBounds = {
      left: (0 - camera.x) * camera.zoom,
      top: (0 - camera.y) * camera.zoom,
      right: (WORLD_WIDTH - camera.x) * camera.zoom,
      bottom: (WORLD_HEIGHT - camera.y) * camera.zoom,
    };
    
    ctx.strokeRect(worldBounds.left, worldBounds.top, 
                   worldBounds.right - worldBounds.left, 
                   worldBounds.bottom - worldBounds.top);
    
    // Renderizar entidades
    foodsRef.current.forEach(food => renderFood(ctx, food));
    virusesRef.current.forEach(virus => renderVirus(ctx, virus));
    playersRef.current.forEach(player => renderPlayer(ctx, player));
    if (ownPlayerRef.current) renderPlayer(ctx, ownPlayerRef.current);
    renderParticles(ctx);
    
    ctx.restore();
  }, [camera, gameState.isPlaying]);

  // Dividir jugador
  const splitPlayer = useCallback(() => {
    const currentOwnPlayer = ownPlayerRef.current;
    if (!currentOwnPlayer || Date.now() - lastSplit < SPLIT_COOLDOWN) return;
    if (currentOwnPlayer.size < 40) return;
    
    currentOwnPlayer.targetSize *= 0.8;
    setLastSplit(Date.now());
    
    // Crear partículas de división
    const newParticles: Particle[] = [];
    for (let i = 0; i < 5; i++) {
      newParticles.push(createParticle(currentOwnPlayer.x, currentOwnPlayer.y, currentOwnPlayer.color));
    }
    particlesRef.current = [...particlesRef.current, ...newParticles];
    setParticles([...particlesRef.current]);
  }, [lastSplit]);

  // Cash out manual
  const handleCashOut = useCallback(() => {
    const finalValue = gameState.currentValue * 0.9;
    endGame(finalValue, true);
  }, [gameState.currentValue]);

  // Terminar juego
  const endGame = useCallback((finalValue: number, wasManualCashOut: boolean) => {
    setGameState(prev => ({ ...prev, isPlaying: false }));
    unlockBalance(finalValue);
    onGameEnd?.(finalValue, wasManualCashOut);
    
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
  }, [unlockBalance, onGameEnd]);

  // Event listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      setMouse({
        x: (e.clientX - rect.left) / camera.zoom,
        y: (e.clientY - rect.top) / camera.zoom,
      });
    };

    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        splitPlayer();
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        handleCashOut();
      }
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyPress);

    return () => {
      canvas.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [splitPlayer, handleCashOut, camera.zoom]);

  // Iniciar loops cuando el juego empieza
  useEffect(() => {
    if (gameState.isPlaying) {
      const renderLoop = () => {
        render();
        requestAnimationFrame(renderLoop);
      };
      
      animationRef.current = requestAnimationFrame(gameLoop);
      renderLoop();
      
      return () => {
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
        }
      };
    }
  }, [gameState.isPlaying, gameLoop, render]);

  return (
    <div className={`relative bg-gray-900 rounded-lg overflow-hidden ${className}`}>
      {/* Canvas del juego */}
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="border border-gray-600 cursor-crosshair"
      />
      
      {/* UI Overlay */}
      {gameState.isPlaying && (
        <div className="absolute top-4 left-4 bg-black bg-opacity-70 rounded-lg p-4 text-white">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="text-yellow-400">⏱️</span>
              <span>Tiempo: {Math.ceil((gameState.maxGameTime - gameState.gameTime) / 1000)}s</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-green-400">💰</span>
              <span className="text-green-400 font-bold">${gameState.currentValue.toFixed(3)} USD</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-yellow-400">🎯</span>
              <span className="text-yellow-400">Cash Out: ${(gameState.currentValue * 0.9).toFixed(2)}</span>
            </div>
            {ownPlayer && (
              <div className="flex items-center space-x-2">
                <span className="text-blue-400">📏</span>
                <span className="text-xs text-gray-300">
                  Tamaño: {ownPlayer.size.toFixed(0)} | Zoom: {(camera.zoom * 100).toFixed(0)}%
                </span>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Controles */}
      {gameState.isPlaying && (
        <div className="absolute top-4 right-4 bg-black bg-opacity-70 rounded-lg p-4 text-white text-xs">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-blue-400">🖱️</span>
              <span>Mouse: Mover</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-purple-400">⌨️</span>
              <span>Espacio: Dividir</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-yellow-400">💰</span>
              <span>C: Cash Out</span>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard */}
      {gameState.isPlaying && (
        <div className="absolute bottom-4 left-4 bg-black bg-opacity-70 rounded-lg p-4 text-white text-xs">
          <h4 className="font-bold mb-2 text-yellow-400">🏆 Top Players</h4>
          <div className="space-y-1">
            {[ownPlayer, ...players]
              .filter((p): p is Player => p !== null)
              .sort((a, b) => b.size - a.size)
              .slice(0, 5)
              .map((player, index) => (
                <div key={player.id} className={`flex justify-between ${player.isOwn ? 'text-blue-400 font-bold' : ''}`}>
                  <span>{index + 1}. {player.name}</span>
                  <span>{player.size.toFixed(0)}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Minimap */}
      {gameState.isPlaying && ownPlayer && (
        <div className="absolute bottom-4 right-4 bg-black bg-opacity-70 rounded-lg p-2">
          <div className="w-32 h-24 bg-gray-800 rounded relative overflow-hidden">
            {/* Fondo del minimapa */}
            <div className="absolute inset-0 border border-gray-600 rounded"></div>
            
            {/* Jugador propio en minimapa */}
            <div 
              className="absolute w-2 h-2 bg-blue-400 rounded-full transform -translate-x-1 -translate-y-1"
              style={{
                left: `${(ownPlayer.x / WORLD_WIDTH) * 100}%`,
                top: `${(ownPlayer.y / WORLD_HEIGHT) * 100}%`,
              }}
            ></div>
            
            {/* Otros jugadores en minimapa */}
            {players.slice(0, 10).map(player => (
              <div
                key={player.id}
                className="absolute w-1 h-1 bg-red-400 rounded-full transform -translate-x-0.5 -translate-y-0.5"
                style={{
                  left: `${(player.x / WORLD_WIDTH) * 100}%`,
                  top: `${(player.y / WORLD_HEIGHT) * 100}%`,
                }}
              ></div>
            ))}
            
            {/* Virus en minimap */}
            {viruses.slice(0, 8).map(virus => (
              <div
                key={virus.id}
                className="absolute w-1 h-1 bg-green-400 rounded-full transform -translate-x-0.5 -translate-y-0.5"
                style={{
                  left: `${(virus.x / WORLD_WIDTH) * 100}%`,
                  top: `${(virus.y / WORLD_HEIGHT) * 100}%`,
                }}
              ></div>
            ))}
            
            {/* Vista actual */}
            <div 
              className="absolute border border-white opacity-50"
              style={{
                left: `${(camera.x / WORLD_WIDTH) * 100}%`,
                top: `${(camera.y / WORLD_HEIGHT) * 100}%`,
                width: `${(CANVAS_WIDTH / camera.zoom / WORLD_WIDTH) * 100}%`,
                height: `${(CANVAS_HEIGHT / camera.zoom / WORLD_HEIGHT) * 100}%`,
              }}
            ></div>
          </div>
          <div className="text-xs text-gray-300 text-center mt-1">Minimap</div>
        </div>
      )}
      
      {/* Overlay de instrucciones */}
      {showInstructions && (
        <div className="absolute inset-0 bg-black bg-opacity-75 flex items-center justify-center">
          <div className="bg-gray-800 p-8 rounded-lg max-w-md text-center border border-gray-600">
            <h3 className="text-xl font-bold text-white mb-4">
              🎮 Agar.io Mejorado - HTML5 Canvas
            </h3>
            <div className="space-y-2 text-gray-300 text-left text-sm">
              <p>✨ <strong>Gráficos mejorados:</strong> Gradientes, sombras, efectos de partículas</p>
              <p>🤖 <strong>IA inteligente:</strong> Bots que buscan comida y evitan peligros</p>
              <p>🎯 <strong>Física realista:</strong> Colisiones precisas, movimiento suave</p>
              <p>📊 <strong>UI completa:</strong> Leaderboard, minimap, estadísticas</p>
              <p>🦠 <strong>Virus giratorios:</strong> Obstáculos con espinas animadas</p>
              <p>💫 <strong>Efectos visuales:</strong> Partículas al comer, respiración</p>
            </div>
            <div className="mt-6 p-4 bg-gray-700 rounded">
              <h4 className="text-white font-semibold mb-2">🎮 Controles:</h4>
              <div className="text-sm text-gray-300 space-y-1">
                <p>• <strong>Mouse:</strong> Mover tu círculo</p>
                <p>• <strong>Espacio:</strong> Dividirse estratégicamente</p>
                <p>• <strong>C:</strong> Cash out (90% del valor)</p>
              </div>
            </div>
            <button
              onClick={initializeGame}
              className="mt-6 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105"
            >
              🚀 ¡Empezar Partida Épica! (${initialBet} USD)
            </button>
          </div>
        </div>
      )}
      
      {/* Botones de control durante el juego */}
      {gameState.isPlaying && (
        <div className="absolute bottom-20 right-4 space-y-2">
          <button
            onClick={() => setGameState(prev => ({ ...prev, isPaused: !prev.isPaused }))}
            className="block w-full px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded transition-colors"
          >
            {gameState.isPaused ? '▶️ Reanudar' : '⏸️ Pausar'}
          </button>
          <button
            onClick={handleCashOut}
            className="block w-full px-4 py-2 bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 text-white rounded font-semibold transition-all transform hover:scale-105"
          >
            💰 Cash Out
            <div className="text-xs">(${(gameState.currentValue * 0.9).toFixed(2)})</div>
          </button>
        </div>
      )}

      {/* Indicador de estado */}
      {gameState.isPlaying && (
        <div className="absolute top-4 right-40 bg-black bg-opacity-50 rounded px-2 py-1 text-xs text-green-400">
          🎯 Enhanced Canvas | TypeScript Fixed
        </div>
      )}
    </div>
  );
};

export default GameCanvas;