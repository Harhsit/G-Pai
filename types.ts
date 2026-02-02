
export enum Sender {
  User = 'user',
  Bot = 'bot',
}

export enum SidebarMode {
  Solver = 'AI Solver',
  Visualizer = 'AI Visualizer',
  DeepExplain = 'AI Deep Explain',
  Cheatsheet = 'AI Cheatsheet Builder',
  Note = 'AI Note',
  Chat = 'AI Chat',
  CodeLab = 'AI Code Lab',
}

export interface VerificationLog {
  verified: boolean;
  reason: string;
  timestamp: number;
}

export interface Message {
  id: string;
  sender: Sender;
  content: string; // Markdown content
  diagramCode?: string; // Mermaid code if available
  svgCode?: string; // SVG code for geometry
  timestamp: number;
  isVerified?: boolean; // Simple flag (legacy support)
  verificationLog?: VerificationLog; // Detailed audit log
  isThinking?: boolean;
  status?: string; // Live status: "Designing Structure", "Calculating", etc.
  attachmentUrl?: string; // User uploaded image
  suggestions?: string[]; // Auto-generated follow-up questions
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  mode: SidebarMode;
  lastUpdated: number;
}

export interface AppSettings {
  // Personalization
  userName: string;
  userRole: string;
  fontSize: 'small' | 'medium' | 'large';
  spacingLevel: 'compact' | 'comfortable' | 'spacious';
  
  // AI Configuration
  detailLevel: 'concise' | 'balanced' | 'detailed';
  autoVisuals: boolean;
  reasoningEffort: 'low' | 'medium' | 'high'; // Controls thinking budget
  
  // API Gateway
  apiProvider: 'system' | 'personal' | 'openrouter';
  openRouterKey?: string;
  
  // Visual Engine
  visualTheme: 'modern' | 'classic' | 'blueprint';
  visualDensity: 'compact' | 'comprehensive';
  visualBackground: 'adaptive' | 'white' | 'grid';
  visualFormat: 'auto' | 'svg' | 'mermaid';
  
  // UI Customization
  uiTheme: 'default' | 'forest' | 'ocean'; // New: Templates
  ambientGlow: 'none' | 'blue' | 'red' | 'green'; // New: Background Light
}

export interface GenerationResult {
  diagram?: string;
  solution: string;
  verified: boolean;
}
