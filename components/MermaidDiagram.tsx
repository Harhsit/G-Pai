
import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Maximize2, X } from 'lucide-react';

interface Props {
  chart: string;
}

mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'loose',
  fontFamily: 'Inter, sans-serif',
  themeVariables: {
    primaryColor: '#ea580c',
    primaryTextColor: '#fff',
    primaryBorderColor: '#ea580c',
    lineColor: '#52525b',
    secondaryColor: '#27272a',
    tertiaryColor: '#18181b',
  }
});

const MermaidDiagram: React.FC<Props> = ({ chart }) => {
  const [svg, setSvg] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const elementId = useRef(`mermaid-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    const renderDiagram = async () => {
      try {
        const { svg } = await mermaid.render(elementId.current, chart);
        setSvg(svg);
      } catch (error) {
        console.error('Mermaid render error:', error);
        setSvg('<div class="text-red-500 text-xs p-2">Failed to render diagram</div>');
      }
    };
    renderDiagram();
  }, [chart]);

  return (
    <>
      <div className="relative group my-6">
        <div 
          className="bg-[#18181b] p-4 rounded-xl border border-zinc-800 overflow-x-auto custom-scrollbar flex justify-center"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <button 
          onClick={() => setIsExpanded(true)}
          className="absolute top-2 right-2 p-1.5 bg-zinc-800 text-zinc-400 hover:text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
          title="Maximize Diagram"
        >
          <Maximize2 size={16} />
        </button>
      </div>

      {isExpanded && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-8 animate-reveal">
          <button 
            onClick={() => setIsExpanded(false)}
            className="absolute top-6 right-6 p-3 bg-zinc-800 rounded-full text-white hover:bg-zinc-700 transition-colors"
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
