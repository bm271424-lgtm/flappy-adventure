import { GoogleGenAI } from "@google/genai";

const getAI = () => {
    if (!process.env.API_KEY) {
        console.warn("Gemini API Key missing");
        return null;
    }
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateTip = async (mapName: string, score: number): Promise<string> => {
    const ai = getAI();
    if (!ai) return "Practice makes perfect! (API Key missing)";

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `The player just died in a Flappy Bird style game. 
            Map: ${mapName}. 
            Score: ${score}. 
            Give a short, witty, 1-sentence tip or sarcastic comment. 
            If the score is low (<5), be encouraging but funny. 
            If high (>20), be impressed.
            Max 15 words.`,
        });
        return response.text || "Try jumping at the right time!";
    } catch (e) {
        console.error("Gemini Error", e);
        return "Don't give up!";
    }
};

export const generateLore = async (itemName: string, type: 'bird' | 'map'): Promise<string> => {
    const ai = getAI();
    if (!ai) return "A mysterious entity.";

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Write a 2-sentence mysterious or epic lore description for a game item.
            Item Name: ${itemName}.
            Type: ${type} (Skin or World).
            Style: Dark Souls mixed with Minecraft.
            Keep it short.`,
        });
        return response.text || "Legends say this item has great power.";
    } catch (e) {
        console.error("Gemini Error", e);
        return "Data corrupted. Lore unavailable.";
    }
};
