/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './components/ui/button';
import { Card, CardContent } from './components/ui/card';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Textarea } from './components/ui/textarea';
import { Separator } from './components/ui/separator';
import { PokemonCard } from './components/PokemonCard';
import { toPng } from 'html-to-image';
import { analyzeImage, generateCardArt, AnalyzeOptions, refineCard } from './services/geminiService';
import { PokemonCardData } from './types';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';
import { Plus, Trash2, Camera, RefreshCw, Download, Share2, Sparkles, Upload } from 'lucide-react';

export default function App() {
  const [subjectImage, setSubjectImage] = useState<string | null>(null);
  const [customDescription, setCustomDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'generating' | 'ready'>('idle');
  const [cardData, setCardData] = useState<PokemonCardData | null>(null);
  const [cardImageUrl, setCardImageUrl] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  
  // Customization State
  const [customName, setCustomName] = useState('');
  const [superType, setSuperType] = useState<'Pokémon' | 'Trainer'>('Pokémon');
  const [rarity, setRarity] = useState('Rara');
  const [attackMode, setAttackMode] = useState<'random' | 'custom'>('random');
  const [customAttack, setCustomAttack] = useState({ name: '', description: '' });
  const [descriptionMode, setDescriptionMode] = useState<'random' | 'custom'>('random');
  const [customFlavorText, setCustomFlavorText] = useState('');

  const fileInputSubjectRef = useRef<HTMLInputElement>(null);

  const downloadCard = async () => {
    const element = document.getElementById('pokemon-card-canvas');
    if (!element) {
      toast.error("Erro: Carta não encontrada.");
      return;
    }

    setLoading(true);
    try {
      toast.info("Processando imagem de alta resolução...");
      
      const dataUrl = await toPng(element, {
        pixelRatio: 4,
        cacheBust: true,
        style: {
          transform: 'none',
          borderRadius: '18px',
        }
      });
      
      const link = document.createElement('a');
      link.download = `pokeself-${cardData?.name?.toLowerCase().replace(/\s+/g, '-') || 'card'}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Carta pronta para imprimir!");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao gerar arquivo de imagem.");
    } finally {
      setLoading(false);
    }
  };

  const updateAttack = (field: 'name' | 'description', value: string) => {
    setCustomAttack({ ...customAttack, [field]: value });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Imagem muito grande. Limite de 5MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setSubjectImage(reader.result as string);
        setCardData(null);
        setCardImageUrl(null);
        setStatus('idle');
      };
      reader.readAsDataURL(file);
    }
  };

  const generatePokemon = async () => {
    if (!subjectImage) {
      toast.error("Por favor, envie pelo menos a foto principal.");
      return;
    }

    setLoading(true);
    setStatus('analyzing');
    
    try {
      const imagesToAnalyze = [
        { 
          base64: subjectImage.split(',')[1], 
          mimeType: subjectImage.split(';')[0].split(':')[1] 
        }
      ];
      
      const options: AnalyzeOptions = {
        customName: customName.trim() || undefined,
        customPrompt: customDescription.trim() || undefined,
        superType,
        rarity,
        attackMode,
        customAttacks: attackMode === 'custom' && customAttack.name.trim() ? [customAttack] : undefined,
        descriptionMode,
        customFlavorText: descriptionMode === 'custom' ? customFlavorText.trim() : undefined
      };

      const analysis = await analyzeImage(imagesToAnalyze, options);
      setCardData(analysis);
      
      setStatus('generating');
      const artUrl = await generateCardArt(analysis.visualDescription, options.rarity);
      setCardImageUrl(artUrl);
      
      setStatus('ready');
      toast.success("Carta Lendária gerada com sucesso!");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : "Ocorreu um erro ao gerar sua carta. Tente novamente.";
      toast.error(errorMessage);
      setStatus('idle');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSubjectImage(null);
    setCustomDescription('');
    setCardData(null);
    setCardImageUrl(null);
    setStatus('idle');
    setChatInput('');
    if (fileInputSubjectRef.current) fileInputSubjectRef.current.value = '';
  };

  const handleRefine = async () => {
    if (!chatInput.trim() || !cardData || !subjectImage) return;

    setChatLoading(true);
    toast.info("Refinando sua carta...");
    
    try {
      const images = [
        { 
          base64: subjectImage.split(',')[1], 
          mimeType: subjectImage.split(';')[0].split(':')[1] 
        }
      ];

      const refinedData = await refineCard(cardData, chatInput, images);
      setCardData(refinedData);
      
      // If visual description changed, we should probably regenerate the art too
      // For now, let's always regenerate if refining via chat because it's usually about the image
      setStatus('generating');
      const artUrl = await generateCardArt(refinedData.visualDescription, rarity);
      setCardImageUrl(artUrl);
      
      setStatus('ready');
      setChatInput('');
      toast.success("Carta atualizada!");
    } catch (error) {
      console.error(error);
      toast.error("Erro ao refinar carta.");
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white font-sans selection:bg-yellow-400 selection:text-black">
      <Toaster position="top-center" />
      
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 blur-[120px] rounded-full" />
      </div>

      <header className="relative z-10 pt-12 pb-8 px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md"
        >
          <Sparkles className="w-4 h-4 text-yellow-400" />
          <span className="text-xs font-bold tracking-widest uppercase">PokéSelf AI Creator</span>
        </motion.div>
        
        <motion.h1
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="text-5xl md:text-7xl font-black mb-6 bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent tracking-tighter"
        >
          SEJA UM <span className="text-yellow-400">POKÉMON</span>
        </motion.h1>
        
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-gray-400 max-w-xl mx-auto text-lg leading-relaxed"
        >
          Transforme sua foto em uma carta Pokémon Full Art exclusiva. Descreva como você quer a cena e deixe a IA criar sua versão lendária.
        </motion.p>
      </header>

      <main className="relative z-10 container mx-auto px-6 pb-24 max-w-6xl">
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          
          {/* Left Column: Upload & Controls */}
          <section className="space-y-8">
            <Card className="bg-white/5 border-white/10 backdrop-blur-xl overflow-hidden shadow-2xl">
              <CardContent className="p-8">
                <div className="space-y-6">
                  {/* Image Upload Area */}
                  <div className="grid grid-cols-2 gap-4">
                    {/* Subject Image (Person/Pet) */}
                    <div 
                      onClick={() => !subjectImage && fileInputSubjectRef.current?.click()}
                      className={`relative group border-2 border-dashed ${subjectImage ? 'border-transparent' : 'border-white/20'} rounded-2xl aspect-square flex flex-col items-center justify-center cursor-pointer hover:border-yellow-400/50 hover:bg-white/5 transition-all duration-300 overflow-hidden`}
                    >
                      {subjectImage ? (
                        <>
                          <img src={subjectImage} alt="Subject" className="w-full h-full object-cover" />
                          <button 
                            onClick={(e) => { e.stopPropagation(); setSubjectImage(null); }}
                            className="absolute top-2 right-2 bg-black/60 p-1.5 rounded-full hover:bg-red-500 transition-colors z-10"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </button>
                        </>
                      ) : (
                        <div className="text-center p-4">
                          <Camera className="w-8 h-8 text-gray-500 mb-2 mx-auto group-hover:text-yellow-400 transition-colors" />
                          <span className="text-[10px] font-bold text-gray-400 uppercase">SUA FOTO</span>
                        </div>
                      )}
                      <input ref={fileInputSubjectRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e)} />
                    </div>

                    {/* Custom Description Input */}
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col items-center justify-center border-2 border-dashed border-white/20 rounded-2xl aspect-square bg-white/[0.02] p-4 text-center group hover:border-blue-400/50 transition-colors">
                        <Sparkles className="w-8 h-8 text-blue-400 mb-2 opacity-50 group-hover:opacity-100 transition-opacity" />
                        <span className="text-[10px] font-bold text-gray-400 uppercase mb-2">COMO VOCÊ QUER A CARTA?</span>
                        <Textarea 
                          placeholder="Ex: Eu com um Pikachu no ombro em uma floresta, ou estilo fogo intenso..."
                          value={customDescription}
                          onChange={(e) => setCustomDescription(e.target.value)}
                          className="bg-white/5 border-white/10 text-center text-xs h-full resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  <Separator className="bg-white/10" />

                  {/* Customization Inputs */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="pokemonName" className="text-gray-400">Nome da Carta (Opcional)</Label>
                      <Input 
                        id="pokemonName"
                        placeholder="Ex: Alvinhusauro"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="bg-white/5 border-white/10 focus:border-yellow-400"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-gray-400">Tipo de Carta</Label>
                        <div className="flex p-1 bg-white/5 rounded-lg border border-white/10">
                          <button 
                            onClick={() => setSuperType('Pokémon')}
                            className={`flex-1 py-1.5 text-xs rounded-md transition-all ${superType === 'Pokémon' ? 'bg-yellow-400 text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                          >
                            PKMN
                          </button>
                          <button 
                            onClick={() => setSuperType('Trainer')}
                            className={`flex-1 py-1.5 text-xs rounded-md transition-all ${superType === 'Trainer' ? 'bg-blue-400 text-white font-bold' : 'text-gray-400 hover:text-white'}`}
                          >
                            TRAINER
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-gray-400">Raridade</Label>
                        <select 
                          value={rarity}
                          onChange={(e) => setRarity(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-lg p-1.5 text-xs focus:border-yellow-400 outline-none hover:bg-white/10 transition-colors"
                        >
                          <option value="Comum" className="bg-[#0f172a]">Comum</option>
                          <option value="Incomum" className="bg-[#0f172a]">Incomum</option>
                          <option value="Rara" className="bg-[#0f172a]">Rara</option>
                          <option value="Rainbow Rare" className="bg-[#0f172a]">Rainbow Rare (Hiper Raro)</option>
                          <option value="Gold Secret" className="bg-[#0f172a]">Gold Secret Rare (Dourada)</option>
                          <option value="VMAX/Tera" className="bg-[#0f172a]">VMAX / Tera (Energia/Cristal)</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <Label className="text-gray-400 text-xs font-bold uppercase tracking-wider">Ataques</Label>
                        <div className="flex p-1 bg-white/5 rounded-lg border border-white/10">
                          <button 
                            onClick={() => setAttackMode('random')}
                            className={`px-3 py-1 text-[10px] rounded-md transition-all ${attackMode === 'random' ? 'bg-yellow-400 text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                          >
                            ALEATÓRIO
                          </button>
                          <button 
                            onClick={() => setAttackMode('custom')}
                            className={`px-3 py-1 text-[10px] rounded-md transition-all ${attackMode === 'custom' ? 'bg-yellow-400 text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                          >
                            MANUAL
                          </button>
                        </div>
                      </div>

                      {attackMode === 'custom' && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-4 overflow-hidden">
                          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3 relative group">
                            <div className="space-y-1">
                              <Label className="text-[10px] text-gray-500 italic">Nome do Ataque</Label>
                              <Input 
                                placeholder="Ex: Mordida de Pet"
                                value={customAttack.name}
                                onChange={(e) => updateAttack('name', e.target.value)}
                                className="bg-white/5 border-white/10 h-8 text-sm"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[10px] text-gray-500 italic">Descrição</Label>
                              <Textarea 
                                placeholder="O Pokémon morde o oponente com carinho..."
                                value={customAttack.description}
                                onChange={(e) => updateAttack('description', e.target.value)}
                                className="bg-white/5 border-white/10 text-xs min-h-[60px]"
                              />
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <Label className="text-gray-400 text-xs font-bold uppercase tracking-wider">Descrição (Flavor Text)</Label>
                        <div className="flex p-1 bg-white/5 rounded-lg border border-white/10">
                          <button 
                            onClick={() => setDescriptionMode('random')}
                            className={`px-3 py-1 text-[10px] rounded-md transition-all ${descriptionMode === 'random' ? 'bg-yellow-400 text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                          >
                            ALEATÓRIO
                          </button>
                          <button 
                            onClick={() => setDescriptionMode('custom')}
                            className={`px-3 py-1 text-[10px] rounded-md transition-all ${descriptionMode === 'custom' ? 'bg-yellow-400 text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                          >
                            MANUAL
                          </button>
                        </div>
                      </div>

                      {descriptionMode === 'custom' && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden">
                          <Textarea 
                            placeholder="Uma frase poética sobre este ser magnífico..."
                            value={customFlavorText}
                            onChange={(e) => setCustomFlavorText(e.target.value)}
                            className="bg-white/5 border-white/10 text-xs min-h-[80px]"
                          />
                        </motion.div>
                      )}
                    </div>
                  </div>

                  <Separator className="bg-white/10" />

                  <div className="space-y-4">
                    {status === 'idle' && (
                      <Button 
                        onClick={generatePokemon}
                        className="w-full h-16 rounded-2xl bg-yellow-400 hover:bg-yellow-500 text-black font-black text-lg transition-transform active:scale-[0.98]"
                      >
                        GERAR CARTA AGORA
                      </Button>
                    )}

                    {loading && (
                      <div className="space-y-3 p-6 rounded-2xl bg-white/5 border border-white/10">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-bold text-yellow-400 uppercase tracking-widest">
                            {status === 'analyzing' ? 'Analisando você...' : 'Ilustrando Pokémon...'}
                          </span>
                          <span className="text-xs text-gray-500">Aguarde alguns segundos</span>
                        </div>
                        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: status === 'analyzing' ? '40%' : '85%' }}
                            className="h-full bg-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.5)]"
                          />
                        </div>
                        <p className="text-xs text-center text-gray-500 italic">
                          {status === 'analyzing' 
                            ? "Nossos treinadores IA estão estudando suas habilidades únicas..." 
                            : "Um artista Lendário está desenhando sua versão Full Art..."}
                        </p>
                      </div>
                    )}

                    {status === 'ready' && (
                      <div className="grid grid-cols-2 gap-4">
                        <Button 
                          variant="outline"
                          onClick={handleReset}
                          className="bg-white/5 border-white/10 hover:bg-white/10"
                        >
                          Criar Outro
                        </Button>
                        <Button 
                          className="bg-yellow-400 text-black hover:bg-yellow-500 font-bold"
                          onClick={downloadCard}
                          disabled={loading}
                        >
                          <Download className="w-4 h-4 mr-2" /> {loading ? 'Carregando...' : 'Baixar Imagem'}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Features/Tips */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { title: "Full Art", desc: "Estilo artístico premium que ocupa todo o card." },
                { title: "Personalizado", desc: "Baseado fielmente em suas características reais." }
              ].map((feature, i) => (
                <div key={i} className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <h4 className="font-bold text-yellow-400 mb-1">{feature.title}</h4>
                  <p className="text-xs text-gray-400">{feature.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Right Column: Preview & Chat */}
          <section className="flex flex-col items-center space-y-8">
            <AnimatePresence mode="wait">
              {cardData && cardImageUrl ? (
                <div className="w-full flex flex-col items-center space-y-8">
                  <PokemonCard data={cardData} imageUrl={cardImageUrl} key="ready" />
                  
                  {/* Refinement Chat */}
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-[400px] space-y-4"
                  >
                    <div className="relative">
                      <Textarea 
                        placeholder="O que você quer mudar na carta? (Ex: Me coloque em um vulcão, troque o ataque...)"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        className="bg-white/5 border-white/10 pr-12 min-h-[80px] focus:border-yellow-400 transition-colors resize-none"
                        disabled={chatLoading}
                      />
                      <Button 
                        onClick={handleRefine}
                        disabled={chatLoading || !chatInput.trim()}
                        className="absolute bottom-2 right-2 h-8 w-8 rounded-full bg-yellow-400 text-black p-0 hover:bg-yellow-500 disabled:opacity-50"
                      >
                        {chatLoading ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-[10px] text-gray-500 text-center italic">
                      Dica: Você pode pedir para mudar o cenário, o Pokémon que te acompanha ou detalhes do seu personagem.
                    </p>
                  </motion.div>
                </div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full max-w-[400px] aspect-[3/4] rounded-[24px] border-4 border-dashed border-white/10 flex flex-col items-center justify-center p-8 text-center bg-white/[0.02]"
                >
                  <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6 animate-pulse">
                    <Sparkles className="w-10 h-10 text-white/20" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-500 mb-2">Prévia da Carta</h3>
                  <p className="text-sm text-gray-600">
                    A sua carta lendária aparecerá aqui depois que você enviar sua foto e clicar em gerar.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

        </div>
      </main>

      <footer className="border-t border-white/5 py-12 px-6">
        <div className="container mx-auto max-w-6xl flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-yellow-400 flex items-center justify-center">
              <span className="text-black font-black text-xs">PS</span>
            </div>
            <span className="font-bold tracking-tight">PokéSelf AI</span>
          </div>
          <p className="text-xs text-gray-500">
            Este é um experimento feito com Google AI Studio. Não afiliado à Nintendo ou The Pokémon Company.
          </p>
          <div className="flex gap-4">
            <Share2 className="w-5 h-5 text-gray-500 cursor-pointer hover:text-white transition-colors" />
          </div>
        </div>
      </footer>
    </div>
  );
}

