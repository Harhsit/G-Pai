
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
  
  // We keep track of options for rendering the print view, but we trigger print differently now
  const [printOptions, setPrintOptions] = useState<ExportOptions | null>(null);
  
  const [mode, setMode] = useState<SidebarMode>(SidebarMode.Solver);
  const [recentChats, setRecentChats] = useState<ChatSession[]>([]);
  const [currentChat, setCurrentChat] = useState<ChatSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [appSettings, setAppSettings] = useState<AppSettings>(loadSettings());
  
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const isUserAtBottomRef = useRef(true);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  // Logo for Header
  const LOGO_URI = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%23ea580c'/%3E%3Ctext x='50' y='65' font-family='serif' font-weight='bold' font-size='45' fill='black' text-anchor='middle'%3Eg(π)%3C/text%3E%3C/svg%3E";

  useEffect(() => {
    const chats = loadChats();
    setRecentChats(chats);
  }, []);

  const updateSettings = (newSettings: AppSettings) => {
    setAppSettings(newSettings);
    saveSettings(newSettings);
  };

  const handleScroll = () => {
      if (!chatContainerRef.current) return;
      const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
      isUserAtBottomRef.current = isAtBottom;
  };

  useEffect(() => {
    if (chatContainerRef.current && isUserAtBottomRef.current) {
        chatContainerRef.current.scrollTo({
            top: chatContainerRef.current.scrollHeight,
            behavior: "smooth"
        });
    }
  }, [currentChat?.messages.length, currentChat?.messages[currentChat?.messages.length - 1]?.content]);

  const stopGeneration = () => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
    }
    setIsLoading(false);
    if (currentChat) {
        setCurrentChat(prev => {
            if (!prev) return null;
            return {
                ...prev,
                messages: prev.messages.map(m => m.isThinking ? { ...m, isThinking: false, content: m.content || "Stopped by user." } : m)
            };
        });
    }
  };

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
    stopGeneration(); 
    setCurrentChat(null);
    setMode(m);
    setIsSidebarOpen(false);
  };

  const handleDeleteChat = (chatId: string) => {
    if (!window.confirm("Delete this chat permanently?")) return;
    if (currentChat && currentChat.id === chatId) {
        stopGeneration();
        setCurrentChat(null);
        setMode(SidebarMode.Solver);
    }
    const updatedChats = recentChats.filter(c => c.id !== chatId);
    setRecentChats(updatedChats);
    saveChats(updatedChats);
  };

  const handleSendMessage = async (text: string, imageFile?: File, useSearch?: boolean, useYoutube?: boolean) => {
    isUserAtBottomRef.current = true;
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    stopGeneration();
    setIsLoading(true);
    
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
        attachmentUrl
    };

    const botMsgId = (Date.now() + 1).toString();
    const botMsg: Message = { id: botMsgId, sender: Sender.Bot, content: '', timestamp: Date.now(), isThinking: true };

    const newChatState = { 
        ...activeChat, 
        messages: [...activeChat.messages, userMsg, botMsg],
        lastUpdated: Date.now()
    };
    
    setCurrentChat(newChatState);
    
    if (isNewSession) {
        setRecentChats(prev => [newChatState, ...prev]);
    } else {
        setRecentChats(prev => [newChatState, ...prev.filter(c => c.id !== newChatState.id)]);
    }

    if (isNewSession || newChatState.messages.length <= 2) {
        generateChatTitle(text, appSettings).then(newTitle => {
            setCurrentChat(prev => {
                if (prev && prev.id === newChatState.id) return { ...prev, title: newTitle };
                return prev;
            });
            setRecentChats(prev => {
                const updated = prev.map(c => c.id === newChatState.id ? { ...c, title: newTitle } : c);
                saveChats(updated);
                return updated;
            });
        });
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const thinkingBudget = appSettings.reasoningEffort === 'high' ? 2000 : appSettings.reasoningEffort === 'medium' ? 1000 : 0;
      
      const stream = streamAgenticResponse(
          mode, 
          text, 
          newChatState.messages, 
          appSettings, 
          imageBase64, 
          useSearch, 
          useYoutube,
          thinkingBudget, 
          controller.signal
      );

      let fullContent = "";
      for await (const chunk of stream) {
        if (controller.signal.aborted) break;
        fullContent += chunk;
        setCurrentChat(prev => {
          if (!prev) return null;
          if (prev.id !== newChatState.id) return prev; 
          return {
            ...prev,
            messages: prev.messages.map(m => m.id === botMsgId ? { ...m, content: fullContent } : m)
          };
        });
      }
      
      if (controller.signal.aborted) return;

      // Unlock UI immediately
      setIsLoading(false);
      abortControllerRef.current = null;

      // --- ERROR / RATE LIMIT CHECK ---
      if (fullContent.includes("Rate Limit Exceeded") || fullContent.includes("**Error:**") || fullContent.includes("Restricted")) {
          setCurrentChat(prev => {
            if (!prev || prev.id !== newChatState.id) return prev;
            const updated = {
              ...prev,
              messages: prev.messages.map(m => m.id === botMsgId ? { ...m, isThinking: false } : m)
            };
            saveChats([updated, ...recentChats.filter(c => c.id !== updated.id)]);
            return updated;
          });
          return;
      }

      // Background Task 1: Verification
      let finalContent = fullContent;
      let finalVerificationLog = undefined;

      if (fullContent.length > 50) {
          const audit = await verifySolution(text, fullContent, appSettings);
          
          finalVerificationLog = { 
              verified: audit.isVerified, 
              reason: audit.reason || "Verified", 
              timestamp: Date.now() 
          };
      }
      
      // Background Task 2: Suggestions
      const suggestionsPromise = getFollowUpQuestions(finalContent, appSettings);
      const suggestions = await suggestionsPromise;

      setCurrentChat(prev => {
        if (!prev || prev.id !== newChatState.id) return prev;
        const updated = {
          ...prev,
          messages: prev.messages.map(m => m.id === botMsgId ? {
            ...m,
            content: finalContent,
            isThinking: false,
            isVerified: finalVerificationLog?.verified,
            verificationLog: finalVerificationLog,
            suggestions: suggestions
          } : m)
        };
        saveChats([updated, ...recentChats.filter(c => c.id !== updated.id)]);
        setRecentChats(prev => [updated, ...prev.filter(c => c.id !== updated.id)]);
        return updated;
      });

      triggerNotification("Solution Complete", `GPAI has finished analyzing: "${text.substring(0, 30)}..."`);
      
    } catch (e) {
      console.error(e);
      setCurrentChat(prev => {
          if (!prev || prev.id !== newChatState.id) return prev;
          return {
              ...prev,
              messages: prev.messages.map(m => m.id === botMsgId ? { ...m, isThinking: false, content: m.content || "Sorry, I encountered an error." } : m)
          }
      });
    } finally {
      setIsLoading(false);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };
  
  const handleRetry = async () => {
      // (Retry logic kept same as previous)
      if (!currentChat || currentChat.messages.length === 0 || isLoading) return;
      const messages = currentChat.messages;
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.sender === Sender.Bot) {
          // Find the last user message to retry from
          const lastUserMsg = messages.slice().reverse().find(m => m.sender === Sender.User);
          if (lastUserMsg) {
              handleSendMessage(lastUserMsg.content); // Simplified retry
          }
      }
  };

  // --- FIXED PRINT LOGIC ---
  const handleExport = (options: ExportOptions) => {
    setPrintOptions(options);
    setIsExportOpen(false);
    
    // Slight delay to allow modal to close, then force print immediately
    setTimeout(() => {
        window.print();
    }, 500); // Increased delay for stability
  };

  const renderModeHome = () => {
    const RedTypewriter = () => (
        <span className="inline-block min-w-[20px]">
            Deep Dive into{' '}
            <span className="text-red-500" style={{ color: 'var(--accent-color)' }}>
                <Typewriter words={['Physics', 'Biology', 'Chemistry', 'Mathematics', 'Arithmetic']} staticText="" />
            </span>
        </span>
    );

    const headers: Record<SidebarMode, { title: React.ReactNode, subtitle: string }> = {
      [SidebarMode.Solver]: { 
          title: <Typewriter words={['Engineering', 'Biology', 'Chemistry', 'Mathematics', 'Physics']} staticText="AI Solver for " />, 
          subtitle: 'Get a detailed, verified solution.' 
      },
      [SidebarMode.DeepExplain]: { 
          title: <RedTypewriter />, 
          subtitle: 'Expert answers at your level.' 
      },
      [SidebarMode.Visualizer]: { title: 'AI STEM Visualizer', subtitle: 'Enter what you want to visualize' },
      [SidebarMode.Cheatsheet]: { title: 'Cheatsheet Builder', subtitle: 'Quick reference for exams.' },
      [SidebarMode.Note]: { title: 'AI Note', subtitle: 'Organize your thoughts into structured notes.' },
      [SidebarMode.Chat]: { title: 'AI Chat', subtitle: 'High-IQ Intelligence' },
      [SidebarMode.CodeLab]: { title: 'AI Code Lab', subtitle: 'Architecture & Logic' },
    };

    const { title, subtitle } = headers[mode];

    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 animate-reveal pb-40 relative">
        <div className="max-w-3xl w-full flex flex-col items-center z-10">
          <div className="relative mb-8 text-center px-4">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-serif font-bold text-white tracking-tight leading-tight min-h-[1.2em]">
              {title}
            </h1>
          </div>
          <p className="text-zinc-500 mb-10 text-lg text-center px-4">{subtitle}</p>
          <InputArea isHome onSend={handleSendMessage} isLoading={isLoading} onStop={stopGeneration} settings={appSettings} onSettingsChange={updateSettings} />
        </div>

        {/* Home Screen Watermark */}
        <div className="absolute bottom-8 text-zinc-500 font-bold text-xs tracking-[0.2em] uppercase opacity-80">
            Made by Harshit Yadav
        </div>
      </div>
    );
  };

  const isChatActive = currentChat && currentChat.messages.length > 0;
  const glowClass = appSettings.ambientGlow !== 'none' ? `ambient-glow-${appSettings.ambientGlow}` : '';

  return (
    <div 
        className={`flex h-screen bg-[var(--bg-main)] text-[var(--text-primary)] overflow-hidden font-sans ${glowClass}`}
        data-theme={appSettings.uiTheme}
        data-accent={appSettings.accentColor}
        style={{ '--ambient-opacity': appSettings.ambientContrast || 0.1 } as React.CSSProperties}
    >
      <div className="print:hidden h-full flex">
          <Sidebar 
            isOpen={isSidebarOpen} 
            onClose={() => setIsSidebarOpen(false)} 
            currentMode={mode} 
            onModeSelect={handleNewChat} 
            recentChats={recentChats} 
            onChatSelect={(chat) => {
                stopGeneration();
                setCurrentChat(chat);
                setMode(chat.mode);
                setIsSidebarOpen(false);
            }} 
            onDeleteChat={handleDeleteChat} 
            onNewChat={() => handleNewChat(SidebarMode.Solver)} 
            onOpenSettings={() => {
                setIsSettingsOpen(true);
                setIsSidebarOpen(false);
            }}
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
          {/* Mobile Header Logo */}
          <div className="flex-1 flex justify-center pointer-events-auto items-center gap-2 lg:hidden">
             <img src={LOGO_URI} alt="Logo" className="w-7 h-7" />
             <span className="text-xl font-serif font-bold tracking-tight text-white">g(π)</span>
          </div>
          <div className="pointer-events-auto">
            <button className="p-2 text-zinc-400 hover:text-white transition-colors"><Bell size={20} /></button>
          </div>
        </header>

        {isChatActive ? (
          <>
            <main 
                className="flex-1 overflow-y-auto px-4 md:px-6 pt-20 pb-72 custom-scrollbar print:overflow-visible print:h-auto print:p-0" 
                ref={chatContainerRef}
                onScroll={handleScroll}
                data-print-problem-text={printOptions ? String(printOptions.includeProblemText) : "true"}
                data-print-solution={printOptions ? String(printOptions.includeSolution) : "true"}
            >
              <div className="max-w-3xl mx-auto space-y-12">
                {currentChat.messages.map((msg, index) => {
                    const isLastMessage = index === currentChat.messages.length - 1;
                    const isStreaming = isLastMessage && isLoading && msg.sender === Sender.Bot;
                    
                    return (
                      <MessageBubble 
                        key={msg.id} 
                        message={msg} 
                        settings={appSettings} 
                        onExport={() => setIsExportOpen(true)}
                        onSuggestionClick={(suggestion) => handleSendMessage(suggestion)}
                        isStreaming={isStreaming}
                        chatMode={currentChat.mode}
                      />
                    );
                })}
              </div>
            </main>
          </>
        ) : (
          renderModeHome()
        )}

        {isChatActive && (
            <InputArea 
                onSend={handleSendMessage} 
                isLoading={isLoading} 
                onStop={stopGeneration}
                settings={appSettings} 
                onSettingsChange={updateSettings}
                onRetry={handleRetry} 
            />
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
        onSaveSettings={updateSettings} 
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
