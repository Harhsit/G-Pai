
import React, { useState } from 'react';
import { X, User, Save, Palette, ToggleLeft, ToggleRight, ShieldAlert, RefreshCw, Sparkles, MessageSquare, Sun, Monitor, FileKey, Crosshair, Terminal, Activity } from 'lucide-react';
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

  const [activeTab, setActiveTab] = useState<'visuals' | 'profile' | 'system'>('profile');
  const [isResetting, setIsResetting] = useState(false);

  const handleSettingChange = (key: keyof AppSettings, value: any) => {
    onSaveSettings({
      ...settings,
      [key]: value
    });
  };

  const handleResetIdentity = () => {
      if (confirm("RE-INITIALIZE IDENTITY PROTOCOL?\n\nThis will refresh your connection ID. Chats will be preserved.")) {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in font-mono">
      {/* Military Frame */}
      <div className="bg-[#050505] border border-zinc-800 w-full max-w-4xl shadow-[0_0_50px_rgba(0,0,0,0.7)] flex flex-col max-h-[90vh] relative overflow-hidden ring-1 ring-white/10">
        
        {/* Decorative HUD Lines */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[var(--accent-color)] to-transparent opacity-70" />
        <div className="absolute bottom-0 left-0 w-full h-[1px] bg-zinc-900" />
        <div className="absolute top-0 left-0 w-2 h-2 border-l border-t border-[var(--accent-color)]" />
        <div className="absolute top-0 right-0 w-2 h-2 border-r border-t border-[var(--accent-color)]" />
        <div className="absolute bottom-0 left-0 w-2 h-2 border-l border-b border-[var(--accent-color)]" />
        <div className="absolute bottom-0 right-0 w-2 h-2 border-r border-b border-[var(--accent-color)]" />

        {/* Header */}
        <div className="p-5 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/30 backdrop-blur-sm">
          <div className="flex items-center gap-4">
             <div className="w-1.5 h-8 bg-[var(--accent-color)] shadow-[0_0_10px_var(--accent-color)]"></div>
             <div>
                <h2 className="text-xl font-bold text-white tracking-tighter uppercase font-sans">System Configuration</h2>
                <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                    <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">Status: ONLINE // Clearance: ALPHA</p>
                </div>
             </div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-red-500 transition-colors p-2 hover:bg-red-900/10 border border-transparent hover:border-red-900/50 group">
            <X className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
          </button>
        </div>
        
        <div className="flex flex-1 overflow-hidden">
            {/* Sidebar Navigation - Tactical Style */}
            <div className="w-64 bg-[#080808] border-r border-zinc-800 p-2 space-y-1 hidden md:block">
                {[
                    { id: 'profile', label: 'ID / PROFILE', icon: User, desc: 'Name, Role, Biometrics' },
                    { id: 'visuals', label: 'HUD / VISUALS', icon: Crosshair, desc: 'Theme, Optics, UI' },
                    { id: 'system', label: 'SYS / DATA', icon: FileKey, desc: 'Reset, Logs, APIs' },
                ].map((item) => (
                    <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id as any)}
                        className={`w-full text-left p-4 border-l-2 transition-all group relative overflow-hidden ${
                            activeTab === item.id 
                            ? 'border-[var(--accent-color)] bg-zinc-900/60 text-white' 
                            : 'border-transparent text-zinc-600 hover:text-zinc-300 hover:bg-zinc-900/30'
                        }`}
                    >
                        <div className={`absolute inset-0 bg-gradient-to-r from-[var(--accent-color)]/10 to-transparent transition-transform duration-300 ${activeTab === item.id ? 'translate-x-0' : '-translate-x-full'}`} />
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-1">
                                <item.icon size={16} className={activeTab === item.id ? 'text-[var(--accent-color)]' : ''} />
                                <span className="text-sm font-bold tracking-wider font-mono">{item.label}</span>
                            </div>
                            <span className="text-[9px] opacity-50 pl-7 block font-mono uppercase tracking-tight">{item.desc}</span>
                        </div>
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="flex-1 p-8 overflow-y-auto custom-scrollbar bg-[#050505] relative">
                {/* Background Grid */}
                <div className="absolute inset-0 pointer-events-none opacity-[0.04]" 
                     style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
                </div>

                {/* --- PROFILE TAB (Restored & Military) --- */}
                {activeTab === 'profile' && (
                    <div className="space-y-8 animate-reveal relative z-10 max-w-2xl">
                        <div className="border border-zinc-800 bg-zinc-900/20 p-6 relative group hover:border-zinc-700 transition-colors">
                             <div className="absolute -top-3 left-4 bg-[#050505] px-2 text-[10px] font-bold text-[var(--accent-color)] uppercase tracking-widest border border-zinc-800">
                                Operative Identity
                             </div>
                             
                             <div className="space-y-6 mt-2">
                                <div>
                                    <label className="flex items-center gap-2 text-[10px] text-zinc-500 uppercase tracking-widest mb-2 font-bold">
                                        <Terminal size={12} /> Designation (Name)
                                    </label>
                                    <input 
                                        type="text" 
                                        value={settings.userName}
                                        onChange={(e) => handleSettingChange('userName', e.target.value)}
                                        className="w-full bg-black border border-zinc-800 p-4 text-sm text-white focus:outline-none focus:border-[var(--accent-color)] focus:ring-1 focus:ring-[var(--accent-color)] font-mono tracking-wide placeholder-zinc-700 transition-all"
                                        placeholder="ENTER NAME"
                                    />
                                </div>
                                <div>
                                    <label className="flex items-center gap-2 text-[10px] text-zinc-500 uppercase tracking-widest mb-2 font-bold">
                                        <Activity size={12} /> Role / Classification
                                    </label>
                                    <input 
                                        type="text" 
                                        value={settings.userRole}
                                        onChange={(e) => handleSettingChange('userRole', e.target.value)}
                                        className="w-full bg-black border border-zinc-800 p-4 text-sm text-white focus:outline-none focus:border-[var(--accent-color)] focus:ring-1 focus:ring-[var(--accent-color)] font-mono tracking-wide placeholder-zinc-700 transition-all"
                                        placeholder="ENTER ROLE (e.g. Student, Engineer)"
                                    />
                                </div>
                             </div>
                        </div>

                        {/* Image Gen Toggle in Military Style */}
                        <div className="border border-zinc-800 bg-zinc-900/20 p-6 flex items-center justify-between hover:border-zinc-700 transition-colors">
                             <div>
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">Visual Synthesis Engine</h3>
                                <p className="text-[10px] text-zinc-500 mt-1 font-mono uppercase">ENABLE AI IMAGE GENERATION PROTOCOLS</p>
                             </div>
                             <button 
                                onClick={() => handleSettingChange('enableImageGeneration', !settings.enableImageGeneration)}
                                className={`transition-all duration-300 transform ${settings.enableImageGeneration ? 'text-[var(--accent-color)] scale-110 drop-shadow-[0_0_8px_var(--accent-color)]' : 'text-zinc-700 hover:text-zinc-500'}`}
                             >
                                {settings.enableImageGeneration ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
                             </button>
                        </div>
                    </div>
                )}

                {/* --- VISUALS TAB --- */}
                {activeTab === 'visuals' && (
                    <div className="space-y-8 animate-reveal relative z-10 max-w-2xl">
                         {/* Theme Selection */}
                        <div className="border border-zinc-800 bg-zinc-900/20 p-6 relative">
                             <div className="absolute -top-3 left-4 bg-[#050505] px-2 text-[10px] font-bold text-[var(--accent-color)] uppercase tracking-widest border border-zinc-800">
                                Interface Skin
                             </div>
                             <div className="grid grid-cols-2 gap-4 mt-2">
                                {[
                                    { id: 'default', label: 'STD ZINC', color: '#18181b' },
                                    { id: 'midnight', label: 'STEALTH OPS', color: '#000000' },
                                    { id: 'forest', label: 'CAMO GREEN', color: '#0c140c' },
                                    { id: 'ocean', label: 'NAVY BLUE', color: '#0b0e14' },
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => handleSettingChange('uiTheme', t.id)}
                                        className={`p-4 border text-xs font-bold transition-all flex items-center gap-3 font-mono uppercase tracking-wider ${
                                            settings.uiTheme === t.id
                                            ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/10 text-white shadow-[0_0_15px_rgba(0,0,0,0.5)]' 
                                            : 'border-zinc-800 bg-black text-zinc-600 hover:border-zinc-600 hover:text-zinc-400'
                                        }`}
                                    >
                                        <div className="w-3 h-3 border border-white/20" style={{ backgroundColor: t.color }}></div>
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Accent Color */}
                        <div className="border border-zinc-800 bg-zinc-900/20 p-6 relative">
                             <div className="absolute -top-3 left-4 bg-[#050505] px-2 text-[10px] font-bold text-[var(--accent-color)] uppercase tracking-widest border border-zinc-800">
                                Signal Frequency
                             </div>
                             <div className="flex gap-4 mt-2">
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
                                        className={`w-12 h-12 flex items-center justify-center transition-all border border-zinc-800 bg-black hover:border-white/50 ${
                                            settings.accentColor === c.id ? 'ring-1 ring-white shadow-[0_0_10px_rgba(255,255,255,0.2)]' : 'opacity-60 hover:opacity-100'
                                        }`}
                                    >
                                        <div className="w-6 h-6" style={{ backgroundColor: c.color }} />
                                    </button>
                                ))}
                            </div>
                        </div>
                        
                         {/* Ambient Light */}
                        <div className="border border-zinc-800 bg-zinc-900/20 p-6 relative">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                                    <Sun size={12} /> Ambient Glow
                                </h3>
                                <select 
                                    value={settings.ambientGlow}
                                    onChange={(e) => handleSettingChange('ambientGlow', e.target.value)}
                                    className="bg-black border border-zinc-800 text-xs text-white rounded-none px-2 py-1 focus:outline-none focus:border-[var(--accent-color)] font-mono uppercase"
                                >
                                    <option value="none">DISABLED</option>
                                    <option value="orange">ORANGE</option>
                                    <option value="blue">BLUE</option>
                                    <option value="purple">PURPLE</option>
                                    <option value="green">GREEN</option>
                                    <option value="red">RED</option>
                                </select>
                            </div>
                            <input 
                                type="range" 
                                min="0.05" 
                                max="0.5" 
                                step="0.05"
                                value={settings.ambientContrast || 0.1}
                                onChange={(e) => handleSettingChange('ambientContrast', parseFloat(e.target.value))}
                                className="w-full h-1 bg-zinc-800 rounded-none appearance-none cursor-pointer"
                            />
                        </div>
                    </div>
                )}

                {/* --- SYSTEM TAB --- */}
                {activeTab === 'system' && (
                    <div className="space-y-6 animate-reveal relative z-10 max-w-2xl">
                         <div className="border border-red-900/30 bg-red-950/5 p-6 relative">
                            <div className="absolute -top-3 left-4 bg-[#050505] px-2 text-[10px] font-bold text-red-500 uppercase tracking-widest border border-red-900/30">
                                Hazardous Operations
                            </div>
                            
                            <div className="space-y-6 mt-2">
                                <div className="flex items-center justify-between group">
                                    <div>
                                        <h4 className="text-sm font-bold text-white font-mono uppercase">Re-Key Connection</h4>
                                        <p className="text-[10px] text-zinc-500 mt-1 max-w-[200px] font-mono">
                                            FORCE REFRESH IDENTITY TOKEN
                                        </p>
                                    </div>
                                    <button 
                                        onClick={handleResetIdentity}
                                        disabled={isResetting}
                                        className="px-5 py-2 border border-red-600/50 hover:bg-red-600 text-red-500 hover:text-black text-xs font-bold font-mono uppercase tracking-widest flex items-center gap-2 transition-all"
                                    >
                                        {isResetting ? <RefreshCw size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                                        {isResetting ? 'EXECUTING...' : 'EXECUTE'}
                                    </button>
                                </div>
                                
                                <div className="h-px bg-red-900/20 w-full" />
                                
                                <div className="flex items-center justify-between">
                                     <div>
                                        <h4 className="text-sm font-bold text-zinc-300 font-mono uppercase">Purge Archives</h4>
                                    </div>
                                    <button 
                                        onClick={onClearHistory}
                                        className="px-5 py-2 border border-zinc-700 hover:border-white hover:bg-white hover:text-black text-zinc-400 text-xs font-bold font-mono uppercase tracking-widest transition-all"
                                    >
                                        DELETE ALL
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
        
        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-900/30 backdrop-blur flex justify-end gap-4">
             <button 
                onClick={onClose}
                className="px-8 py-3 bg-[var(--accent-color)] hover:bg-white text-black font-bold text-xs font-mono uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(234,88,12,0.2)] hover:shadow-[0_0_30px_rgba(255,255,255,0.4)] clip-path-slant"
                style={{ clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)' }}
             >
                Confirm Changes
             </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
