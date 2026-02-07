import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const style = document.createElement('style');
style.textContent = `
  :root {
    --accent-orange: #ea580c;
    --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
    
    /* Default Theme (Zinc/Black) */
    --bg-main: #09090b;
    --bg-sidebar: #121214;
    --bg-card: #18181b;
    --border-color: #27272a;
    --text-primary: #e4e4e7;
    --text-secondary: #a1a1aa;
    
    /* Dynamic Ambient Opacity - controlled via inline style in App */
    --ambient-opacity: 0.1; 
  }

  [data-theme='forest'] {
    --bg-main: #0c100c; /* Very Dark Green/Gray */
    --bg-sidebar: #111611;
    --bg-card: #1a201a;
    --border-color: #243024;
    --accent-orange: #4ade80; /* Switch accent to Green */
  }

  [data-theme='ocean'] {
    --bg-main: #0b0e14; /* Very Dark Blue/Gray */
    --bg-sidebar: #11141c;
    --bg-card: #1b2028;
    --border-color: #1e293b;
    --accent-orange: #38bdf8; /* Switch accent to Sky Blue */
  }

  body {
    margin: 0;
    background-color: var(--bg-main);
    color: var(--text-primary);
    font-family: 'Inter', sans-serif;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
    transition: background-color 0.3s ease, color 0.3s ease;
  }

  /* --- REALISTIC HANDWRITTEN NOTE STYLE --- */
  .paper-note {
    background-color: #fdfbf7; /* Cream paper */
    color: #2c3e50; /* Dark Ink */
    font-family: 'Patrick Hand', cursive;
    font-size: 1.25rem;
    line-height: 2rem; /* Matches the gradient spacing */
    padding: 2rem 3rem 2rem 5rem;
    border-radius: 2px;
    box-shadow: 
        0 1px 4px rgba(0,0,0,0.1),
        0 0 40px rgba(0,0,0,0.1) inset;
    position: relative;
    /* Blue Lines */
    background-image: repeating-linear-gradient(transparent, transparent 31px, #94a3b8 31px, #94a3b8 32px);
    background-attachment: local;
    border: 1px solid #e2e8f0;
  }
  
  /* The Red Margin Line */
  .paper-note::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 4rem;
    width: 2px;
    background-color: #fca5a5; /* Red margin */
    z-index: 10;
  }
  
  /* Holes in the paper (Visual Flair) */
  .paper-note::after {
    content: '';
    position: absolute;
    left: 1rem;
    top: 2rem;
    width: 12px;
    height: 12px;
    background: #09090b; /* Match body bg to look transparent */
    border-radius: 50%;
    box-shadow: 0 40px 0 #09090b, 0 80px 0 #09090b, 0 120px 0 #09090b, 0 160px 0 #09090b;
    opacity: 0.2;
  }

  /* Adjust typography inside notes to align with lines */
  .paper-note h1, .paper-note h2, .paper-note h3 {
    font-family: 'Patrick Hand', cursive;
    color: #111827;
    margin-top: 0;
    padding-top: 5px;
    margin-bottom: 0;
    font-weight: bold;
    line-height: 2rem;
  }
  
  .paper-note p {
    margin-bottom: 0;
    line-height: 2rem;
  }
  
  .paper-note code {
    background: rgba(255, 230, 0, 0.2); /* Highlighter look */
    color: #c026d3;
    font-family: monospace;
    font-size: 0.9em;
    padding: 0 4px;
    border-radius: 2px;
  }

  /* Ambient Glow Backgrounds */
  .ambient-glow-blue {
    background: radial-gradient(circle at 50% 50%, rgba(56, 189, 248, var(--ambient-opacity)) 0%, transparent 50%);
  }
  .ambient-glow-red {
    background: radial-gradient(circle at 50% 50%, rgba(248, 113, 113, var(--ambient-opacity)) 0%, transparent 50%);
  }
  .ambient-glow-green {
    background: radial-gradient(circle at 50% 50%, rgba(74, 222, 128, var(--ambient-opacity)) 0%, transparent 50%);
  }
  .ambient-glow-orange {
    background: radial-gradient(circle at 50% 50%, rgba(234, 88, 12, var(--ambient-opacity)) 0%, transparent 50%);
  }

  @keyframes reveal {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .animate-reveal {
    animation: reveal 0.4s var(--ease-out-expo) forwards;
  }
  
  /* LIVE TYPING CURSOR */
  @keyframes blink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
  }

  /* Custom Scrollbar */
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { 
    background: var(--border-color); 
    border-radius: 10px;
  }

  .prose h1, .prose h2, .prose h3 {
    font-family: 'Domine', serif;
  }

  /* Floating Bottom Controls Container */
  .floating-controls {
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 12px;
    z-index: 50;
  }

  input[type="range"] {
    accent-color: var(--accent-orange);
  }

  /* --- FIXED PRINT STYLES FOR PDF EXPORT --- */
  @media print {
    @page {
        margin: 1cm;
        size: auto;
    }

    * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        color-adjust: exact !important;
    }

    /* Force Clean White Background & Black Text */
    body, #root, main, div, section, article {
        background-color: #ffffff !important;
        color: #000000 !important;
        background-image: none !important;
        height: auto !important;
        overflow: visible !important;
    }

    /* Hide UI Elements */
    aside, header, .floating-controls, textarea, input, button, [role="dialog"], .input-area, .print\\:hidden {
        display: none !important;
        opacity: 0 !important;
        width: 0 !important;
        height: 0 !important;
        overflow: hidden !important;
    }

    /* Force visibility of Main Content */
    main {
        position: static !important;
        overflow: visible !important;
        height: auto !important;
        width: 100% !important;
        display: block !important;
        padding: 0 !important;
        margin: 0 !important;
    }
    
    .max-w-3xl {
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
    }

    /* Specific overrides for Dark Mode containers to turn them white */
    .bg-\\[var\\(--bg-sidebar\\)\\], .bg-\\[var\\(--bg-card\\)\\] {
        background-color: #ffffff !important;
        border: 1px solid #ddd !important;
        color: #000 !important;
        box-shadow: none !important;
    }
    
    /* Code Blocks */
    code, pre {
        background-color: #f5f5f5 !important;
        color: #000 !important;
        border: 1px solid #ccc !important;
        white-space: pre-wrap !important;
    }

    /* Paper Note Optimization for Print */
    .paper-note {
       background-color: #fff !important;
       /* Keep lines for paper notes if desired, or remove for cleaner print */
       background-image: repeating-linear-gradient(transparent, transparent 31px, #ccc 31px, #ccc 32px) !important;
       color: #000 !important;
       border: 1px solid #000;
       box-shadow: none !important;
       page-break-inside: avoid;
    }
    
    /* Typography Overrides */
    h1, h2, h3, h4, h5, h6, p, span, li, a {
        color: #000 !important;
        text-shadow: none !important;
    }
    
    /* Add Print Watermark */
    body::after {
        content: "Made by Harshit Yadav";
        position: fixed;
        bottom: 0;
        right: 0;
        font-size: 10pt;
        color: #999 !important;
        padding: 10px;
        background: white;
    }
  }
`;
document.head.appendChild(style);

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);