export interface Attack {
  name: string;
  description: string;
  damage?: string;
}

export interface PokemonCardData {
  name: string;
  type: string;
  superType: 'Pokémon' | 'Trainer';
  rarity: string;
  hp: number;
  attacks: Attack[];
  flavorText: string;
  visualDescription: string;
}
