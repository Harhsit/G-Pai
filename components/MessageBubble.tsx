import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Message, Sender, AppSettings, SidebarMode } from '../types';
import { CheckCircle, Share2, Download, Cpu, Image as ImageIcon, Sparkles, ChevronRight, Copy, Check, Terminal, Circle, LayoutTemplate, MousePointerClick, BrainCircuit, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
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
        // We use a simple heuristic: Does it have a closing bracket recently?
        const trimmed = code.trim();
        
        // If it's the final update (streaming done), definitely update
        // During stream, debounce slightly
        const timeout = setTimeout(() => {
             // Basic validation to prevent breaking the DOM with half-tags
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

// Robust file extraction logic
const extractCodeFiles = (markdown: string) => {
    const files: { name: string, language: string, content: string }[] = [];
    const codeBlockRegex = /```(\w+)?\s*([\s\S]*?)(?:```|$)/g;
    
    let match;
    let fileCounter = 1;

    while ((match = codeBlockRegex.exec(markdown)) !== null) {
        if (match[0].length === 0) {
            codeBlockRegex.lastIndex++;
            continue;
        }

        const lang = (match[1] || 'text').toLowerCase();
        const content = match[2].trim();
        
        if (!content || lang === 'mermaid' || lang === 'svg' || lang === 'text' || lang === 'xml') continue;

        let name = `file_${fileCounter}.${lang === 'javascript' ? 'js' : lang}`;
        const firstLine = content.split('\n')[0].trim();
        const nameMatch = firstLine.match(/(?:filename:|file:|name:)\s*([^\s<*]+)/i) || 
                          firstLine.match(/<!--\s*([^\s]+)\s*-->/) ||
                          firstLine.match(/\/\/\s*([^\s]+)/) ||
                          firstLine.match(/\/\*\s*(?:filename:|file:|name:)?\s*([^\s*]+)\s*\*\//i);
        
        if (nameMatch && nameMatch[1]) {
            let detectedName = nameMatch[1].replace(/-->|\*\/|:$/, '').trim();
            if (detectedName.length < 40 && /^[a-zA-Z0-9._-]+$/.test(detectedName)) {
                name = detectedName;
            }
        } else {
             if (lang === 'html' && !files.some(f => f.name === 'index.html')) name = 'index.html';
             else if (lang === 'css' && !files.some(f => f.name === 'styles.css')) name = 'styles.css';
             else if ((lang === 'js' || lang === 'javascript') && !files.some(f => f.name === 'script.js')) name = 'script.js';
        }

        if (!files.some(f => f.content === content && f.name === name)) {
             files.push({ name, language: lang, content });
             fileCounter++;
        }
    }
    return files;
};

// FIX: Normalize LaTeX to ensure Remark-Math picks it up
const normalizeMath = (content: string) => {
    return content
        // Convert \[ ... \] to $$ ... $$
        .replace(/\\\[([\s\S]*?)\\\]/g, '$$$$$1$$$$')
        // Convert \( ... \) to $ ... $
        .replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$')
        // Fix issues where models output ( F = ma ) with parenthesis but meant math
        .replace(/(\n|^)\s*\(\s*([a-zA-Z]\s*=\s*.*?)\s*\)\s*(\n|$)/g, '$1$$$$$2$$$$$3');
};

const ThinkingAnimation = () => {
    const phrases = [
        "Analyzing Query...",
        "Identifying Key Constraints...",
        "Searching Knowledge Base...",
        "Designing Architecture...",
        "Calculating Parameters...",
        "Formatting Output..."
    ];
    const [index, setIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setIndex((prev) => (prev + 1) % phrases.length);
        }, 1500); // Rotate every 1.5 seconds
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="pl-4 py-6 animate-reveal">
           <div className="flex items-center gap-3">
               <div className="flex items-center gap-1">
                   <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                   <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                   <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce"></span>
               </div>
               <span className="text-sm font-mono text-zinc-500 animate-pulse">{phrases[index]}</span>
           </div>
        </div>
    );
};

const MessageBubble: React.FC<Props> = ({ message, settings, onExport, onSuggestionClick, isStreaming, chatMode }) => {
  const isBot = message.sender === Sender.Bot;
  const [showVerificationDetails, setShowVerificationDetails] = useState(false);
  const [isCanvasOpen, setIsCanvasOpen] = useState(false);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: 'GPAI Solution', text: message.content.substring(0, 100) + '...' }).catch(console.error);
    } else {
      navigator.clipboard.writeText(message.content);
      alert('Copied to clipboard!');
    }
  };

  // --- USER MESSAGE ---
  if (!isBot) {
    return (
      <div className="space-y-4 animate-reveal print:hidden">
        <div className="flex items-center justify-between">
           <div className="flex items-center gap-2 px-3 py-1 bg-[var(--bg-card)] rounded-full text-[10px] font-bold text-zinc-400 uppercase tracking-widest border border-zinc-700/50">User</div>
        </div>
        <div className="mt-4">
          <div className="bg-[var(--bg-sidebar)] border border-zinc-800/50 rounded-[2rem] rounded-tl-sm p-6 md:p-8 relative shadow-sm">
            {message.attachmentUrl && (
              <div className="print-user-image mb-6 rounded-xl overflow-hidden border border-zinc-800 bg-[var(--bg-card)]">
                 <div className="px-4 py-2 bg-[var(--bg-main)] border-b border-zinc-800 flex items-center gap-2 text-xs text-zinc-400">
                    <ImageIcon size={14} /> Attached Image
                 </div>
                 <img src={message.attachmentUrl} alt="User Attachment" className="w-full max-h-[400px] object-contain" />
              </div>
            )}
            <div className="print-user-text">
                <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]} className="text-base md:text-lg leading-relaxed text-[var(--text-primary)]">
                  {message.content}
                </ReactMarkdown>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- BOT THINKING STATE ---
  if (message.isThinking && !message.content) {
     // Return the animated thinking state
     return <ThinkingAnimation />;
  }

  const pollinationsKey = (settings?.pollinationsApiSource === 'custom' && settings?.pollinationsApiKey) 
    ? settings.pollinationsApiKey 
    : POLLINATIONS_API_KEY;

  const normalizedContent = normalizeMath(message.content);

  // OPTIMIZED IMAGE REGEX (Matches loosely spaced tags)
  const processedContent = normalizedContent.replace(
      /:::image\s*\{[\s\S]*?prompt\s*=\s*(["'])(.*?)\1[\s\S]*?\}:::/g, 
      (match, quote, prompt) => {
         const width = 1024;
         const height = 768;
         const seed = Math.floor(Math.random() * 100000);
         // Build Pollinations URL
         let url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&model=flux&nologo=true&seed=${seed}`;
         
         if (pollinationsKey) {
             url += `&api_key=${pollinationsKey}`;
         }

         return `\n\n![${prompt}](${url})\n\n`;
      }
  );

  const extractedFiles = extractCodeFiles(processedContent);
  const isProject = extractedFiles.length > 0 && extractedFiles.some(f => 
      ['html', 'css', 'js', 'javascript', 'ts', 'tsx', 'jsx', 'py', 'json'].includes(f.language) || 
      f.name.includes('.')
  );
  
  // DETERMINE STYLE BASED ON MODE
  const isNoteMode = chatMode === SidebarMode.Note;
  const containerClass = isNoteMode 
      ? "paper-note text-[#2c3e50] font-hand" // Handwritten Note Style
      : "print:text-black px-1 md:px-2 min-h-[100px] font-serif"; // Default Dark Mode Style

  return (
    <div className="space-y-2 animate-reveal group">
      <div className="flex items-center justify-between pb-2 border-b border-transparent group-hover:border-[var(--border-color)] transition-colors print:border-black pt-2">
        <h3 className="text-sm font-bold text-zinc-500 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
            G-Pai
        </h3>
        <span className="text-[10px] text-zinc-700">{new Date(message.timestamp).toLocaleTimeString()}</span>
      </div>

      <div className={containerClass}>
        <div className="print-ai-text">
          <ReactMarkdown 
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
    
                // IMPROVED SVG DETECTION: Checks xml, html, and svg language tags
                const isSvg = !inline && (
                    (lang === 'svg' || lang === 'xml' || lang === 'html') &&
                    (trimmedContent.startsWith('<svg') || trimmedContent.includes('xmlns="http://www.w3.org/2000/svg"'))
                );
    
                if (isSvg) {
                     return <LiveSVG code={codeContent} />;
                }
    
                const isProjectFile = !inline && (
                    ['html', 'css', 'js', 'javascript', 'ts', 'tsx', 'jsx', 'py', 'json'].includes(lang)
                );
                
                if (isProject && isProjectFile) {
                    return null; 
                }

                // If in Note Mode, code blocks should look like code in a notebook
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
                        <CopyButton text={codeContent} />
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
              h1: ({node, ...props}) => <h1 className={isNoteMode ? "text-3xl text-zinc-900 border-b border-red-200 mb-4" : "text-3xl font-bold text-[var(--text-primary)] mt-12 mb-6 pt-10 border-t border-[var(--border-color)] first:mt-0 first:pt-0 first:border-0"} {...props} />,
              h2: ({node, ...props}) => <h2 className={isNoteMode ? "text-2xl text-zinc-800 mt-6 mb-2 underline decoration-red-300" : "text-xl font-bold text-[var(--text-primary)] mt-10 mb-4 flex items-center gap-2 before:content-[''] before:block before:w-1 before:h-6 before:bg-orange-500 before:rounded-full"} {...props} />,
              h3: ({node, ...props}) => <h3 className={isNoteMode ? "text-xl text-zinc-800 mt-4 mb-2 font-bold" : "text-lg font-bold text-[var(--text-primary)] mt-8 mb-3"} {...props} />,
              p: ({node, ...props}) => <p className={isNoteMode ? "mb-0" : "text-base md:text-lg leading-relaxed text-[var(--text-secondary)] mb-6"} {...props} />,
              ul: ({node, ...props}) => <ul className={isNoteMode ? "list-disc pl-5" : "list-disc pl-6 space-y-2 mb-8 text-[var(--text-secondary)] marker:text-orange-500"} {...props} />,
              ol: ({node, ...props}) => <ol className={isNoteMode ? "list-decimal pl-5" : "list-decimal pl-6 space-y-4 mb-8 text-[var(--text-secondary)] marker:text-zinc-500 marker:font-bold"} {...props} />,
              li: ({node, ...props}) => <li className={isNoteMode ? "pl-1" : "text-base md:text-lg pl-2"} {...props} />,
              blockquote: ({node, ...props}) => <blockquote className={isNoteMode ? "border-l-4 border-blue-400 pl-4 py-1 my-4 italic text-gray-600 bg-blue-50/50" : "border-l-4 border-orange-600/50 pl-6 py-2 my-8 bg-[var(--bg-card)] rounded-r-xl italic text-zinc-300"} {...props} />,
              table: ({node, ...props}) => <div className={isNoteMode ? "overflow-x-auto my-4 border border-gray-400" : "overflow-x-auto my-8 rounded-xl border border-[var(--border-color)]"}><table className="w-full border-collapse text-left" {...props} /></div>,
              th: ({node, ...props}) => <th className={isNoteMode ? "border-b border-gray-400 p-2 font-bold text-black bg-gray-200" : "border-b border-[var(--border-color)] p-4 font-bold text-white bg-[var(--bg-card)] text-sm uppercase tracking-wider"} {...props} />,
              td: ({node, ...props}) => <td className={isNoteMode ? "border-b border-gray-200 p-2 text-black" : "border-b border-zinc-800/50 p-4 text-zinc-400 text-sm"} {...props} />,
            }}
          >
            {processedContent}
          </ReactMarkdown>

          {/* PROJECT CANVAS CARD */}
          {isProject && (
              <div className="mt-8">
                  <button 
                    onClick={() => setIsCanvasOpen(true)}
                    className="w-full md:w-auto group relative flex items-center gap-4 bg-[#121212] border border-zinc-800 rounded-2xl p-4 hover:border-orange-500/50 transition-all shadow-xl hover:shadow-orange-900/10 text-left overflow-hidden z-10"
                  >
                      <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <div className="w-12 h-12 bg-zinc-900 rounded-xl flex items-center justify-center border border-zinc-800 group-hover:bg-orange-950/30 group-hover:border-orange-900/50 group-hover:text-orange-500 text-zinc-400 transition-colors z-10">
                          <LayoutTemplate size={24} />
                      </div>
                      <div className="flex-1 z-10">
                          <h4 className="text-sm font-bold text-white group-hover:text-orange-400 transition-colors flex items-center gap-2">
                              Project Files Ready
                              {isStreaming && <span className="flex w-2 h-2 bg-orange-500 rounded-full animate-pulse"></span>}
                          </h4>
                          <p className="text-xs text-zinc-500 mt-1">
                              {extractedFiles.length} file{extractedFiles.length !== 1 ? 's' : ''} generated (Hidden from chat).
                          </p>
                      </div>
                      <div className="z-10 bg-zinc-900 p-2 rounded-lg border border-zinc-800 text-zinc-500 group-hover:text-white group-hover:border-zinc-700 transition-all">
                          <MousePointerClick size={16} />
                      </div>
                  </button>
                  {isCanvasOpen && <CodeWorkspace files={extractedFiles} onClose={() => setIsCanvasOpen(false)} />}
              </div>
          )}
        </div>
      </div>
      
      {/* Suggestions and Footer */}
      <div className="pt-8 pb-4 border-t border-[var(--border-color)]/50 mt-8 print:hidden">
         {message.suggestions && message.suggestions.length > 0 && !isStreaming && (
            <div className="mb-6 animate-reveal">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-500 uppercase tracking-widest mb-3">
                   <Sparkles size={12} /> Next Steps
                </div>
                <div className="grid gap-2">
                    {message.suggestions.map((suggestion, idx) => (
                        <button key={idx} onClick={() => onSuggestionClick && onSuggestionClick(suggestion)} className="w-full text-left p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-orange-500/50 hover:bg-zinc-800/50 transition-all text-sm text-[var(--text-secondary)] hover:text-white flex items-center justify-between group/btn">
                           <span>{suggestion}</span><ChevronRight size={14} className="opacity-0 group-hover/btn:opacity-100 text-orange-500 transition-opacity" />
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
    </div>
  );
};

export default MessageBubble;