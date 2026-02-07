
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
  Layout,
  UserCircle2,
  Trash2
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
  // Brand New Modern Graphical Logo - PRESERVED AS REQUESTED
  const LOGO_URI = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' stop-color='%23fb923c'/%3E%3Cstop offset='100%25' stop-color='%23ea580c'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='100' height='100' rx='22' fill='url(%23g)'/%3E%3Cpath d='M28 38h44v-6h-44z' fill='white'/%3E%3Cpath d='M35 38v34a4 4 0 0 0 4 4h2v-38h-6zM60 38v28a8 8 0 0 1-8 8h-2v6h2a14 14 0 0 0 14-14v-28h-6z' fill='white'/%3E%3Ctext x='78' y='82' font-family='sans-serif' font-weight='bold' font-size='32' fill='white' opacity='0.9' style='text-shadow: 2px 2px 0px rgba(0,0,0,0.2);'%3Eg%3C/text%3E%3C/svg%3E";

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}

      <aside className={`fixed inset-y-0 left-0 z-[70] w-[280px] bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] transform transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0 lg:static flex flex-col`}>
        
        {/* Header Section */}
        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={LOGO_URI} alt="Logo" className="w-10 h-10 shadow-lg hover:scale-105 transition-transform duration-300" />
            <div className="flex flex-col">
                 <span className="text-xl font-sans font-bold tracking-tight text-[var(--text-primary)] leading-none">g(π)</span>
                 <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-widest">Student AI</span>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 text-[var(--text-secondary)]"><Layout size={18} /></button>
        </div>

        {/* New Problem Button */}
        <div className="px-4 py-3">
          <button 
            onClick={onNewChat}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[var(--accent-color)] hover:brightness-110 text-white rounded-xl transition-all shadow-lg shadow-orange-900/20 font-bold text-sm"
          >
            <Plus size={18} />
            <span>New Chat</span>
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1 custom-scrollbar">
          {SIDEBAR_ITEMS.map((item) => {
            const isActive = currentMode === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onModeSelect(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all group ${
                  isActive 
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm' 
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={18} className={`${isActive ? 'text-[var(--accent-color)]' : 'text-zinc-500 group-hover:text-zinc-400'}`} />
                  <span className={`text-sm ${isActive ? 'font-medium' : ''}`}>{item.label}</span>
                </div>
                {item.isNew && (
                  <span className="text-[9px] font-bold text-white bg-[var(--accent-color)] px-1.5 py-0.5 rounded-full">NEW</span>
                )}
              </button>
            );
          })}

          <div className="pt-6 pb-2 px-3 flex items-center justify-between">
            <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Recent</h3>
          </div>

          <div className="space-y-0.5">
            {recentChats.length === 0 ? (
              <div className="py-8 text-center text-[var(--text-secondary)] text-xs">No history yet</div>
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

        {/* Footer with User Profile */}
        <div className="p-4 border-t border-[var(--border-color)]">
          <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--bg-card)] transition-colors cursor-pointer group" onClick={onOpenSettings}>
             <div className="w-10 h-10 rounded-full bg-[var(--bg-main)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-color)] shadow-sm group-hover:border-[var(--accent-color)] transition-colors">
                 <UserCircle2 size={24} />
             </div>
             <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[var(--text-primary)] truncate">{userName}</div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">{userRole}</div>
             </div>
             <Settings size={16} className="text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]" />
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
