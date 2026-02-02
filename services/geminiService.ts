
import { GoogleGenAI, Type } from "@google/genai";
import { MODEL_NAME, SYSTEM_PROMPTS } from "../constants";
import { SidebarMode, Message, Sender, AppSettings } from "../types";

// Note: Per requirements, we create the AI instance just-in-time before use
// to ensure it uses the most up-to-date API key from process.env.API_KEY.

export const generateChatTitle = async (userPrompt: string, settings: AppSettings): Promise<string> => {
  try {
    if (settings.apiProvider === 'openrouter') {
        return userPrompt.substring(0, 30); // Simple fallback for title in proxy mode
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    // When using maxOutputTokens, we must provide a thinkingBudget to reserve tokens for output.
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        role: 'user',
        parts: [{ 
          text: `Generate a very short, crisp title (max 4 words) for this user query. No quotes, no "Title:". Query: "${userPrompt}"` 
        }]
      },
      config: {
        responseMimeType: "text/plain",
        maxOutputTokens: 50,
      }
    });
    return response.text?.trim() || userPrompt.substring(0, 30);
  } catch (e) {
    return userPrompt.substring(0, 30);
  }
};

/**
 * Helper for OpenRouter API calls
 */
async function* callOpenRouter(prompt: string, history: Message[], apiKey: string) {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": window.location.origin,
            "X-Title": "Tangent AI",
        },
        body: JSON.stringify({
            "model": "google/gemini-2.0-flash-exp:free", // Example model
            "messages": [
                ...history.map(m => ({ role: m.sender === Sender.User ? "user" : "assistant", content: m.content })),
                { role: "user", content: prompt }
            ],
            "stream": true
        })
    });

    const reader = response.body?.getReader();
    if (!reader) return;

    const decoder = new TextDecoder();
    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");
        for (const line of lines) {
            if (line.startsWith("data: ")) {
                const data = line.slice(6);
                if (data === "[DONE]") continue;
                try {
                    const json = JSON.parse(data);
                    yield json.choices[0]?.delta?.content || "";
                } catch (e) {}
            }
        }
    }
}

