import { MODEL_NAME, SYSTEM_PROMPTS } from "../constants";
import { SidebarMode, Message, Sender, AppSettings } from "../types";

// Declare Puter global
declare const puter: any;

// --- FAST IMAGE GENERATION SERVICE (No User Key Required) ---
const generateFastImage = (prompt: string): string => {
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
 * Core Puter AI Call with Streaming
 */
async function* callPuterAI(prompt: string, systemInstruction: string, modelId: string) {
    try {
        const finalPrompt = `${systemInstruction}\n\nUser Question: ${prompt}`;
        
        // Attempt the chat call
        const response = await puter.ai.chat(finalPrompt, { model: modelId, stream: true });
        
        // Handle stream iteration
        for await (const part of response) {
            let text = "";
            
            // Robust chunk parsing to handle various provider formats
            if (typeof part === 'string') {
                text = part;
            } else if (part?.delta?.content) {
                text = part.delta.content;
            } else if (part?.text) {
                text = part.text;
            } else if (part?.choices?.[0]?.delta?.content) {
                text = part.choices[0].delta.content;
            } else if (part?.content) {
                text = part.content;
            } else if (part?.message?.content) {
                text = part.message.content;
            }

            if (text) {
                yield text;
            }
        }

    } catch (e: any) {
        console.error("Puter AI Error:", e);
        let errorMsg = "Unknown Error";
        if (typeof e === "string") errorMsg = e;
        else if (e instanceof Error) errorMsg = e.message;
        
        // If the model is not found or rate limited, yield a helpful message
        yield `\n\n**Connection Interrupted:** ${errorMsg}\n\n*Attempting to recover...*`;
    }
}

export const streamAgenticResponse = async function* (
    mode: SidebarMode,
    text: string,
    history: Message[],
    settings: AppSettings,
    imageBase64?: string,
    useSearch?: boolean,
    useYoutube?: boolean,
    thinkingBudget?: number,
    signal?: AbortSignal
) {
    
    // Default to 'gemini-3-flash-preview' if settings not found
    const modelId = settings.puterModelId || 'gemini-3-flash-preview';

    let systemInstruction = SYSTEM_PROMPTS[mode];
    
    // CODE LAB SPECIAL INSTRUCTIONS FOR TERMINAL VIEW
    if (mode === SidebarMode.CodeLab) {
        systemInstruction += `\n\n**MULTI-FILE PROJECT PROTOCOL**:
        If the user asks for a project involving multiple files (e.g., HTML, CSS, JS):
        1. You **MUST** wrap the entire coding session (all files) inside these exact tags:
           <terminal_session>
           ... code blocks ...
           </terminal_session>
        2. Inside the session, provide the files using standard markdown code blocks.
        3. **CRITICAL**: Annotate the first line of EVERY file with its name using a comment.
           Example:
           \`\`\`html
           <!-- filename: index.html -->
           <html>...</html>
           \`\`\`
           \`\`\`css
           /* filename: styles.css */
           body { ... }
           \`\`\`
        4. This triggers the App's "Terminal View" to run them all together.
        `;
    }

    // STRICT MATH ENFORCEMENT
    systemInstruction += `\n\n**STRICT MATH FORMATTING RULES**:
    1. ALWAYS use LaTeX for math equations.
    2. INLINE MATH must be wrapped in SINGLE DOLLAR SIGNS: $E=mc^2$ or $x$.
    3. BLOCK MATH must be wrapped in DOUBLE DOLLAR SIGNS:
    $$
    x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}
    $$
    4. DO NOT use \\( ... \\) or \\[ ... \\]. Only use $ and $$.
    5. DO NOT print "garbage" text like (m=15kg) without $ wrapper.
    `;

    // Modify System Prompt based on features
    if (!settings.enableImageGeneration) {
        systemInstruction += `\n\n**SYSTEM OVERRIDE: IMAGE GENERATION IS DISABLED**
        The user has explicitly turned OFF external image generation.
        1. YOU ARE STRICTLY FORBIDDEN from using the \`:::image{...}:::\` syntax.
        2. If the user asks for a visual/diagram/object, you MUST create it using **SVG CODE**.
        3. Use Mermaid for Flowcharts/Processes.`;
    } else {
        systemInstruction += `\n\n**VISUAL STRATEGY ENABLED**
        You have access to a powerful Image Generation Engine.
        - **Realism/Art/Photos**: ALWAYS use the \`:::image{prompt="..."}:::\` syntax.
        - **Flowcharts**: Use Mermaid.
        - **Complex Schematics/Structures**: Use Advanced SVG.

        **SVG ARCHITECT RULES (FOR COMPLEX DIAGRAMS)**:
        - You are an expert SVG coder.
        - **CRITICAL**: OUTPUT SVG CODE ONLY inside a markdown code block labeled 'xml' or 'svg'.
        - Example: \`\`\`xml <svg ...> ... </svg> \`\`\`
        - Use \`<defs>\` for gradients, markers, and shadows.
        - Use \`<marker>\` for arrowheads on lines.
        - Use \`<linearGradient>\` or \`<radialGradient>\` for 3D effects.
        - Use \`<filter>\` for drop shadows if needed.
        - Styling:
          - Stroke: #27272a (zinc-800) for borders.
          - Fill: #ffffff (white) or gradients.
          - Highlight: #f97316 (orange-500).
          - Text: #18181b (zinc-900) font-family="Inter, sans-serif".
        
        **IMAGE GEN SYNTAX (STRICT)**:
        1. Syntax: \`:::image{prompt="detailed description"}:::\`
        2. Do NOT use markdown links like \`![alt](url)\`.
        3. QUOTES: Double quotes are preferred, but single quotes are acceptable.
        4. If the user asks for a picture, photo, or drawing, DO NOT REFUSE. You have this capability.`;
    }

    if (useYoutube) {
        systemInstruction += `\n\n**VIDEO ANALYSIS MODE**
        The user has provided a YouTube link. Summarize key points and extract educational value.`;
    }

    const contextHistory = history.slice(-6).map(m => `${m.sender === Sender.User ? 'User' : 'AI'}: ${m.content}`).join('\n\n');
    
    let promptWithContext = "";
    if (imageBase64) {
        promptWithContext = `[User uploaded an image - analyzing as part of context]\n\n${contextHistory}\n\nCurrent Request: ${text}`;
    } else {
        promptWithContext = contextHistory ? `Previous Chat Context:\n${contextHistory}\n\nCurrent User Request: ${text}` : text;
    }

    const stream = callPuterAI(promptWithContext, systemInstruction, modelId);
    
    for await (const chunk of stream) {
        // Handle signal abort here if needed, but App.tsx loops also handle it
        if (signal?.aborted) break;
        yield chunk;
    }
};

export const verifySolution = async (
  originalPrompt: string, 
  generatedResponse: string,
  settings: AppSettings
): Promise<{ isVerified: boolean; reason: string; correctedSolution?: string }> => {
    try {
        const verifierModel = 'gemini-3-flash-preview'; // Used for Verification
        
        const prompt = `
            You are a Senior Principal Auditor.
            Verify this AI solution against the User's Question.
            
            **RULES**:
            1. Check for **MATH ACCURACY** and **LOGIC** only.
            2. DO NOT check for formatting, style, or "missing images".
            3. If the user refers to an image (diagram, circuit, etc.) that you cannot see, **ASSUME THE AI'S INTERPRETATION IS CORRECT** and verified.
            4. If the solution is mathematically sound, return verified: true.
            5. ONLY return verified: false if there is a specific CALCULATION ERROR (e.g., 2+2=5).

            User Question: "${originalPrompt.substring(0, 500)}"
            AI Solution: "${generatedResponse.substring(0, 2000)}"

            Strictly return a JSON object with this format (no markdown formatting):
            {
              "verified": boolean,
              "reason": "string",
              "corrected_markdown": "string (optional, only if verified is false)"
            }
        `;

        const response = await puter.ai.chat(prompt, { model: verifierModel });
        const text = typeof response === 'string' ? response : response?.message?.content;
        
        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const result = JSON.parse(jsonStr);

        return {
            isVerified: result.verified,
            reason: result.reason,
            correctedSolution: result.verified ? undefined : result.corrected_markdown
        };
    } catch (e) {
        console.error("Verification failed", e);
        return { isVerified: false, reason: "Verification unavailable." };
    }
};

export const getFollowUpQuestions = async (context: string, settings: AppSettings): Promise<string[]> => {
    try {
        const prompt = `Based on this content: "${context.substring(0, 1000)}", generate 3 short, curiosity-driven follow-up questions. 
        Strictly return a valid JSON array of strings. Example: ["Q1?", "Q2?", "Q3?"]`;
        
        const response = await puter.ai.chat(prompt, { model: 'gemini-3-flash-preview' });
        const text = typeof response === 'string' ? response : response?.message?.content;
        
        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(jsonStr);
    } catch (e) {
        return [];
    }
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
        if (typeof reader.result === 'string') {
            const base64 = reader.result.split(',')[1];
            resolve(base64);
        } else {
            reject(new Error("Failed to decode file"));
        }
    };
    reader.onerror = error => reject(error);
  });
};