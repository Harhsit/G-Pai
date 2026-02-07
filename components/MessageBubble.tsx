
import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Message, Sender, AppSettings, SidebarMode } from '../types';
import { CheckCircle, Share2, Download, Cpu, Image as ImageIcon, Sparkles, ChevronRight, Copy, Check, Terminal, Circle, LayoutTemplate, MousePointerClick, BrainCircuit, Loader2, ChevronDown, ChevronUp, Play, Box } from 'lucide-react';
import MermaidDiagram from './MermaidDiagram';
import { CodeWorkspace } from './CodeWorkspace';
import { POLLINATIONS_API_KEY } from '../constants';

interface Props {
  message: Message;
  settings?: AppSettings;
  onExport?: () => void;
  onSuggestionClick?: (suggestion: string) => void;
  isStreaming?: boolean;
  chatMode?: SidebarMode;
}

// --- SMOOTH SVG COMPONENT ---
// Buffers updates to prevent flickering while the AI types
const LiveSVG = ({ code }: { code: string }) => {
    const [safeCode, setSafeCode] = useState(code);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Only update if the tag seems somewhat complete or closed to prevent partial rendering flash
        const trimmed = code.trim();
        const timeout = setTimeout(() => {
            if (trimmed.includes('<svg') && trimmed.endsWith('>')) {
                 setSafeCode(trimmed);
            }
        }, 100);

        return () => clearTimeout(timeout);
    }, [code]);

    const downloadSvg = () => {
        const blob = new Blob([safeCode], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gpai-visual-${Date.now()}.svg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="print-ai-visual relative group my-8 animate-reveal border border-zinc-800 rounded-xl overflow-hidden bg-white/5">
            <div className="flex items-center justify-between bg-zinc-900 px-4 py-2 border-b border-zinc-800">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Live Visual</span>
                <div className="flex items-center gap-2">
                    <button 
                        onClick={downloadSvg} 
                        className="p-1.5 hover:bg-zinc-800 rounded text-zinc-500 hover:text-white transition-colors" 
                        title="Download SVG"
                    >
                        <Download size={14} /> 
                    </button>
                </div>
            </div>
            {/* RENDERER */}
            <div 
                ref={containerRef}
                className="bg-white p-6 overflow-x-auto flex justify-center bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]" 
                dangerouslySetInnerHTML={{ __html: safeCode }} 
            />
        </div>
    );
};

const CopyButton: React.FC<{ text: string }> = ({ text }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={handleCopy} className="p-1.5 text-zinc-400 hover:text-white rounded-md hover:bg-zinc-700 transition-all flex items-center gap-1.5" title="Copy Code">
      {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
      {copied && <span className="text-[10px] text-green-500 font-medium">Copied</span>}
    </button>
  );
};

const RunButton: React.FC<{ code: string }> = ({ code }) => {
    const handleRun = () => {
        const blob = new Blob([code], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 5000);
    };

    return (
        <button 
            onClick={handleRun}
            className="flex items-center gap-1.5 px-2 py-1 bg-zinc-800 hover:bg-green-900/50 text-zinc-400 hover:text-green-400 rounded-md transition-all text-[10px] font-bold border border-zinc-700 hover:border-green-800"
            title="Run Code in New Tab"
        >
            <Play size={10} fill="currentColor" /> RUN PREVIEW
        </button>
    );
};

const normalizeMath = (content: string) => {
    return content
        .replace(/\\\[([\s\S]*?)\\\]/g, '$$$$$1$$$$')
        .replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$')
        .replace(/(\n|^)\s*\(\s*([a-zA-Z]\s*=\s*.*?)\s*\)\s*(\n|$)/g, '$1$$$$$2$$$$$3');
};

const ThinkingAnimation = () => {
    const phrases = ["Analyzing...", "Designing Architecture...", "Calculating...", "Generating Output..."];
    const [index, setIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setIndex((prev) => (prev + 1) % phrases.length);
        }, 1500); 
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="pl-4 py-6 animate-reveal">
           <div className="flex items-center gap-3">
               <div className="flex items-center gap-1">
                   <span className="w-1.5 h-1.5 bg-[var(--accent-color)] rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                   <span className="w-1.5 h-1.5 bg-[var(--accent-color)] rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                   <span className="w-1.5 h-1.5 bg-[var(--accent-color)] rounded-full animate-bounce"></span>
               </div>
               <span className="text-sm font-mono text-zinc-500 animate-pulse">{phrases[index]}</span>
           </div>
        </div>
    );
};

