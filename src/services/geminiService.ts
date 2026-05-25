import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface PokemonCardData {
  name: string;
  type: string;
  superType: 'Pokémon' | 'Trainer';
  rarity: string;
  hp: number;
  attacks: {
    name: string;
    description: string;
    damage?: string;
  }[];
  flavorText: string;
  visualDescription: string;
}

export interface AnalyzeOptions {
  customName?: string;
  customPrompt?: string;
  superType: 'Pokémon' | 'Trainer';
  rarity: string;
  attackMode: 'random' | 'custom';
  customAttacks?: { name: string; description: string }[];
  descriptionMode: 'random' | 'custom';
  customFlavorText?: string;
}

export async function analyzeImage(images: { base64: string; mimeType: string }[], options?: AnalyzeOptions): Promise<PokemonCardData> {
  const customContext = options ? `
  ${options.customName ? `Use o nome: "${options.customName}" para a carta.` : ''}
  ${options.customPrompt ? `Siga estas instruções de personalização para a cena e a carta: "${options.customPrompt}".` : ''}
  A carta é do tipo: ${options.superType}.
  A raridade da carta é: ${options.rarity}.
  ${options.attackMode === 'custom' && options.customAttacks ? `Use EXATAMENTE estes ataques: ${JSON.stringify(options.customAttacks)}.` : 'Crie um ataque criativo baseados na cena.'}
  ${options.descriptionMode === 'custom' && options.customFlavorText ? `Use EXATAMENTE este flavor text: "${options.customFlavorText}".` : 'Crie um flavor text poético baseado na cena.'}
  ` : '';

  const prompt = `Analise as imagens enviadas:
  - Imagem 1: Pessoa ou Pet principal.
  ${options?.customPrompt ? `- Instruções Adicionais do Usuário: ${options.customPrompt}` : ''}
  - Outras Imagens (Opcional): Inspirações adicionais.

  Sua tarefa é criar uma carta Pokémon baseada no sujeito da Imagem 1.
  ${options?.customPrompt ? `IMPORTANTE: Siga as preferências de personalização do usuário: ${options.customPrompt}` : 'Crie uma cena criativa onde o personagem aparece em um ambiente que combine com sua vibe.'}
  
  ESTILO DE ARTE: Transforme o sujeito no estilo clássico de ilustração Pokémon (traços nítidos, sombreamento em cel-shading, cores vibrantes, Ken Sugimori style).
  COMPOSIÇÃO FULL ART: A ilustração deve ocupar todo o card. O personagem deve estar interagindo com um cenário que combine com sua personalidade ou tipo (ex: fogo, água, grama).
  FIDELIDADE AO SUJEITO: Seja ABSOLUTAMENTE fiel às características físicas e marcantes do sujeito na Imagem 1. Sua prioridade máxima é manter a identidade visual do sujeito. Descreva com precisão cirúrgica no campo 'visualDescription': cor e estilo exato do cabelo, formato dos olhos, óculos, barba, sardas, roupas específicas e formato do rosto, garantindo que essas características sejam o ponto central da adaptação para o estilo Pokémon (Ken Sugimori). A pessoa deve ser perfeitamente reconhecível através da descrição visual gerada.
  FIDELIDADE AO POKÉMON: Se o usuário descreveu um Pokémon específico ou elementos do universo Pokémon nas instruções (${options?.customPrompt || 'Nenhum'}), eles devem ser retratados EXATAMENTE como em seus designs oficiais.
  
  Gere uma descrição visual EXTREMAMENTE detalhada em 'visualDescription' que PRIORIZE a manutenção da identidade visual da pessoa enquanto a coloca no mundo Pokémon.
  
  Importante: Gere EXATAMENTE UM ataque ou habilidade criativa para a carta que remeta aos hábitos do sujeito.
  ${customContext}
  Traduza tudo para Português (PT-BR), mas mantenha os nomes dos campos em Inglês conforme o schema.`;

  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: {
      parts: [
        ...images.map(img => ({ inlineData: { data: img.base64, mimeType: img.mimeType } })),
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          type: { type: Type.STRING },
          superType: { type: Type.STRING, enum: ['Pokémon', 'Trainer'] },
          rarity: { type: Type.STRING },
          hp: { type: Type.INTEGER },
          attacks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                damage: { type: Type.STRING }
              },
              required: ["name", "description"]
            },
            minItems: 1,
            maxItems: 1
          },
          flavorText: { type: Type.STRING },
          visualDescription: { 
            type: Type.STRING, 
            description: "A highly detailed visual prompt for image generation. MANDATORY: Prioritize maintaining the subject's visual identity. Describe the person's specific physical features (hair, eyes, accessories, facial structure) with extreme precision to ensure maximum fidelity, then translate them into the Pokémon art style (cel-shading, Ken Sugimori style) interacting with their environment. Full Art composition." 
          }
        },
        required: ["name", "type", "superType", "rarity", "hp", "attacks", "flavorText", "visualDescription"]
      }
    }
  });

  if (!response.text) {
    throw new Error("No response from Gemini");
  }

  return JSON.parse(response.text);
}

