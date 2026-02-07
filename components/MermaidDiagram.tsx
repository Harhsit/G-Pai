
import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Maximize2, X, RefreshCw } from 'lucide-react';

interface Props {
  chart: string;
}

mermaid.initialize({
  startOnLoad: false,
  theme: 'base', // Use base theme to allow custom variables override
  securityLevel: 'loose',
  fontFamily: 'Inter, sans-serif',
  themeVariables: {
    primaryColor: '#ea580c',
    primaryTextColor: '#000', // Black text for white background
    primaryBorderColor: '#ea580c',
    lineColor: '#333',
    secondaryColor: '#f4f4f5',
    tertiaryColor: '#fff',
    mainBkg: '#ffffff',
    nodeBorder: '#000'
  }
});

const MermaidDiagram: React.FC<Props> = ({ chart }) => {
  const [svg, setSvg] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const elementId = useRef(`mermaid-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    // If the chart is clearly incomplete (e.g. very short or missing closing), don't try to render yet to avoid console spam
    if (!chart || chart.length < 10) return;

    const renderDiagram = async () => {
      try {
        const { svg } = await mermaid.render(elementId.current, chart);
        setSvg(svg);
        setError(null);
      } catch (err: any) {
        // Suppress console error for known parse issues during streaming
        // console.warn('Mermaid render warning:', err);
        setError('Rendering diagram...');
      }
    };
    
    // Small timeout to debounce rendering during heavy streaming
    const timeout = setTimeout(renderDiagram, 100);
    return () => clearTimeout(timeout);
  }, [chart]);

  return (
    <>
      <div className="relative group my-6 animate-reveal">
        {error ? (
           <div className="bg-white p-6 rounded-xl border border-zinc-200 flex items-center justify-center text-zinc-500 text-sm gap-2">
              <RefreshCw size={14} className="animate-spin" />
              {error}
           </div>
        ) : (
           <div className="relative">
             <div 
               className="bg-white p-4 rounded-xl border border-zinc-200 overflow-x-auto custom-scrollbar flex justify-center"
               dangerouslySetInnerHTML={{ __html: svg }}
             />
             <button 
               onClick={() => setIsExpanded(true)}
               className="absolute top-2 right-2 p-1.5 bg-zinc-100 text-zinc-500 hover:text-black rounded-lg opacity-0 group-hover:opacity-100 transition-opacity border border-zinc-200"
               title="Maximize Diagram"
             >
               <Maximize2 size={16} />
             </button>
           </div>
        )}
      </div>

      {isExpanded && svg && (
        <div className="fixed inset-0 z-[100] bg-white/95 backdrop-blur-md flex items-center justify-center p-8 animate-reveal">
          <button 
            onClick={() => setIsExpanded(false)}
            className="absolute top-6 right-6 p-3 bg-zinc-100 rounded-full text-zinc-600 hover:bg-zinc-200 transition-colors"
          >
            <X size={24} />
          </button>
          <div 
            className="w-full h-full flex items-center justify-center overflow-auto"
            dangerouslySetInnerHTML={{ __html: svg.replace(/max-width:[^;]+;/g, 'max-width: 100%; height: auto;') }}
          />
        </div>
      )}
    </>
  );
};

export default MermaidDiagram;
