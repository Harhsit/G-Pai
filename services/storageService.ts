
import { ChatSession, AppSettings, Message } from '../types';

const CHAT_KEY = 'gpai_chats';
const SETTINGS_KEY = 'gpai_settings';

export const saveChats = (chats: ChatSession[]) => {
  localStorage.setItem(CHAT_KEY, JSON.stringify(chats));
};

export const loadChats = (): ChatSession[] => {
  const data = localStorage.getItem(CHAT_KEY);
  if (!data) return [];

  try {
    const sessions: ChatSession[] = JSON.parse(data);
    
    // SANITIZATION ROUTINE:
    const sanitizedSessions = sessions.map(session => ({
      ...session,
      messages: session.messages.map(msg => {
        if (msg.isThinking) {
          return {
            ...msg,
            isThinking: false,
            content: msg.content || "Generation interrupted. Please try again."
          };
        }
        return msg;
      })
    }));

    return sanitizedSessions;
  } catch (e) {
    console.error("Failed to parse chats:", e);
    return [];
  }
};

export const saveSettings = (settings: AppSettings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

export const loadSettings = (): AppSettings => {
  const data = localStorage.getItem(SETTINGS_KEY);
  // Default settings
  const defaults: AppSettings = {
    userName: 'Student',
    userRole: 'Learner',
    userContext: '', // Default empty context
    fontSize: 'medium',
    spacingLevel: 'comfortable',
    detailLevel: 'balanced',
    autoVisuals: true,
    reasoningEffort: 'medium',
    apiProvider: 'system',
    geminiApiKey: '',
    openaiApiKey: '',
    anthropicApiKey: '',
    openRouterKey: '',
    activeModelProvider: 'puter', // Default to Puter
    puterModelId: 'gemini-3-flash-preview', // Requested Default
    visualTheme: 'modern',
    visualDensity: 'comprehensive',
    visualBackground: 'white',
    visualFormat: 'auto',
    
    // Appearance Defaults
    uiTheme: 'default',
    accentColor: 'orange',
    bubbleStyle: 'modern',
    ambientGlow: 'orange',
    ambientContrast: 0.15,
    
    // Image Gen Defaults
    enableImageGeneration: true,
    imageProvider: 'pollinations',
    pollinationsModel: 'flux',
    pollinationsApiSource: 'system',
    pollinationsApiKey: '',
    huggingFaceToken: ''
  };
  return data ? { ...defaults, ...JSON.parse(data) } : defaults;
};

export const createNewSession = (mode: any): ChatSession => ({
  id: Date.now().toString(),
  title: 'New Session',
  messages: [],
  mode: mode,
  lastUpdated: Date.now(),
});

/**
 * Resets the Puter.js session ID by clearing browser storage
 * while preserving the user's chat history and settings.
 */
export const resetPuterSession = async () => {
  console.log("Initiating Session Reset...");

  // 1. Preserve Data
  const savedChats = localStorage.getItem(CHAT_KEY);
  const savedSettings = localStorage.getItem(SETTINGS_KEY);

  // 2. Wipe Data
  // Clear LocalStorage
  localStorage.clear();
  
  // Clear SessionStorage
  sessionStorage.clear();
  
  // Clear Cookies
  const cookies = document.cookie.split(";");
  for (let i = 0; i < cookies.length; i++) {
      const cookie = cookies[i];
      const eqPos = cookie.indexOf("=");
      const name = eqPos > -1 ? cookie.substr(0, eqPos) : cookie;
      document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
  }

  // Clear IndexedDB (Puter uses this for Guest IDs)
  try {
      if (window.indexedDB && window.indexedDB.databases) {
          const databases = await window.indexedDB.databases();
          for (const db of databases) {
              if (db.name) {
                  window.indexedDB.deleteDatabase(db.name);
                  console.log(`Deleted DB: ${db.name}`);
              }
          }
      }
  } catch (e) {
      console.error("Error clearing IndexedDB:", e);
  }

  // 3. Restore Chat & Settings
  if (savedChats) {
      localStorage.setItem(CHAT_KEY, savedChats);
  }
  if (savedSettings) {
      localStorage.setItem(SETTINGS_KEY, savedSettings);
  }

  // 4. Reload to generate new Guest ID
  window.location.reload();
};
