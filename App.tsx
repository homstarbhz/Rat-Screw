import React, { useState, useEffect } from 'react';
import { useERSGame } from './hooks/useERSGame';
import { Card } from './components/Card';
import { Lobby } from './components/Lobby';
import { Hand as HandIcon, Zap, Trophy, Monitor, Users, Play, Clock, Activity } from 'lucide-react';
import { Player } from './types';

const FlyingCards = ({ winnerId, players }: { winnerId: number, players: Player[] }) => {
  const [animate, setAnimate] = useState(false);
  const winner = players.find(p => p.id === winnerId);
  
  useEffect(() => {
    const timer = requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimate(true));
    });
    return () => cancelAnimationFrame(timer);
  }, []);

  if (!winner) return null;

  // Target positions logic matches the visual position of players in App
  const getTargetStyle = (pos: string) => {
    switch (pos) {
      // Bottom player (User)
      case 'bottom': return 'translate(-50%, 40vh) scale(0.4)';
      // Top player
      case 'top': return 'translate(-50%, -40vh) scale(0.4)';
      // Left player
      case 'left': return 'translate(-45vw, -50%) scale(0.4)';
      // Right player
      case 'right': return 'translate(45vw, -50%) scale(0.4)';
      default: return 'translate(-50%, -50%) scale(0)';
    }
  };

  return (
     <div className="absolute inset-0 pointer-events-none z-[60]">
        {/* We simulate a small stack of cards flying */}
        {[0, 1, 2].map(i => (
           <div 
             key={i}
             className="absolute top-1/2 left-1/2 w-24 h-36 sm:w-32 sm:h-48 rounded-xl border border-gray-400 shadow-2xl transition-all duration-700 ease-in-out"
             style={{
                backgroundColor: '#1e293b',
                backgroundImage: 'repeating-linear-gradient(45deg, #1e293b 0, #1e293b 10px, #334155 10px, #334155 20px)',
                transform: animate 
                  ? `${getTargetStyle(winner.position)} rotate(${winner.position === 'left' || winner.position === 'right' ? 90 : 0}deg)` 
                  : `translate(calc(-50% + ${i * 2}px), calc(-50% - ${i * 2}px)) rotate(${i * 5}deg)`,
                opacity: animate ? 0.2 : 1,
                zIndex: 10 - i
             }}
           />
        ))}
     </div>
  );
};

