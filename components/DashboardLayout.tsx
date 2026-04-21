import React, { useState } from 'react';
import { 
  BarChart3, 
  ShoppingBag, 
  Package, 
  Wand2, 
  Settings,
  Menu,
  X,
  LogOut,
  Bell,
  Search,
  User
} from 'lucide-react';
import SopiqLogo from './SopiqLogo';

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout?: () => void;
  userEmail?: string;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ 
  children, 
  activeTab, 
  setActiveTab, 
  onLogout,
  userEmail 
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  // Sopiq Branding Colors for Dashboard
  const DASH_BRAND = {
    bg: 'bg-[#0f3d3e]',
    sideText: 'text-white/70',
    accent: 'text-[#c5a065]',
    activeItem: 'bg-[#c5a065]/10 text-[#c5a065] border-l-4 border-[#c5a065]',
    hoverItem: 'hover:bg-white/5 hover:text-white'
  };

  const menuItems = [
    { id: 'dashboard', label: 'Overview', icon: <BarChart3 size={20} /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag size={20} /> },
    { id: 'products', label: 'Inventory', icon: <Package size={20} /> },
    { id: 'ai-tools', label: 'AI Studio', icon: <Wand2 size={20} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={20} /> },
  ];

  return (
    <div className="flex h-screen bg-[#F8F9FA] overflow-hidden font-sans selection:bg-[#c5a065]/30">
      {/* Sidebar - Desktop */}
      <aside 
        className="hidden lg:flex flex-col w-72 bg-[#0f3d3e] text-white shadow-2xl relative z-40"
      >
        <div className="flex items-center gap-3 px-8 h-24 border-b border-white/5">
           <SopiqLogo size="small" />
           <div className="flex flex-col">
              <span className="text-xl font-black text-[#c5a065] tracking-tight">Sopiq<span className="text-white">Store</span></span>
              <span className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Merchant Hub</span>
           </div>
        </div>

        <nav className="flex-1 px-4 py-8 space-y-2 overflow-y-auto custom-scrollbar">
          <p className="px-4 text-[10px] font-black uppercase text-white/30 tracking-[0.2em] mb-4">Main Menu</p>
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`
                w-full flex items-center space-x-3 px-4 py-3.5 rounded-xl transition-all duration-300 group
                ${activeTab === item.id 
                  ? DASH_BRAND.activeItem + ' font-bold' 
                  : `text-white/60 ${DASH_BRAND.hoverItem}`}
              `}
            >
              <div className={`transition-colors duration-300 ${activeTab === item.id ? 'text-[#c5a065]' : 'text-white/30 group-hover:text-white'}`}>
                {item.icon}
              </div>
              <span className="tracking-tight">{item.label}</span>
              {activeTab === item.id && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#c5a065] shadow-[0_0_8px_#c5a065]"></div>}
            </button>
          ))}
        </nav>
        
        <div className="p-6 border-t border-white/5 bg-black/10">
           <div className="flex items-center gap-3 mb-6 p-2 rounded-xl bg-white/5">
              <div className="w-10 h-10 rounded-lg bg-[#c5a065] flex items-center justify-center text-[#0f3d3e] font-black border-2 border-white/10 shadow-inner">
                {userEmail?.[0].toUpperCase() || 'A'}
              </div>
              <div className="flex flex-col min-w-0">
                 <span className="text-xs font-bold text-white truncate">{userEmail || 'Merchant'}</span>
                 <span className="text-[10px] text-white/40 font-bold uppercase tracking-tighter">Owner Access</span>
              </div>
           </div>
           
           <button 
             onClick={onLogout}
             className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-white/10 text-white/60 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 transition-all font-bold text-xs uppercase tracking-widest"
           >
             <LogOut size={14} /> Log Out
           </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <div 
        className={`fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${isMobileMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsMobileMenuOpen(false)}
      />
      
      <aside 
        className={`
          fixed inset-y-0 left-0 z-[70] w-72 bg-[#0f3d3e] text-white transform transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] lg:hidden
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex items-center justify-between px-6 h-20 border-b border-white/5">
           <div className="flex items-center gap-2">
             <SopiqLogo size="small" />
             <span className="text-lg font-black text-[#c5a065]">Sopiq<span className="text-white">Hub</span></span>
           </div>
           <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-white/40 hover:text-white transition-colors">
              <X size={24} />
           </button>
        </div>
        
        <nav className="p-4 space-y-2 mt-4">
           {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => { setActiveTab(item.id); setIsMobileMenuOpen(false); }}
              className={`
                w-full flex items-center space-x-3 px-4 py-3.5 rounded-xl transition-all
                ${activeTab === item.id 
                  ? 'bg-[#c5a065] text-[#0f3d3e] font-black shadow-lg shadow-[#c5a065]/20' 
                  : 'text-white/60 hover:bg-white/5'}
              `}
            >
              {item.icon}
              <span className="text-sm font-bold tracking-tight">{item.label}</span>
            </button>
          ))}
        </nav>
        
        <div className="absolute bottom-10 left-6 right-6">
           <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-red-500/10 text-red-400 font-black text-xs uppercase tracking-[0.2em]">
              Logout Securely
           </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Top Header - Global */}
        <header className="h-20 lg:h-24 bg-white border-b border-gray-100 flex items-center justify-between px-6 lg:px-10 sticky top-0 z-20">
           <div className="flex items-center gap-4">
              <button 
                className="lg:hidden p-2 -ml-2 text-gray-500 hover:text-[#0f3d3e] transition-colors"
                onClick={() => setIsMobileMenuOpen(true)}
              >
                <Menu size={24} />
              </button>
              <div className="hidden md:flex flex-col">
                 <h1 className="text-xl lg:text-2xl font-black text-[#0f3d3e] tracking-tight capitalize">
                   {activeTab.replace('-', ' ')}
                 </h1>
                 <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Sopiq Merchant Console</p>
              </div>
           </div>

           <div className="flex items-center gap-3 lg:gap-6">
             <div className="hidden sm:flex relative group">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#0f3d3e] transition-colors" />
                <input 
                  type="text" 
                  placeholder="Universal Search..." 
                  className="bg-gray-100/80 border-transparent border-2 border-gray-100 focus:bg-white focus:border-[#0f3d3e]/20 pl-10 pr-4 py-2 rounded-xl text-sm outline-none w-48 lg:w-64 transition-all"
                />
             </div>
             
             <button className="relative p-2.5 text-gray-400 hover:text-[#0f3d3e] bg-gray-50 rounded-xl transition-all hover:shadow-inner border border-gray-100">
                <Bell size={20} />
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 border-2 border-white rounded-full"></span>
             </button>
             
             <div className="h-10 w-[1px] bg-gray-100 hidden md:block mx-1"></div>
             
             <div className="flex items-center gap-3 pl-2 grayscale hover:grayscale-0 transition-all cursor-pointer">
                <div className="hidden lg:flex flex-col items-end">
                   <span className="text-sm font-bold text-[#0f3d3e] leading-none">Ashok K.</span>
                   <span className="text-[10px] font-bold text-green-500 uppercase tracking-widest mt-1">Online</span>
                </div>
                <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-2xl bg-gray-100 border-2 border-white shadow-sm overflow-hidden p-0.5">
                   <div className="w-full h-full rounded-xl bg-[#0f3d3e] flex items-center justify-center text-[#c5a065] font-black text-sm">
                      AK
                   </div>
                </div>
             </div>
           </div>
        </header>

        {/* Dynamic Content */}
        <main className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-10">
           <div className="max-w-[1400px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
             {children}
           </div>
        </main>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(15, 61, 62, 0.1);
          border-radius: 20px;
        }
        .lg\\:flex-col::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.05);
        }
      `}</style>
    </div>
  );
};

export default DashboardLayout;
