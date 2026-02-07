import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Play, Code, FileCode, Check, Copy, RefreshCw, X, Square, Terminal, Download, LayoutTemplate, AlertTriangle } from 'lucide-react';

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
  const [activeTab, setActiveTab] = useState<'code' | 'preview'>('code');
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [previewKey, setPreviewKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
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

  // Ensure Body exists for Portal
  if (!mounted || typeof document === 'undefined' || !document.body) {
      return null;
  }

  // Safe derivation of active file. 
  // CRITICAL FIX: If files is empty or undefined, default to a placeholder to prevent blank screens.
  const safeFiles = files && files.length > 0 ? files : [{ name: 'loading...', language: 'text', content: '// Waiting for content...' }];
  const safeIndex = (activeFileIndex >= 0 && activeFileIndex < safeFiles.length) ? activeFileIndex : 0;
  const activeFile = safeFiles[safeIndex];

  const htmlFile = safeFiles.find(f => f.language === 'html' || f.name.endsWith('.html'));
  const cssFile = safeFiles.find(f => f.language === 'css' || f.name.endsWith('.css'));
  const jsFile = safeFiles.find(f => f.language === 'javascript' || f.language === 'js' || f.name.endsWith('.js'));
  
  const canPreview = !!htmlFile;

  const getPreviewContent = () => {
    if (!htmlFile) return '';
    let content = htmlFile.content;
    if (cssFile) {
        content = content.includes('</head>') 
            ? content.replace('</head>', `<style>${cssFile.content}</style></head>`)
            : `<style>${cssFile.content}</style>` + content;
    }
    if (jsFile) {
        content = content.includes('</body>')
            ? content.replace('</body>', `<script>${jsFile.content}</script></body>`)
            : content + `<script>${jsFile.content}</script>`;
    }
    return content;
  };

  const handleCopy = () => {
      if (activeFile) {
          navigator.clipboard.writeText(activeFile.content);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
      }
  };

  const handleDownload = () => {
      if (!activeFile) return;
      const blob = new Blob([activeFile.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = activeFile.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  };

  const handleRun = () => {
      setIsRunning(true);
      setPreviewKey(p => p + 1);
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-[#09090b] flex flex-col h-screen w-screen animate-reveal font-sans">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-6 py-4 bg-[#121212] border-b border-zinc-800 shrink-0">
         <div className="flex items-center gap-4">
             <div className="w-10 h-10 bg-orange-600/20 text-orange-500 rounded-lg flex items-center justify-center border border-orange-600/30">
                 <LayoutTemplate size={20} />
             </div>
             <div>
                 <h2 className="text-sm font-bold text-white tracking-wide">AI TERMINAL WORKSPACE</h2>
                 <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono mt-0.5">
                    <span>{safeFiles.length} Files Loaded</span>
                    <span className="text-zinc-700">|</span>
                    {htmlFile && <span className="text-orange-400">HTML</span>}
                    {cssFile && <span className="text-blue-400">CSS</span>}
                    {jsFile && <span className="text-yellow-400">JS</span>}
                 </div>
             </div>
         </div>
         
         <div className="flex items-center gap-3">
             <div className="flex bg-zinc-900 rounded-lg p-1 border border-zinc-800">
                <button 
                    onClick={() => setActiveTab('code')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold transition-all ${activeTab === 'code' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                    <Code size={14} /> Editor
                </button>
                {canPreview && (
                    <button 
                        onClick={() => setActiveTab('preview')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold transition-all ${activeTab === 'preview' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                        <Play size={14} className={activeTab === 'preview' ? "fill-orange-500 text-orange-500" : ""} /> Preview
                    </button>
                )}
             </div>
             
             {onClose && (
                 <button 
                    onClick={onClose}
                    className="ml-4 p-2 text-zinc-400 hover:text-white hover:bg-red-900/30 hover:border-red-900/50 border border-transparent rounded-lg transition-all"
                    title="Close Canvas"
                 >
                     <X size={20} />
                 </button>
             )}
         </div>
      </div>

      <div className="flex flex-col md:flex-row flex-1 min-h-0">
         {/* Sidebar (File Explorer) */}
         {activeTab === 'code' && (
             <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-zinc-800 bg-[#121212] flex flex-col shrink-0">
                 <div className="p-4 text-[10px] font-bold text-zinc-500 uppercase tracking-wider bg-[#18181b]/50 border-b border-zinc-800/50">Explorer</div>
                 <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                     {safeFiles.map((file, idx) => (
                         <button
                            key={idx}
                            onClick={() => setActiveFileIndex(idx)}
                            className={`w-full text-left px-4 py-3 rounded-lg text-xs flex items-center gap-3 transition-all font-mono group ${
                                idx === safeIndex 
                                ? 'bg-zinc-800 text-white border border-zinc-700' 
                                : 'border border-transparent text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
                            }`}
                         >
                             <FileCode size={16} className={
                                 file.language === 'html' ? 'text-orange-500' :
                                 file.language === 'css' ? 'text-blue-500' :
                                 (file.language === 'javascript' || file.language === 'js') ? 'text-yellow-500' : 'text-zinc-600'
                             } />
                             <span className="truncate flex-1">{file.name}</span>
                         </button>
                     ))}
                 </div>
             </div>
         )}

         {/* Main Content Area */}
         <div className="flex-1 relative flex flex-col bg-[#09090b] min-w-0">
             {activeTab === 'code' ? (
                 <>
                    <div className="flex items-center justify-between px-6 py-3 bg-[#18181b] border-b border-zinc-800 shrink-0">
                        <span className="text-sm text-zinc-300 font-bold font-mono flex items-center gap-2">
                            <Terminal size={14} className="text-zinc-500" />
                            {activeFile.name}
                        </span>
                        <div className="flex items-center gap-2">
                            <button onClick={handleDownload} className="text-zinc-400 hover:text-white transition-colors flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg border border-zinc-800 hover:bg-zinc-800">
                                <Download size={14} /> Download
                            </button>
                            <button onClick={handleCopy} className="text-zinc-400 hover:text-white transition-colors flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg border border-zinc-800 hover:bg-zinc-800">
                                {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 overflow-auto custom-scrollbar p-6">
                        <pre className="text-sm font-mono leading-relaxed text-[#d4d4d4]">
                            <code>{activeFile.content}</code>
                        </pre>
                    </div>
                 </>
             ) : (
                 <div className="w-full h-full bg-white relative flex flex-col">
                     <div className="h-12 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between px-4 shrink-0">
                        <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Browser Output</span>
                        <div className="flex items-center gap-2">
                             {isRunning ? (
                                <button onClick={handleRun} className="p-2 hover:bg-zinc-200 text-zinc-600 rounded-md transition-colors" title="Reload"><RefreshCw size={16} /></button>
                             ) : null}
                             {isRunning && (
                                 <button onClick={() => setIsRunning(false)} className="p-2 hover:bg-red-100 text-red-500 rounded-md transition-colors" title="Stop"><Square size={16} fill="currentColor" /></button>
                             )}
                        </div>
                     </div>
                     <div className="flex-1 relative bg-zinc-50">
                         {isRunning ? (
                             <iframe 
                                key={previewKey}
                                title="Preview"
                                srcDoc={getPreviewContent()}
                                className="w-full h-full border-0"
                                sandbox="allow-scripts" 
                             />
                         ) : (
                             <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-400 bg-zinc-50/50">
                                 <div className="w-20 h-20 rounded-3xl bg-white border border-zinc-200 shadow-xl flex items-center justify-center mb-6">
                                    <Play size={40} className="text-zinc-400 ml-1" />
                                 </div>
                                 <h3 className="text-lg font-bold text-zinc-700 mb-2">Ready to Build</h3>
                                 <button onClick={handleRun} className="px-8 py-3 bg-orange-600 hover:bg-orange-500 text-white rounded-full font-bold text-sm shadow-xl shadow-orange-500/20 flex items-center gap-2">
                                     <Play size={16} fill="currentColor" /> Run Application
                                 </button>
                             </div>
                         )}
                     </div>
                 </div>
             )}
         </div>
      </div>
    </div>,
    document.body
  );
};