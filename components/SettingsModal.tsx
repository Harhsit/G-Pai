
import React, { useState } from 'react';
import { X, User, Save, Palette, ToggleLeft, ToggleRight, Cloud, Image as ImageIcon, ShieldAlert, RefreshCw } from 'lucide-react';
import { AppSettings } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onClearHistory: () => void;
  settings: AppSettings;
  onSaveSettings: (newSettings: AppSettings) => void;
}

const SettingsModal: React.FC<Props> = ({ isOpen, onClose, onClearHistory, settings, onSaveSettings }) => {
  if (!isOpen) return null;

  const [isResetting, setIsResetting] = useState(false);

  const handleSettingChange = (key: keyof AppSettings, value: any) => {
    onSaveSettings({
      ...settings,
      [key]: value
    });
  };

  const handleResetIdentity = () => {
      // Logic to preserve chat history but reset Puter Identity to bypass limits
      if (confirm("Reset System Identity?\n\nThis will refresh your connection ID to fix usage limit issues. Your chats and settings will be saved.")) {
          setIsResetting(true);
          
          // 1. Backup GPAI Data
          const chats = localStorage.getItem('gpai_chats');
          const prefs = localStorage.getItem('gpai_settings');
          
          // 2. Clear ALL storage (which nukes Puter ID/Token)
          localStorage.clear();
          sessionStorage.clear();
          
          // 3. Restore GPAI Data
          if (chats) localStorage.setItem('gpai_chats', chats);
          if (prefs) localStorage.setItem('gpai_settings', prefs);
          
          // 4. Reload page to force new ID generation
          setTimeout(() => {
              window.location.reload();
          }, 1000);
      }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-[#121212] border border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
          <h2 className="text-xl font-serif font-bold text-white flex items-center gap-2">
            GPAI Settings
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
          
          {/* Section: Appearance */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Palette className="w-4 h-4" /> Appearance & Theme
            </h3>
            <div className="space-y-4">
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

               <div>
                 <label className="block text-xs text-zinc-400 mb-2 ml-1">Ambient Background Light</label>
                 <div className="flex bg-zinc-900 p-1 rounded-lg border border-zinc-800 mb-2">
                    {['none', 'blue', 'red', 'green', 'orange'].map((glow) => (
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
                 
                 <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800 mt-2">
                    <div className="flex items-center justify-between mb-1.5">
                       <label className="text-xs text-zinc-400">Glow Intensity</label>
                       <span className="text-xs font-mono text-zinc-500">{Math.round((settings.ambientContrast || 0.1) * 100)}%</span>
                    </div>
                    <input 
                        type="range" 
                        min="0.05" max="0.5" step="0.05"
                        value={settings.ambientContrast || 0.1}
                        onChange={(e) => handleSettingChange('ambientContrast', parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-600"
                    />
                 </div>
               </div>
            </div>
          </div>

          <div className="h-px bg-zinc-800" />

           {/* Section: AI Features */}
           <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Cloud className="w-4 h-4" /> AI Capabilities
            </h3>
            <div className="space-y-4">
              {/* Image Generation */}
              <div className="p-4 bg-zinc-900/50 rounded-xl border border-zinc-800 hover:border-zinc-700 transition-colors">
                  <div className="flex items-center justify-between">
                      <div>
                          <span className="text-sm font-bold text-white flex items-center gap-2">
                              <ImageIcon size={16} className="text-pink-500" /> Fast AI Image Generation
                          </span>
                          <p className="text-[10px] text-zinc-500 mt-1">Generates visuals instantly using accelerated models.</p>
                      </div>
                      <button 
                         onClick={() => handleSettingChange('enableImageGeneration', !settings.enableImageGeneration)}
                         className={`text-2xl transition-colors ${settings.enableImageGeneration ? 'text-green-500' : 'text-zinc-600'}`}
                      >
                         {settings.enableImageGeneration ? <ToggleRight /> : <ToggleLeft />}
                      </button>
                  </div>
              </div>
            </div>
          </div>

          <div className="h-px bg-zinc-800" />

          {/* Section: System & Reset */}
          <div>
            <h3 className="text-xs font-bold text-red-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> System Zone
            </h3>
            
            <div className="p-4 bg-red-900/10 rounded-xl border border-red-900/30">
                <div className="flex items-start gap-3">
                    <div className="p-2 bg-red-900/20 rounded-lg text-red-500">
                        <RefreshCw size={18} />
                    </div>
                    <div>
                        <h4 className="text-sm font-bold text-white">Reset Identity / Change ID</h4>
                        <p className="text-xs text-zinc-400 mt-1 mb-3 leading-relaxed">
                            Use this if you hit "Rate Limit" or "Quota Exceeded" errors. It resets your Puter connection ID but keeps your chats safe.
                        </p>
                        <button 
                            onClick={handleResetIdentity}
                            disabled={isResetting}
                            className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-all shadow-lg"
                        >
                            {isResetting ? <RefreshCw size={14} className="animate-spin" /> : <ShieldAlert size={14} />}
                            {isResetting ? 'Refreshing...' : 'Change Identity'}
                        </button>
                    </div>
                </div>
            </div>
          </div>

        </div>
        
        <div className="p-4 border-t border-zinc-800 bg-zinc-900/80 backdrop-blur">
             <button 
                onClick={onClose}
                className="w-full flex items-center justify-center gap-2 bg-zinc-100 hover:bg-white text-black font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl"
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
