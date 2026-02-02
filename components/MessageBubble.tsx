
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Message, Sender, AppSettings } from '../types';
import { CheckCircle, Share2, MoreHorizontal, Download, Cpu, AlertCircle, Image as ImageIcon, Sparkles, ChevronRight, Info, ChevronDown, ChevronUp } from 'lucide-react';
import MermaidDiagram from './MermaidDiagram';

interface Props {
  message: Message;
  settings?: AppSettings;
  onExport?: () => void;
  onSuggestionClick?: (suggestion: string) => void;
}

const MessageBubble: React.FC<Props> = ({ message, onExport, onSuggestionClick }) => {
  const isBot = message.sender === Sender.Bot;
  const [showVerificationDetails, setShowVerificationDetails] = useState(false);

  const downloadVisual = (svgContent: string, id: string) => {
    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gpai-visual-${id}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'GPAI Solution',
        text: message.content.substring(0, 100) + '...',
      }).catch(console.error);
    } else {
      // Fallback to clipboard
      navigator.clipboard.writeText(message.content);
      alert('Solution copied to clipboard!');
    }
  };

  if (!isBot) {
    return (
      <div className="space-y-4 animate-reveal print:hidden">
        <div className="flex items-center justify-between">
           <div className="flex items-center gap-2 px-3 py-1 bg-[var(--bg-card)] rounded-full text-[10px] font-bold text-zinc-400 uppercase tracking-widest border border-zinc-700/50">
             GPAI Pro
           </div>
           <div className="flex items-center gap-4">
             <button className="text-zinc-600 hover:text-white transition-colors"><MoreHorizontal size={18} /></button>
           </div>
        </div>
        <div className="text-xs text-zinc-600 font-medium pl-1">{new Date(message.timestamp).toLocaleString()}</div>
        
        <div className="mt-4">
          <div className="bg-[var(--bg-sidebar)] border border-zinc-800/50 rounded-[2rem] rounded-tl-sm p-6 md:p-8 relative shadow-sm">
            
            {/* Display User Attached Image if present */}
            {message.attachmentUrl && (
              <div className="mb-6 rounded-xl overflow-hidden border border-zinc-800 bg-[var(--bg-card)]">
                 <div className="px-4 py-2 bg-[var(--bg-main)] border-b border-zinc-800 flex items-center gap-2 text-xs text-zinc-400">
                    <ImageIcon size={14} /> Attached Image
                 </div>
                 <img 
                    src={message.attachmentUrl} 
                    alt="User Attachment" 
                    className="w-full max-h-[400px] object-contain" 
                 />
              </div>
            )}

            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">Problem Statement</h3>
            <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]} className="text-base md:text-lg leading-relaxed text-[var(--text-primary)]">
              {message.content}
            </ReactMarkdown>
          </div>
        </div>
      </div>
    );
  }

  // Thinking State Skeleton
  if (message.isThinking && !message.content) {
    return (
        <div className="space-y-6 animate-pulse mt-8 pl-4 border-l-2 border-orange-500/20">
             <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center">
                    <Cpu size={16} className="text-orange-500 animate-spin-slow" />
                 </div>
                 <span className="text-sm font-medium text-orange-500/80 animate-pulse">Analyzing problem structure...</span>
             </div>
             <div className="space-y-3 max-w-2xl">
                 <div className="h-4 bg-zinc-800/50 rounded w-3/4"></div>
                 <div className="h-4 bg-zinc-800/50 rounded w-full"></div>
                 <div className="h-4 bg-zinc-800/50 rounded w-5/6"></div>
                 <div className="h-4 bg-zinc-800/50 rounded w-1/2"></div>
             </div>
        </div>
    );
  }

  // Helper to detect and render mermaid blocks and SVG
  const renderContent = () => {
    return (
      <ReactMarkdown 
        remarkPlugins={[remarkMath]} 
        rehypePlugins={[rehypeKatex]}
        components={{
          code({node, inline, className, children, ...props}: any) {
            const match = /language-(\w+)/.exec(className || '');
            const codeContent = String(children).replace(/\n$/, '');

            if (!inline && match && match[1] === 'mermaid') {
              return <MermaidDiagram chart={codeContent} />;
            }

            // Detect and render SVG/XML blocks that contain SVG code
            if (!inline && match && (match[1] === 'svg' || match[1] === 'xml')) {
              if (codeContent.trim().startsWith('<svg')) {
                 return (
                    <div className="relative group my-8">
                       <div className="flex items-center justify-between bg-zinc-800/50 rounded-t-xl px-4 py-2 border border-zinc-800 border-b-0">
                           <span className="text-[10px] font-mono text-zinc-400">GENERATED VISUAL</span>
                           <button 
                             onClick={() => downloadVisual(codeContent, message.id)}
                             className="text-[10px] flex items-center gap-1 text-zinc-400 hover:text-white transition-colors"
                           >
                              <Download size={12} /> Save
                           </button>
                       </div>
                       <div 
                         className="bg-[#18181b] p-4 rounded-b-xl border border-zinc-800 overflow-x-auto flex justify-center"
                         dangerouslySetInnerHTML={{ __html: codeContent }}
                       />
                    </div>
                 );
              }
            }

            return !inline ? (
              <div className="relative group my-6">
                 <div className="absolute top-0 right-0 px-3 py-1.5 text-[10px] text-zinc-400 bg-zinc-800 rounded-bl-lg border-l border-b border-zinc-700 font-mono">
                   {match ? match[1] : 'code'}
                 </div>
                 <code className={`${className} block bg-[#0e0e10] p-4 rounded-xl text-sm font-mono overflow-x-auto text-zinc-300 border border-zinc-800 shadow-inner`} {...props}>
                  {children}
                 </code>
              </div>
            ) : (
              <code className="bg-zinc-800/80 px-1.5 py-0.5 rounded text-sm font-mono text-orange-200 border border-zinc-700/50" {...props}>
                {children}
              </code>
            );
          },
          // Font Serif class applied here will inherit to headers, but we set it explicitly in the main wrapper too
          h1: ({node, ...props}) => <h1 className="text-3xl font-bold text-[var(--text-primary)] mt-12 mb-6 pt-10 border-t border-[var(--border-color)] first:mt-0 first:pt-0 first:border-0" {...props} />,
          h2: ({node, ...props}) => <h2 className="text-xl font-bold text-[var(--text-primary)] mt-10 mb-4 flex items-center gap-2 before:content-[''] before:block before:w-1 before:h-6 before:bg-orange-500 before:rounded-full" {...props} />,
          h3: ({node, ...props}) => <h3 className="text-lg font-bold text-[var(--text-primary)] mt-8 mb-3" {...props} />,
          p: ({node, ...props}) => <p className="text-base md:text-lg leading-relaxed text-[var(--text-secondary)] mb-6" {...props} />,
          ul: ({node, ...props}) => <ul className="list-disc pl-6 space-y-2 mb-8 text-[var(--text-secondary)] marker:text-orange-500" {...props} />,
          ol: ({node, ...props}) => <ol className="list-decimal pl-6 space-y-4 mb-8 text-[var(--text-secondary)] marker:text-zinc-500 marker:font-bold" {...props} />,
          li: ({node, ...props}) => <li className="text-base md:text-lg pl-2" {...props} />,
          blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-orange-600/50 pl-6 py-2 my-8 bg-[var(--bg-card)] rounded-r-xl italic text-zinc-300" {...props} />,
          table: ({node, ...props}) => <div className="overflow-x-auto my-8 rounded-xl border border-[var(--border-color)]"><table className="w-full border-collapse text-left" {...props} /></div>,
          th: ({node, ...props}) => <th className="border-b border-[var(--border-color)] p-4 font-bold text-white bg-[var(--bg-card)] text-sm uppercase tracking-wider" {...props} />,
          td: ({node, ...props}) => <td className="border-b border-zinc-800/50 p-4 text-zinc-400 text-sm" {...props} />,
        }}
      >
        {message.content}
      </ReactMarkdown>
    );
  };

  return (
    <div className="space-y-2 animate-reveal group">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-transparent group-hover:border-[var(--border-color)] transition-colors print:border-black pt-2">
        <h3 className="text-sm font-bold text-zinc-500 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
            GPAI
        </h3>
        <span className="text-[10px] text-zinc-700">{new Date(message.timestamp).toLocaleTimeString()}</span>
      </div>

      {/* Content Body */}
      <div className="space-y-8 print:text-black px-1 md:px-2 min-h-[100px] font-serif">
        {renderContent()}
      </div>

      {/* Footer: Suggestions + Status + Actions */}
      <div className="pt-8 pb-4 border-t border-[var(--border-color)]/50 mt-8 print:hidden">
         {/* Highlighted Suggestions Section */}
         {message.suggestions && message.suggestions.length > 0 && (
            <div className="mb-6">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-500 uppercase tracking-widest mb-3">
                   <Sparkles size={12} /> Next Steps
                </div>
                <div className="grid gap-2">
                    {message.suggestions.map((suggestion, idx) => (
                        <button
                          key={idx}
                          onClick={() => onSuggestionClick && onSuggestionClick(suggestion)}
                          className="w-full text-left p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-orange-500/50 hover:bg-zinc-800/50 transition-all text-sm text-[var(--text-secondary)] hover:text-white flex items-center justify-between group/btn"
                        >
                           <span>{suggestion}</span>
                           <ChevronRight size={14} className="opacity-0 group-hover/btn:opacity-100 text-orange-500 transition-opacity" />
                        </button>
                    ))}
                </div>
            </div>
         )}

         {/* Action Bar */}
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
             {/* Verification Status (Clickable) */}
             <div className="flex items-start flex-col gap-2">
                 {message.verificationLog ? (
                    <button 
                      onClick={() => setShowVerificationDetails(!showVerificationDetails)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
                        message.isVerified 
                        ? 'bg-green-950/20 border-green-900/30 text-green-500 hover:bg-green-900/30' 
                        : 'bg-red-950/20 border-red-900/30 text-red-400 hover:bg-red-900/30'
                      }`}
                    >
                        {message.isVerified ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
                        {message.isVerified ? "Verified Solution" : "Review Recommended"}
                        {showVerificationDetails ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                 ) : (
                    <div className="flex items-center gap-2 px-3 py-1.5 text-zinc-500 text-xs font-medium">
                        <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-ping"></div> Verifying logic...
                    </div>
                 )}
                 
                 {/* Expanded Details Panel */}
                 {showVerificationDetails && message.verificationLog && (
                    <div className="mt-2 p-3 bg-zinc-900/80 border border-zinc-800 rounded-xl text-xs max-w-md animate-reveal">
                        <div className="flex items-center gap-2 text-zinc-400 mb-2 font-bold uppercase tracking-wider">
                           <Info size={12} /> Audit Log
                        </div>
                        <p className="text-zinc-300 mb-2 leading-relaxed">
                            <span className="text-zinc-500">Reasoning:</span> {message.verificationLog.reason}
                        </p>
                        <p className="text-zinc-600 font-mono text-[10px]">
                           Timestamp: {new Date(message.verificationLog.timestamp).toLocaleTimeString()}
                        </p>
                    </div>
                 )}
             </div>

             {/* Actions Group */}
             <div className="flex items-center gap-3">
                 <button 
                    onClick={handleShare}
                    className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-medium hover:text-white hover:border-zinc-700 transition-colors"
                 >
                    <Share2 size={14} /> Share
                 </button>
                 
                 {onExport && (
                    <button 
                      onClick={onExport}
                      className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-medium hover:text-white hover:border-zinc-700 transition-colors"
                    >
                      <Download size={14} /> Download PDF
                    </button>
                 )}
             </div>
         </div>
      </div>
    </div>
  );
};

export default MessageBubble;
