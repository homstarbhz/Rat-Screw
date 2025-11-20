import { Card, Rank, Suit, SlapType } from '../types';

export const createDeck = (): Card[] => {
  const suits = [Suit.Hearts, Suit.Diamonds, Suit.Clubs, Suit.Spades];
  const ranks = Object.values(Rank);
  const deck: Card[] = [];

  let idCounter = 0;

  for (const suit of suits) {
    for (const rank of ranks) {
      let value = 0;
      let isFace = false;
      switch (rank) {
        case Rank.Jack: value = 11; isFace = true; break;
        case Rank.Queen: value = 12; isFace = true; break;
        case Rank.King: value = 13; isFace = true; break;
        case Rank.Ace: value = 14; isFace = true; break;
        default: value = parseInt(rank); isFace = false; break;
      }
      
      deck.push({
        id: `card-${idCounter++}-${rank}-${suit}`,
        suit,
        rank,
        value,
        isFace
      });
    }
  }
  return shuffleDeck(deck);
};

export const shuffleDeck = (deck: Card[]): Card[] => {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
};

export const getSlapType = (stack: Card[]): SlapType => {
  if (stack.length < 2) return SlapType.None;

  const top = stack[stack.length - 1];
  const second = stack[stack.length - 2];
  
  // Double
  if (top.rank === second.rank) return SlapType.Double;

  if (stack.length >= 3) {
    const third = stack[stack.length - 3];
    // Sandwich
    if (top.rank === third.rank) return SlapType.Sandwich;
  }

  return SlapType.None;
};

export const getFaceCardChances = (rank: Rank): number => {
  switch (rank) {
    case Rank.Jack: return 1;
    case Rank.Queen: return 2;
    case Rank.King: return 3;
    case Rank.Ace: return 4;
    default: return 1;
  }
};