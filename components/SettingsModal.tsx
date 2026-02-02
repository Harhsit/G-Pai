
import React from 'react';
import { X, Trash2, User, BrainCircuit, Save, Type, Globe, Key, ExternalLink, Zap, Network, Image, GitFork, Palette, Sun, Moon } from 'lucide-react';
import { AppSettings } from '../types';

// Fixing global Window declaration to avoid type conflicts with existing AIStudio definition
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    aistudio?: AIStudio;
  }
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onClearHistory: () => void;
  settings: AppSettings;
  onSaveSettings: (newSettings: AppSettings) => void;
}

const SettingsModal: React.FC<Props> = ({ isOpen, onClose, onClearHistory, settings, onSaveSettings }) => {
  if (!isOpen) return null;

  const handleSettingChange = (key: keyof AppSettings, value: any) => {
    onSaveSettings({
      ...settings,
      [key]: value
    });
  };

  const handlePersonalKeySelect = async () => {
    if (window.aistudio) {
        try {
            await window.aistudio.openSelectKey();
            handleSettingChange('apiProvider', 'personal');
        } catch (e) {
            console.error("Key selection failed", e);
        }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-[#121212] border border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
          <h2 className="text-xl font-serif font-bold text-white flex items-center gap-2">
            Tangent Settings
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors bg-zinc-800 hover:bg-zinc-700 p-1.5 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 space-y-8 overflow-y-auto custom-scrollbar flex-1">
          
          {/* Section: Profile Identity */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <User className="w-4 h-4" /> Profile Identity
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                 <label className="block text-xs text-zinc-400 mb-1.5 ml-1">Display Name</label>
                 <input 
                    type="text" 
                    value={settings.userName}
                    onChange={(e) => handleSettingChange('userName', e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
                 />
              </div>
              <div>
                 <label className="block text-xs text-zinc-400 mb-1.5 ml-1">Role / Subtitle</label>
                 <input 
                    type="text" 
                    value={settings.userRole}
                    onChange={(e) => handleSettingChange('userRole', e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
                 />
              </div>
            </div>
          </div>

          <div className="h-px bg-zinc-800" />
          
          {/* Section: Appearance (New) */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Palette className="w-4 h-4" /> Appearance & Theme
            </h3>
            <div className="space-y-4">
               {/* UI Theme Template */}
               <div>
                 <label className="block text-xs text-zinc-400 mb-2 ml-1">Color Theme</label>
                 <div className="grid grid-cols-3 gap-2">
                   {[
                       { id: 'default', label: 'Default', color: 'bg-[#09090b]' },
                       { id: 'forest', label: 'Forest', color: 'bg-[#0c140c]' },
                       { id: 'ocean', label: 'Ocean', color: 'bg-[#0b0e14]' }
                   ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => handleSettingChange('uiTheme', t.id)}
                        className={`px-3 py-3 rounded-xl border text-xs font-bold transition-all flex items-center gap-2 ${
                          settings.uiTheme === t.id
                          ? 'border-orange-500 bg-zinc-800 text-white shadow-lg' 
                          : 'border-zinc-800 bg-zinc-900 text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        <div className={`w-3 h-3 rounded-full ${t.color} border border-zinc-600`}></div>
                        {t.label}
                      </button>
                   ))}
                 </div>
               </div>

               {/* Ambient Glow */}
               <div>
                 <label className="block text-xs text-zinc-400 mb-2 ml-1">Ambient Background Light</label>
                 <div className="flex bg-zinc-900 p-1 rounded-lg border border-zinc-800">
                    {['none', 'blue', 'red', 'green'].map((glow) => (
                       <button
                         key={glow}
                         onClick={() => handleSettingChange('ambientGlow', glow)}
                         className={`flex-1 py-1.5 text-xs font-medium rounded-md capitalize transition-all ${
                            settings.ambientGlow === glow 
                            ? 'bg-zinc-700 text-white shadow-sm' 
                            : 'text-zinc-500 hover:text-zinc-300'
                         }`}
                       >
                         {glow}
                       </button>
                    ))}
                 </div>
               </div>
            </div>
          </div>

          <div className="h-px bg-zinc-800" />

          {/* Section: Visual Engine */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Network className="w-4 h-4" /> Visual Engine (SVG / Mermaid)
            </h3>
            <div className="space-y-4">
               {/* Visual Format Toggle */}
               <div>
                 <label className="block text-xs text-zinc-400 mb-2 ml-1">Preferred Diagram Format</label>
                 <div className="grid grid-cols-3 gap-2">
                   {(['auto', 'svg', 'mermaid'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        onClick={() => handleSettingChange('visualFormat', fmt)}
                        className={`px-3 py-2 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-2 capitalize ${
                          settings.visualFormat === fmt
                          ? 'border-orange-500 bg-orange-900/20 text-orange-200' 
                          : 'border-zinc-800 bg-zinc-900 text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {fmt === 'auto' && <Zap size={14} />}
                        {fmt === 'svg' && <Image size={14} />}
                        {fmt === 'mermaid' && <GitFork size={14} />}
                        {fmt}
                      </button>
                   ))}
                 </div>
               </div>
            </div>
          </div>

          <div className="h-px bg-zinc-800" />

          {/* Section: API Gateway */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Globe className="w-4 h-4" /> Neural Gateway
            </h3>
            <div className="space-y-4">
               <div className="grid grid-cols-3 gap-2">
                  {(['system', 'personal', 'openrouter'] as const).map((prov) => (
                    <button
                      key={prov}
                      onClick={() => handleSettingChange('apiProvider', prov)}
                      className={`px-3 py-3 rounded-xl border text-xs font-bold transition-all flex flex-col items-center gap-2 ${
                        settings.apiProvider === prov 
                        ? 'border-orange-500 bg-orange-950/20 text-orange-400 shadow-[0_0_15px_rgba(234,88,12,0.1)]' 
                        : 'border-zinc-800 bg-zinc-900/50 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
                      }`}
                    >
                      {prov === 'system' && <Zap className="w-4 h-4" />}
                      {prov === 'personal' && <Key className="w-4 h-4" />}
                      {prov === 'openrouter' && <Globe className="w-4 h-4" />}
                      <span className="capitalize">{prov}</span>
                    </button>
                  ))}
               </div>

               {settings.apiProvider === 'personal' && (
                 <div className="p-4 bg-zinc-900/50 rounded-xl border border-zinc-800 animate-slide-up">
                    <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
                      Select a personal API key from a paid GCP project to enable higher rate limits and reasoning power.
                    </p>
                    <div className="flex flex-col gap-2">
                        <button 
                           onClick={handlePersonalKeySelect}
                           className="w-full py-2.5 bg-zinc-100 hover:bg-white text-black text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2"
                        >
                           <Key className="w-4 h-4" />
                           Switch to Personal Key
                        </button>
                        <a 
                           href="https://ai.google.dev/gemini-api/docs/billing" 
                           target="_blank" 
                           rel="noreferrer"
                           className="text-[10px] text-zinc-500 hover:text-orange-500 text-center flex items-center justify-center gap-1 mt-1"
                        >
                           Setup Billing Documentation <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>
                 </div>
               )}

               {settings.apiProvider === 'openrouter' && (
                 <div className="p-4 bg-zinc-900/50 rounded-xl border border-zinc-800 animate-slide-up">
                    <label className="block text-xs text-zinc-400 mb-2 ml-1">OpenRouter API Key</label>
                    <input 
                       type="password" 
                       value={settings.openRouterKey || ''}
                       placeholder="sk-or-v1-..."
                       onChange={(e) => handleSettingChange('openRouterKey', e.target.value)}
                       className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500 font-mono transition-colors"
                    />
                    <p className="text-[10px] text-zinc-600 mt-2 italic">Key is stored locally in your browser memory.</p>
                 </div>
               )}
            </div>
          </div>

          <div className="h-px bg-zinc-800" />

          {/* Section: Typography & Layout */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Type className="w-4 h-4" /> Reading Experience
            </h3>
            <div className="space-y-4">
               {/* Font Size */}
               <div className="flex items-center justify-between p-3 bg-zinc-900/50 rounded-xl border border-zinc-800">
                 <div className="flex items-center gap-3">
                   <Type className="w-5 h-5 text-zinc-400" />
                   <span className="text-sm font-medium text-zinc-200">Text Size</span>
                 </div>
                 <div className="flex bg-zinc-800 p-0.5 rounded-lg">
                   {(['small', 'medium', 'large'] as const).map((size) => (
                      <button
                        key={size}
                        onClick={() => handleSettingChange('fontSize', size)}
                        className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-all ${settings.fontSize === size ? 'bg-orange-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'}`}
                      >
                        {size}
                      </button>
                   ))}
                 </div>
               </div>
            </div>
          </div>

          <div className="h-px bg-zinc-800" />

          {/* Section: Neural Config */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <BrainCircuit className="w-4 h-4" /> Neural Config
            </h3>
            <div className="space-y-4">
              <div className="p-4 bg-zinc-900/50 rounded-xl border border-zinc-800">
                 <div className="flex items-center justify-between mb-3">
                   <span className="block text-sm font-medium text-zinc-200">Reasoning Power</span>
                   <span className={`text-xs font-bold px-2 py-1 rounded ${
                     settings.reasoningEffort === 'high' ? 'bg-purple-900/30 text-purple-400' : 
                     settings.reasoningEffort === 'medium' ? 'bg-blue-900/30 text-blue-400' : 
                     'bg-zinc-800 text-zinc-400'
                   }`}>
                     {settings.reasoningEffort === 'high' ? 'Deep Thinker' : settings.reasoningEffort === 'medium' ? 'Balanced' : 'Fast'}
                   </span>
                 </div>
                 <input 
                    type="range" 
                    min="0" max="2" 
                    step="1"
                    value={settings.reasoningEffort === 'low' ? 0 : settings.reasoningEffort === 'medium' ? 1 : 2}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      handleSettingChange('reasoningEffort', val === 0 ? 'low' : val === 1 ? 'medium' : 'high');
                    }}
                    className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-600"
                 />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-medium text-zinc-300 mb-2">Danger Zone</h3>
            <button 
              onClick={() => {
                if (window.confirm('Are you sure you want to clear all chat history?')) {
                  onClearHistory();
                }
              }}
              className="w-full flex items-center justify-center gap-2 bg-red-900/10 hover:bg-red-900/20 text-red-500 border border-red-900/30 hover:border-red-500 rounded-lg px-4 py-3 transition-all text-sm font-medium"
            >
              <Trash2 className="w-4 h-4" />
              Clear Local Memory
            </button>
          </div>
        </div>
        
        <div className="p-4 border-t border-zinc-800 bg-zinc-900/80 backdrop-blur">
             <button 
                onClick={onClose}
                className="w-full flex items-center justify-center gap-2 bg-zinc-100 hover:bg-white text-black font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]"
             >
                <Save className="w-4 h-4" />
                Save Changes
             </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
