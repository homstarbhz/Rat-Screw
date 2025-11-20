import React, { useState, useEffect } from 'react';
import { Copy, Users, Play, Monitor, Settings, Globe } from 'lucide-react';
import { Player, BotDifficulty } from '../types';

interface LobbyProps {
  onJoin: (players: Player[], roomId: string) => void;
}

export const Lobby: React.FC<LobbyProps> = ({ onJoin }) => {
  const [roomId, setRoomId] = useState('');
  const [players, setPlayers] = useState<Player[]>([
    { id: 0, name: 'You', isBot: false, cardCount: 0, position: 'bottom', isActive: true, isConnected: true, stats: { slaps: 0, totalSlapTime: 0 } },
    { id: 1, name: 'Bot Alpha', isBot: true, difficulty: BotDifficulty.Medium, cardCount: 0, position: 'left', isActive: true, stats: { slaps: 0, totalSlapTime: 0 } },
    { id: 2, name: 'Bot Beta', isBot: true, difficulty: BotDifficulty.Medium, cardCount: 0, position: 'top', isActive: true, stats: { slaps: 0, totalSlapTime: 0 } },
    { id: 3, name: 'Bot Gamma', isBot: true, difficulty: BotDifficulty.Medium, cardCount: 0, position: 'right', isActive: true, stats: { slaps: 0, totalSlapTime: 0 } },
  ]);

  useEffect(() => {
    // Check URL for room
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room) {
      setRoomId(room);
    } else {
      const newId = Math.random().toString(36).substring(2, 8).toUpperCase();
      setRoomId(newId);
    }
  }, []);

  const copyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
    navigator.clipboard.writeText(url);
    alert(`Link copied: ${url}\n\nSend this to friends. Open in a new tab to test local multiplayer!`);
  };

  const updatePlayer = (id: number, updates: Partial<Player>) => {
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white p-4 bg-[url('https://images.unsplash.com/photo-1605218427360-ca4c29da8782?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center bg-blend-overlay bg-black/80">
      <div className="bg-gray-800/90 p-6 rounded-2xl shadow-2xl backdrop-blur-md max-w-4xl w-full border border-gray-700 flex flex-col md:flex-row gap-8">
        
        {/* Left Panel: Game Info */}
        <div className="flex-1 flex flex-col justify-center items-center md:items-start space-y-6">
          <div>
             <h1 className="text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-red-500 leading-tight">
              Rat Slap<br/>Extreme
            </h1>
            <p className="text-gray-400 mt-2">Multiplayer Edition</p>
          </div>

          <div className="w-full space-y-2">
              <p className="text-xs text-gray-500 uppercase tracking-wider font-bold">Lobby Link</p>
              <div className="flex gap-2">
                <div className="flex-1 bg-black/40 p-3 rounded-lg border border-gray-600 font-mono text-yellow-400 tracking-widest flex items-center">
                   {roomId}
                </div>
                <button onClick={copyLink} className="bg-blue-600 hover:bg-blue-500 p-3 rounded-lg transition-colors">
                  <Copy size={20} />
                </button>
              </div>
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <Globe size={12} /> 
                Share link to play with friends (or new tabs)
              </p>
          </div>

          <button 
            onClick={() => onJoin(players, roomId)}
            className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 rounded-xl font-bold text-2xl shadow-lg transform transition-all hover:scale-105 flex items-center justify-center gap-3"
          >
            <Play fill="currentColor" />
            START MATCH
          </button>
        </div>

        {/* Right Panel: Player Config */}
        <div className="flex-1 bg-black/20 rounded-xl p-4 border border-white/5 overflow-y-auto max-h-[60vh]">
           <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
             <Users size={20} /> Players & Bots
           </h2>
           
           <div className="space-y-3">
             {players.map((player, idx) => (
               <div key={player.id} className="bg-gray-700/50 p-3 rounded-lg border border-gray-600 flex flex-col gap-2">
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {player.isBot ? (
                        <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
                          <Monitor size={16} />
                        </div>
                      ) : (
                        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                          <Users size={16} />
                        </div>
                      )}
                      
                      <input 
                        value={player.name}
                        onChange={(e) => updatePlayer(player.id, { name: e.target.value })}
                        className="bg-transparent border-b border-transparent hover:border-gray-500 focus:border-blue-400 outline-none text-sm font-bold w-32"
                      />
                    </div>

                    <button 
                       onClick={() => updatePlayer(player.id, { isBot: !player.isBot })}
                       className="text-xs text-gray-400 hover:text-white underline"
                    >
                      {player.isBot ? 'Switch to Human' : 'Switch to Bot'}
                    </button>
                 </div>

                 {player.isBot && (
                   <div className="flex items-center gap-2 mt-1 pl-11">
                     <Settings size={12} className="text-gray-400" />
                     <select 
                       value={player.difficulty} 
                       onChange={(e) => updatePlayer(player.id, { difficulty: e.target.value as BotDifficulty })}
                       className="bg-gray-800 text-xs text-gray-300 p-1 rounded border border-gray-600 focus:border-blue-500 outline-none"
                     >
                       {Object.values(BotDifficulty).map(d => (
                         <option key={d} value={d}>{d}</option>
                       ))}
                     </select>
                     <span className="text-xs text-gray-500">
                       {player.difficulty === 'Easy' ? 'Slow' : 
                        player.difficulty === 'Medium' ? 'Normal' :
                        player.difficulty === 'Hard' ? 'Fast' : 'Godlike'}
                     </span>
                   </div>
                 )}
               </div>
             ))}
           </div>
        </div>

      </div>
    </div>
  );
};