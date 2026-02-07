
import React from 'react';
import { SidebarMode, ChatSession } from '../types';
import { 
  Calculator, 
  Lightbulb, 
  Network, 
  Table2, 
  FileText, 
  MessageSquare, 
  Code2, 
  Plus, 
  Settings,
  PanelLeftClose,
  UserCircle2,
  Trash2,
  LogOut
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentMode: SidebarMode;
  onModeSelect: (mode: SidebarMode) => void;
  recentChats: ChatSession[];
  onChatSelect: (chat: ChatSession) => void;
  onDeleteChat: (chatId: string) => void;
  onNewChat: () => void;
  onOpenSettings: () => void;
  userName: string;
  userRole: string;
}

const SIDEBAR_ITEMS = [
  { id: SidebarMode.DeepExplain, icon: Lightbulb, label: 'AI Deep Explain' },
  { id: SidebarMode.Solver, icon: Calculator, label: 'AI Solver' },
  { id: SidebarMode.Visualizer, icon: Network, label: 'AI Visualizer' },
  { id: SidebarMode.Cheatsheet, icon: Table2, label: 'AI Cheatsheet Builder' },
  { id: SidebarMode.Note, icon: FileText, label: 'AI Note' },
  { id: SidebarMode.Chat, icon: MessageSquare, label: 'AI Chat', isNew: true },
  { id: SidebarMode.CodeLab, icon: Code2, label: 'AI Code Lab', isNew: true },
];

const Sidebar: React.FC<Props> = ({ 
  isOpen, 
  onClose,
  currentMode, 
  onModeSelect, 
  recentChats,
  onChatSelect,
  onDeleteChat,
  onNewChat,
  onOpenSettings,
  userName,
  userRole
}) => {
  // Brand Logo - Orange Square with g(π)
  const LOGO_URI = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%23ea580c'/%3E%3Ctext x='50' y='65' font-family='serif' font-weight='bold' font-size='45' fill='black' text-anchor='middle'%3Eg(π)%3C/text%3E%3C/svg%3E";

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}

      <aside className={`fixed inset-y-0 left-0 z-[70] w-[280px] bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] transform transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0 lg:static flex flex-col font-sans`}>
        
        {/* Header Section: Logo + Professional Text */}
        <div className="px-5 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={LOGO_URI} alt="Logo" className="w-8 h-8 hover:scale-105 transition-transform" />
            <span className="text-xl font-serif font-bold tracking-tight text-[var(--text-primary)]">gpai</span>
          </div>
          <button onClick={onClose} className="lg:hidden text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
            <PanelLeftClose size={20} />
          </button>
        </div>

        {/* New Problem Button - Minimal/Ghost Style */}
        <div className="px-3 mb-2">
          <button 
            onClick={onNewChat}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] rounded-lg transition-all group border border-transparent hover:border-[var(--border-color)]"
          >
            <Plus size={18} className="text-zinc-500 group-hover:text-[var(--text-primary)]" />
            <span className="text-sm font-medium">New problem</span>
          </button>
        </div>

        {/* Divider */}
        <div className="mx-4 mb-2 border-t border-[var(--border-color)] opacity-50"></div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 space-y-0.5 custom-scrollbar">
          {SIDEBAR_ITEMS.map((item) => {
            const isActive = currentMode === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onModeSelect(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all group ${
                  isActive 
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-medium shadow-sm' 
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={18} className={`${isActive ? 'text-[var(--text-primary)]' : 'text-zinc-500 group-hover:text-zinc-400'}`} />
                  <span className="text-sm">{item.label}</span>
                </div>
                {item.isNew && !isActive && (
                  <span className="text-[9px] font-bold text-[var(--accent-color)] bg-[var(--accent-color)]/10 px-1.5 py-0.5 rounded-full">NEW</span>
                )}
              </button>
            );
          })}

          <div className="pt-6 pb-2 px-3 flex items-center justify-between">
            <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Recent</h3>
          </div>

          <div className="space-y-0.5 pb-4">
            {recentChats.length === 0 ? (
              <div className="px-3 py-4 text-[var(--text-secondary)] text-xs italic opacity-60">No history yet</div>
            ) : (
              recentChats.slice(0, 10).map(chat => (
                <div 
                  key={chat.id} 
                  className="group relative flex items-center justify-between w-full px-3 py-2 rounded-lg hover:bg-[var(--bg-main)] transition-colors cursor-pointer"
                >
                  <button 
                    onClick={() => onChatSelect(chat)}
                    className="flex-1 text-left text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate pr-6 transition-colors"
                  >
                    {chat.title}
                  </button>
                  <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(chat.id);
                    }}
                    className="absolute right-2 opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-red-500 transition-all"
                    title="Delete Chat"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        </nav>

        {/* Footer with User Profile and Watermark - RESTORED */}
        <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-sidebar)]">
           <div className="mb-4">
              <button 
                onClick={onOpenSettings}
                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[var(--bg-card)] transition-colors group text-left"
              >
                 <div className="w-8 h-8 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] group-hover:border-[var(--accent-color)] transition-all">
                    <UserCircle2 size={18} />
                 </div>
                 <div className="flex-1 overflow-hidden">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">{userName || 'Student'}</div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">{userRole || 'Learner'}</div>
                 </div>
                 <Settings size={16} className="text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]" />
              </button>
           </div>
           
           <div className="text-[10px] text-zinc-600 font-bold tracking-widest uppercase text-center opacity-60 hover:opacity-100 transition-opacity">
              Made by Harshit Yadav
           </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
