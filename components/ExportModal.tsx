import React, { useState } from 'react';
import { X, FileText, Download, CheckSquare, Square } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirmExport: (options: ExportOptions) => void;
}

export interface ExportOptions {
  includeProblemImage: boolean;
  includeProblemText: boolean;
  includeAnswer: boolean;
  includeSolution: boolean;
  includeSolutionImages: boolean;
  layout: 'single-page' | 'continuous';
}

const ExportModal: React.FC<Props> = ({ isOpen, onClose, onConfirmExport }) => {
  const [options, setOptions] = useState<ExportOptions>({
    includeProblemImage: true,
    includeProblemText: true,
    includeAnswer: true,
    includeSolution: true,
    includeSolutionImages: true,
    layout: 'continuous'
  });

  if (!isOpen) return null;

  const toggleOption = (key: keyof ExportOptions) => {
    setOptions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const CheckboxRow = ({ label, checked, onClick }: { label: string, checked: boolean, onClick: () => void }) => (
    <div 
        onClick={onClick}
        className="flex items-center gap-3 p-3 rounded-lg hover:bg-zinc-800 cursor-pointer transition-colors"
    >
      {checked ? (
        <CheckSquare className="w-5 h-5 text-orange-500 fill-orange-900/20" />
      ) : (
        <Square className="w-5 h-5 text-zinc-600" />
      )}
      <span className={checked ? "text-zinc-200" : "text-zinc-500"}>{label}</span>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-[#18181b] border border-zinc-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
        <div className="p-4 border-b border-zinc-700 flex justify-between items-center bg-zinc-900">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-orange-500" />
            Export to PDF
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Content Selection */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Content to include</h3>
            <div className="space-y-1">
              <CheckboxRow 
                label="Problem Image (User)" 
                checked={options.includeProblemImage} 
                onClick={() => toggleOption('includeProblemImage')} 
              />
              <CheckboxRow 
                label="Problem Text (User)" 
                checked={options.includeProblemText} 
                onClick={() => toggleOption('includeProblemText')} 
              />
              <CheckboxRow 
                label="Final Answer" 
                checked={options.includeAnswer} 
                onClick={() => toggleOption('includeAnswer')} 
              />
              <CheckboxRow 
                label="Step-by-step Solution" 
                checked={options.includeSolution} 
                onClick={() => toggleOption('includeSolution')} 
              />
              <CheckboxRow 
                label="Solution Diagrams (AI)" 
                checked={options.includeSolutionImages} 
                onClick={() => toggleOption('includeSolutionImages')} 
              />
            </div>
          </div>

          {/* Layout Selection */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Layout</h3>
            <div className="flex gap-4">
                <button 
                    onClick={() => setOptions(prev => ({ ...prev, layout: 'continuous' }))}
                    className={`flex-1 p-3 rounded-lg border text-sm text-center transition-all ${
                        options.layout === 'continuous' 
                        ? 'border-orange-500 bg-orange-900/20 text-orange-200' 
                        : 'border-zinc-700 bg-zinc-900 text-zinc-500'
                    }`}
                >
                    Continuous Scroll
                </button>
                <button 
                    onClick={() => setOptions(prev => ({ ...prev, layout: 'single-page' }))}
                    className={`flex-1 p-3 rounded-lg border text-sm text-center transition-all ${
                        options.layout === 'single-page' 
                        ? 'border-orange-500 bg-orange-900/20 text-orange-200' 
                        : 'border-zinc-700 bg-zinc-900 text-zinc-500'
                    }`}
                >
                    New Page / Problem
                </button>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-zinc-700 bg-zinc-900/50 flex justify-end gap-3">
            <button 
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
                Cancel
            </button>
            <button 
                onClick={() => onConfirmExport(options)}
                className="px-6 py-2 rounded-lg text-sm font-bold bg-orange-600 hover:bg-orange-500 text-white flex items-center gap-2 shadow-lg shadow-orange-900/20 transition-all transform hover:scale-105"
            >
                <Download className="w-4 h-4" />
                Generate PDF
            </button>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;