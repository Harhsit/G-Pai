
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
  Trash2,
  ScanLine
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

      <aside className={`fixed inset-y-0 left-0 z-[70] w-[280px] bg-[#09090b] border-r border-[var(--border-color)] transform transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0 lg:static flex flex-col`}>
        
        {/* Header Section */}
        <div className="p-5 flex items-center justify-between bg-black/20">
          <div className="flex items-center gap-3">
            <img src={LOGO_URI} alt="Logo" className="w-10 h-10 shadow-[0_0_15px_rgba(234,88,12,0.3)] hover:scale-105 transition-transform duration-300" />
            <div className="flex flex-col">
                 <span className="text-xl font-sans font-bold tracking-tight text-white leading-none">g(π)</span>
                 <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest font-mono">SYS.VER.3.0</span>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 text-zinc-500"><Layout size={18} /></button>
        </div>

        {/* New Problem Button */}
        <div className="px-4 py-3">
          <button 
            onClick={onNewChat}
            className="w-full flex items-center gap-3 px-4 py-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-all border border-zinc-800 hover:border-[var(--accent-color)] group"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%)' }}
          >
            <Plus size={18} className="text-[var(--accent-color)] group-hover:rotate-90 transition-transform" />
            <span className="text-sm font-bold uppercase tracking-wider">New Operation</span>
          </button>
        </div>

        <div className="h-px bg-zinc-900 mx-4 my-2" />

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-1 custom-scrollbar">
          {SIDEBAR_ITEMS.map((item) => {
            const isActive = currentMode === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onModeSelect(item.id)}
                className={`w-full flex items-center justify-between px-3 py-3 transition-all group border-l-2 ${
                  isActive 
                  ? 'bg-zinc-900 border-[var(--accent-color)] text-white' 
                  : 'border-transparent text-zinc-500 hover:bg-zinc-900/50 hover:text-zinc-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={18} className={`${isActive ? 'text-[var(--accent-color)]' : 'text-zinc-600 group-hover:text-zinc-400'}`} />
                  <span className={`text-sm font-medium ${isActive ? 'font-bold' : ''}`}>{item.label}</span>
                </div>
                {item.isNew && (
                  <span className="text-[9px] font-bold text-black bg-[var(--accent-color)] px-1.5 py-0.5 rounded-sm uppercase tracking-tighter">NEW</span>
                )}
              </button>
            );
          })}

          <div className="pt-8 pb-4 px-3 flex items-center justify-between">
            <h3 className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-mono pl-1">Recent Logs</h3>
          </div>

          <div className="px-2 space-y-1">
            {recentChats.length === 0 ? (
              <div className="py-8 text-center text-zinc-800 text-xs font-mono uppercase">Log Empty</div>
            ) : (
              recentChats.slice(0, 10).map(chat => (
                <div 
                  key={chat.id} 
                  className="group relative flex items-center justify-between w-full px-3 py-2 hover:bg-zinc-900/30 transition-colors border-l-2 border-transparent hover:border-zinc-700"
                >
                  <button 
                    onClick={() => onChatSelect(chat)}
                    className="flex-1 text-left text-xs font-mono text-zinc-500 group-hover:text-zinc-300 truncate pr-6"
                  >
                    {chat.title}
                  </button>
                  <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(chat.id);
                    }}
                    className="absolute right-2 opacity-0 group-hover:opacity-100 p-1 text-zinc-600 hover:text-red-500 transition-all"
                    title="Delete Chat"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        </nav>

        {/* Footer with Military User Profile */}
        <div className="p-4 border-t border-[var(--border-color)] bg-[#050505]">
          <div className="border border-zinc-800 bg-zinc-900/20 p-3 flex items-center gap-3 relative group overflow-hidden cursor-pointer hover:border-zinc-600 transition-colors" onClick={onOpenSettings}>
             {/* Scan line effect */}
             <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out" />
             
             <div className="relative">
                <div className="w-10 h-10 bg-black border border-zinc-700 flex items-center justify-center text-[var(--accent-color)] shadow-inner">
                   <UserCircle2 size={24} />
                </div>
                <div className="absolute -bottom-1 -right-1 bg-black border border-zinc-700 p-0.5 rounded-full">
                   <Settings size={10} className="text-zinc-500" />
                </div>
             </div>
             
             <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                      <div className="text-[9px] text-zinc-600 uppercase tracking-widest leading-none mb-1 font-mono">Operator</div>
                      <ScanLine size={10} className="text-[var(--accent-color)] opacity-50" />
                  </div>
                  <div className="text-sm font-bold text-white font-mono truncate tracking-tight">{userName}</div>
                  <div className="text-[10px] text-[var(--accent-color)] font-mono truncate uppercase opacity-80">{userRole}</div>
             </div>
          </div>
          
          <div className="mt-3 text-[9px] text-zinc-700 font-mono text-center uppercase tracking-[0.2em] hover:text-zinc-500 transition-colors">
              Systems Normal
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
