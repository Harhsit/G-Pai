import React, { useEffect, useRef, useState, useMemo } from 'react';
import mermaid from 'mermaid';
import { Maximize2, X, Activity } from 'lucide-react';

interface Props {
  chart: string;
}

// Initialize Mermaid
mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  securityLevel: 'loose',
  suppressErrorRendering: true, // IMPORTANT: Prevents error text from replacing the diagram
  fontFamily: 'Inter, sans-serif',
  themeVariables: {
    primaryColor: '#ea580c', 
    primaryTextColor: '#e4e4e7',
    primaryBorderColor: '#ea580c',
    lineColor: '#71717a',
    secondaryColor: '#27272a',
    tertiaryColor: '#18181b',
    mainBkg: '#18181b',
    nodeBorder: '#ea580c',
    textColor: '#e4e4e7',
  }
});

const MermaidDiagram: React.FC<Props> = ({ chart }) => {
  const [svg, setSvg] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const elementId = useMemo(() => `mermaid-${Math.random().toString(36).substr(2, 9)}`, []);
  
  // This ref tracks the raw text we successfully rendered last time
  const lastRenderedChart = useRef<string>('');

  useEffect(() => {
    // 1. Basic validation
    if (!chart || chart.length < 10) return;
    
    // 2. Optimization: If chart hasn't changed meaningfully, skip
    if (chart === lastRenderedChart.current) return;

    let mounted = true;

    const renderDiagram = async () => {
      try {
        // 3. Attempt to render. Mermaid throws if syntax is invalid (e.g. while typing)
        const { svg: renderedSvg } = await mermaid.render(elementId, chart);
        
        if (mounted && renderedSvg) {
          setSvg(renderedSvg);
          lastRenderedChart.current = chart; // Mark this state as successful
        }
      } catch (err) {
        // 4. SILENT FAIL. 
        // We do NOT clear 'svg'. We keep the old valid one visible.
        // This prevents the "flicker" or "Rendering..." stuck state.
      }
    };

    // 5. Debounce slightly to allow typing to catch up
    const timeoutId = setTimeout(renderDiagram, 100);

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
    };
  }, [chart, elementId]);

  return (
    <>
      <div className="relative group my-8 animate-reveal">
        {/* Container */}
        <div className="relative border border-zinc-800 rounded-xl overflow-hidden bg-[#121212] shadow-xl">
           
           {/* Header */}
           <div className="flex items-center justify-between px-4 py-2 bg-zinc-900 border-b border-zinc-800">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                 <Activity size={12} className="text-orange-500" /> Flowchart
              </span>
              <button 
                onClick={() => setIsExpanded(true)}
                className="text-zinc-500 hover:text-white transition-colors"
                title="Expand"
              >
                <Maximize2 size={14} />
              </button>
           </div>

           {/* Diagram Area */}
           <div className="p-4 flex justify-center min-h-[150px] bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:16px_16px]">
              {svg ? (
                 <div 
                   className="w-full flex justify-center"
                   dangerouslySetInnerHTML={{ __html: svg }}
                 />
              ) : (
                 // Loading State (Only shows on the VERY FIRST render before any valid syntax exists)
                 <div className="flex flex-col items-center justify-center text-zinc-600 gap-3 py-8 opacity-50">
                    <div className="flex gap-1">
                       <span className="w-2 h-2 bg-zinc-600 rounded-full animate-bounce"></span>
                       <span className="w-2 h-2 bg-zinc-600 rounded-full animate-bounce [animation-delay:0.1s]"></span>
                       <span className="w-2 h-2 bg-zinc-600 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    </div>
                    <span className="text-xs font-mono">Building Structure...</span>
                 </div>
              )}
           </div>
        </div>
      </div>

      {/* Expanded Modal */}
      {isExpanded && svg && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-reveal">
          <button 
            onClick={() => setIsExpanded(false)}
            className="absolute top-6 right-6 p-3 bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors border border-zinc-700 hover:bg-zinc-700 z-50"
          >
            <X size={24} />
          </button>
          
          <div className="w-full h-full bg-[#121212] rounded-2xl overflow-hidden border border-zinc-800 relative flex flex-col">
             <div className="absolute top-4 left-4 z-50 px-4 py-2 bg-black/50 backdrop-blur rounded-lg border border-zinc-800 text-xs font-mono text-zinc-400 pointer-events-none">
                Expanded View
             </div>
             <div 
               className="w-full h-full flex items-center justify-center overflow-auto p-8 custom-scrollbar"
               dangerouslySetInnerHTML={{ __html: svg.replace(/max-width:[^;]+;/g, 'max-width: none; height: auto;') }}
             />
          </div>
        </div>
      )}
    </>
  );
};

export default MermaidDiagram;