
import React, { useState, useRef, useEffect } from 'react';
import { ArrowUp, Camera, Paperclip, Globe, ChevronDown, Layout, X, Image as ImageIcon, Zap, Square, RotateCcw, BrainCircuit, Sparkles, Beaker, Star, BookOpen, Quote, Bug } from 'lucide-react';
import { AppSettings } from '../types';

interface Props {
  onSend: (text: string, image?: File, useSearch?: boolean, useYoutube?: boolean) => void;
  isLoading?: boolean;
  onStop?: () => void;
  placeholderText?: string;
  isHome?: boolean;
  settings: AppSettings;
  onSettingsChange: (newSettings: AppSettings) => void;
  onRetry?: () => void;
}

const TEMPLATES = [
    { label: "Summarize", icon: BookOpen, prompt: "Summarize the key takeaways of the following concept: " },
    { label: "Explain Like I'm 5", icon: Star, prompt: "Explain this topic like I am 5 years old: " },
    { label: "Debug Code", icon: Bug, prompt: "Find the bugs in the following code and explain how to fix them:\n\n" },
    { label: "Deep Analyze", icon: BrainCircuit, prompt: "Perform a deep, structural analysis of: " },
    { label: "Create Quiz", icon: Beaker, prompt: "Create a 5-question multiple choice quiz about: " },
    { label: "Essay Outline", icon: Layout, prompt: "Create a detailed essay outline for the topic: " },
];

