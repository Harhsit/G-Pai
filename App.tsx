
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

    const newMessage: Message = {
        id: Date.now().toString(),
        sender: Sender.User,
        content: text,
        timestamp: Date.now(),
        attachmentUrl: attachmentUrl
    };

    const updatedMessages = [...activeChat.messages, newMessage];
    
    // Optimistic Update
    const updatedChat = { 
        ...activeChat, 
        messages: updatedMessages,
        lastUpdated: Date.now(),
        // If it's a new chat, we might want to update title later
    };

    setCurrentChat(updatedChat);
    
    // Update Recent Chats List
    if (isNewSession) {
        setRecentChats(prev => [updatedChat, ...prev]);
    } else {
        setRecentChats(prev => prev.map(c => c.id === updatedChat.id ? updatedChat : c));
    }

    // Start Streaming Response
    const thinkingMessageId = (Date.now() + 1).toString();
    const thinkingMessage: Message = {
        id: thinkingMessageId,
        sender: Sender.Bot,
        content: '',
        timestamp: Date.now(),
        isThinking: true
    };
    
    setCurrentChat(prev => prev ? { ...prev, messages: [...prev.messages, thinkingMessage] } : null);

    // Abort Controller for stopping
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
        const stream = streamAgenticResponse(
            mode, 
            text, 
            updatedMessages, 
            appSettings,
            imageBase64,
            useSearch,
            useYoutube,
            undefined, // budget
            abortController.signal
        );

        let accumulatedResponse = '';

        for await (const chunk of stream) {
            if (abortController.signal.aborted) break;
            accumulatedResponse += chunk;
            
            setCurrentChat(prev => {
                if (!prev) return null;
                const msgs = [...prev.messages];
                const lastMsg = msgs[msgs.length - 1];
                if (lastMsg.id === thinkingMessageId) {
                    lastMsg.content = accumulatedResponse;
                    lastMsg.isThinking = false; 
                }
                return { ...prev, messages: msgs };
            });
        }
        
        // Finalize
        const finalChat = {
             ...updatedChat,
             messages: [...updatedMessages, { ...thinkingMessage, content: accumulatedResponse, isThinking: false }]
        };

        // Auto-Verify (Simulation)
        if (mode === SidebarMode.Solver && accumulatedResponse.length > 50) {
           const verifyResult = await verifySolution(text, accumulatedResponse, appSettings);
           finalChat.messages[finalChat.messages.length - 1].verificationLog = {
               verified: verifyResult.isVerified,
               reason: verifyResult.reason,
               timestamp: Date.now()
           };
        }
        
        // Follow-up Suggestions
        if (appSettings.detailLevel !== 'concise') {
            const suggestions = await getFollowUpQuestions(accumulatedResponse, appSettings);
            finalChat.messages[finalChat.messages.length - 1].suggestions = suggestions;
        }

        // Generate Title if new
        if (isNewSession) {
            const newTitle = await generateChatTitle(text, appSettings);
            finalChat.title = newTitle;
        }

        setCurrentChat(finalChat);
        setRecentChats(prev => {
            const others = prev.filter(c => c.id !== finalChat.id);
            return [finalChat, ...others];
        });
        saveChats([finalChat, ...recentChats.filter(c => c.id !== finalChat.id)]);
        
        triggerNotification('GPAI Response', 'Response generated successfully.');

    } catch (error: any) {
        if (error.name !== 'AbortError') {
             console.error(error);
             setCurrentChat(prev => {
                if (!prev) return null;
                return {
                    ...prev,
                    messages: prev.messages.map(m => m.id === thinkingMessageId ? { ...m, content: "Error generating response. Please try again.", isThinking: false } : m)
                };
             });
        }
    } finally {
        setIsLoading(false);
        abortControllerRef.current = null;
    }
  };
  
  const handleModeSelect = (newMode: SidebarMode) => {
      // If we are in a chat, and switch mode, we treat it as starting a new chat context usually, 
      // but to keep it simple, we just switch the mode for the NEXT message or just visual indication.
      // Better UX: Start new chat if switching mode explicitly from sidebar
      handleNewChat(newMode);
  };

  const handleExport = (options: ExportOptions) => {
      setPrintOptions(options);
      // Wait for state to apply then print
      setTimeout(() => {
          window.print();
          setPrintOptions(null);
          setIsExportOpen(false);
      }, 500);
  };

  // Background Styles based on Settings
  const getAmbientBackground = () => {
      if (appSettings.ambientGlow === 'none') return '';
      const opacity = appSettings.ambientContrast || 0.1;
      return `ambient-glow-${appSettings.ambientGlow}`; 
  };
  
  // Font Size Class
  const getFontSizeClass = () => {
      switch(appSettings.fontSize) {
          case 'small': return 'text-sm';
          case 'large': return 'text-lg';
          default: return 'text-base';
      }
  };

  return (
    <div 
        className={`flex h-screen bg-[var(--bg-main)] text-[var(--text-primary)] overflow-hidden transition-colors duration-500 font-sans ${getFontSizeClass()}`}
        data-theme={appSettings.uiTheme}
        data-accent={appSettings.accentColor}
        style={{ '--ambient-opacity': appSettings.ambientContrast } as React.CSSProperties}
    >
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        currentMode={currentChat ? currentChat.mode : mode}
        onModeSelect={handleModeSelect}
        recentChats={recentChats}
        onChatSelect={(chat) => {
            setCurrentChat(chat);
            setMode(chat.mode);
            setIsSidebarOpen(false);
        }}
        onDeleteChat={handleDeleteChat}
        onNewChat={() => handleNewChat(SidebarMode.Solver)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        userName={appSettings.userName}
        userRole={appSettings.userRole}
      />

      {/* Main Content Area */}
      <main className={`flex-1 flex flex-col relative transition-all duration-300 ${isSidebarOpen ? 'lg:ml-0' : ''}`}>
        
        {/* Ambient Background Layer */}
        <div className={`absolute inset-0 pointer-events-none z-0 ${getAmbientBackground()} opacity-50 transition-all duration-1000`}></div>

        {/* Mobile Header - UPDATED: No Logo, Only Professional Text */}
        <header className="fixed top-0 left-0 right-0 h-14 bg-[var(--bg-sidebar)] border-b border-[var(--border-color)] flex items-center justify-between px-4 lg:hidden z-40">
           <button onClick={() => setIsSidebarOpen(true)} className="text-[var(--text-secondary)]">
              <Menu size={24} />
           </button>
           <div className="flex items-center justify-center">
              <span className="text-xl font-serif font-bold tracking-tight text-[var(--text-primary)]">gpai</span>
           </div>
           <button className="text-[var(--text-secondary)]">
              <Bell size={20} />
           </button>
        </header>

        {/* Chat Area */}
        <div 
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto pt-16 lg:pt-0 pb-32 scroll-smooth z-10 custom-scrollbar relative"
            onScroll={handleScroll}
        >
          {!currentChat ? (
             <div className="min-h-full flex flex-col items-center justify-center p-4 text-center animate-reveal">
                 <div className="mb-6 relative group">
                    <div className="absolute -inset-1 bg-gradient-to-r from-[var(--accent-color)] to-orange-600 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
                    <img src={LOGO_URI} alt="Logo" className="relative w-24 h-24 md:w-32 md:h-32 drop-shadow-2xl" />
                 </div>
                 <h1 className="text-3xl md:text-5xl font-bold font-serif mb-4 tracking-tight">
                    <Typewriter words={['Chemistry', 'Physics', 'Calculus', 'Coding', 'Biology']} />
                 </h1>
                 <p className="text-[var(--text-secondary)] max-w-md text-sm md:text-base leading-relaxed">
                    Get a detailed, verified solution.
                 </p>
                 
                 {/* Quick Starters */}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-8 max-w-2xl w-full px-4">
                     {[
                        { icon: "∑", label: "Solve Calculus", prompt: "Solve this integral step-by-step: ∫ x^2 dx" },
                        { icon: "⚗️", label: "Balance Reaction", prompt: "Balance this chemical equation: H2 + O2 -> H2O" },
                        { icon: "💻", label: "Debug Code", prompt: "Find the bug in this React useEffect hook..." },
                        { icon: "🧬", label: "Explain DNA", prompt: "Explain DNA replication with a diagram." }
                     ].map((starter, i) => (
                         <button 
                            key={i} 
                            onClick={() => handleSendMessage(starter.prompt)}
                            className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-color)] hover:bg-[var(--bg-sidebar)] transition-all text-left group"
                         >
                            <span className="text-xl group-hover:scale-110 transition-transform">{starter.icon}</span>
                            <span className="text-sm font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">{starter.label}</span>
                         </button>
                     ))}
                 </div>
             </div>
          ) : (
             <div className="max-w-3xl mx-auto p-4 space-y-6">
                {currentChat.messages.map((msg, index) => (
                   <MessageBubble 
                      key={msg.id} 
                      message={msg} 
                      settings={appSettings}
                      onExport={() => setIsExportOpen(true)}
                      onSuggestionClick={(s) => handleSendMessage(s)}
                      isStreaming={isLoading && index === currentChat.messages.length - 1}
                      chatMode={currentChat.mode}
                   />
                ))}
                <div className="h-4"></div>
             </div>
          )}
        </div>

        {/* Input Area */}
        <InputArea 
            onSend={handleSendMessage} 
            isLoading={isLoading} 
            onStop={stopGeneration}
            isHome={!currentChat}
            settings={appSettings}
            onSettingsChange={updateSettings}
            onRetry={currentChat && !isLoading ? () => handleSendMessage(currentChat.messages[currentChat.messages.length - 2].content) : undefined}
        />
      </main>

      <SettingsModal 
         isOpen={isSettingsOpen} 
         onClose={() => setIsSettingsOpen(false)} 
         onClearHistory={() => {
             saveChats([]);
             setRecentChats([]);
             setCurrentChat(null);
         }}
         settings={appSettings}
         onSaveSettings={updateSettings}
      />

      <ExportModal 
         isOpen={isExportOpen}
         onClose={() => setIsExportOpen(false)}
         onConfirmExport={handleExport}
      />
      
      {/* Hidden Print Container */}
      {printOptions && currentChat && (
          <div className="hidden print:block fixed inset-0 bg-white z-[9999] p-8 overflow-visible">
              <div className="text-center mb-8 border-b pb-4">
                  <h1 className="text-3xl font-serif font-bold text-black mb-2">GPAI Solution Export</h1>
                  <div className="text-sm text-gray-500">Generated on {new Date().toLocaleDateString()}</div>
              </div>
              <div className="space-y-8">
                  {currentChat.messages.map(msg => {
                      // Filter based on options
                      if (msg.sender === Sender.User) {
                          if (!printOptions.includeProblemText) return null;
                          // If image exists and we shouldn't print it, we need logic inside MessageBubble or here.
                          // For simplicity, we rely on CSS hiding or just render all for now, assuming options usually mean "sections"
                      }
                      if (msg.sender === Sender.Bot && !printOptions.includeSolution) return null;
                      
                      return (
                        <div key={msg.id} className="mb-8 break-inside-avoid">
                            <div className="font-bold text-xs uppercase tracking-widest text-gray-400 mb-2">{msg.sender === Sender.User ? 'Problem' : 'Solution'}</div>
                            <MessageBubble message={msg} settings={{...appSettings, bubbleStyle: 'modern'}} />
                        </div>
                      );
                  })}
              </div>
              <div className="mt-12 pt-4 border-t text-center text-xs text-gray-400">
                  Verified by GPAI • Built by Harshit Yadav
              </div>
          </div>
      )}
    </div>
  );
};

export default App;
