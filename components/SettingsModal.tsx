import React, { useState } from 'react';
import { X, User, Save, Palette, ToggleLeft, ToggleRight, Cloud, Image as ImageIcon, ShieldAlert, RefreshCw, Sparkles, MessageSquare, Sun, Monitor } from 'lucide-react';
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

  const [activeTab, setActiveTab] = useState<'appearance' | 'identity' | 'system'>('appearance');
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
          const chats = localStorage.getItem('gpai_chats');
          const prefs = localStorage.getItem('gpai_settings');
          localStorage.clear();
          sessionStorage.clear();
          if (chats) localStorage.setItem('gpai_chats', chats);
          if (prefs) localStorage.setItem('gpai_settings', prefs);
          setTimeout(() => {
              window.location.reload();
          }, 1000);
      }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-[#121212] border border-zinc-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
          <h2 className="text-xl font-serif font-bold text-white flex items-center gap-2">
            Settings
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors bg-zinc-800 hover:bg-zinc-700 p-1.5 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex flex-1 overflow-hidden">
            {/* Sidebar Navigation */}
            <div className="w-48 bg-[#0e0e10] border-r border-zinc-800 p-4 space-y-2 hidden md:block">
                {[
                    { id: 'appearance', label: 'Theme & Color', icon: Palette },
                    { id: 'identity', label: 'Identity & AI', icon: User },
                    { id: 'system', label: 'System & Data', icon: ShieldAlert },
                ].map((item) => (
                    <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id as any)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === item.id ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900'}`}
                    >
                        <item.icon size={16} />
                        {item.label}
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="flex-1 p-6 overflow-y-auto custom-scrollbar bg-[#09090b]">
                
                {/* --- APPEARANCE TAB --- */}
                {activeTab === 'appearance' && (
                    <div className="space-y-8 animate-reveal">
                        
                        {/* 1. Base Theme */}
                        <div>
                            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <Monitor size={14} /> Base Theme
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    { id: 'default', label: 'Default (Zinc)', color: '#18181b' },
                                    { id: 'midnight', label: 'Midnight (Black)', color: '#000000' },
                                    { id: 'forest', label: 'Forest (Green)', color: '#0c140c' },
                                    { id: 'ocean', label: 'Ocean (Blue)', color: '#0b0e14' },
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => handleSettingChange('uiTheme', t.id)}
                                        className={`p-3 rounded-xl border text-sm font-bold transition-all flex items-center gap-3 ${
                                            settings.uiTheme === t.id
                                            ? 'border-[var(--accent-color)] bg-zinc-800 text-white' 
                                            : 'border-zinc-800 bg-zinc-900/50 text-zinc-500 hover:bg-zinc-800'
                                        }`}
                                    >
                                        <div className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: t.color }}></div>
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        
                        <div className="h-px bg-zinc-800" />

                        {/* 2. Accent Color */}
                        <div>
                            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <Sparkles size={14} /> Accent Color
                            </h3>
                            <div className="flex gap-4">
                                {[
                                    { id: 'orange', color: '#ea580c' },
                                    { id: 'blue', color: '#3b82f6' },
                                    { id: 'green', color: '#22c55e' },
                                    { id: 'purple', color: '#a855f7' },
                                    { id: 'pink', color: '#ec4899' },
                                ].map((c) => (
                                    <button
                                        key={c.id}
                                        onClick={() => handleSettingChange('accentColor', c.id)}
                                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                                            settings.accentColor === c.id ? 'ring-2 ring-white scale-110' : 'hover:scale-105 opacity-70 hover:opacity-100'
                                        }`}
                                        style={{ backgroundColor: c.color }}
                                    >
                                        {settings.accentColor === c.id && <div className="w-2 h-2 bg-white rounded-full" />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="h-px bg-zinc-800" />

                        {/* 3. Ambient Glow Control */}
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                                    <Sun size={14} /> Ambient Light
                                </h3>
                                <select 
                                    value={settings.ambientGlow}
                                    onChange={(e) => handleSettingChange('ambientGlow', e.target.value)}
                                    className="bg-zinc-900 border border-zinc-700 text-xs text-zinc-300 rounded px-2 py-1 focus:outline-none"
                                >
                                    <option value="none">Off</option>
                                    <option value="orange">Orange</option>
                                    <option value="blue">Blue</option>
                                    <option value="purple">Purple</option>
                                    <option value="green">Green</option>
                                    <option value="red">Red</option>
                                </select>
                            </div>
                            
                            <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs text-zinc-400">Glow Intensity</span>
                                    <span className="text-xs font-mono text-zinc-500">{Math.round((settings.ambientContrast || 0.1) * 100)}%</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="0.05" 
                                    max="0.5" 
                                    step="0.05"
                                    value={settings.ambientContrast || 0.1}
                                    onChange={(e) => handleSettingChange('ambientContrast', parseFloat(e.target.value))}
                                    className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                                />
                            </div>
                        </div>

                        <div className="h-px bg-zinc-800" />

                        {/* 4. Chat Bubble Style */}
                         <div>
                            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <MessageSquare size={14} /> Chat Bubble Style
                            </h3>
                            <div className="grid grid-cols-3 gap-3">
                                {[
                                    { id: 'modern', label: 'Modern' },
                                    { id: 'glass', label: 'Glass' },
                                    { id: 'retro', label: 'Retro' },
                                ].map((s) => (
                                    <button
                                        key={s.id}
                                        onClick={() => handleSettingChange('bubbleStyle', s.id)}
                                        className={`p-3 rounded-lg border text-xs font-bold transition-all ${
                                            settings.bubbleStyle === s.id
                                            ? 'border-[var(--accent-color)] bg-zinc-800 text-white' 
                                            : 'border-zinc-800 bg-zinc-900 text-zinc-500'
                                        }`}
                                    >
                                        {s.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* --- IDENTITY TAB --- */}
                {activeTab === 'identity' && (
                    <div className="space-y-6 animate-reveal">
                        <div>
                            <label className="block text-xs text-zinc-400 mb-1.5 ml-1">Your Name</label>
                            <input 
                                type="text" 
                                value={settings.userName}
                                onChange={(e) => handleSettingChange('userName', e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-[var(--accent-color)]"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-zinc-400 mb-1.5 ml-1">Your Role</label>
                            <input 
                                type="text" 
                                value={settings.userRole}
                                onChange={(e) => handleSettingChange('userRole', e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-[var(--accent-color)]"
                            />
                        </div>
                         <div className="p-4 bg-zinc-900/50 rounded-xl border border-zinc-800 flex items-center justify-between mt-6">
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
                )}

                {/* --- SYSTEM TAB --- */}
                {activeTab === 'system' && (
                    <div className="space-y-6 animate-reveal">
                         <div className="bg-red-950/20 p-4 rounded-xl border border-red-900/40">
                            <h3 className="text-xs font-bold text-red-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                              <ShieldAlert className="w-4 h-4" /> Danger Zone
                            </h3>
                            
                            <div className="flex flex-col gap-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="text-sm font-bold text-white">Reset Identity</h4>
                                        <p className="text-[10px] text-zinc-400 mt-1 max-w-[200px]">
                                            Refreshes connection ID to fix Puter limits.
                                        </p>
                                    </div>
                                    <button 
                                        onClick={handleResetIdentity}
                                        disabled={isResetting}
                                        className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-all shadow-lg justify-center"
                                    >
                                        {isResetting ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                                        {isResetting ? 'Resetting...' : 'Change ID'}
                                    </button>
                                </div>
                                <div className="h-px bg-red-900/30 w-full" />
                                <div className="flex items-center justify-between">
                                     <div>
                                        <h4 className="text-sm font-bold text-zinc-300">Clear All Chats</h4>
                                    </div>
                                    <button 
                                        onClick={onClearHistory}
                                        className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-bold border border-zinc-700"
                                    >
                                        Delete All
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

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