import React from 'react';
import { Card as CardType, Suit } from '../types';

interface CardProps {
  card: CardType;
  index?: number;
  isFaceUp?: boolean;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ card, index = 0, isFaceUp = true, className = "" }) => {
  const isRed = card.suit === Suit.Hearts || card.suit === Suit.Diamonds;
  
  // Random rotation for natural stack look if index > 0
  const rotation = index > 0 ? (index * 12345 % 10) - 5 : 0; 

  return (
    <div 
      className={`absolute w-24 h-36 sm:w-32 sm:h-48 rounded-xl shadow-lg border border-gray-300 transition-transform duration-300 ${className}`}
      style={{
        transform: `rotate(${rotation}deg)`,
        backgroundColor: isFaceUp ? 'white' : '#1e293b', // Slate-800 back
        backgroundImage: isFaceUp ? 'none' : 'repeating-linear-gradient(45deg, #1e293b 0, #1e293b 10px, #334155 10px, #334155 20px)'
      }}
    >
      {isFaceUp ? (
        <div className="flex flex-col h-full p-2 justify-between select-none">
          <div className={`text-left font-bold text-xl ${isRed ? 'text-red-600' : 'text-black'}`}>
            <div>{card.rank}</div>
            <div>{card.suit}</div>
          </div>
          
          <div className={`text-center text-4xl ${isRed ? 'text-red-600' : 'text-black'}`}>
            {card.suit}
          </div>

          <div className={`text-right font-bold text-xl ${isRed ? 'text-red-600' : 'text-black'} transform rotate-180`}>
            <div>{card.rank}</div>
            <div>{card.suit}</div>
          </div>
        </div>
      ) : (
        <div className="h-full w-full flex items-center justify-center">
           <div className="w-16 h-16 border-2 border-slate-600 rounded-full flex items-center justify-center">
             <span className="text-slate-600 font-bold">ERS</span>
           </div>
        </div>
      )}
    </div>
  );
};