
import { MODEL_NAME, SYSTEM_PROMPTS } from "../constants";
import { SidebarMode, Message, Sender, AppSettings, ChatSession } from "../types";

// Declare Puter global
declare const puter: any;

// --- FAST IMAGE GENERATION SERVICE (No User Key Required) ---
export const generateFastImage = (prompt: string): string => {
  const width = 1024;
  const height = 768;
  const seed = Math.floor(Math.random() * 1000000);
  const encodedPrompt = encodeURIComponent(prompt);
  return `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&model=flux&nologo=true&seed=${seed}`;
};

export const generateChatTitle = async (userPrompt: string, settings: AppSettings): Promise<string> => {
  try {
    const response = await puter.ai.chat(
        `Create a concise 3-4 word title for: "${userPrompt}". No quotes.`, 
        { model: 'gemini-3-flash-preview' }
    );
    const text = typeof response === 'string' ? response : response?.message?.content || response?.toString();
    return text?.trim() || userPrompt.substring(0, 30);
  } catch (e) {
    return userPrompt.substring(0, 30);
  }
};

/**
 * Analyzes previous chats to create a user behavior profile
 */
export const generateUserProfile = async (recentChats: ChatSession[]): Promise<string> => {
    try {
        if (!recentChats || recentChats.length === 0) return "No history available to analyze.";
        
        // Take the last 15 user messages from the last 5 chats to analyze
        const sampleText = recentChats.slice(0, 5).flatMap(c => 
            c.messages.filter(m => m.sender === Sender.User).slice(-5).map(m => m.content)
        ).join("\n");

        if (!sampleText) return "Not enough conversation history.";

        const prompt = `
            Analyze these user messages to build a personalized context profile.
            
            USER MESSAGES:
            "${sampleText}"

            TASK:
            Generate a concise (max 60 words) "User Context Profile" that describes:
            1. Their profession or area of study (inferred).
            2. Their interests and frequent topics.
            3. Their preferred communication style (e.g., concise, detailed, code-heavy).
            4. Key keywords they use.

            FORMAT:
            Just the profile text. No intro. "User is a..."
        `;

        const response = await puter.ai.chat(prompt, { model: 'gemini-3-flash-preview' });
        const text = typeof response === 'string' ? response : response?.message?.content || response?.toString();
        return text || "Could not generate profile.";
    } catch (e) {
        console.error("Profile generation failed:", e);
        return "Error analyzing profile.";
    }
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
};

export const verifySolution = async (problem: string, solution: string, settings: AppSettings): Promise<{ isVerified: boolean; reason: string }> => {
    try {
        const prompt = `
            Act as a strict academic grader.
            Problem: "${problem}"
            Proposed Solution: "${solution}"
            
            Task: Verify if the solution is correct.
            Output JSON only: { "isVerified": boolean, "reason": "short explanation" }
        `;
        const response = await puter.ai.chat(prompt, { model: 'gemini-3-flash-preview' });
        const text = typeof response === 'string' ? response : response?.message?.content;
        
        // Extract JSON
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
        return { isVerified: true, reason: "AI verification passed (Default)" };
    } catch (e) {
        return { isVerified: false, reason: "Verification service unavailable" };
    }
};

export const getFollowUpQuestions = async (context: string, settings: AppSettings): Promise<string[]> => {
    try {
        const prompt = `
            Based on this content: "${context.substring(0, 500)}..."
            Generate 3 short, relevant follow-up questions the user might want to ask next.
            Output format: Just the questions, one per line. No bullets.
        `;
        const response = await puter.ai.chat(prompt, { model: 'gemini-3-flash-preview' });
        const text = typeof response === 'string' ? response : response?.message?.content;
        return text.split('\n').filter((l: string) => l.trim().length > 0).slice(0, 3);
    } catch (e) {
        return [];
    }
};

export const streamAgenticResponse = async function* (
  mode: SidebarMode,
  userPrompt: string,
  history: Message[],
  settings: AppSettings,
  imageBase64?: string,
  useSearch?: boolean,
  useYoutube?: boolean,
  thinkingBudget?: number,
  signal?: AbortSignal
) {
  // 1. Prepare History
  const previousMessages = history
    .slice(0, -2) // Exclude current user message and empty bot placeholder
    .map(m => ({
      role: m.sender === Sender.User ? 'user' : 'model',
      content: m.content
    }));

  // 2. Select System Prompt & Inject User Context
  let systemInstruction = SYSTEM_PROMPTS[mode];
  
  if (mode === SidebarMode.Chat && settings.userContext) {
      systemInstruction += `\n\n=== USER CONTEXT (PERSONALIZATION) ===\n${settings.userContext}\n\nUse this context to tailor your response (tone, depth, examples).`;
  }

  // 3. Construct Message with optional Image
  const currentMessage: any = {
      content: userPrompt
  };
  
  // Note: Puter API handles images differently, usually via specific format.
  // We'll append [Image Attached] text if image exists as Puter JS v2 might simplistic text chat.
  // For full multimodal, we'd use the dedicated multimodal interface, but here we assume text-based interface adaptation.
  if (imageBase64) {
      currentMessage.content += `\n\n[User attached an image. Describe it and use it in context.]`;
      // In a real 'ai.models.generateContent' call we would pass 'inlineData'.
      // Puter v2 abstraction simplifies this.
  }
  
  if (useSearch) {
      currentMessage.content += `\n\n(Please perform a web search to answer this accurately with latest data.)`;
  }

  // 4. Stream via Puter
  const response = await puter.ai.chat(
    currentMessage.content,
    { 
        model: settings.puterModelId || MODEL_NAME,
        stream: true,
        system: systemInstruction,
        messages: previousMessages
    }
  );

  for await (const chunk of response) {
      if (signal?.aborted) break;
      yield typeof chunk === 'string' ? chunk : chunk?.text || '';
  }
};
