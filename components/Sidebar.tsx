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
  ChevronRight,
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
  // Brand New Modern Graphical Logo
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
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={LOGO_URI} alt="Logo" className="w-10 h-10 shadow-xl shadow-orange-900/20 hover:scale-110 transition-transform duration-300" />
            <div className="flex flex-col">
                 <span className="text-xl font-sans font-bold tracking-tight text-white leading-none">g(π)</span>
                 <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Student AI</span>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 text-zinc-500"><Layout size={18} /></button>
        </div>

        {/* New Problem Button */}
        <div className="px-4 py-2">
          <button 
            onClick={onNewChat}
            className="w-full flex items-center gap-3 px-4 py-3 bg-[var(--bg-card)] hover:bg-zinc-800 text-zinc-300 rounded-xl transition-all border border-transparent hover:border-zinc-800"
          >
            <Plus size={18} style={{ color: 'var(--accent-color)' }} />
            <span className="text-sm font-medium">New problem</span>
          </button>
        </div>

        <div className="h-px bg-[var(--border-color)] mx-4 my-2" />

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5 custom-scrollbar">
          {SIDEBAR_ITEMS.map((item) => {
            const isActive = currentMode === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onModeSelect(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all group ${
                  isActive ? 'bg-[var(--bg-card)] text-white' : 'text-zinc-500 hover:bg-[var(--bg-card)] hover:text-zinc-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={18} style={{ color: isActive ? 'var(--accent-color)' : undefined }} className={!isActive ? 'text-zinc-500' : ''} />
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
                {item.isNew && (
                  <span className="text-[10px] font-bold text-black bg-[var(--accent-color)] px-1.5 py-0.5 rounded uppercase tracking-tighter">NEW</span>
                )}
              </button>
            );
          })}

          <div className="pt-8 pb-4 px-3 flex items-center justify-between">
            <h3 className="text-xs font-bold text-zinc-600 uppercase tracking-widest">Recent</h3>
            <button className="text-[10px] text-zinc-500 flex items-center gap-1 hover:text-white">See all <ChevronRight size={10} /></button>
          </div>

          <div className="px-3">
            {recentChats.length === 0 ? (
              <div className="py-12 text-center text-zinc-700 text-sm font-medium">No items yet</div>
            ) : (
              recentChats.slice(0, 10).map(chat => (
                <div 
                  key={chat.id} 
                  className="group relative flex items-center justify-between w-full px-3 py-2 rounded-lg hover:bg-zinc-800/50 transition-colors"
                >
                  <button 
                    onClick={() => onChatSelect(chat)}
                    className="flex-1 text-left text-sm text-zinc-600 group-hover:text-zinc-300 truncate pr-6"
                  >
                    {chat.title}
                  </button>
                  <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(chat.id);
                    }}
                    className="absolute right-2 opacity-0 group-hover:opacity-100 p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-900/20 rounded-md transition-all"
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
        <div className="p-4 space-y-3 bg-[var(--bg-main)] border-t border-[var(--border-color)]">
           <button 
            onClick={onOpenSettings}
            className="w-full flex items-center gap-3 px-3 py-2 text-zinc-500 hover:text-white transition-colors mb-2"
          >
            <Settings size={18} />
            <span className="text-sm font-medium">Settings</span>
          </button>
          
          {/* Watermark in Sidebar */}
          <div className="px-3 py-2 text-[10px] text-zinc-500 font-bold uppercase tracking-widest text-center border-t border-zinc-800/50 pt-3">
             Made by Harshit Yadav
          </div>

          <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
             <div className="w-10 h-10 rounded-full bg-[var(--bg-main)] flex items-center justify-center border border-[var(--border-color)]" style={{ color: 'var(--accent-color)' }}>
               <UserCircle2 size={24} />
             </div>
             <div className="flex-1 min-w-0">
               <p className="text-sm font-bold text-white truncate">{userName}</p>
               <p className="text-xs text-zinc-500 truncate">{userRole}</p>
             </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;