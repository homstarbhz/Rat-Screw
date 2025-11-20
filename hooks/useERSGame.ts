import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, Player, GameState, SlapType, BotDifficulty, GameAction } from '../types';
import { createDeck, getSlapType, getFaceCardChances } from '../utils/cardUtils';

const DEFAULT_PLAYERS: Player[] = [
  { id: 0, name: 'Player 1 (You)', isBot: false, cardCount: 0, position: 'bottom', isActive: true, isConnected: true, stats: { slaps: 0, totalSlapTime: 0 } },
  { id: 1, name: 'Bot Alpha', isBot: true, difficulty: BotDifficulty.Medium, cardCount: 0, position: 'left', isActive: true, stats: { slaps: 0, totalSlapTime: 0 } },
  { id: 2, name: 'Bot Beta', isBot: true, difficulty: BotDifficulty.Medium, cardCount: 0, position: 'top', isActive: true, stats: { slaps: 0, totalSlapTime: 0 } },
  { id: 3, name: 'Bot Gamma', isBot: true, difficulty: BotDifficulty.Medium, cardCount: 0, position: 'right', isActive: true, stats: { slaps: 0, totalSlapTime: 0 } },
];

// Bot reaction time ranges (ms)
const DIFFICULTY_CONFIG = {
  [BotDifficulty.Easy]: { min: 1000, max: 2000, errorRate: 0.25 },
  [BotDifficulty.Medium]: { min: 600, max: 1000, errorRate: 0.10 },
  [BotDifficulty.Hard]: { min: 350, max: 600, errorRate: 0.05 },
  [BotDifficulty.Extreme]: { min: 200, max: 400, errorRate: 0.01 },
};

