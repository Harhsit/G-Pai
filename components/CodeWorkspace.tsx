import React, { useState, useEffect } from 'react';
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

  if (!mounted || typeof document === 'undefined' || !document.body) {
      return null;
  }

  const safeFiles = files && files.length > 0 ? files : [{ name: 'script.js', language: 'javascript', content: '// No code generated' }];
  const safeIndex = (activeFileIndex >= 0 && activeFileIndex < safeFiles.length) ? activeFileIndex : 0;
  const activeFile = safeFiles[safeIndex];

  const htmlFile = safeFiles.find(f => f.language === 'html' || f.name.endsWith('.html'));
  const cssFile = safeFiles.find(f => f.language === 'css' || f.name.endsWith('.css'));
  const jsFile = safeFiles.find(f => f.language === 'javascript' || f.language === 'js' || f.name.endsWith('.js'));
  
  // FIX: Always allow preview, even if just JS/CSS (we will wrap it)
  const canPreview = true; 

  const getPreviewContent = () => {
    // 1. If HTML exists, use it and inject others
    if (htmlFile) {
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
    }

    // 2. If no HTML, create a wrapper for JS/CSS
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: system-ui, sans-serif; padding: 20px; color: #333; }
            ${cssFile ? cssFile.content : ''}
          </style>
        </head>
        <body>
          <div id="app"></div>
          <script>
             console.log = function(msg) { 
                document.body.innerHTML += '<div style="background:#eee;padding:5px;margin:5px;font-family:monospace;">> ' + msg + '</div>';
             };
          </script>
          <script>
            ${jsFile ? jsFile.content : '// No JavaScript found'}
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
      setActiveTab('preview'); // Auto-switch to preview on run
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
         
         <div className="flex items-center