export async function refineCard(
  currentData: PokemonCardData, 
  userMessage: string, 
  images: { base64: string; mimeType: string }[]
): Promise<PokemonCardData> {
  const prompt = `Você é um editor de cartas Pokémon. O usuário quer fazer alterações em uma carta já existente.
  
  DADOS ATUAIS DA CARTA:
  ${JSON.stringify(currentData, null, 2)}
  
  MENSAGEM DO USUÁRIO:
  "${userMessage}"
  
  Sua tarefa:
  1. Analise o que o usuário quer mudar.
  2. Mantenha os elementos que o usuário NÃO mencionou.
  3. Se o usuário quiser mudar a imagem (descrição visual), atualize o campo 'visualDescription' com as novas instruções, mantendo PRIORIDADE TOTAL à fidelidade das características físicas do sujeito original e ao estilo Ken Sugimori. O sujeito deve permanecer idêntico ao original, mudando apenas o contexto ou pose conforme solicitado.
  4. Se o usuário quiser mudar textos ou tipos, atualize os respectivos campos.
  5. Retorne o objeto JSON completo e atualizado.
  
  ESTILO DE ARTE (para visualDescription): Ken Sugimori style, traços nítidos, cel-shading, cores vibrantes, full art. A descrição deve focar obsessivamente em detalhes físicos do sujeito para garantir que a identidade não se perca nas edições.`;

  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: {
      parts: [
        ...images.map(img => ({ inlineData: { data: img.base64, mimeType: img.mimeType } })),
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          type: { type: Type.STRING },
          superType: { type: Type.STRING, enum: ['Pokémon', 'Trainer'] },
          rarity: { type: Type.STRING },
          hp: { type: Type.INTEGER },
          attacks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                damage: { type: Type.STRING }
              },
              required: ["name", "description"]
            },
            minItems: 1,
            maxItems: 1
          },
          flavorText: { type: Type.STRING },
          visualDescription: { type: Type.STRING }
        },
        required: ["name", "type", "superType", "rarity", "hp", "attacks", "flavorText", "visualDescription"]
      }
    }
  });

  if (!response.text) {
    throw new Error("No response from Gemini");
  }

  return JSON.parse(response.text);
}
export async function generateCardArt(visualDescription: string, rarity?: string): Promise<string> {
  let specialStyle = "";
  
  if (rarity === "Rainbow Rare") {
    specialStyle = ", Pastel rainbow gradient overlay, pearlescent finish, iridescent shimmer, silver outlines, high-key lighting, holographic prism effect";
  } else if (rarity === "Gold Secret") {
    specialStyle = ", Monochromatic gold color palette, metallic gold texture, golden sparkles, high metallic luster, luxury finish, embossed gold details";
  } else if (rarity === "VMAX/Tera") {
    specialStyle = ", Crystalline texture, glowing energy aura, ethereal sparkles, fractal patterns, cosmic background, neon accents";
  }

  const fullPrompt = `CRITICAL PRIORITY: Maintain subject identity and preserve all identifying physical features exactly as described. ${visualDescription}${specialStyle}. The character must be 100% recognizable as the same person from the description. Style: Official Pokémon master character art, Ken Sugimori's signature thick clean tapered lines, professional cel-shading with clear highlights and shadows, vibrant saturated colors, no blurred gradients, official high-quality full-bleed card art layout. No text, no symbols, no UI elements.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [{ text: fullPrompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "3:4"
        }
      }
    });

    if (!response.candidates?.[0]?.content?.parts) {
      console.error("Gemini Image Gen: No parts in response", response);
      throw new Error("O modelo não retornou uma imagem.");
    }

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
      if (part.text) {
        console.log("Gemini Image Gen Text Part:", part.text);
      }
    }
  } catch (error: any) {
    console.error("Gemini Image Gen Error:", error);
    
    // Explicitly handle 429/Quota errors
    const isQuotaError = 
      error?.status === 429 || 
      error?.error?.code === 429 ||
      error?.message?.includes("429") || 
      error?.message?.includes("quota") ||
      error?.error?.status === "RESOURCE_EXHAUSTED";

    if (isQuotaError) {
      throw new Error("Limite de cota atingido para geração de imagens. O Gemini possui limites diários e por minuto. Por favor, aguarde um momento ou tente novamente mais tarde.");
    }

    if (error instanceof Error && error.message.includes("SAFETY")) {
      throw new Error("A imagem não pôde ser gerada por restrições de segurança. Tente mudar o prompt ou usar outra foto.");
    }
    throw new Error("Falha ao gerar a arte da carta. Tente novamente em alguns instantes.");
  }

  throw new Error("Falha ao gerar a arte da carta.");
}
