
import React, { useState } from 'react';
import { X, User, Save, Palette, ToggleLeft, ToggleRight, ShieldAlert, RefreshCw, Sparkles, MessageSquare, Sun, Monitor, FileKey, Zap } from 'lucide-react';
import { AppSettings } from '../types';
import { resetPuterSession } from '../services/storageService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onClearHistory: () => void;
  settings: AppSettings;
  onSaveSettings: (newSettings: AppSettings) => void;
}

const SettingsModal: React.FC<Props> = ({ isOpen, onClose, onClearHistory, settings, onSaveSettings }) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'profile' | 'visuals' | 'system'>('profile');
  const [isResetting, setIsResetting] = useState(false);

  const handleSettingChange = (key: keyof AppSettings, value: any) => {
    onSaveSettings({
      ...settings,
      [key]: value
    });
  };

  const handleResetSession = async () => {
      if (confirm("This will refresh your connection ID to bypass limits. Your chats will be saved, but the page will reload. Continue?")) {
          setIsResetting(true);
          await resetPuterSession();
      }
  };

  const tabs = [
    { id: 'profile', label: 'Profile & AI', icon: User },
    { id: 'visuals', label: 'Appearance', icon: Palette },
    { id: 'system', label: 'System', icon: FileKey },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in font-sans">
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        
        {/* Header */}
        <div className="p-4 border-b border-[var(--border-color)] flex justify-between items-center bg-[var(--bg-sidebar)]">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Settings</h2>
          <button onClick={onClose} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-2 rounded-full hover:bg-[var(--bg-main)] transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="flex flex-1 overflow-hidden">
            {/* Sidebar Navigation */}
            <div className="w-48 bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] p-2 space-y-1 hidden md:block">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 text-sm font-medium transition-all ${
                            activeTab === tab.id 
                            ? 'bg-[var(--accent-color)] text-white shadow-md' 
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        <tab.icon size={16} />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="flex-1 p-6 overflow-y-auto custom-scrollbar bg-[var(--bg-card)]">
                
                {/* --- PROFILE TAB --- */}
                {activeTab === 'profile' && (
                    <div className="space-y-6 animate-reveal">
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-4 border-b border-[var(--border-color)] pb-2">User Profile</h3>
                            <div className="grid gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Display Name</label>
                                    <input 
                                        type="text" 
                                        value={settings.userName}
                                        onChange={(e) => handleSettingChange('userName', e.target.value)}
                                        className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-color)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Role / Major</label>
                                    <input 
                                        type="text" 
                                        value={settings.userRole}
                                        onChange={(e) => handleSettingChange('userRole', e.target.value)}
                                        className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-color)]"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4 pt-4">
                             <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-4 border-b border-[var(--border-color)] pb-2">AI Capabilities</h3>
                             
                             <div className="flex items-center justify-between p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)]">
                                 <div>
                                    <div className="font-medium text-sm text-[var(--text-primary)]">Image Generation</div>
                                    <div className="text-xs text-[var(--text-secondary)]">Allow AI to generate diagrams and images</div>
                                 </div>
                                 <button 
                                    onClick={() => handleSettingChange('enableImageGeneration', !settings.enableImageGeneration)}
                                    className={`${settings.enableImageGeneration ? 'text-[var(--accent-color)]' : 'text-[var(--text-secondary)]'}`}
                                 >
                                    {settings.enableImageGeneration ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
                                 </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* --- VISUALS TAB --- */}
                {activeTab === 'visuals' && (
                    <div className="space-y-6 animate-reveal">
                        <div className="space-y-4">
                             <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-4 border-b border-[var(--border-color)] pb-2">Theme</h3>
                             <div className="grid grid-cols-2 gap-3">
                                {[
                                    { id: 'default', label: 'Zinc Dark', color: '#18181b' },
                                    { id: 'midnight', label: 'Midnight', color: '#000000' },
                                    { id: 'forest', label: 'Forest', color: '#0c140c' },
                                    { id: 'ocean', label: 'Ocean', color: '#0b0e14' },
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => handleSettingChange('uiTheme', t.id)}
                                        className={`p-3 rounded-lg border text-sm font-medium transition-all flex items-center gap-2 ${
                                            settings.uiTheme === t.id
                                            ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-white' 
                                            : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-[var(--text-secondary)]'
                                        }`}
                                    >
                                        <div className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: t.color }}></div>
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4">
                             <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-4 border-b border-[var(--border-color)] pb-2">Accent Color</h3>
                             <div className="flex gap-3">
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
                                            settings.accentColor === c.id ? 'ring-2 ring-offset-2 ring-offset-[var(--bg-card)] ring-[var(--text-primary)]' : 'opacity-70 hover:opacity-100'
                                        }`}
                                        style={{ backgroundColor: c.color }}
                                    >
                                        {settings.accentColor === c.id && <Sparkles size={16} className="text-white" />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4">
                             <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-4 border-b border-[var(--border-color)] pb-2">Ambient Glow</h3>
                             <div className="flex items-center gap-4">
                                <select 
                                    value={settings.ambientGlow}
                                    onChange={(e) => handleSettingChange('ambientGlow', e.target.value)}
                                    className="bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none"
                                >
                                    <option value="none">Disabled</option>
                                    <option value="orange">Orange</option>
                                    <option value="blue">Blue</option>
                                    <option value="purple">Purple</option>
                                    <option value="green">Green</option>
                                    <option value="red">Red</option>
                                </select>
                                <div className="flex-1">
                                    <input 
                                        type="range" 
                                        min="0.05" 
                                        max="0.5" 
                                        step="0.05"
                                        value={settings.ambientContrast || 0.1}
                                        onChange={(e) => handleSettingChange('ambientContrast', parseFloat(e.target.value))}
                                        className="w-full h-2 bg-[var(--bg-main)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-color)]"
                                    />
                                </div>
                             </div>
                        </div>
                    </div>
                )}

                {/* --- SYSTEM TAB --- */}
                {activeTab === 'system' && (
                    <div className="space-y-6 animate-reveal">
                         {/* BYPASS LIMITS */}
                         <div className="p-4 rounded-lg border border-blue-900/30 bg-blue-900/10">
                            <h3 className="text-sm font-bold text-blue-400 mb-2 flex items-center gap-2">
                                <Zap size={16} /> Bypass Limits
                            </h3>
                            <p className="text-xs text-[var(--text-secondary)] mb-4">
                                If you are hitting usage limits on the AI, you can reset your session ID. 
                                <br/><span className="text-white font-medium">Your chat history will be preserved.</span>
                            </p>
                            <button 
                                onClick={handleResetSession}
                                disabled={isResetting}
                                className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2"
                            >
                                <RefreshCw size={14} className={isResetting ? "animate-spin" : ""} />
                                {isResetting ? "Resetting..." : "Reset ID / Refresh Limit"}
                            </button>
                        </div>

                        {/* DANGER ZONE */}
                        <div className="p-4 rounded-lg border border-red-900/30 bg-red-900/10">
                            <h3 className="text-sm font-bold text-red-500 mb-2 flex items-center gap-2">
                                <ShieldAlert size={16} /> Danger Zone
                            </h3>
                            <div className="flex items-center justify-between mt-4">
                                <span className="text-sm text-[var(--text-secondary)]">Clear All Chat History</span>
                                <button 
                                    onClick={() => {
                                        if (confirm('Are you sure you want to delete all chat history? This cannot be undone.')) {
                                            onClearHistory();
                                            onClose();
                                        }
                                    }}
                                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-colors"
                                >
                                    Delete All
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
        
        {/* Footer */}
        <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-sidebar)] flex justify-end">
             <button 
                onClick={onClose}
                className="px-6 py-2 bg-[var(--accent-color)] hover:brightness-110 text-white font-medium rounded-lg text-sm transition-all shadow-lg shadow-[var(--accent-color)]/20"
             >
                Done
             </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