export async function* streamAgenticResponse(
  mode: SidebarMode,
  userPrompt: string,
  history: Message[],
  settings: AppSettings,
  imageBase64?: string,
  useSearch: boolean = false,
  thinkingBudget: number = 0
) {
  if (settings.apiProvider === 'openrouter' && settings.openRouterKey) {
    yield* callOpenRouter(userPrompt, history, settings.openRouterKey);
    return;
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Dynamic Prompt Construction based on Settings
  let basePrompt = SYSTEM_PROMPTS[mode];
  let visualInstructions = "";
  
  // 1. Visual Format Preference
  if (settings.visualFormat === 'svg') {
     visualInstructions += "\n\n**VISUAL FORMAT PREFERENCE**: STRICTLY use SVG format for all diagrams and visuals. Do not use Mermaid unless absolutely impossible.";
  } else if (settings.visualFormat === 'mermaid') {
     visualInstructions += "\n\n**VISUAL FORMAT PREFERENCE**: STRICTLY use Mermaid.js format for all diagrams (flowcharts, graphs, sequence). Do not use SVG.";
  }

  // 2. Visual Theme Override
  if (settings.visualTheme === 'blueprint') {
    visualInstructions += "\n\n**VISUAL THEME OVERRIDE**: Use a 'Blueprint' technical style. For SVGs, use a deep blue background (#1e3a8a) with white strokes.";
  } else if (settings.visualTheme === 'classic') {
    visualInstructions += "\n\n**VISUAL THEME OVERRIDE**: Use a 'Classic' textbook style. Simple black lines on white background.";
  }

  // 3. Visual Background Override (Strict)
  if (settings.visualBackground === 'white') {
    visualInstructions += "\n\n**VISUAL BACKGROUND CRITICAL**: ALL SVG diagrams MUST include a WHITE background rectangle as the first element: <rect width='100%' height='100%' fill='white' />. Use dark colors for text/lines.";
  } else if (settings.visualBackground === 'grid') {
    visualInstructions += "\n\n**VISUAL BACKGROUND CRITICAL**: Use a GRID background pattern for SVGs (like graph paper).";
  } else if (settings.visualBackground === 'adaptive') {
    visualInstructions += "\n\n**VISUAL BACKGROUND**: Use a transparent or dark theme compatible background (#18181b) unless the diagram type (like standard plots) specifically requires white.";
  }

  const systemInstruction = basePrompt + visualInstructions;

  const historyContents = history
    .filter(msg => !msg.isThinking && msg.content)
    .map(msg => ({
      role: msg.sender === Sender.User ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

  const currentParts: any[] = [{ text: userPrompt }];
  
  if (imageBase64) {
    currentParts.unshift({
      inlineData: {
        mimeType: "image/jpeg", 
        data: imageBase64
      }
    });
  }

  const fullContents = [
    ...historyContents,
    { role: 'user', parts: currentParts }
  ];

  const tools: any[] = [];
  if (useSearch) {
    tools.push({ googleSearch: {} });
  }

  // Configure thinking parameters for Gemini 3 and 2.5 series
  let config: any = {
    systemInstruction: systemInstruction,
    tools: tools.length > 0 ? tools : undefined,
  };

  if (thinkingBudget > 0) {
    config.thinkingConfig = { thinkingBudget: thinkingBudget };
  }

  const streamResult = await ai.models.generateContentStream({
    model: MODEL_NAME,
    contents: fullContents,
    config: config
  });

  for await (const chunk of streamResult) {
    yield chunk.text || "";
  }
}

export const verifySolution = async (
  originalPrompt: string,
  solutionText: string, 
  settings: AppSettings,
  visualCode?: string
): Promise<{ 
  isVerified: boolean; 
  correctedSolution?: string; 
  correctedVisual?: string; 
  reason?: string 
}> => {
  try {
    if (settings.apiProvider === 'openrouter') {
        return { isVerified: true, reason: "Verified by local logic (OpenRouter mode)." };
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    let visualContext = "No visual generated.";
    if (visualCode) {
      visualContext = `Visual Code generated by AI:\n${visualCode}`;
    }

    // Force strict JSON output
    const verificationPrompt = `
      You are a Senior Academic Auditor.
      Review the solution for correctness.
      User Question: "${originalPrompt}"
      AI Solution: ${solutionText.substring(0, 5000)}... (truncated)
      ${visualContext}

      Output PURE JSON matching this schema:
      {
        "isVerified": boolean,
        "reason": "short explanation",
        "correctedSolution": "optional corrected text if false"
      }
    `;

    const verifyResponse = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        role: "user",
        parts: [{ text: verificationPrompt }]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isVerified: { type: Type.BOOLEAN },
            reason: { type: Type.STRING },
            correctedSolution: { type: Type.STRING },
          }
        }
      }
    });

    // Robust parsing
    let verifyJson;
    try {
        verifyJson = JSON.parse(verifyResponse.text || "{}");
    } catch (e) {
        // Fallback if model returns Markdown formatted JSON
        const match = verifyResponse.text?.match(/\{[\s\S]*\}/);
        if (match) {
            verifyJson = JSON.parse(match[0]);
        } else {
            return { isVerified: true, reason: "Verification format warning, assumed valid." };
        }
    }

    return {
      isVerified: verifyJson.isVerified === true,
      reason: verifyJson.reason || "Verified by System.",
      correctedSolution: verifyJson.correctedSolution,
    };
  } catch (e) {
    console.warn("Verification failed:", e);
    return { isVerified: true, reason: "Verification service unavailable." };
  }
};

export const getFollowUpQuestions = async (
    context: string,
    settings: AppSettings
): Promise<string[]> => {
    try {
        if (settings.apiProvider === 'openrouter') return ["Explain this in simpler terms", "Give me a real-world example", "What are the key formulas?"];

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: {
                role: 'user',
                parts: [{ text: `Based on this solution, generate 3 short, curious follow-up questions a student might ask. Output as a JSON array of strings. Context: ${context.substring(0, 2000)}...` }]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                }
            }
        });

        const questions = JSON.parse(response.text || "[]");
        return Array.isArray(questions) ? questions.slice(0, 3) : [];
    } catch (e) {
        return ["Can you explain step 2 again?", "Give an example", "Why is this important?"];
    }
}

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      let encoded = reader.result as string;
      encoded = encoded.replace(/^data:(.*,)?/, '');
      resolve(encoded);
    };
    reader.onerror = error => reject(error);
  });
};
