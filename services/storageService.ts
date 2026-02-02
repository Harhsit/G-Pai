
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
    // Iterate through all messages. If any message was saved while 'isThinking' was true
    // (e.g., user closed tab during generation), set it to false to prevent "stuck" loading state.
    const sanitizedSessions = sessions.map(session => ({
      ...session,
      messages: session.messages.map(msg => {
        if (msg.isThinking) {
          return {
            ...msg,
            isThinking: false,
            // If content was empty when interrupted, add a placeholder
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
    userName: 'Harshit Yadav',
    userRole: 'Developer',
    fontSize: 'medium',
    spacingLevel: 'comfortable',
    detailLevel: 'balanced',
    autoVisuals: true,
    reasoningEffort: 'medium',
    apiProvider: 'system',
    openRouterKey: '',
    visualTheme: 'modern',
    visualDensity: 'comprehensive',
    visualBackground: 'white',
    visualFormat: 'auto',
    uiTheme: 'default',
    ambientGlow: 'none'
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
