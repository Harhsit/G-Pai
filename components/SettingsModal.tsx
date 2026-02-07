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
      if (confirm("Reset System Identity?\n\nThis will refresh your connection ID to fix Puter usage limits. Your chats and settings will be saved.")) {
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
            Settings
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors bg-zinc-800 hover:bg-zinc-700 p-1.5 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 space-y-8 overflow-y-auto custom-scrollbar flex-1">
          
          {/* Section: Profile */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <User className="w-4 h-4" /> Identity
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                 <label className="block text-xs text-zinc-400 mb-1.5 ml-1">Name</label>
                 <input 
                    type="text" 
                    value={settings.userName}
                    onChange={(e) => handleSettingChange('userName', e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
                 />
              </div>
              <div>
                 <label className="block text-xs text-zinc-400 mb-1.5 ml-1">Role</label>
                 <input 
                    type="text" 
                    value={settings.userRole}
                    onChange={(e) => handleSettingChange('userRole', e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
                 />
              </div>
            </div>
          </div>

          <div className="h-px bg-zinc-800" />
          
          {/* Section: Appearance */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Palette className="w-4 h-4" /> Visuals
            </h3>
            <div className="space-y-4">
               <div>
                 <label className="block text-xs text-zinc-400 mb-2 ml-1">Theme</label>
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
            </div>
          </div>

          <div className="h-px bg-zinc-800" />

           {/* Section: AI */}
           <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Cloud className="w-4 h-4" /> Features
            </h3>
            <div className="p-4 bg-zinc-900/50 rounded-xl border border-zinc-800 flex items-center justify-between">
                  <div>
                      <span className="text-sm font-bold text-white flex items-center gap-2">
                          <ImageIcon size={16} className="text-pink-500" /> Image Generation
                      </span>
                  </div>
                  <button 
                     onClick={() => handleSettingChange('enableImageGeneration', !settings.enableImageGeneration)}
                     className={`text-2xl transition-colors ${settings.enableImageGeneration ? 'text-green-500' : 'text-zinc-600'}`}
                  >
                     {settings.enableImageGeneration ? <ToggleRight /> : <ToggleLeft />}
                  </button>
            </div>
          </div>

          <div className="h-px bg-zinc-800" />

          {/* Section: System & Reset - EMPHASIZED */}
          <div className="bg-red-950/20 p-4 rounded-xl border border-red-900/40">
            <h3 className="text-xs font-bold text-red-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> System & Data
            </h3>
            
            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="text-sm font-bold text-white">Reset Identity (Fix Limits)</h4>
                        <p className="text-[10px] text-zinc-400 mt-1 max-w-[200px]">
                            Refreshes your browser's connection ID to bypass Puter usage limits. Chats are preserved.
                        </p>
                    </div>
                    <button 
                        onClick={handleResetIdentity}
                        disabled={isResetting}
                        className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-all shadow-lg min-w-[120px] justify-center"
                    >
                        {isResetting ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                        {isResetting ? 'Resetting...' : 'Change ID'}
                    </button>
                </div>

                <div className="h-px bg-red-900/30 w-full" />

                <div className="flex items-center justify-between">
                     <div>
                        <h4 className="text-sm font-bold text-zinc-300">Clear All Chats</h4>
                        <p className="text-[10px] text-zinc-500 mt-1">Permanently deletes all history.</p>
                    </div>
                    <button 
                        onClick={onClearHistory}
                        className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-bold border border-zinc-700 min-w-[120px]"
                    >
                        Delete All
                    </button>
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