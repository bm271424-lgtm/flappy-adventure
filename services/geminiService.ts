import { GoogleGenAI } from "@google/genai";

const getAI = () => {
    try {
        if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
            return new GoogleGenAI({ apiKey: process.env.API_KEY });
        }
    } catch (e) {
        // Ignore error if process is not defined
    }
    return null;
};

// Simple in-memory cache to prevent hitting API for same item twice in session
const loreCache: Record<string, string> = {};

const FALLBACK_TIPS = [
    "Don't give up!",
    "Practice makes perfect!",
    "Watch out for those pipes!",
    "Try to find a rhythm.",
    "Stay calm and flap on!",
    "Gravity is not your friend.",
    "Almost had it!",
    "Next time for sure!",
    "Timing is everything.",
    "Keep your eyes on the prize."
];

const FALLBACK_LORE = [
    "Legends say this item has great power.",
    "A relic from a forgotten age.",
    "Forged in the fires of creation.",
    "Its origins are lost to time.",
    "Wielded by ancient heroes.",
    "It hums with mysterious energy.",
    "Crafted by the finest artisans.",
    "A symbol of hope in dark times."
];

const MODEL_NAME = 'gemini-3-flash-preview';

export const generateTip = async (mapName: string, score: number): Promise<string> => {
    const ai = getAI();
    if (!ai) return getRandom(FALLBACK_TIPS);

    try {
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: `The player just died in a Flappy Bird style game. 
            Map: ${mapName}. 
            Score: ${score}. 
            Give a short, witty, 1-sentence tip or sarcastic comment. 
            If the score is low (<5), be encouraging but funny. 
            If high (>20), be impressed.
            Max 15 words.`,
        });
        return response.text || getRandom(FALLBACK_TIPS);
    } catch (e: any) {
        handleGeminiError(e);
        return getRandom(FALLBACK_TIPS);
    }
};

export const generateLore = async (itemName: string, type: 'bird' | 'map'): Promise<string> => {
    const cacheKey = `${type}:${itemName}`;
    if (loreCache[cacheKey]) return loreCache[cacheKey];

    const ai = getAI();
    if (!ai) return getRandom(FALLBACK_LORE);

    try {
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: `Write a 2-sentence mysterious or epic lore description for a game item.
            Item Name: ${itemName}.
            Type: ${type} (Skin or World).
            Style: Dark Souls mixed with Minecraft.
            Keep it short.`,
        });
        const text = response.text || getRandom(FALLBACK_LORE);
        loreCache[cacheKey] = text;
        return text;
    } catch (e: any) {
        handleGeminiError(e);
        return getRandom(FALLBACK_LORE);
    }
};

const handleGeminiError = (e: any) => {
    if (e.status === 429 || e.code === 429 || (e.message && e.message.includes('429'))) {
        console.warn("Gemini API Quota Exceeded. Using fallback content.");
    } else {
        console.error("Gemini Error", e);
    }
};

const getRandom = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];