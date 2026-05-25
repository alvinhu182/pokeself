import React from 'react';
import { motion } from 'motion/react';
import { PokemonCardData } from '../types';
import { Badge } from './ui/badge';
import { Sword, Shield, Zap, Droplets, Flame, Leaf, Moon, Star, Ghost, Sparkles } from 'lucide-react';

interface PokemonCardProps {
  data: PokemonCardData;
  imageUrl: string;
}

const typeIcons: Record<string, React.ReactNode> = {
  'Fogo': <Flame className="w-4 h-4 text-orange-500" />,
  'Água': <Droplets className="w-4 h-4 text-blue-500" />,
  'Grama': <Leaf className="w-4 h-4 text-green-500" />,
  'Elétrico': <Zap className="w-4 h-4 text-yellow-500" />,
  'Psíquico': <Sparkles className="w-4 h-4 text-purple-500" />,
  'Escuridão': <Moon className="w-4 h-4 text-slate-900" />,
  'Fada': <Star className="w-4 h-4 text-pink-400" />,
  'Fantasma': <Ghost className="w-4 h-4 text-indigo-700" />,
  'Lutador': <Sword className="w-4 h-4 text-red-800" />,
  'Dragão': <Shield className="w-4 h-4 text-blue-900" />,
};

const typeColors: Record<string, string> = {
  'Fogo': 'bg-orange-500',
  'Água': 'bg-blue-500',
  'Grama': 'bg-green-500',
  'Elétrico': 'bg-yellow-400',
  'Psíquico': 'bg-purple-500',
  'Escuridão': 'bg-slate-900',
  'Fada': 'bg-pink-400',
  'Fantasma': 'bg-indigo-700',
  'Lutador': 'bg-red-800',
  'Dragão': 'bg-blue-900',
};