function App() {
  const [inLobby, setInLobby] = useState(true);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [initialPlayers, setInitialPlayers] = useState<Player[]>([]);

  const { 
    players, 
    centerStack, 
    currentPlayerIndex, 
    gameMessage, 
    isGameActive, 
    startGame, 
    playCard, 
    slap,
    challengeState,
    lastSlapSpeed,
    outStack,
    collectionAnimation
  } = useERSGame(roomId, initialPlayers.length > 0 ? initialPlayers : undefined);

  const handleJoin = (configuredPlayers: Player[], id: string) => {
    setInitialPlayers(configuredPlayers);
    setRoomId(id);
    setInLobby(false);
    // Allow hook to re-initialize with new players before starting
    setTimeout(() => {
      startGame();
    }, 100);
  };

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isGameActive) return;
      
      if (e.code === 'Space') {
        e.preventDefault();
        slap(0); 
      }
      
      if (e.code === 'Enter' || e.code === 'KeyP' || e.code === 'ArrowDown' || e.code === 'KeyJ') {
        playCard(0);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameActive, playCard, slap]);

  if (inLobby) {
    return <Lobby onJoin={handleJoin} />;
  }

  const getPositionStyles = (pos: string) => {
    switch (pos) {
      case 'bottom': return 'bottom-4 left-1/2 -translate-x-1/2';
      case 'top': return 'top-4 left-1/2 -translate-x-1/2';
      case 'left': return 'top-1/2 left-4 -translate-y-1/2';
      case 'right': return 'top-1/2 right-4 -translate-y-1/2';
      default: return '';
    }
  };

  // Calculate Final Rankings for Game Over
  const getSortedPlayers = () => {
    // Winner is the one with cards when game ends
    // Then follow outStack in reverse order (most recently out = 2nd place)
    // outStack contains IDs
    
    // Find winner
    const winner = players.find(p => p.cardCount > 0);
    if (!winner) return players; // Should not happen if game ends correctly

    const rankedIds = [winner.id, ...[...outStack].reverse()];
    // Add any players missing from outStack (e.g. if they left?) just in case
    const missing = players.filter(p => !rankedIds.includes(p.id)).map(p => p.id);
    const finalOrderIds = [...rankedIds, ...missing];

    return finalOrderIds.map(id => players.find(p => p.id === id)).filter(Boolean) as Player[];
  };

  return (
    <div className="w-full h-screen bg-[#0f380f] relative overflow-hidden flex flex-col">
      <div className="absolute inset-0 opacity-20 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/felt.png')]"></div>

      {/* HUD */}
      <div className="absolute top-0 left-0 w-full p-4 z-50 flex justify-between items-start pointer-events-none">
        <div className="bg-black/50 text-white p-2 px-4 rounded-full backdrop-blur-sm border border-white/10">
          <span className="font-bold text-yellow-400">Rat Slap Extreme</span>
          <span className="text-xs text-gray-400 ml-2 hidden sm:inline">Room: {roomId}</span>
        </div>
        
        <div className="bg-black/60 text-white p-3 rounded-lg backdrop-blur-md border border-white/20 max-w-md text-center shadow-xl">
           <h2 className="text-lg font-bold">{gameMessage}</h2>
           {challengeState.active && (
             <div className="text-red-400 text-sm font-mono animate-pulse">
               CHALLENGE ACTIVE: {challengeState.chancesRemaining} attempts left
             </div>
           )}
           {lastSlapSpeed && (
             <div className="mt-1 text-xs text-green-400 flex items-center justify-center gap-1">
               <Clock size={12} /> Last Slap: {lastSlapSpeed}ms
             </div>
           )}
        </div>

        <div className="bg-black/50 text-white p-2 px-4 rounded-full backdrop-blur-sm border border-white/10 flex gap-2 items-center">
           <Zap size={16} className="text-yellow-400" />
           <span className="text-xs opacity-70 hidden sm:inline">SPACE to Slap</span>
           <span className="text-xs opacity-70 sm:hidden">TAP to Slap</span>
        </div>
      </div>

      {/* Center Game Area */}
      <div className="flex-1 relative flex items-center justify-center">
        
        {/* Flying Cards Animation Layer */}
        {collectionAnimation && (
           <FlyingCards winnerId={collectionAnimation.winnerId} players={players} />
        )}

        {/* Stack */}
        <div className="relative w-32 h-48 sm:w-40 sm:h-56">
            <div className="absolute inset-0 border-4 border-white/10 rounded-xl flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-2 border-white/5"></div>
            </div>

            {centerStack.map((card, i) => (
              <Card 
                key={card.id} 
                card={card} 
                index={i} 
                className="absolute top-0 left-0"
              />
            ))}
            
            {centerStack.length > 0 && (
               <div className="absolute -inset-10 z-10 cursor-pointer opacity-0 sm:hidden" onClick={() => slap(0)}></div>
            )}
        </div>

        {/* Mobile Controls - Thumb Friendly */}
        
        {/* Left: Play Card Button */}
        <button 
            onClick={() => playCard(0)}
            disabled={!isGameActive || currentPlayerIndex !== 0}
            className={`absolute bottom-32 sm:bottom-10 left-10 sm:left-32 w-24 h-24 rounded-full shadow-xl border-4 active:scale-90 transition-transform flex items-center justify-center z-40 sm:w-20 sm:h-20 md:hidden
                ${isGameActive && currentPlayerIndex === 0 
                  ? 'bg-blue-600 border-blue-800 shadow-blue-900/50 ring-2 ring-blue-400' 
                  : 'bg-gray-800 border-gray-700 opacity-40 grayscale cursor-not-allowed'}
            `}
        >
            <Play size={32} className="text-white ml-1" fill="currentColor" />
        </button>

        {/* Right: Slap Button */}
        <button 
            onClick={() => slap(0)}
            className="absolute bottom-32 sm:bottom-10 right-10 sm:right-32 w-24 h-24 bg-red-600 rounded-full shadow-xl border-4 border-red-800 active:scale-90 transition-transform flex items-center justify-center z-40 sm:w-20 sm:h-20 md:hidden"
        >
            <HandIcon size={32} className="text-white" />
        </button>

        {/* Players */}
        {players.map((player, idx) => {
          const isCurrentTurn = idx === currentPlayerIndex;
          const isUser = player.id === 0; 
          const isEliminated = outStack.includes(player.id);
          
          return (
            <div 
              key={player.id}
              className={`absolute ${getPositionStyles(player.position)} flex flex-col items-center transition-all duration-500 
                ${isCurrentTurn ? 'scale-110 z-20' : ''}
                ${isEliminated ? 'opacity-40 grayscale scale-90 blur-[0.5px]' : (!isCurrentTurn ? 'opacity-80' : '')}
              `}
            >
              <div className={`relative w-16 h-16 rounded-full border-4 flex items-center justify-center shadow-lg bg-gray-800 transition-all duration-300
                ${isCurrentTurn ? 'border-yellow-400 shadow-yellow-400/50' : 'border-gray-600'}
                ${challengeState.active && challengeState.challengerIndex === player.id ? 'ring-4 ring-red-500 ring-opacity-50' : ''}
                ${isEliminated ? 'border-red-900/30 bg-gray-900' : ''}
              `}>
                 {player.isBot ? <Monitor size={24} /> : <Users size={24} />}
                 
                 {isCurrentTurn && !isEliminated && (
                   <div className="absolute -top-2 -right-2 bg-yellow-400 text-black rounded-full p-1">
                     <Play size={12} fill="currentColor" />
                   </div>
                 )}

                 {isEliminated && (
                   <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full animate-in fade-in zoom-in duration-300">
                      <span className="text-red-500 font-bold text-[10px] transform -rotate-12 border border-red-500 px-1 rounded bg-black/80 shadow-sm">OUT</span>
                   </div>
                 )}
              </div>

              <div className="mt-2 flex flex-col items-center bg-black/60 px-3 py-1 rounded-lg backdrop-blur-sm transition-all duration-300">
                <span className={`font-bold text-sm ${isUser ? 'text-blue-300' : 'text-gray-300'} ${isEliminated ? 'text-gray-500 line-through decoration-red-500/40' : ''}`}>
                  {player.name} {isUser ? '(You)' : ''}
                </span>
                <span className={`text-xs font-mono ${isEliminated ? 'text-red-400' : 'text-gray-400'}`}>
                   {player.cardCount} cards
                </span>
                {player.isBot && <span className="text-[10px] text-gray-500">{player.difficulty}</span>}
              </div>

              {/* Desktop Play Button (Hidden on Mobile) */}
              {isUser && isCurrentTurn && isGameActive && !isEliminated && (
                <button 
                  onClick={() => playCard(0)}
                  className="hidden md:block mt-2 px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg shadow-lg animate-bounce transition-colors"
                >
                  PLAY CARD
                </button>
              )}
              
              {player.isBot && isCurrentTurn && !isEliminated && (
                 <div className="mt-1 text-xs text-yellow-200 animate-pulse">Thinking...</div>
              )}
            </div>
          );
        })}
      </div>

      {!isGameActive && gameMessage.includes("WINS") && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-gray-800 p-8 rounded-2xl border border-yellow-500 shadow-2xl text-center animate-in zoom-in duration-300 max-w-2xl w-full">
            <Trophy size={64} className="mx-auto text-yellow-400 mb-4" />
            <h2 className="text-3xl font-bold text-white mb-2">Game Over!</h2>
            <p className="text-xl text-yellow-300 mb-8">{gameMessage}</p>
            
            <div className="overflow-x-auto mb-8">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="text-xs uppercase bg-gray-700 text-gray-400">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-lg">Rank</th>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Total Slaps</th>
                    <th className="px-4 py-3 rounded-tr-lg">Avg Reaction</th>
                  </tr>
                </thead>
                <tbody>
                  {getSortedPlayers().map((p, i) => {
                    const avgTime = p.stats.slaps > 0 
                      ? Math.round(p.stats.totalSlapTime / p.stats.slaps) 
                      : '-';
                    
                    return (
                      <tr key={p.id} className={`border-b border-gray-700 ${p.id === 0 ? 'bg-blue-900/20' : ''}`}>
                        <td className="px-4 py-3 font-bold text-white">
                           {i === 0 ? '🥇 1st' : i === 1 ? '🥈 2nd' : i === 2 ? '🥉 3rd' : `${i + 1}th`}
                        </td>
                        <td className="px-4 py-3 font-medium text-white flex items-center gap-2">
                          {p.isBot ? <Monitor size={14} /> : <Users size={14} />}
                          {p.name}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <Zap size={14} className="text-yellow-500" />
                            {p.stats.slaps}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-green-400">
                           {avgTime !== '-' ? `${avgTime}ms` : '--'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <button 
              onClick={() => setInLobby(true)}
              className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-lg font-bold transition-all w-full sm:w-auto"
            >
              Return to Lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;