import React from 'react';
import { 
  Home, 
  ShoppingBag, 
  Package, 
  Wand2, 
  Settings,
  Menu,
  X
} from 'lucide-react';
import SopiqLogo from './SopiqLogo';

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  // Sopiq Branding Colors for Dashboard
  const DASH_BRAND = {
    bg: 'bg-[#0f3d3e]',
    text: 'text-white',
    accent: 'text-[#c5a065]',
    activeItem: 'bg-[#0a2b2c] border-l-4 border-[#c5a065]',
    hoverItem: 'hover:bg-[#155254]'
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <Home size={20} /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag size={20} /> },
    { id: 'products', label: 'Products', icon: <Package size={20} /> },
    { id: 'ai-tools', label: 'AI Assistant', icon: <Wand2 size={20} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={20} /> },
  ];

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`
          fixed inset-y-0 left-0 z-30 w-64 ${DASH_BRAND.bg} ${DASH_BRAND.text} shadow-xl transform transition-transform duration-200 ease-in-out
          lg:translate-x-0 lg:static lg:inset-0
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex items-center justify-between h-16 px-6 bg-black/10 border-b border-white/10">
          <div className="flex items-center space-x-3">
             <SopiqLogo size="small" />
            <span className={`text-lg font-bold ${DASH_BRAND.accent} tracking-wide`}>Sopiq<span className="text-white">Store</span></span>
          </div>
          <button 
            className="lg:hidden text-gray-400 hover:text-white"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <X size={24} />
          </button>
        </div>

        <nav className="p-4 space-y-1 mt-4">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setIsMobileMenuOpen(false);
              }}
              className={`
                w-full flex items-center space-x-3 px-4 py-3 rounded-r-lg transition-all duration-200
                ${activeTab === item.id 
                  ? `${DASH_BRAND.activeItem} ${DASH_BRAND.accent} font-medium` 
                  : `text-gray-300 ${DASH_BRAND.hoverItem} hover:text-white`}
              `}
            >
              <div className={`${activeTab === item.id ? 'text-[#c5a065]' : 'text-gray-400 group-hover:text-white'}`}>
                {item.icon}
              </div>
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </nav>
        
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10 bg-black/10">
           <div className="p-4 bg-[#155254] rounded-xl border border-white/5">
             <h4 className="text-sm font-semibold text-white">Free Tier</h4>
             <p className="text-xs text-gray-300 mt-1">Connecting to Qikink manually via API simulation.</p>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-gray-50">
        {/* Header (Mobile Only) */}
        <header className="bg-white border-b border-gray-200 lg:hidden flex items-center px-4 h-16">
          <button 
            className="text-gray-500 hover:text-gray-700 p-2 -ml-2"
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <Menu size={24} />
          </button>
          <span className="ml-4 text-lg font-semibold text-gray-900">SopiqStore Admin</span>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;