const InputArea: React.FC<Props> = ({ onSend, isLoading = false, onStop, placeholderText, isHome, settings, onSettingsChange, onRetry }) => {
  const [text, setText] = useState('');
  const [isSearchEnabled, setIsSearchEnabled] = useState(false);
  const [isYoutubeEnabled, setIsYoutubeEnabled] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-detect YouTube links
  useEffect(() => {
    const ytRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([^& \n<]+)/i;
    if (ytRegex.test(text) && !isYoutubeEnabled) {
        setIsYoutubeEnabled(true);
        setIsSearchEnabled(false);
    }
  }, [text]);

  const toggleYoutube = () => {
      setIsYoutubeEnabled(!isYoutubeEnabled);
      if (!isYoutubeEnabled) setIsSearchEnabled(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading && onStop) {
        onStop();
        return;
    }
    if ((!text.trim() && !selectedFile) || isLoading) return;
    
    onSend(text, selectedFile || undefined, isSearchEnabled, isYoutubeEnabled);
    
    setText('');
    setSelectedFile(null);
    setPreviewUrl(null);
    setIsYoutubeEnabled(false); 
    setIsSearchEnabled(false); // Reset search after send
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  const handleModelSelect = (modelId: string) => {
    onSettingsChange({
        ...settings,
        activeModelProvider: 'puter', 
        puterModelId: modelId
    });
    setShowModelMenu(false);
  };

  const handleTemplateSelect = (prompt: string) => {
      setText(prompt);
      setShowTemplates(false);
  };

  // --- UPDATED MODEL LIST PER USER REQUEST ---
  const PUTER_MODELS = [
      { 
          id: 'gemini-3-flash-preview', 
          label: 'Gemini 3 Flash', 
          icon: Zap, 
          color: 'text-amber-400',
          bgColor: 'bg-amber-400/10', 
          desc: 'High Speed',
          badge: 'Fast'
      },
      { 
          id: 'gemini-3-pro-preview', 
          label: 'Gemini 3 Pro', 
          icon: BrainCircuit, 
          color: 'text-blue-400', 
          bgColor: 'bg-blue-400/10',
          desc: 'Reasoning',
          badge: 'Smart'
      },
      { 
          id: 'gpt-5.2', 
          label: 'GPT-5.2', 
          icon: Sparkles, 
          color: 'text-purple-400', 
          bgColor: 'bg-purple-400/10',
          desc: 'Creative' 
      },
      { 
          id: 'gpt-5.2-pro', 
          label: 'GPT-5.2 Pro', 
          icon: Beaker, 
          color: 'text-emerald-400', 
          bgColor: 'bg-emerald-400/10',
          desc: 'Advanced' 
      },
  ];

  // Default to Gemini 3 Flash if the saved model isn't in the new list
  const activeModel = PUTER_MODELS.find(m => m.id === settings.puterModelId) || PUTER_MODELS[0];
  const ActiveIcon = activeModel.icon;

  const containerClasses = isHome 
    ? "w-full max-w-3xl mx-auto px-4 mt-8 relative z-30" 
    : "fixed bottom-0 right-0 left-0 lg:left-[280px] z-50 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] flex justify-center pointer-events-none";

  // Base classes
  let borderClasses = "shadow-2xl shadow-black/50 border-[var(--border-color)] bg-[var(--bg-card)]";
  
  if (isHome) {
      borderClasses = "ring-1 ring-orange-500/20 shadow-[0_0_40px_rgba(234,88,12,0.05)] bg-[var(--bg-card)] border-[var(--border-color)]";
  }

  // Active Search Override - Blue Stroke
  if (isSearchEnabled) {
      borderClasses = "ring-2 ring-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.3)] bg-[var(--bg-card)] border-blue-500 transition-all duration-300";
  }

  const isButtonActive = (text.trim().length > 0 || selectedFile !== null) || isLoading;

  return (
    <div className={containerClasses}>
      <div className={`pointer-events-auto w-full max-w-3xl border rounded-[2rem] p-3 md:p-4 transition-all duration-300 flex flex-col ${borderClasses}`}>
        
        {previewUrl && (
          <div className="mb-4 px-2 animate-reveal">
             <div className="relative inline-block group">
                <img src={previewUrl} alt="Preview" className="h-24 md:h-32 rounded-xl border border-zinc-700 object-cover bg-zinc-900" />
                <button onClick={clearFile} className="absolute -top-2 -right-2 bg-zinc-800 text-zinc-400 hover:text-white hover:bg-red-900 rounded-full p-1 border border-zinc-700 shadow-lg"><X size={14} /></button>
             </div>
          </div>
        )}

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholderText || (isSearchEnabled ? "Search the web..." : "Ask anything...")}
          className="w-full bg-transparent text-[var(--text-primary)] px-3 py-2 resize-none focus:outline-none min-h-[50px] max-h-[150px] placeholder-zinc-600 font-sans text-sm md:text-base scrollbar-thin scrollbar-thumb-zinc-700"
          rows={1}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
        />

        <div className="flex items-center justify-between mt-2 pl-1">
          <div className="flex items-center gap-0.5 md:gap-1 relative">
            
            {/* Template Button */}
            <div className="relative">
                <button 
                    onClick={() => setShowTemplates(!showTemplates)}
                    className={`p-2 rounded-full hidden md:block transition-colors ${showTemplates ? 'text-[var(--accent-color)] bg-zinc-800' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'}`} 
                    title="Templates"
                >
                    <Layout size={18} />
                </button>
                {showTemplates && (
                     <>
                        <div className="fixed inset-0 z-40" onClick={() => setShowTemplates(false)} />
                        <div className="absolute bottom-full left-0 mb-3 w-56 bg-[#121212] border border-zinc-800 rounded-xl shadow-2xl overflow-hidden z-50 animate-reveal flex flex-col p-1">
                             <div className="px-3 py-2 text-[10px] font-bold text-zinc-500 uppercase tracking-widest bg-zinc-900/50 mb-1 rounded-t-lg">
                                Quick Starters
                             </div>
                             {TEMPLATES.map((t, i) => (
                                 <button
                                    key={i}
                                    onClick={() => handleTemplateSelect(t.prompt)}
                                    className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-medium flex items-center gap-3 transition-colors"
                                 >
                                    <t.icon size={14} className="text-[var(--accent-color)]" />
                                    {t.label}
                                 </button>
                             ))}
                        </div>
                     </>
                )}
            </div>

            <button className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-full" onClick={() => fileInputRef.current?.click()} disabled={isLoading}><Paperclip size={18} /></button>
            <button className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-full" onClick={() => fileInputRef.current?.click()} disabled={isLoading}><Camera size={18} /></button>
            
            {/* Search Button - Controls the blue ring state */}
            <button 
                onClick={() => setIsSearchEnabled(!isSearchEnabled)} 
                className={`p-2 rounded-full transition-all duration-300 ${isSearchEnabled ? 'text-blue-400 bg-blue-500/10' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'}`} 
                disabled={isLoading}
                title="Search Web"
            >
                <Globe size={18} />
            </button>
            
            <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileSelect} accept="image/*" />
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            {/* Puter Model Selector */}
            <div className="relative">
              <button 
                onClick={() => setShowModelMenu(!showModelMenu)}
                disabled={isLoading}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-700/50 text-xs font-medium text-zinc-300 transition-colors disabled:opacity-50"
              >
                <ActiveIcon size={12} className={activeModel.color} />
                {activeModel.label}
                <ChevronDown size={12} className="text-zinc-500" />
              </button>
              
              {showModelMenu && !isLoading && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowModelMenu(false)} />
                  <div className="absolute bottom-full right-0 mb-3 w-64 bg-[#121212] border border-zinc-800 rounded-xl shadow-2xl overflow-hidden z-50 animate-reveal flex flex-col p-1">
                     <div className="px-3 py-2 text-[10px] font-bold text-zinc-500 uppercase tracking-widest bg-zinc-900/50 mb-1 rounded-t-lg">
                        Select Intelligence
                     </div>
                    {PUTER_MODELS.map(model => (
                         <button 
                            key={model.id}
                            onClick={() => handleModelSelect(model.id)}
                            className={`w-full text-left px-3 py-3 rounded-lg transition-all flex items-start gap-3 group relative overflow-hidden ${settings.puterModelId === model.id ? 'bg-zinc-800' : 'hover:bg-zinc-900'}`}
                         >
                            <div className={`p-2 rounded-lg ${model.bgColor} ${model.color} shrink-0`}>
                                <model.icon size={16} />
                            </div>
                            <div className="flex flex-col gap-0.5 z-10">
                                <span className={`text-xs font-bold ${settings.puterModelId === model.id ? 'text-white' : 'text-zinc-300'}`}>
                                    {model.label}
                                </span>
                                <span className="text-[10px] text-zinc-500">
                                    {model.desc}
                                </span>
                            </div>
                            {model.badge && (
                                <span className="absolute top-2 right-2 text-[8px] font-bold bg-amber-500/20 text-amber-500 px-1.5 py-0.5 rounded uppercase tracking-wider">
                                    {model.badge}
                                </span>
                            )}
                            {settings.puterModelId === model.id && (
                                <div className="absolute inset-y-0 right-0 w-1 bg-orange-500/50" />
                            )}
                         </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {!isLoading && onRetry && (
               <button onClick={onRetry} className="w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 border border-zinc-700"><RotateCcw size={18} /></button>
            )}

            <button
              onClick={(e) => handleSubmit(e as any)}
              disabled={!isButtonActive}
              className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
                !isButtonActive ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed' 
                : isLoading ? 'bg-zinc-100 hover:bg-white text-black shadow-lg animate-pulse'
                : (isSearchEnabled ? 'bg-blue-600 hover:bg-blue-500' : 'bg-orange-600 hover:bg-orange-500') + ' text-black shadow-lg'
              }`}
            >
              {isLoading ? <Square size={16} fill="currentColor" /> : <ArrowUp size={20} strokeWidth={2.5} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InputArea;
