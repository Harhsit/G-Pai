import React, { useEffect, useRef, useState, useMemo } from 'react';
import mermaid from 'mermaid';
import { Maximize2, X, Activity, Download } from 'lucide-react';

interface Props {
  chart: string;
}

// Initialize Mermaid with a High-Contrast Light Theme for visibility
mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  securityLevel: 'loose',
  // suppressErrorRendering removed to fix build error
  fontFamily: 'Inter, sans-serif',
  themeVariables: {
    primaryColor: '#ffedd5', // Orange-100
    primaryTextColor: '#1f2937', // Gray-800
    primaryBorderColor: '#f97316', // Orange-500
    lineColor: '#374151', // Gray-700
    secondaryColor: '#f3f4f6', // Gray-100
    tertiaryColor: '#ffffff', // White
    mainBkg: '#ffffff', // White
    nodeBorder: '#f97316', // Orange-500
    textColor: '#1f2937', // Gray-800
    edgeLabelBackground: '#ffffff',
    actorBorder: '#f97316',
    actorBkg: '#fff7ed',
    signalColor: '#374151',
    signalTextColor: '#1f2937',
  }
});

const MermaidDiagram: React.FC<Props> = ({ chart }) => {
  const [svg, setSvg] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const elementId = useMemo(() => `mermaid-${Math.random().toString(36).substr(2, 9)}`, []);
  const lastRenderedChart = useRef<string>('');

  useEffect(() => {
    if (!chart || chart.length < 10) return;
    if (chart === lastRenderedChart.current) return;

    let mounted = true;

    const renderDiagram = async () => {
      try {
        const { svg: renderedSvg } = await mermaid.render(elementId, chart);
        if (mounted && renderedSvg) {
          setSvg(renderedSvg);
          lastRenderedChart.current = chart;
        }
      } catch (err) {
        // Silent fail to keep previous valid render if syntax is temporarily broken during typing
      }
    };

    const timeoutId = setTimeout(renderDiagram, 100);
    return () => {
      mounted = false;
      clearTimeout(timeoutId);
    };
  }, [chart, elementId]);

  const downloadSVG = () => {
      if (!svg) return;
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'diagram.svg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="relative group my-8 animate-reveal">
        {/* Container - White Background for visibility */}
        <div className="relative border border-zinc-200 rounded-xl overflow-hidden bg-white shadow-lg">
           
           {/* Header */}
           <div className="flex items-center justify-between px-4 py-2 bg-zinc-50 border-b border-zinc-200">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                 <Activity size={12} className="text-orange-600" /> Flowchart
              </span>
              <div className="flex items-center gap-2">
                  <button 
                    onClick={downloadSVG}
                    className="text-zinc-400 hover:text-zinc-800 transition-colors"
                    title="Download SVG"
                  >
                    <Download size={14} />
                  </button>
                  <button 
                    onClick={() => setIsExpanded(true)}
                    className="text-zinc-400 hover:text-zinc-800 transition-colors"
                    title="Expand"
                  >
                    <Maximize2 size={14} />
                  </button>
              </div>
           </div>

           {/* Diagram Area - White Background */}
           <div className="p-4 flex justify-center min-h-[150px] bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]">
              {svg ? (
                 <div 
                   className="w-full flex justify-center text-zinc-800"
                   dangerouslySetInnerHTML={{ __html: svg }}
                 />
              ) : (
                 <div className="flex flex-col items-center justify-center text-zinc-400 gap-3 py-8 opacity-50">
                    <div className="flex gap-1">
                       <span className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce"></span>
                       <span className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce [animation-delay:0.1s]"></span>
                       <span className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    </div>
                    <span className="text-xs font-mono">Building Diagram...</span>
                 </div>
              )}
           </div>
        </div>
      </div>

      {/* Expanded Modal */}
      {isExpanded && svg && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-reveal">
          <button 
            onClick={() => setIsExpanded(false)}
            className="absolute top-6 right-6 p-3 bg-white rounded-full text-zinc-600 hover:text-black transition-colors border border-zinc-200 hover:bg-zinc-100 z-50 shadow-lg"
          >
            <X size={24} />
          </button>
          
          <div className="w-full h-full bg-white rounded-2xl overflow-hidden border border-zinc-200 relative flex flex-col shadow-2xl">
             <div className="absolute top-4 left-4 z-50 px-4 py-2 bg-white/80 backdrop-blur rounded-lg border border-zinc-200 text-xs font-mono text-zinc-500 pointer-events-none shadow-sm">
                Expanded View
             </div>
             <div 
               className="w-full h-full flex items-center justify-center overflow-auto p-8 custom-scrollbar bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]"
               dangerouslySetInnerHTML={{ __html: svg.replace(/max-width:[^;]+;/g, 'max-width: none; height: auto;') }}
             />
          </div>
        </div>
      )}
    </>
  );
};

export default MermaidDiagram;