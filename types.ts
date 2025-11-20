export enum Suit {
  Hearts = '♥',
  Diamonds = '♦',
  Clubs = '♣',
  Spades = '♠',
}

export enum Rank {
  Two = '2', Three = '3', Four = '4', Five = '5',
  Six = '6', Seven = '7', Eight = '8', Nine = '9',
  Ten = '10', Jack = 'J', Queen = 'Q', King = 'K', Ace = 'A',
}

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  value: number;
  isFace: boolean;
}

export enum BotDifficulty {
  Easy = 'Easy',
  Medium = 'Medium',
  Hard = 'Hard',
  Extreme = 'Extreme'
}

export interface PlayerStats {
  slaps: number;
  totalSlapTime: number; // ms
}

export interface Player {
  id: number;
  name: string;
  isBot: boolean;
  difficulty?: BotDifficulty;
  cardCount: number;
  position: 'bottom' | 'left' | 'top' | 'right';
  isActive: boolean;
  isConnected?: boolean;
  stats: PlayerStats;
}

export interface GameState {
  players: Player[];
  centerStack: Card[];
  currentPlayerIndex: number;
  isGameActive: boolean;
  gameMessage: string;
  
  // Face card challenge state
  challengerIndex: number | null;
  chancesRemaining: number;
  isChallengeActive: boolean;

  // Timing
  lastActionTimestamp: number;
  
  // Elimination tracking for Ranking
  outStack: number[]; // IDs of players who ran out of cards, in order. Last in = 2nd place (if 1 winner).
}

export enum SlapType {
  None,
  Double,   // 5, 5
  Sandwich, // 5, 9, 5
}

// Networking Types for BroadcastChannel
export type GameAction = 
  | { type: 'SYNC_STATE'; payload: GameState }
  | { type: 'PLAY_CARD'; payload: { playerId: number } }
  | { type: 'SLAP'; payload: { playerId: number } }
  | { type: 'JOIN'; payload: { playerId: number; name: string } };