// --- PROJECT FILES PARSING ---
interface ParsedFile {
    name: string;
    language: string;
    content: string;
}

const parseProjectFiles = (sessionContent: string): ParsedFile[] => {
    const files: ParsedFile[] = [];
    const codeBlockRegex = /```(\w+)?\s*([\s\S]*?)```/g;
    let match;

    while ((match = codeBlockRegex.exec(sessionContent)) !== null) {
        const lang = match[1] || 'text';
        const content = match[2];
        
        // Try to extract filename from the first line comment
        let name = `file${files.length + 1}.${lang === 'javascript' ? 'js' : lang}`;
        const firstLineMatch = content.match(/^(?:\/\/|<!--|\/\*)\s*filename:\s*(\S+)/i);
        if (firstLineMatch) {
            name = firstLineMatch[1].replace(/-->|\*\//, '').trim();
        } else if (lang === 'html' && !files.find(f => f.language === 'html')) {
            name = 'index.html';
        } else if (lang === 'css' && !files.find(f => f.language === 'css')) {
            name = 'style.css';
        } else if ((lang === 'js' || lang === 'javascript') && !files.find(f => f.language === 'javascript')) {
            name = 'script.js';
        }

        files.push({ name, language: lang, content });
    }
    return files;
};

const MessageBubble: React.FC<Props> = ({ message, settings, onExport, onSuggestionClick, isStreaming, chatMode }) => {
  const isBot = message.sender === Sender.Bot;
  const [showVerificationDetails, setShowVerificationDetails] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [projectFiles, setProjectFiles] = useState<ParsedFile[]>([]);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: 'GPAI Solution', text: message.content.substring(0, 100) + '...' }).catch(console.error);
    } else {
      navigator.clipboard.writeText(message.content);
      alert('Copied to clipboard!');
    }
  };
  
  // Resolve bubble class based on settings
  const bubbleStyle = settings?.bubbleStyle || 'modern';
  let bubbleClass = `bubble-${bubbleStyle}`;
  
  if (!isBot) {
    return (
      <div className="flex justify-end animate-reveal print:hidden mb-6 pl-8 md:pl-24">
        <div className="flex flex-col items-end max-w-full group">
            <div className={`relative px-5 py-3 md:px-6 md:py-4 rounded-3xl rounded-tr-md shadow-sm border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-color)]/30 transition-colors`}>
                {message.attachmentUrl && (
                  <div className="mb-3 rounded-lg overflow-hidden border border-white/10 bg-black/20">
                     <div className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 border-b border-white/5 bg-black/20">
                        <ImageIcon size={12} /> Attachment
                     </div>
                     <img src={message.attachmentUrl} alt="User Attachment" className="w-full max-h-[300px] object-cover" />
                  </div>
                )}
                <div className="print-user-text">
                    <ReactMarkdown 
                        remarkPlugins={[remarkMath]} 
                        rehypePlugins={[rehypeKatex]} 
                        className="text-base md:text-[16px] leading-relaxed break-words text-zinc-200"
                        components={{
                            p: ({node, ...props}) => <p className="mb-0" {...props} />
                        }}
                    >
                      {message.content}
                    </ReactMarkdown>
                </div>
            </div>
            <div className="mt-1.5 mr-2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-[10px] text-zinc-600 font-medium">{new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
        </div>
      </div>
    );
  }

  if (message.isThinking && !message.content) {
     return <ThinkingAnimation />;
  }

  const pollinationsKey = (settings?.pollinationsApiSource === 'custom' && settings?.pollinationsApiKey) 
    ? settings.pollinationsApiKey 
    : POLLINATIONS_API_KEY;

  const normalizedContent = normalizeMath(message.content);

  // Split content by <terminal_session>
  const parts = normalizedContent.split(/(<terminal_session>[\s\S]*?<\/terminal_session>)/g);

  // OPTIMIZED IMAGE REGEX
  const processImages = (text: string) => text.replace(
      /:::image\s*\{[\s\S]*?prompt\s*=\s*(["'])(.*?)\1[\s\S]*?\}:::/g, 
      (match, quote, prompt) => {
         const width = 1024;
         const height = 768;
         const seed = Math.floor(Math.random() * 100000);
         let url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&model=flux&nologo=true&seed=${seed}`;
         if (pollinationsKey) url += `&api_key=${pollinationsKey}`;
         return `\n\n![${prompt}](${url})\n\n`;
      }
  );

  const isNoteMode = chatMode === SidebarMode.Note;
  const containerClass = isNoteMode 
      ? "paper-note text-[#2c3e50] font-hand" 
      : `print:text-black px-1 md:px-2 min-h-[100px] font-serif ${bubbleStyle === 'retro' ? 'font-mono' : ''}`;

  return (
    <div className="space-y-2 animate-reveal group">
      {/* HEADER CHANGED HERE - Just text "gpai" in serif font, no logo */}
      <div className="flex items-center justify-between pb-2 border-b border-transparent group-hover:border-[var(--border-color)] transition-colors print:border-black pt-2">
        <h3 className="text-sm font-serif font-bold text-zinc-500">
            gpai
        </h3>
        <span className="text-[10px] text-zinc-700">{new Date(message.timestamp).toLocaleTimeString()}</span>
      </div>

      <div className={containerClass}>
        <div className="print-ai-text">
          {parts.map((part, index) => {
            if (part.startsWith('<terminal_session>')) {
                const innerContent = part.replace(/<\/?terminal_session>/g, '');
                const files = parseProjectFiles(innerContent);
                
                // If we found files, render the Project Card
                if (files.length > 0) {
                    return (
                        <div key={index} className="my-8 rounded-xl border border-zinc-800 bg-[#09090b] shadow-2xl overflow-hidden relative group/terminal">
                            <div className="h-1 bg-gradient-to-r from-[var(--accent-color)] to-orange-400 w-full" />
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-zinc-900 rounded-lg flex items-center justify-center border border-zinc-800">
                                            <LayoutTemplate className="text-[var(--accent-color)]" size={20} />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-bold text-white tracking-wide">AI Terminal View</h4>
                                            <p className="text-xs text-zinc-500 font-mono">Multi-File Environment Detected</p>
                                        </div>
                                    </div>
                                    <span className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-400">
                                        {files.length} FILES
                                    </span>
                                </div>
                                
                                <div className="space-y-2 mb-6">
                                    {files.map((f, i) => (
                                        <div key={i} className="flex items-center justify-between px-3 py-2 bg-zinc-900/50 rounded border border-zinc-800/50">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-1.5 h-1.5 rounded-full ${
                                                    f.language === 'html' ? 'bg-orange-500' : 
                                                    f.language === 'css' ? 'bg-blue-500' : 'bg-yellow-500'
                                                }`} />
                                                <span className="text-xs font-mono text-zinc-300">{f.name}</span>
                                            </div>
                                            <span className="text-[10px] text-zinc-600 uppercase">{f.language}</span>
                                        </div>
                                    ))}
                                </div>

                                <button 
                                    onClick={() => {
                                        setProjectFiles(files);
                                        setShowProjectModal(true);
                                    }}
                                    className="w-full py-3 bg-zinc-100 hover:bg-white text-black rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-xl"
                                >
                                    <Play size={16} fill="currentColor" /> 
                                    OPEN TERMINAL & RUN
                                </button>
                            </div>
                        </div>
                    );
                }
                return null;
            } else {
                return (
                    <ReactMarkdown 
                        key={index}
                        remarkPlugins={[remarkMath]} 
                        rehypePlugins={[rehypeKatex]}
                        components={{
                        img: ({node, ...props}) => (
                            <div className="print-ai-visual my-8 rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900 animate-reveal">
                                <div className="px-4 py-2 bg-black/40 border-b border-zinc-800 flex items-center justify-between">
                                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                                        <Sparkles size={12} className="text-pink-500" /> AI Generated
                                    </span>
                                    <a href={props.src} target="_blank" rel="noreferrer" className="text-[10px] text-zinc-400 hover:text-white">Open Full</a>
                                </div>
                                <img {...props} className="w-full h-auto object-cover max-h-[500px]" alt={props.alt} loading="lazy" />
                            </div>
                        ),
                        code({node, inline, className, children, ...props}: any) {
                            const match = /language-(\w+)/.exec(className || '');
                            const lang = match ? match[1].toLowerCase() : '';
                            const codeContent = String(children).replace(/\n$/, '');
                            const trimmedContent = codeContent.trim();
                
                            if (!inline && lang === 'mermaid') {
                            return <div className="print-ai-visual"><MermaidDiagram chart={codeContent} /></div>;
                            }
                
                            const isSvg = !inline && (
                                (lang === 'svg' || lang === 'xml' || lang === 'html') &&
                                (trimmedContent.startsWith('<svg') || trimmedContent.includes('xmlns="http://www.w3.org/2000/svg"'))
                            );
                
                            if (isSvg) {
                                return <LiveSVG code={codeContent} />;
                            }

                            if (isNoteMode && !inline) {
                            return (
                                <div className="my-4 p-4 bg-gray-100 rounded-lg border border-gray-300 shadow-sm">
                                    <code className={`${className} block text-sm font-mono text-pink-700 whitespace-pre overflow-x-auto`} {...props}>
                                        {children}
                                    </code>
                                </div>
                            );
                            }

                            return !inline ? (
                            <div className="relative group my-6 rounded-xl overflow-hidden border border-zinc-800 shadow-2xl bg-[#1e1e1e] max-w-full">
                                <div className="flex items-center justify-between px-4 py-2 bg-[#252526] border-b border-[#333]">
                                    <div className="flex items-center gap-2">
                                    <div className="flex gap-1.5">
                                        <Circle size={10} className="fill-[#ff5f56] text-[#ff5f56]" />
                                        <Circle size={10} className="fill-[#ffbd2e] text-[#ffbd2e]" />
                                        <Circle size={10} className="fill-[#27c93f] text-[#27c93f]" />
                                    </div>
                                    <div className="ml-3 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                                        <Terminal size={12} />
                                        <span className="font-mono">{lang || 'terminal'}</span>
                                    </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {(lang === 'html' || lang === 'xml') && <RunButton code={codeContent} />}
                                        <CopyButton text={codeContent} />
                                    </div>
                                </div>
                                <div className="overflow-x-auto w-full">
                                    <code className={`${className} block p-4 text-sm font-mono leading-relaxed text-[#d4d4d4] whitespace-pre`} style={{ backgroundColor: '#1e1e1e', minWidth: '100%' }} {...props}>
                                    {children}
                                    </code>
                                </div>
                            </div>
                            ) : (
                            <code className={isNoteMode ? "bg-gray-200 px-1 rounded text-pink-700 font-mono text-sm" : "bg-zinc-800/80 px-1.5 py-0.5 rounded text-sm font-mono text-orange-200 border border-zinc-700/50"} {...props}>{children}</code>
                            );
                        },
                        // ... other markdown components (h1, h2, table, etc) ...
                        h1: ({node, ...props}) => <h1 className={isNoteMode ? "text-3xl text-zinc-900 border-b border-red-200 mb-4" : "text-3xl font-bold text-[var(--text-primary)] mt-12 mb-6 pt-10 border-t border-[var(--border-color)] first:mt-0 first:pt-0 first:border-0"} {...props} />,
                        h2: ({node, ...props}) => <h2 className={isNoteMode ? "text-2xl text-zinc-800 mt-6 mb-2 underline decoration-red-300" : "text-xl font-bold text-[var(--text-primary)] mt-10 mb-4 flex items-center gap-2 before:content-[''] before:block before:w-1 before:h-6 before:bg-[var(--accent-color)] before:rounded-full"} {...props} />,
                        h3: ({node, ...props}) => <h3 className={isNoteMode ? "text-xl text-zinc-800 mt-4 mb-2 font-bold" : "text-lg font-bold text-[var(--text-primary)] mt-8 mb-3"} {...props} />,
                        p: ({node, ...props}) => <p className={isNoteMode ? "mb-0" : "text-base md:text-lg leading-relaxed text-[var(--text-secondary)] mb-6"} {...props} />,
                        ul: ({node, ...props}) => <ul className={isNoteMode ? "list-disc pl-5" : "list-disc pl-6 space-y-2 mb-8 text-[var(--text-secondary)] marker:text-[var(--accent-color)]"} {...props} />,
                        ol: ({node, ...props}) => <ol className={isNoteMode ? "list-decimal pl-5" : "list-decimal pl-6 space-y-4 mb-8 text-[var(--text-secondary)] marker:text-zinc-500 marker:font-bold"} {...props} />,
                        li: ({node, ...props}) => <li className={isNoteMode ? "pl-1" : "text-base md:text-lg pl-2"} {...props} />,
                        blockquote: ({node, ...props}) => <blockquote className={isNoteMode ? "border-l-4 border-blue-400 pl-4 py-1 my-4 italic text-gray-600 bg-blue-50/50" : "border-l-4 border-[var(--accent-color)] pl-6 py-2 my-8 bg-[var(--bg-card)] rounded-r-xl italic text-zinc-300"} {...props} />,
                        table: ({node, ...props}) => <div className={isNoteMode ? "overflow-x-auto my-4 border border-gray-400" : "overflow-x-auto my-8 rounded-xl border border-[var(--border-color)]"}><table className="w-full border-collapse text-left" {...props} /></div>,
                        th: ({node, ...props}) => <th className={isNoteMode ? "border-b border-gray-400 p-2 font-bold text-black bg-gray-200" : "border-b border-[var(--border-color)] p-4 font-bold text-white bg-[var(--bg-card)] text-sm uppercase tracking-wider"} {...props} />,
                        td: ({node, ...props}) => <td className={isNoteMode ? "border-b border-gray-200 p-2 text-black" : "border-b border-zinc-800/50 p-4 text-zinc-400 text-sm"} {...props} />,
                        }}
                    >
                        {processImages(part)}
                    </ReactMarkdown>
                );
            }
          })}
        </div>
      </div>
      
      {/* Suggestions and Footer */}
      <div className="pt-8 pb-4 border-t border-[var(--border-color)]/50 mt-8 print:hidden">
         {/* ... suggestions ... */}
         {message.suggestions && message.suggestions.length > 0 && !isStreaming && (
            <div className="mb-6 animate-reveal">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-color)] uppercase tracking-widest mb-3">
                   <Sparkles size={12} /> Next Steps
                </div>
                <div className="grid gap-2">
                    {message.suggestions.map((suggestion, idx) => (
                        <button key={idx} onClick={() => onSuggestionClick && onSuggestionClick(suggestion)} className="w-full text-left p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-color)] hover:bg-zinc-800/50 transition-all text-sm text-[var(--text-secondary)] hover:text-white flex items-center justify-between group/btn">
                           <span>{suggestion}</span><ChevronRight size={14} className="opacity-0 group-hover/btn:opacity-100 text-[var(--accent-color)] transition-opacity" />
                        </button>
                    ))}
                </div>
            </div>
         )}
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
             <div className="flex items-start flex-col gap-2">
                 {message.verificationLog && (
                    <button onClick={() => setShowVerificationDetails(!showVerificationDetails)} className="text-left">
                       <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all border bg-green-950/20 border-green-900/30 text-green-500 hover:bg-green-900/30">
                            <CheckCircle size={14} /> Verified Solution
                       </div>
                    </button>
                 )}
             </div>
             <div className="flex items-center gap-3">
                 <button onClick={handleShare} className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-medium hover:text-white hover:border-zinc-700 transition-colors"><Share2 size={14} /> Share</button>
                 {onExport && <button onClick={onExport} className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-medium hover:text-white hover:border-zinc-700 transition-colors"><Download size={14} /> PDF</button>}
             </div>
         </div>
      </div>

      {showProjectModal && projectFiles.length > 0 && (
          <CodeWorkspace 
            files={projectFiles} 
            onClose={() => setShowProjectModal(false)} 
          />
      )}
    </div>
  );
};

export default MessageBubble;
