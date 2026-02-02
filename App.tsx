
import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import InputArea from './components/InputArea';
import MessageBubble from './components/MessageBubble';
import SettingsModal from './components/SettingsModal';
import ExportModal, { ExportOptions } from './components/ExportModal';
import Typewriter from './components/Typewriter';
import { SidebarMode, ChatSession, Message, Sender, AppSettings } from './types';
import { streamAgenticResponse, verifySolution, fileToBase64, getFollowUpQuestions, generateChatTitle } from './services/geminiService';
import { saveChats, loadChats, createNewSession, loadSettings, saveSettings } from './services/storageService';
import { Layout, Bell, Menu } from 'lucide-react';

const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  
  const [mode, setMode] = useState<SidebarMode>(SidebarMode.Solver);
  const [recentChats, setRecentChats] = useState<ChatSession[]>([]);
  const [currentChat, setCurrentChat] = useState<ChatSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [appSettings, setAppSettings] = useState<AppSettings>(loadSettings());
  
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // START FRESH: Load history but DO NOT set currentChat to anything. 
    // This ensures the "Home/New Problem" screen appears on refresh.
    const chats = loadChats();
    setRecentChats(chats);
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [currentChat?.messages.length, currentChat?.messages[currentChat?.messages.length - 1]?.content, currentChat?.messages[currentChat?.messages.length - 1]?.suggestions]);

  // Notification Helper
  const triggerNotification = (title: string, body: string) => {
    if (!('Notification' in window)) return;
    
    if (Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.ico' });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(title, { body, icon: '/favicon.ico' });
        }
      });
    }
  };

  const handleNewChat = (m: SidebarMode) => {
    // Clear current chat to return to home screen
    setCurrentChat(null);
    setMode(m);
    setIsSidebarOpen(false);
  };

  const handleSendMessage = async (text: string, imageFile?: File, useSearch?: boolean) => {
    // Request notification permission on first interaction
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    setIsLoading(true);
    
    // Logic: If we are in a null state (Home), create a new chat.
    // If we are already in a chat (currentChat is set), we append to it.
    let activeChat = currentChat;
    let isNewSession = false;

    if (!activeChat) {
        activeChat = createNewSession(mode);
        isNewSession = true;
    }

    let attachmentUrl = undefined;
    let imageBase64 = undefined;

    if (imageFile) {
        imageBase64 = await fileToBase64(imageFile);
        attachmentUrl = `data:${imageFile.type};base64,${imageBase64}`;
    }

    const userMsg: Message = { 
        id: Date.now().toString(), 
        sender: Sender.User, 
        content: text, 
        timestamp: Date.now(),
        attachmentUrl // Stores the base64 string
    };

    const botMsgId = (Date.now() + 1).toString();
    const botMsg: Message = { id: botMsgId, sender: Sender.Bot, content: '', timestamp: Date.now(), isThinking: true };

    const newChatState = { 
        ...activeChat, 
        messages: [...activeChat.messages, userMsg, botMsg],
        lastUpdated: Date.now()
    };
    
    setCurrentChat(newChatState);
    
    // If it's a new session, update recent chats immediately so it appears in sidebar
    if (isNewSession) {
        setRecentChats(prev => [newChatState, ...prev]);
    } else {
        // Move current chat to top
        setRecentChats(prev => [newChatState, ...prev.filter(c => c.id !== newChatState.id)]);
    }

    // --- TITLE GENERATION LOGIC ---
    // If this is the first message (or title is still default), generate a title in background
    if (isNewSession || newChatState.messages.length <= 2) {
        generateChatTitle(text, appSettings).then(newTitle => {
            setCurrentChat(prev => {
                if (prev && prev.id === newChatState.id) {
                    return { ...prev, title: newTitle };
                }
                return prev;
            });
            
            // Update storage and sidebar list
            setRecentChats(prev => {
                const updated = prev.map(c => c.id === newChatState.id ? { ...c, title: newTitle } : c);
                saveChats(updated);
                return updated;
            });
        });
    }

    try {
      const thinkingBudget = appSettings.reasoningEffort === 'high' ? 2000 : appSettings.reasoningEffort === 'medium' ? 1000 : 0;
      
      // 1. Stream Response
      const stream = streamAgenticResponse(mode, text, newChatState.messages, appSettings, imageBase64, useSearch, thinkingBudget);
      let fullContent = "";
      for await (const chunk of stream) {
        fullContent += chunk;
        setCurrentChat(prev => {
          if (!prev) return null;
          // Ensure we are updating the correct session ID
          if (prev.id !== newChatState.id) return prev; 
          return {
            ...prev,
            messages: prev.messages.map(m => m.id === botMsgId ? { ...m, content: fullContent } : m)
          };
        });
      }
      
      // 2. Verification
      const audit = await verifySolution(text, fullContent, appSettings);
      
      // 3. Follow-up Generation (Parallel)
      const suggestionsPromise = getFollowUpQuestions(fullContent, appSettings);
      const suggestions = await suggestionsPromise;

      setCurrentChat(prev => {
        if (!prev || prev.id !== newChatState.id) return prev;
        const updated = {
          ...prev,
          messages: prev.messages.map(m => m.id === botMsgId ? {
            ...m,
            isThinking: false,
            isVerified: audit.isVerified,
            verificationLog: { verified: audit.isVerified, reason: audit.reason || "Verified", timestamp: Date.now() },
            suggestions: suggestions
          } : m)
        };
        // Save to persistent storage
        saveChats([updated, ...recentChats.filter(c => c.id !== updated.id)]);
        setRecentChats(prev => [updated, ...prev.filter(c => c.id !== updated.id)]);
        return updated;
      });

      // TRIGGER NOTIFICATION
      triggerNotification(
        "Solution Complete", 
        `GPAI has finished analyzing: "${text.substring(0, 30)}..."`
      );
      
    } catch (e) {
      console.error(e);
      setCurrentChat(prev => {
          if (!prev || prev.id !== newChatState.id) return prev;
          return {
              ...prev,
              messages: prev.messages.map(m => m.id === botMsgId ? { ...m, isThinking: false, content: "Sorry, I encountered an error. Please check your connection or API key." } : m)
          }
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = (options: ExportOptions) => {
    setIsExportOpen(false);
    
    // ROBUST PRINTING FOR SANDBOXES:
    // Standard window.print() is often blocked by sandboxes (Error: Ignored call to print).
    // The robust fix is to open a NEW window with the content, then print THAT window.
    
    if (chatContainerRef.current) {
        try {
            // 1. Get current content
            const content = chatContainerRef.current.innerHTML;
            
            // 2. Open new window
            const printWindow = window.open('', '_blank');
            if (!printWindow) {
                alert("Please allow popups to download the PDF.");
                return;
            }

            // 3. Write strict HTML structure with critical styles inline
            printWindow.document.write(`
                <html>
                <head>
                    <title>GPAI Export - ${currentChat?.title || 'Document'}</title>
                    <style>
                        body { font-family: sans-serif; padding: 40px; color: black; line-height: 1.5; }
                        img { max-width: 100%; height: auto; }
                        /* Tailwind mimics for structure */
                        .flex { display: flex; }
                        .justify-between { justify-content: space-between; }
                        .items-center { align-items: center; }
                        .mb-4 { margin-bottom: 1rem; }
                        .font-bold { font-weight: bold; }
                        .text-xs { font-size: 0.75rem; }
                        .text-zinc-500 { color: #666; }
                        /* Ensure Math (Katex) is visible */
                        .katex { font-size: 1.1em; }
                        /* Hide UI elements that shouldn't print */
                        .print\\:hidden { display: none !important; }
                        button { display: none !important; }
                    </style>
                    <!-- Load Katex CSS for math rendering -->
                    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
                </head>
                <body>
                    <div style="margin-bottom: 20px; border-bottom: 1px solid #ccc; padding-bottom: 10px;">
                        <h1>GPAI Solution</h1>
                        <p style="color: #666;">${currentChat?.title}</p>
                    </div>
                    ${content}
                    <script>
                        // Wait for images/styles to load then print
                        window.onload = () => {
                            setTimeout(() => {
                                window.print();
                                window.close();
                            }, 500);
                        };
                    </script>
                </body>
                </html>
            `);
            printWindow.document.close();
        } catch (e) {
            console.error("Export failed:", e);
            // Fallback for extremely strict sandboxes
            window.print(); 
        }
    }
  };

  const renderModeHome = () => {
    const headers: Record<SidebarMode, { title: React.ReactNode, subtitle: string }> = {
      [SidebarMode.Solver]: { 
          title: <Typewriter words={['Engineering', 'Biology', 'Chemistry', 'Mathematics', 'Physics']} staticText="AI Solver for " />, 
          subtitle: 'Get a detailed, verified solution.' 
      },
      [SidebarMode.DeepExplain]: { title: 'Deep Dive into Physics', subtitle: 'Expert answers at your level.' },
      [SidebarMode.Visualizer]: { title: 'AI STEM Visualizer', subtitle: 'Enter what you want to visualize' },
      [SidebarMode.Cheatsheet]: { title: 'Cheatsheet Builder', subtitle: 'Quick reference for exams.' },
      [SidebarMode.Note]: { title: 'AI Note beta', subtitle: 'Learn Anything. Start chatting with your files.' },
      [SidebarMode.Chat]: { title: 'AI Chat', subtitle: 'High-IQ Intelligence' },
      [SidebarMode.CodeLab]: { title: 'AI Code Lab', subtitle: 'Architecture & Logic' },
    };

    const { title, subtitle } = headers[mode];

    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 animate-reveal pb-40">
        <div className="max-w-3xl w-full flex flex-col items-center">
          <div className="relative mb-8 text-center px-4">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-serif font-bold text-white tracking-tight leading-tight min-h-[1.2em]">
              {title}
            </h1>
          </div>
          
          <p className="text-zinc-500 mb-10 text-lg text-center px-4">{subtitle}</p>

          <InputArea isHome onSend={handleSendMessage} disabled={isLoading} />
        </div>
      </div>
    );
  };

  // Determine if a chat is active. currentChat must be set and contain messages.
  const isChatActive = currentChat && currentChat.messages.length > 0;

  // Apply Ambient Glow Class based on setting
  const glowClass = appSettings.ambientGlow !== 'none' ? `ambient-glow-${appSettings.ambientGlow}` : '';

  return (
    <div 
        className={`flex h-screen bg-[var(--bg-main)] text-[var(--text-primary)] overflow-hidden font-sans ${glowClass}`}
        data-theme={appSettings.uiTheme}
    >
      <div className="print:hidden h-full flex">
          <Sidebar 
            isOpen={isSidebarOpen} 
            onClose={() => setIsSidebarOpen(false)} 
            currentMode={mode} 
            onModeSelect={handleNewChat} 
            recentChats={recentChats} 
            onChatSelect={(chat) => {
                setCurrentChat(chat);
                setMode(chat.mode);
                setIsSidebarOpen(false);
            }} 
            onDeleteChat={() => {}} 
            onNewChat={() => handleNewChat(SidebarMode.Solver)} 
            onOpenSettings={() => setIsSettingsOpen(true)}
            userName={appSettings.userName}
            userRole={appSettings.userRole}
          />
      </div>

      <div className="flex-1 flex flex-col relative overflow-hidden print:overflow-visible print:h-auto">
        <header className="absolute top-0 left-0 right-0 h-16 flex items-center justify-between px-4 md:px-6 z-20 bg-gradient-to-b from-[var(--bg-main)] to-transparent print:hidden pointer-events-none">
          <div className="pointer-events-auto">
             <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-zinc-400 hover:text-white transition-colors">
               <Menu size={24} />
             </button>
          </div>
          <div className="flex-1 flex justify-center pointer-events-auto">
            <span className="text-xl font-serif font-bold tracking-tight text-white lg:hidden">gpai</span>
          </div>
          <div className="pointer-events-auto">
            <button className="p-2 text-zinc-400 hover:text-white transition-colors"><Bell size={20} /></button>
          </div>
        </header>

        {isChatActive ? (
          <>
            {/* Increased padding bottom (pb-72) to allow excessive scrolling above input */}
            <main className="flex-1 overflow-y-auto px-4 md:px-6 pt-20 pb-72 custom-scrollbar print:overflow-visible print:h-auto print:p-0" ref={chatContainerRef}>
              <div className="max-w-3xl mx-auto space-y-12">
                {currentChat.messages.map(msg => (
                  <MessageBubble 
                    key={msg.id} 
                    message={msg} 
                    settings={appSettings} 
                    onExport={() => setIsExportOpen(true)}
                    onSuggestionClick={(suggestion) => handleSendMessage(suggestion)}
                  />
                ))}
              </div>
            </main>
          </>
        ) : (
          renderModeHome()
        )}

        {isChatActive && (
            <InputArea onSend={handleSendMessage} disabled={isLoading} />
        )}
      </div>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        onClearHistory={() => {
            saveChats([]);
            setRecentChats([]);
            setCurrentChat(null);
            setIsSettingsOpen(false);
        }} 
        settings={appSettings} 
        onSaveSettings={(s) => {
            setAppSettings(s);
            saveSettings(s); // Ensure settings are saved to local storage immediately
        }} 
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        onConfirmExport={handleExport}
      />
    </div>
  );
};

export default App;