export const PokemonCard: React.FC<PokemonCardProps> = ({ data, imageUrl }) => {
  const typeColor = data.superType === 'Trainer' ? 'bg-blue-600' : (typeColors[data.type] || 'bg-gray-500');

  const getRarityStyles = () => {
    switch(data.rarity) {
      case 'Rainbow Rare':
        return 'border-white !shadow-[0_0_40px_rgba(255,255,255,0.4)] before:absolute before:inset-0 before:bg-gradient-to-br before:from-red-300/20 before:via-blue-300/20 before:to-green-300/20 before:animate-pulse before:pointer-events-none';
      case 'Gold Secret':
        return 'border-[#d4af37] !shadow-[0_0_50px_rgba(234,179,8,0.4)] before:absolute before:inset-0 before:bg-gradient-to-br before:from-[#d4af37]/20 before:via-transparent before:to-[#d4af37]/20 before:pointer-events-none';
      case 'VMAX/Tera':
        return 'border-cyan-400 !shadow-[0_0_40px_rgba(34,211,238,0.5)] before:absolute before:inset-0 before:bg-gradient-to-br before:from-purple-500/10 before:via-transparent before:to-cyan-400/10 before:pointer-events-none';
      default:
        return data.superType === 'Trainer' ? 'border-blue-400' : 'border-yellow-400';
    }
  };

  return (
    <motion.div
      id="pokemon-card-canvas"
      initial={{ opacity: 0, scale: 0.9, rotateY: 20 }}
      animate={{ opacity: 1, scale: 1, rotateY: 0 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className={`relative w-full max-w-[400px] aspect-[63/88] rounded-[18px] overflow-hidden shadow-2xl border-[6px] ${getRarityStyles()} group bg-black`}
      style={{
        boxShadow: data.rarity === 'Gold Secret' 
          ? '0 25px 50px -12px rgba(133, 77, 14, 0.8), 0 0 30px rgba(234, 179, 8, 0.4)' 
          : '0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 30px rgba(0, 0, 0, 0.3)'
      }}
    >
      {/* Card Image */}
      <img
        src={imageUrl}
        alt={data.name}
        className={`absolute inset-0 w-full h-full object-cover transition-transform duration-[2s] group-hover:scale-110 ${data.rarity === 'Rainbow Rare' ? 'brightness-110 saturate-125' : ''}`}
        referrerPolicy="no-referrer"
      />

      {/* Holographic Overlays */}
      {data.rarity === 'Rainbow Rare' && (
        <div className="absolute inset-x-0 inset-y-0 bg-gradient-to-tr from-pink-500/10 via-blue-400/10 to-green-400/10 mix-blend-overlay animate-pulse pointer-events-none" />
      )}
      {data.rarity === 'Gold Secret' && (
        <div className="absolute inset-x-0 inset-y-0 bg-gradient-to-tr from-yellow-400/20 via-transparent to-yellow-600/20 mix-blend-color-dodge pointer-events-none" />
      )}
      {data.rarity === 'VMAX/Tera' && (
        <>
          <div className="absolute inset-0 opacity-20 pointer-events-none mix-blend-overlay" 
               style={{ backgroundImage: 'radial-gradient(circle at center, white 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
          <div className="absolute inset-x-0 inset-y-0 bg-gradient-to-br from-cyan-400/10 via-transparent to-purple-500/10 pointer-events-none mix-blend-screen" />
        </>
      )}

      {/* Subtle Holographic Overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-white/10 via-transparent to-white/10 pointer-events-none mix-blend-overlay opacity-30" />
      
      {/* Enhanced gradient at bottom for text readability - more contrast at the very bottom, softer falloff */}
      <div className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-black/95 via-black/60 to-transparent pointer-events-none z-[5]" />

      {/* Header - More compact */}
      <div className="absolute top-0 inset-x-0 p-4 flex justify-between items-start z-10">
        <div className="flex flex-col gap-0.5">
          <Badge className={`${data.rarity === 'Gold Secret' ? 'bg-yellow-700' : typeColor} text-[8px] h-4 py-0 px-2 text-white border-none shadow-md uppercase font-bold`}>
            {data.rarity === 'VMAX/Tera' ? 'VMAX/TERA' : (data.superType === 'Trainer' ? 'TREINADOR' : 'ESTÁGIO 1')}
          </Badge>
          <h2 className={`text-2xl font-black ${data.rarity === 'Gold Secret' ? 'text-[#d4af37]' : 'text-white'} drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-tight italic`}>
            {data.name}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {data.superType === 'Pokémon' && (
            <div className="flex items-center gap-1">
              <span className={`text-red-500 font-black text-sm italic drop-shadow-md`}>HP</span>
              <span className={`text-white text-2xl font-bold drop-shadow-md`}>{data.hp}</span>
            </div>
          )}
          <div className={`${data.rarity === 'Gold Secret' ? 'bg-[#d4af37]' : 'bg-white/90'} p-1 rounded-full shadow-lg`}>
            {data.superType === 'Trainer' ? <Shield className={`w-3 h-3 ${data.rarity === 'Gold Secret' ? 'text-[#3e2b00]' : 'text-blue-600'}`} /> : (React.cloneElement(typeIcons[data.type] as React.ReactElement, { className: 'w-3 h-3 ' + (data.rarity === 'Gold Secret' ? 'text-[#3e2b00]' : (typeIcons[data.type] as any).props.className) }))}
          </div>
        </div>
      </div>

      {/* Body Content - Minimalist for Full Art */}
      <div className="absolute bottom-0 inset-x-0 p-4 flex flex-col gap-2 z-10">
        {/* Attacks / Actions */}
        <div className="flex flex-col gap-2">
          {data.attacks.map((attack, index) => (
            <motion.div 
              key={index} 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 * index + 0.5 }}
              className={`${data.rarity === 'Gold Secret' ? 'bg-yellow-950/60 border-[#d4af37]/30' : 'bg-black/40 border-white/10'} backdrop-blur-md p-2 rounded-lg border shadow-sm`}
            >
              <div className="flex justify-between items-center mb-0.5">
                <div className={`flex items-center gap-1.5 ${data.rarity === 'Gold Secret' ? 'text-yellow-100' : 'text-yellow-300'}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${data.rarity === 'Gold Secret' ? 'bg-[#d4af37]' : typeColor} shadow-[0_0_5px_currentColor]`} />
                  <h3 className="text-xs font-black uppercase tracking-wider drop-shadow-md">
                    {attack.name}
                  </h3>
                </div>
                {attack.damage && data.superType === 'Pokémon' && (
                  <span className={`text-sm font-bold ${data.rarity === 'Gold Secret' ? 'text-yellow-100' : 'text-white'} drop-shadow-md`}>{attack.damage}</span>
                )}
              </div>
              <p className={`text-[10px] ${data.rarity === 'Gold Secret' ? 'text-yellow-100/80' : 'text-gray-200'} leading-tight font-medium line-clamp-2 drop-shadow-sm`}>
                {attack.description}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Flavor Text - Very small at the bottom */}
        <p className={`text-[8px] italic ${data.rarity === 'Gold Secret' ? 'text-yellow-200/80' : 'text-white/70'} text-center font-mono leading-tight px-4 drop-shadow-md`}>
          "{data.flavorText}"
        </p>
      </div>

      {/* Card Info/Footer */}
      <div className={`absolute bottom-1 inset-x-2 flex justify-between items-end text-[7px] ${data.rarity === 'Gold Secret' ? 'text-[#d4af37]/50' : 'text-white/40'} font-mono`}>
        <div className="flex items-center gap-1">
          <span className={`px-1 border ${data.rarity === 'Gold Secret' ? 'border-[#d4af37]/20' : 'border-white/10'} rounded uppercase text-[6px]`}>{data.rarity}</span>
        </div>
      </div>
    </motion.div>
  );
};
