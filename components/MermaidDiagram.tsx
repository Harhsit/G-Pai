import React, { useEffect, useRef, useState, useMemo } from 'react';
import mermaid from 'mermaid';
import { Maximize2, X, Activity, ZoomIn } from 'lucide-react';

interface Props {
  chart: string;
}

// Initialize Mermaid globally
mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  securityLevel: 'loose',
  fontFamily: 'Inter, sans-serif',
  themeVariables: {
    primaryColor: '#ea580c', // Orange
    primaryTextColor: '#e4e4e7', // Zinc-200
    primaryBorderColor: '#ea580c',
    lineColor: '#71717a', // Zinc-500
    secondaryColor: '#27272a', // Zinc-800
    tertiaryColor: '#18181b', // Zinc-900
    mainBkg: '#18181b', // Background for nodes
    nodeBorder: '#ea580c',
    textColor: '#e4e4e7',
  }
});

const MermaidDiagram: React.FC<Props> = ({ chart }) => {
  const [svg, setSvg] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  // We use a ref to track if we are currently rendering to prevent overlapping renders
  const isRenderingRef = useRef(false);
  // Unique ID for this diagram instance
  const elementId = useMemo(() => `mermaid-${Math.random().toString(36).substr(2, 9)}`, []);

  useEffect(() => {
    // 1. Sanity Check: Don't render empty or too short charts
    if (!chart || chart.length < 10) return;

    const renderDiagram = async () => {
      // Prevent concurrent renders
      if (isRenderingRef.current) return;
      isRenderingRef.current = true;

      try {
        // 2. Attempt to render the current chart string
        // Note: mermaid.render throws an error if the syntax is incomplete (which happens during streaming)
        const { svg: renderedSvg } = await mermaid.render(elementId, chart);
        
        // 3. If successful, update the visual
        setSvg(renderedSvg);
      } catch (err) {
        // 4. If failed (syntax error), WE DO NOTHING. 
        // We keep the old SVG visible. This prevents flickering/error messages while typing.
        // console.debug('Waiting for valid syntax...');
      } finally {
        isRenderingRef.current = false;
      }
    };
    
    // 5. Debounce the render slightly to group keystrokes
    const timeout = setTimeout(renderDiagram, 300);
    return () => clearTimeout(timeout);
  }, [chart, elementId]);

  return (
    <>
      <div className="relative group my-8 animate-reveal">
        {/* Container */}
        <div className="relative border border-zinc-800 rounded-xl overflow-hidden bg-[#121212] shadow-xl">
           
           {/* Header */}
           <div className="flex items-center justify-between px-4 py-2 bg-zinc-900 border-b border-zinc-800">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                 <Activity size={12} className="text-orange-500" /> Live Flowchart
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
                   className="animate-reveal w-full flex justify-center"
                   dangerouslySetInnerHTML={{ __html: svg }}
                 />
              ) : (
                 // Loading State (Only shows before the first valid render)
                 <div className="flex flex-col items-center justify-center text-zinc-600 gap-3 py-8 opacity-50">
                    <div className="flex gap-1">
                       <span className="w-2 h-2 bg-zinc-600 rounded-full animate-bounce"></span>
                       <span className="w-2 h-2 bg-zinc-600 rounded-full animate-bounce [animation-delay:0.1s]"></span>
                       <span className="w-2 h-2 bg-zinc-600 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    </div>
                    <span className="text-xs font-mono">Building Logic...</span>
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