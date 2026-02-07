
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Play, Code, FileCode, Check, Copy, RefreshCw, X, Square, Terminal, Download, LayoutTemplate, LogOut } from 'lucide-react';

interface CodeFile {
  name: string;
  language: string;
  content: string;
}

interface Props {
  files: CodeFile[];
  onClose?: () => void;
}

export const CodeWorkspace: React.FC<Props> = ({ files, onClose }) => {
  // Default to 'preview' so it runs immediately
  const [activeTab, setActiveTab] = useState<'code' | 'preview'>('preview');
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [previewKey, setPreviewKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    if (activeFileIndex >= (files?.length || 0)) {
        setActiveFileIndex(0);
    }
  }, [files, activeFileIndex]);

  if (!mounted || typeof document === 'undefined' || !document.body) {
      return null;
  }

  const safeFiles = files && files.length > 0 ? files : [{ name: 'script.js', language: 'javascript', content: '// No code generated' }];
  const safeIndex = (activeFileIndex >= 0 && activeFileIndex < safeFiles.length) ? activeFileIndex : 0;
  const activeFile = safeFiles[safeIndex];

  const htmlFile = safeFiles.find(f => f.language === 'html' || f.name.endsWith('.html'));
  const cssFile = safeFiles.find(f => f.language === 'css' || f.name.endsWith('.css'));
  const jsFile = safeFiles.find(f => f.language === 'javascript' || f.language === 'js' || f.name.endsWith('.js'));
  
  const getPreviewContent = () => {
    // 1. If HTML exists, use it and inject others
    if (htmlFile) {
        let content = htmlFile.content;
        
        // Inject CSS if missing from HTML
        if (cssFile && !content.includes(cssFile.name)) {
            content = content.includes('</head>') 
                ? content.replace('</head>', `<style>${cssFile.content}</style></head>`)
                : `<style>${cssFile.content}</style>` + content;
        }
        
        // Inject JS if missing from HTML
        if (jsFile && !content.includes(jsFile.name)) {
            content = content.includes('</body>')
                ? content.replace('</body>', `<script>${jsFile.content}</script></body>`)
                : content + `<script>${jsFile.content}</script>`;
        }
        return content;
    }

    // 2. If no HTML, create a generic wrapper for JS/CSS/Output
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { 
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; 
                padding: 0; 
                margin: 0;
                background-color: #ffffff; 
                color: #333; 
                height: 100vh;
                display: flex;
                flex-direction: column;
            }
            #app { padding: 20px; flex: 1; }
            ${cssFile ? cssFile.content : ''}
          </style>
        </head>
        <body>
          <div id="app">
             <!-- If the JS targets 'root' or 'app', this div is ready -->
             <div id="root"></div>
          </div>
          <script>
             // Redirect console.log to screen for debugging if visual output is missing
             const appDiv = document.getElementById('app');
             const originalLog = console.log;
             console.log = function(...args) { 
                originalLog.apply(console, args);
                const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
                // Only show console logs on screen if the app is empty
                if(appDiv.innerHTML.trim() === '<div id="root"></div>') {
                    const logEl = document.createElement('div');
                    logEl.style.cssText = "background:#f4f4f5; padding:5px; margin:5px; font-family:monospace; border-left: 3px solid #ccc;";
                    logEl.textContent = '> ' + msg;
                    document.body.appendChild(logEl);
                }
             };
          </script>
          <script>
            try {
                ${jsFile ? jsFile.content : '// No JavaScript found'}
            } catch (err) {
                document.body.innerHTML += '<div style="color:red; padding:20px;">Runtime Error: ' + err.message + '</div>';
            }
          </script>
        </body>
      </html>
    `;
  };

  const handleCopy = () => {
      if (activeFile) {
          navigator.clipboard.writeText(activeFile.content);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
      }
  };

  const handleReload = () => {
      setPreviewKey(p => p + 1);
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-[#09090b] flex flex-col h-screen w-screen animate-reveal font-sans">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-4 md:px-6 py-3 bg-[#121212] border-b border-zinc-800 shrink-0">
         <div className="flex items-center gap-4">
             <div className="w-10 h-10 bg-orange-600/20 text-orange-500 rounded-lg flex items-center justify-center border border-orange-600/30 hidden md:flex">
                 <LayoutTemplate size={20} />
             </div>
             <div>
                 <h2 className="text-sm font-bold text-white tracking-wide">AI CODE LAB</h2>
                 <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono mt-0.5">
                    <span>{safeFiles.length} Files</span>
                    <span className="text-zinc-700">|</span>
                    <span className={htmlFile ? "text-orange-400" : "text-zinc-700"}>HTML</span>
                    <span className={cssFile ? "text-blue-400" : "text-zinc-700"}>CSS</span>
                    <span className={jsFile ? "text-yellow-400" : "text-zinc-700"}>JS</span>
                 </div>
             </div>
         </div>
         
         <div className="flex items-center gap-1 bg-zinc-900 rounded-lg p-1 border border-zinc-800">
             <button 
                onClick={() => setActiveTab('code')}
                className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${activeTab === 'code' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
             >
                <Code size={14} /> CODE
             </button>
             <button 
                onClick={() => setActiveTab('preview')}
                className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${activeTab === 'preview' ? 'bg-[var(--accent-color)] text-black shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
             >
                <Play size={14} fill="currentColor" /> PREVIEW
             </button>
         </div>

         <div className="flex items-center gap-2">
             <button 
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-zinc-800 text-zinc-500 hover:text-white transition-colors"
             >
                <X size={18} />
             </button>
         </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
         {/* File Sidebar (Desktop) */}
         <div className="w-48 bg-[#0c0c0e] border-r border-zinc-800 hidden md:flex flex-col">
             <div className="p-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Explorer</div>
             <div className="flex-1 overflow-y-auto px-2 space-y-1">
                 {safeFiles.map((file, idx) => (
                     <button
                        key={idx}
                        onClick={() => {
                            setActiveFileIndex(idx);
                            setActiveTab('code'); // Switch to code view if a file is clicked
                        }}
                        className={`w-full text-left px-3 py-2 rounded flex items-center gap-2 text-xs font-mono transition-all ${activeFileIndex === idx ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900'}`}
                     >
                        <FileCode size={14} className={
                            file.language === 'html' ? 'text-orange-500' :
                            file.language === 'css' ? 'text-blue-500' :
                            file.language === 'javascript' ? 'text-yellow-500' : 'text-zinc-500'
                        } />
                        <span className="truncate">{file.name}</span>
                     </button>
                 ))}
             </div>
         </div>

         {/* Editor/Preview Area */}
         <div className="flex-1 flex flex-col relative bg-[#1e1e1e]">
             {activeTab === 'code' ? (
                 <div className="flex-1 flex flex-col">
                     <div className="flex items-center justify-between px-4 py-2 bg-[#252526] border-b border-[#333]">
                         <span className="text-xs text-zinc-400 font-mono">{activeFile.name}</span>
                         <div className="flex items-center gap-2">
                             <button onClick={handleCopy} className="text-zinc-400 hover:text-white transition-colors" title="Copy">
                                 {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                             </button>
                         </div>
                     </div>
                     <textarea 
                        className="flex-1 w-full bg-[#1e1e1e] text-[#d4d4d4] p-4 font-mono text-sm resize-none focus:outline-none custom-scrollbar leading-relaxed"
                        value={activeFile.content}
                        readOnly
                        spellCheck={false}
                     />
                 </div>
             ) : (
                 <div className="flex-1 flex flex-col bg-white relative">
                     {/* Preview Toolbar */}
                     <div className="absolute top-2 right-2 z-10 flex gap-2">
                        <button 
                            onClick={handleReload}
                            className="p-2 bg-zinc-900/10 hover:bg-zinc-900/20 text-zinc-700 rounded-full backdrop-blur-sm transition-colors"
                            title="Reload Preview"
                        >
                            <RefreshCw size={16} />
                        </button>
                     </div>
                     
                     <iframe 
                        key={previewKey}
                        className="w-full h-full border-0"
                        srcDoc={getPreviewContent()}
                        title="Preview"
                        sandbox="allow-scripts allow-modals"
                     />
                 </div>
             )}
         </div>
      </div>
      
      <div className="h-6 bg-[#007acc] text-white text-[10px] flex items-center px-4 justify-between font-mono shrink-0">
          <div className="flex items-center gap-3">
              <span>READY</span>
              <span>UTF-8</span>
          </div>
          <div>
              GPAI RUNTIME ENVIRONMENT
          </div>
      </div>
    </div>,
    document.body
  );
};
