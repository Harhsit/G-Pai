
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

  /* Ambient Glow Backgrounds */
  .ambient-glow-blue {
    background: radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.1) 0%, transparent 50%);
  }
  .ambient-glow-red {
    background: radial-gradient(circle at 50% 50%, rgba(248, 113, 113, 0.1) 0%, transparent 50%);
  }
  .ambient-glow-green {
    background: radial-gradient(circle at 50% 50%, rgba(74, 222, 128, 0.1) 0%, transparent 50%);
  }

  @keyframes reveal {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .animate-reveal {
    animation: reveal 0.4s var(--ease-out-expo) forwards;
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

  /* Print Styles for PDF Export */
  @media print {
    /* Reset all layout constraints that prevent scrolling */
    body, html, #root, .flex, .h-screen {
        height: auto !important;
        width: 100% !important;
        overflow: visible !important;
        position: static !important;
        display: block !important;
        background-color: white !important;
        color: black !important;
    }
    
    .print\\:hidden {
        display: none !important;
    }

    /* Hide Sidebar, Header, Input Area, and Floating Buttons */
    aside, header, .floating-controls, textarea, input, button:not(.print\\:show) {
        display: none !important;
    }
    
    /* Ensure colors print correctly */
    * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
    }
    
    .print\\:text-black {
        color: black !important;
    }
    
    .print\\:border-black {
        border-color: #000 !important;
    }

    /* Ensure Markdown content flows */
    main {
        position: static !important;
        overflow: visible !important;
        height: auto !important;
        max-height: none !important;
        padding: 20px !important;
        margin: 0 !important;
    }
    
    /* Page Breaks */
    h1, h2 {
        page-break-after: avoid;
    }
    
    pre, blockquote {
        page-break-inside: avoid;
    }

    /* Invert colors for diagrams if they are dark themed to make them visible on white paper */
    svg {
        filter: invert(1) hue-rotate(180deg);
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