export const useERSGame = (roomId: string | null, initialPlayers: Player[] = DEFAULT_PLAYERS) => {
  // State
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [playerHands, setPlayerHands] = useState<Record<number, Card[]>>({ 0: [], 1: [], 2: [], 3: [] });
  const [centerStack, setCenterStack] = useState<Card[]>([]);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [gameMessage, setGameMessage] = useState("Waiting for Start...");
  const [isGameActive, setIsGameActive] = useState(false);
  const [lastSlapSpeed, setLastSlapSpeed] = useState<number | null>(null);
  const [outStack, setOutStack] = useState<number[]>([]); // Tracks order of elimination
  
  // Animation State
  const [collectionAnimation, setCollectionAnimation] = useState<{ winnerId: number } | null>(null);

  const [challengeState, setChallengeState] = useState<{
    active: boolean;
    challengerIndex: number | null;
    chancesRemaining: number;
  }>({ active: false, challengerIndex: null, chancesRemaining: 0 });

  // Refs
  const gameStateRef = useRef({
    players,
    playerHands,
    centerStack,
    currentPlayerIndex,
    isGameActive,
    challenge: challengeState,
    slapLocked: false,
    lastActionTimestamp: 0,
    isHost: true,
    outStack
  });
  
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Sync Ref
  useEffect(() => {
    gameStateRef.current.players = players;
    gameStateRef.current.playerHands = playerHands;
    gameStateRef.current.centerStack = centerStack;
    gameStateRef.current.currentPlayerIndex = currentPlayerIndex;
    gameStateRef.current.isGameActive = isGameActive;
    gameStateRef.current.challenge = challengeState;
    gameStateRef.current.outStack = outStack;
  }, [players, playerHands, centerStack, currentPlayerIndex, isGameActive, challengeState, outStack]);

  // Networking: BroadcastChannel for same-browser tabs
  useEffect(() => {
    if (!roomId) return;

    const channel = new BroadcastChannel(`ers_game_${roomId}`);
    channelRef.current = channel;

    channel.onmessage = (event) => {
      const action = event.data as GameAction;
      
      if (action.type === 'SYNC_STATE') {
        const state = action.payload;
        setPlayers(state.players);
        setCenterStack(state.centerStack);
        setCurrentPlayerIndex(state.currentPlayerIndex);
        setIsGameActive(state.isGameActive);
        setGameMessage(state.gameMessage);
        setOutStack(state.outStack);
        setChallengeState({
          active: state.isChallengeActive,
          challengerIndex: state.challengerIndex,
          chancesRemaining: state.chancesRemaining
        });
        gameStateRef.current.isHost = false; 
      } else if (action.type === 'PLAY_CARD') {
        if (gameStateRef.current.isHost) playCard(action.payload.playerId);
      } else if (action.type === 'SLAP') {
        if (gameStateRef.current.isHost) slap(action.payload.playerId);
      }
    };

    return () => {
      channel.close();
    };
  }, [roomId]);

  const broadcastState = useCallback(() => {
    if (!channelRef.current || !gameStateRef.current.isHost) return;
    
    const state: GameState = {
      players: gameStateRef.current.players,
      centerStack: gameStateRef.current.centerStack,
      currentPlayerIndex: gameStateRef.current.currentPlayerIndex,
      isGameActive: gameStateRef.current.isGameActive,
      gameMessage: gameStateRef.current.gameMessage, 
      challengerIndex: gameStateRef.current.challenge.challengerIndex,
      chancesRemaining: gameStateRef.current.challenge.chancesRemaining,
      isChallengeActive: gameStateRef.current.challenge.active,
      lastActionTimestamp: gameStateRef.current.lastActionTimestamp,
      outStack: gameStateRef.current.outStack
    };
    
    channelRef.current.postMessage({ type: 'SYNC_STATE', payload: state });
  }, []);

  useEffect(() => {
    if (isGameActive) {
      broadcastState();
    }
  }, [players, centerStack, currentPlayerIndex, isGameActive, gameMessage, challengeState, outStack, broadcastState]);


  const startGame = () => {
    const deck = createDeck();
    const hands: Record<number, Card[]> = {};
    
    players.forEach((p, i) => {
      hands[p.id] = [];
    });
    
    deck.forEach((card, index) => {
      const pId = players[index % players.length].id;
      hands[pId].push(card);
    });

    const newPlayers = players.map(p => ({
      ...p,
      cardCount: hands[p.id].length,
      isActive: true,
      stats: { slaps: 0, totalSlapTime: 0 } // Reset stats
    }));

    setPlayers(newPlayers);
    setPlayerHands(hands);
    setCenterStack([]);
    setCurrentPlayerIndex(0);
    setOutStack([]);
    setChallengeState({ active: false, challengerIndex: null, chancesRemaining: 0 });
    setIsGameActive(true);
    setGameMessage("Game Started! Player 1's Turn.");
    gameStateRef.current.slapLocked = false;
    gameStateRef.current.lastActionTimestamp = Date.now();
    gameStateRef.current.isHost = true; 
  };

  const updateOutStack = (id: number, cardCount: number) => {
    setOutStack(prev => {
      if (cardCount === 0 && !prev.includes(id)) {
        // Player went out, push to stack
        return [...prev, id];
      } else if (cardCount > 0 && prev.includes(id)) {
        // Player came back in, remove from stack
        return prev.filter(x => x !== id);
      }
      return prev;
    });
  };

  const advanceTurn = useCallback(() => {
    const currentRef = gameStateRef.current;
    let nextIndex = (currentRef.currentPlayerIndex + 1) % players.length;
    
    let attempts = 0;
    while (currentRef.playerHands[players[nextIndex].id].length === 0 && attempts < players.length) {
      nextIndex = (nextIndex + 1) % players.length;
      attempts++;
    }
    
    // Everyone else is out?
    if (attempts >= players.length) {
      // Should be handled by win condition in collectStack usually, but safeguard here
      return;
    }

    setCurrentPlayerIndex(nextIndex);
  }, [players]);

  const playCard = useCallback((playerId: number) => {
    if (!gameStateRef.current.isHost && channelRef.current) {
       channelRef.current.postMessage({ type: 'PLAY_CARD', payload: { playerId } });
       return;
    }

    const currentRef = gameStateRef.current;
    if (!currentRef.isGameActive) return;
    if (players[currentRef.currentPlayerIndex].id !== playerId) return;

    const hand = [...currentRef.playerHands[playerId]];
    if (hand.length === 0) return;

    const card = hand.pop()!; 
    const newStack = [...currentRef.centerStack, card];
    
    setPlayerHands(prev => ({ ...prev, [playerId]: hand }));
    setCenterStack(newStack);
    setPlayers(prev => prev.map(p => p.id === playerId ? { ...p, cardCount: hand.length } : p));
    updateOutStack(playerId, hand.length);
    
    gameStateRef.current.lastActionTimestamp = Date.now();

    if (card.isFace) {
      const chances = getFaceCardChances(card.rank);
      setChallengeState({
        active: true,
        challengerIndex: playerId,
        chancesRemaining: chances
      });
      setGameMessage(`${players.find(p => p.id === playerId)?.name} played a ${card.rank}! Challenge: ${chances} chances.`);
      advanceTurn();
    } else {
      if (currentRef.challenge.active) {
        const newChances = currentRef.challenge.chancesRemaining - 1;
        if (newChances > 0) {
          setChallengeState(prev => ({ ...prev, chancesRemaining: newChances }));
          setGameMessage(`Challenge active... ${newChances} chances left.`);
        } else {
          const winnerIndex = currentRef.challenge.challengerIndex!;
          const winnerName = players.find(p => p.id === winnerIndex)?.name;
          setGameMessage(`Challenge Failed! ${winnerName} wins the stack!`);
          setTimeout(() => {
             collectStack(winnerIndex, newStack);
          }, 1200);
        }
      } else {
        advanceTurn();
      }
    }
  }, [players, advanceTurn]);

  const collectStack = (winnerId: number, stackToCollect: Card[]) => {
    const currentRef = gameStateRef.current;
    
    // Trigger Animation
    setCollectionAnimation({ winnerId });
    setTimeout(() => setCollectionAnimation(null), 800);

    const wonCards = [...stackToCollect]; 
    setCenterStack([]);
    
    setPlayerHands(prev => {
      const newHand = [...prev[winnerId], ...wonCards];
      return { ...prev, [winnerId]: newHand };
    });
    
    setPlayers(prev => prev.map(p => p.id === winnerId ? { ...p, cardCount: prev.find(pl => pl.id === winnerId)!.cardCount + wonCards.length } : p));
    
    // Update out stack (winner definitely has cards now)
    const winnerCurrentCards = currentRef.playerHands[winnerId].length;
    updateOutStack(winnerId, winnerCurrentCards + wonCards.length);

    setChallengeState({ active: false, challengerIndex: null, chancesRemaining: 0 });
    
    const winnerIdx = players.findIndex(p => p.id === winnerId);
    setCurrentPlayerIndex(winnerIdx);
    
    const winnerName = players.find(p => p.id === winnerId)?.name;
    setGameMessage(`${winnerName} starts new round.`);

    if (currentRef.playerHands[winnerId].length + wonCards.length >= 52) {
       setIsGameActive(false);
       setGameMessage(`${winnerName} WINS THE GAME!`);
    }
  };

  const slap = useCallback((playerId: number) => {
    if (!gameStateRef.current.isHost && channelRef.current) {
        channelRef.current.postMessage({ type: 'SLAP', payload: { playerId } });
        return;
    }

    const currentRef = gameStateRef.current;
    if (!currentRef.isGameActive || currentRef.centerStack.length === 0 || currentRef.slapLocked) return;

    gameStateRef.current.slapLocked = true;
    setTimeout(() => { gameStateRef.current.slapLocked = false; }, 600);

    const reactionTime = Date.now() - currentRef.lastActionTimestamp;
    const slapType = getSlapType(currentRef.centerStack);
    const player = players.find(p => p.id === playerId);

    if (slapType !== SlapType.None) {
      const typeName = slapType === SlapType.Double ? "Double" : "Sandwich";
      setGameMessage(`${player?.name} SLAPPED a ${typeName}! (${reactionTime}ms)`);
      setLastSlapSpeed(reactionTime);
      
      // Update Stats
      setPlayers(prev => prev.map(p => 
        p.id === playerId ? { 
          ...p, 
          stats: { 
            slaps: p.stats.slaps + 1, 
            totalSlapTime: p.stats.totalSlapTime + reactionTime 
          } 
        } : p
      ));

      collectStack(playerId, currentRef.centerStack);
    } else {
      setGameMessage(`${player?.name} False Slap! Burn one card.`);
      burnCard(playerId);
    }
  }, [players]);

  const burnCard = (playerId: number) => {
    const currentRef = gameStateRef.current;
    const hand = [...currentRef.playerHands[playerId]];
    if (hand.length > 0) {
      const burned = hand.pop()!;
      setPlayerHands(prev => ({ ...prev, [playerId]: hand }));
      setCenterStack(prev => [burned, ...prev]); 
      setPlayers(prev => prev.map(p => p.id === playerId ? { ...p, cardCount: hand.length } : p));
      updateOutStack(playerId, hand.length);
    }
  };

  // Bot Logic
  useEffect(() => {
    if (!isGameActive || !gameStateRef.current.isHost) return;

    const botTick = () => {
      const currentRef = gameStateRef.current;
      const stack = currentRef.centerStack;
      
      // 1. Slap Logic
      const slapType = getSlapType(stack);
      
      if (slapType !== SlapType.None) {
        currentRef.players.forEach(p => {
          if (p.isBot && p.isActive && !currentRef.slapLocked) {
             const config = DIFFICULTY_CONFIG[p.difficulty || BotDifficulty.Medium];
             const noticeRoll = Math.random();
             if (noticeRoll > config.errorRate) {
                const reaction = Math.floor(Math.random() * (config.max - config.min) + config.min);
                setTimeout(() => {
                   if (getSlapType(gameStateRef.current.centerStack) !== SlapType.None && !gameStateRef.current.slapLocked) {
                      slap(p.id);
                   }
                }, reaction);
             }
          }
        });
      } else {
        // False slap logic
        if (Math.random() < 0.005) { 
           currentRef.players.forEach(p => {
              if (p.isBot && p.isActive && !currentRef.slapLocked) {
                 const config = DIFFICULTY_CONFIG[p.difficulty || BotDifficulty.Medium];
                 if (Math.random() < config.errorRate * 0.5) {
                    setTimeout(() => slap(p.id), 500);
                 }
              }
           });
        }
      }

      // 2. Play Card Logic
      const currentPlayer = currentRef.players[currentRef.currentPlayerIndex];
      if (currentPlayer.isBot && !currentRef.slapLocked) {
         const config = DIFFICULTY_CONFIG[currentPlayer.difficulty || BotDifficulty.Medium];
         
         // SLOW DOWN BOT PLAY: Base delay added to config
         // Added 600-1000ms 'thinking' time buffer + config speed
         const thinkingTime = 600 + (Math.random() * 400); 
         const playDelay = config.min + thinkingTime; 
         
         const timeSinceAction = Date.now() - currentRef.lastActionTimestamp;
         
         if (timeSinceAction > playDelay) {
            playCard(currentPlayer.id);
         }
      }
    };

    const interval = setInterval(botTick, 100);
    return () => clearInterval(interval);
  }, [isGameActive, playCard, slap]);

  return {
    players,
    centerStack,
    currentPlayerIndex,
    gameMessage,
    isGameActive,
    startGame,
    playCard,
    slap,
    playerHands,
    challengeState,
    lastSlapSpeed,
    setPlayers,
    outStack,
    collectionAnimation // Export animation state
  };
};