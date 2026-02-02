
import React, { useState, useRef } from 'react';
import { ArrowUp, Camera, Paperclip, Globe, ChevronDown, Layout, X, Image as ImageIcon } from 'lucide-react';

interface Props {
  onSend: (text: string, image?: File, useSearch?: boolean) => void;
  disabled: boolean;
  placeholderText?: string;
  isHome?: boolean;
}

const InputArea: React.FC<Props> = ({ onSend, disabled, placeholderText, isHome }) => {
  const [text, setText] = useState('');
  const [isSearchEnabled, setIsSearchEnabled] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!text.trim() && !selectedFile) || disabled) return;
    onSend(text, selectedFile || undefined, isSearchEnabled);
    setText('');
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      
      // Create preview
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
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

  // Base classes for the container
  const containerClasses = isHome 
    ? "w-full max-w-3xl mx-auto px-4 mt-8 relative z-30" 
    : "fixed bottom-0 left-0 right-0 z-50 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] flex justify-center pointer-events-none lg:pl-[280px]";

  // Dynamic border classes with CSS variables
  const borderClasses = isSearchEnabled 
    ? "ring-2 ring-blue-500 border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.3)] bg-[var(--bg-card)]" 
    : isHome 
        ? "ring-1 ring-orange-500/20 shadow-[0_0_40px_rgba(234,88,12,0.05)] bg-[var(--bg-card)] border-[var(--border-color)]" 
        : "shadow-2xl shadow-black/50 border-[var(--border-color)] bg-[var(--bg-card)]";

  const isButtonActive = (text.trim().length > 0 || selectedFile !== null) && !disabled;

  return (
    <div className={containerClasses}>
      <div className={`pointer-events-auto w-full max-w-3xl border rounded-[2rem] p-3 md:p-4 transition-all duration-300 flex flex-col ${borderClasses}`}>
        
        {/* Image Preview Area - Above Input */}
        {previewUrl && (
          <div className="mb-4 px-2 animate-reveal">
             <div className="relative inline-block group">
                <img 
                    src={previewUrl} 
                    alt="Preview" 
                    className="h-24 md:h-32 rounded-xl border border-zinc-700 object-cover bg-zinc-900" 
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center">
                    <span className="text-xs text-white font-medium">{selectedFile?.name}</span>
                </div>
                <button 
                    onClick={clearFile} 
                    className="absolute -top-2 -right-2 bg-zinc-800 text-zinc-400 hover:text-white hover:bg-red-900 rounded-full p-1 border border-zinc-700 shadow-lg transition-colors"
                >
                    <X size={14} />
                </button>
             </div>
          </div>
        )}

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholderText || "Get a detailed solution..."}
          className="w-full bg-transparent text-[var(--text-primary)] px-3 py-2 resize-none focus:outline-none min-h-[50px] max-h-[150px] placeholder-zinc-600 font-sans text-sm md:text-base scrollbar-thin scrollbar-thumb-zinc-700"
          rows={1}
          onKeyDown={handleKeyDown}
        />

        <div className="flex items-center justify-between mt-2 pl-1">
          <div className="flex items-center gap-0.5 md:gap-1">
            <button className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-full transition-colors hidden md:block" title="Templates"><Layout size={18} /></button>
            <button 
                className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-full transition-colors"
                onClick={() => fileInputRef.current?.click()}
                title="Attach file"
            >
                {selectedFile ? <ImageIcon size={18} className="text-orange-500" /> : <Paperclip size={18} />}
            </button>
            <button 
                className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-full transition-colors"
                onClick={() => fileInputRef.current?.click()}
                title="Camera"
            >
                <Camera size={18} />
            </button>
            {isHome && (
              <button 
                onClick={() => setIsSearchEnabled(!isSearchEnabled)}
                className={`p-2 rounded-full transition-all duration-300 ${
                    isSearchEnabled 
                    ? 'text-blue-400 bg-blue-500/10 shadow-[0_0_10px_rgba(59,130,246,0.2)]' 
                    : 'text-zinc-500 hover:text-white hover:bg-zinc-800'
                }`}
                title="Search grounding"
              >
                <Globe size={18} />
              </button>
            )}
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                onChange={handleFileSelect} 
                accept="image/*"
            />
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <button
              onClick={(e) => handleSubmit(e as any)}
              disabled={!isButtonActive}
              className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
                !isButtonActive
                  ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed' 
                  : 'bg-orange-600 hover:bg-orange-500 text-black shadow-lg shadow-orange-900/20 transform hover:scale-105'
              }`}
            >
              <ArrowUp size={20} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
      
      {isHome && (
        <p className="text-[10px] text-zinc-600 text-center mt-4 tracking-wide w-full px-4">
          Upload up to 5 files (JPG, PNG, PDF)<br className="md:hidden"/> Max limit per file: 30MB
        </p>
      )}
    </div>
  );
};

export default InputArea;
