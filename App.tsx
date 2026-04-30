import React, { useState, useEffect, useCallback } from 'react';
import { Package, ShoppingCart, TrendingUp, Plus, Edit2, Trash2, Eye, X, User, MapPin, Phone, Mail, Database, Copy, Check, Info, Truck, LogOut, Search, BarChart3, Sparkles } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';
import StatsCard from './components/StatsCard';
import StoreFront from './components/StoreFront';
import AdminLogin from './components/AdminLogin';
import { Order, OrderStatus, Product, CartItem, Customer } from './types';
import { 
  subscribeToOrders, 
  subscribeToProducts, 
  addNewOrder, 
  updateOrderStatus, 
  addProductToDb, 
  updateProductInDb, 
  deleteProductFromDb,
  initializeMockData,
  fetchOrdersByIds,
  auth
} from './services/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { PRODUCT_CATEGORIES } from './constants';

const AppLogic = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [viewMode, setViewMode] = useState<'store' | 'admin'>('store');
  const [activeAdminTab, setActiveAdminTab] = useState('dashboard');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isVaultUnlocked, setIsVaultUnlocked] = useState(false);
  const [user, setUser] = useState<any>(null);
  
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  
  // Cart remains Local (Client-Side)
  const [cart, setCart] = useState<CartItem[]>(() => {
    try { 
      const saved = localStorage.getItem('sopiq_cart'); 
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : []; 
    } catch { return []; }
  });

  // --- AUTH FLOW ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser && firebaseUser.email === 'ashokkambali299@gmail.com') {
        setIsAuthenticated(true);
        setUser(firebaseUser);
      } else {
        setIsAuthenticated(true); // Still "connected" but maybe not admin
        setIsAuthenticated(!!firebaseUser && firebaseUser.email === 'ashokkambali299@gmail.com');
        setUser(firebaseUser);
        if (viewMode === 'admin' && (!firebaseUser || firebaseUser.email !== 'ashokkambali299@gmail.com')) {
          setViewMode('store');
        }
      }
    });
    return () => unsubscribe();
  }, [viewMode]);

  // --- PRODUCT DATA (PUBLIC) ---
  useEffect(() => {
    const unsubscribe = subscribeToProducts((newProducts) => {
      setProducts(newProducts);
      // Seeding check: Only runs once when products are first loaded
      if (newProducts.length === 0) {
        initializeMockData();
      }
    });
    return () => unsubscribe();
  }, []);

    // --- ORDER DATA (PRIVATE/ADMIN) ---
    useEffect(() => {
      let isMounted = true;
      if (isAuthenticated && user?.email === 'ashokkambali299@gmail.com') {
        const unsubscribe = subscribeToOrders((newOrders) => {
          if (isMounted) setOrders(newOrders);
        });
        return () => { isMounted = false; unsubscribe(); };
      } else {
        // Guest/Customer logic: Load their specific orders from local history
        const loadGuestOrders = async () => {
          const rawIds = localStorage.getItem('sopiq_my_orders_list');
          const ids = rawIds ? JSON.parse(rawIds) : [];
          if (ids.length > 0) {
            const fetched = await fetchOrdersByIds(ids);
            if (isMounted) setOrders(fetched);
          } else {
            if (isMounted) setOrders([]);
          }
        };
        loadGuestOrders();
        return () => { isMounted = false; };
      }
    }, [isAuthenticated, user]);

  useEffect(() => { localStorage.setItem('sopiq_cart', JSON.stringify(cart)); }, [cart]);

  // Scroll to top on navigation/view change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, viewMode, activeAdminTab]);

  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productImages, setProductImages] = useState<string[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [copiedAddress, setCopiedAddress] = useState(false);
  
  const [settingsKeys, setSettingsKeys] = useState({
    razorpayId: localStorage.getItem('razorpay_key_id') || '',
    geminiKey: localStorage.getItem('gemini_api_key') || '',
    whatsappNumber: localStorage.getItem('whatsapp_number') || '',
    whatsappChannel: localStorage.getItem('whatsapp_channel_url') || ''
  });

  const handleLogout = async () => {
    await signOut(auth);
    setIsVaultUnlocked(false);
    setViewMode('store');
  };

  // --- Handlers ---
  const handleAddToCart = useCallback((product: Product, quantity: number, size: string) => {
    const specificSku = product.variants?.[size] || 'UNKNOWN-SKU';
    const newItem: CartItem = {
      cartId: Math.random().toString(36).substr(2, 9),
      productId: product.id, productName: product.title, sku: specificSku, price: product.price, quantity, size, imageUrl: product.images[0]
    };
    setCart(prev => [...prev, newItem]);
  }, []);

  const handleRemoveFromCart = useCallback((cartId: string) => {
    setCart(prev => prev.filter(item => item.cartId !== cartId));
  }, []);

  const handleUpdateCartQuantity = useCallback((cartId: string, delta: number) => {
    setCart(prev => prev.map(item => 
      item.cartId === cartId 
        ? { ...item, quantity: Math.max(1, item.quantity + delta) }
        : item
    ));
  }, []);

  const handleCheckout = useCallback(async (customer: Customer, paymentMethod: 'COD' | 'PREPAID'): Promise<string | undefined> => {
    const newOrderId = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: newOrderId,
      customer, 
      items: cart, 
      totalAmount: cart.reduce((acc, item) => acc + (item.price * item.quantity), 0),
      status: OrderStatus.PENDING,
      date: new Date().toLocaleDateString('en-CA'),
      createdAt: new Date().toISOString(),
      paymentMethod, 
      paymentStatus: paymentMethod === 'PREPAID' ? 'PAID' : 'PENDING'
    };

    try {
      await addNewOrder(newOrder);
      
      // Optimistic update for guest users
      if (!isAuthenticated) {
        setOrders(prev => [newOrder, ...prev]);
      }
      
      setCart([]);
      
      try {
        const myOrders = JSON.parse(localStorage.getItem('sopiq_my_orders_list') || '[]');
        myOrders.unshift(newOrderId);
        localStorage.setItem('sopiq_my_orders_list', JSON.stringify(myOrders));
      } catch (e) { console.error("History save error", e); }

      return newOrderId;
    } catch (error: any) {
      alert("Order Failed: " + error.message);
      return undefined;
    }
  }, [cart]);

  const getOrderDetail = useCallback((orderId: string) => orders.find(o => o.id === orderId || o.qikinkOrderId === orderId), [orders]);

  const getMyOrders = useCallback(() => {
    try {
      const myOrderIds = JSON.parse(localStorage.getItem('sopiq_my_orders_list') || '[]');
      return orders.filter(o => myOrderIds.includes(o.id));
    } catch { return []; }
  }, [orders]);

  const handleMerchantLoginRequest = useCallback(() => {
    if (isAuthenticated && isVaultUnlocked) {
      setViewMode('admin');
    } else {
      setShowLoginModal(true);
    }
  }, [isAuthenticated, isVaultUnlocked]);

  const handleSaveProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const finalImages = productImages.length > 0 ? productImages : ['https://via.placeholder.com/800'];
    const variants: Record<string, string> = {};
    ['XS', 'S', 'M', 'L', 'XL', 'XXL'].forEach(size => { const skuVal = formData.get(`sku_${size}`) as string; if (skuVal) variants[size] = skuVal; });

    const availableSizes: string[] = [];
    ['XS', 'S', 'M', 'L', 'XL', 'XXL'].forEach(s => {
      if (formData.get(`size_${s}`) === 'on') availableSizes.push(s);
    });

    const productData: Product = {
      id: editingProduct ? editingProduct.id : `p${Date.now()}`,
      title: formData.get('title') as string,
      description: formData.get('description') as string,
      price: Number(formData.get('price')),
      originalPrice: Number(formData.get('originalPrice')) || undefined,
      availableSizes,
      variants: variants,
      images: finalImages,
      category: formData.get('category') as string,
      stockStatus: formData.get('stockStatus') as any,
      badge: formData.get('badge') as string,
    };

    try {
      if (editingProduct) {
          await updateProductInDb(productData);
      } else {
          await addProductToDb(productData);
      }
      setIsProductFormOpen(false); setEditingProduct(null); setProductImages([]);
    } catch (e: any) {
      alert("Error saving product: " + e.message);
    }
  };

  const handleMarkProcessedManual = (orderId: string) => {
      if(confirm("Confirm: You have manually placed this order on Qikink?")) {
          updateOrderStatus(orderId, { status: OrderStatus.PROCESSING });
          if (selectedOrder?.id === orderId) {
              setSelectedOrder(prev => prev ? { ...prev, status: OrderStatus.PROCESSING } : null);
          }
      }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      files.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => { if (typeof reader.result === 'string') setProductImages(prev => [...prev, reader.result as string]); };
        reader.readAsDataURL(file as Blob);
      });
    }
  };
  
  const copyAddressToClipboard = (o: Order) => {
      const text = `Name: ${o.customer.name}
Phone: ${o.customer.phone}
Email: ${o.customer.email}
Address: ${o.customer.address_line1}
City: ${o.customer.city}
State: ${o.customer.state}
Pincode: ${o.customer.pincode}`;
      navigator.clipboard.writeText(text);
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2000);
  };

  const renderDashboard = () => {
    const totalTransactions = orders.length;
    const pendingOrdersCount = orders.filter(o => o.status === OrderStatus.PENDING).length;
    const totalRevenue = orders.reduce((acc, order) => acc + (order.paymentStatus === 'PAID' ? order.totalAmount : 0), 0);
    const avgOrderValue = totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0;
    
    const chartData = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toLocaleDateString('en-CA'); 
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const daySales = orders.filter(o => o.date === dateStr && o.paymentStatus === 'PAID').reduce((sum, o) => sum + o.totalAmount, 0);
      return { name: dayName, sales: daySales };
    });

    return (
      <div className="space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#0f3d3e] p-8 rounded-[2rem] text-white overflow-hidden relative shadow-2xl">
           <div className="relative z-10">
              <h2 className="text-3xl font-black tracking-tight mb-2">Welcome back, {user?.email?.split('@')[0]}</h2>
              <p className="text-white/60 text-sm font-medium">Your store is doing great today. You have <span className="text-[#c5a065] font-bold">{pendingOrdersCount} pending orders</span> to fulfill.</p>
           </div>
           <div className="flex gap-3 relative z-10">
              <button onClick={() => setActiveAdminTab('products')} className="bg-[#c5a065] text-[#0f3d3e] px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg">Manage Inventory</button>
              <button onClick={() => setActiveAdminTab('orders')} className="bg-white/10 backdrop-blur-sm text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-white/20 transition-all border border-white/10">View All Orders</button>
           </div>
           {/* Decorative elements */}
           <div className="absolute right-[-5%] top-[-50%] w-64 h-64 bg-[#c5a065] rounded-full blur-[100px] opacity-20"></div>
           <div className="absolute left-[10%] bottom-[-50%] w-48 h-48 bg-white rounded-full blur-[80px] opacity-10"></div>
        </div>

        {/* Bento Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
           <StatsCard title="Gross Sales" value={`₹${totalRevenue.toLocaleString()}`} icon={<TrendingUp size={24}/>} trend="+12.5%" trendUp={true} />
           <StatsCard title="Orders" value={totalTransactions} icon={<ShoppingCart size={24}/>} trend="+5.2%" trendUp={true} />
           <StatsCard title="AOV" value={`₹${avgOrderValue.toLocaleString()}`} icon={<BarChart3 size={24}/>} trend="-1.5%" trendUp={false} />
           <StatsCard title="Products" value={products.length} icon={<Package size={24}/>} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           {/* Chart Area */}
           <div className="lg:col-span-2 bg-white p-8 rounded-[2rem] shadow-xl shadow-[#0f3d3e]/5 border border-gray-100 flex flex-col h-[450px]">
              <div className="flex items-center justify-between mb-8">
                 <div>
                   <h3 className="text-lg font-black text-[#0f3d3e] tracking-tight">Revenue Insights</h3>
                   <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Last 7 Days Performance</p>
                 </div>
                 <div className="flex gap-2">
                    <div className="flex items-center gap-1.5">
                       <div className="w-2.5 h-2.5 rounded-full bg-[#0f3d3e]"></div>
                       <span className="text-[10px] font-bold text-gray-500 uppercase">Sales</span>
                    </div>
                 </div>
              </div>
              <div className="flex-1 w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                       <XAxis 
                         dataKey="name" 
                         axisLine={false} 
                         tickLine={false} 
                         tick={{ fontSize: 10, fontWeight: 700, fill: '#9ca3af' }} 
                         dy={10}
                       />
                       <Tooltip 
                         cursor={{fill: '#F8F9FA', radius: 12}} 
                         contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px'}}
                         itemStyle={{fontSize: '12px', fontWeight: 900, color: '#0f3d3e'}}
                         labelStyle={{fontSize: '10px', color: '#9ca3af', marginBottom: '4px', textTransform: 'uppercase', fontWeight: 700}}
                       />
                       <Bar 
                         dataKey="sales" 
                         fill="#0f3d3e" 
                         radius={[8, 8, 8, 8]} 
                         barSize={32}
                         animationBegin={200}
                         animationDuration={1500}
                       />
                    </BarChart>
                 </ResponsiveContainer>
              </div>
           </div>

           {/* Recent Activity */}
           <div className="bg-white p-8 rounded-[2rem] shadow-xl shadow-[#0f3d3e]/5 border border-gray-100 flex flex-col overflow-hidden">
              <div className="mb-6 flex justify-between items-center">
                 <h3 className="text-lg font-black text-[#0f3d3e] tracking-tight">Recent Activity</h3>
                 <button onClick={() => setActiveAdminTab('orders')} className="text-[10px] font-black text-[#c5a065] uppercase hover:underline">View All</button>
              </div>
              <div className="flex-1 space-y-5 overflow-y-auto pr-2 custom-scrollbar">
                 {orders.slice(0, 5).map(o => (
                    <div key={o.id} className="flex items-center gap-4 group cursor-pointer" onClick={() => setSelectedOrder(o)}>
                       <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black transition-all group-hover:scale-110 ${o.status === OrderStatus.PENDING ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                          {o.customer.name[0]}
                       </div>
                       <div className="flex-1 min-w-0">
                          <p className="text-sm font-black text-[#0f3d3e] truncate">{o.customer.name}</p>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{o.id} • {o.date}</p>
                       </div>
                       <div className="text-right">
                          <p className="text-sm font-black text-[#0f3d3e]">₹{o.totalAmount}</p>
                          <p className={`text-[10px] font-bold uppercase tracking-tighter ${o.paymentStatus === 'PAID' ? 'text-green-500' : 'text-gray-400'}`}>{o.paymentStatus}</p>
                       </div>
                    </div>
                 ))}
                 {orders.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-10">
                       <div className="p-4 bg-gray-50 rounded-full mb-3"><ShoppingCart className="text-gray-300" size={32}/></div>
                       <p className="text-sm font-bold text-gray-400">No activity yet</p>
                    </div>
                 )}
              </div>
           </div>
        </div>
      </div>
    );
  };

  const renderOrders = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('ALL');

    const filteredOrders = orders.filter(o => {
      const matchesSearch = o.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           o.customer.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === 'ALL' || o.status === filterStatus;
      return matchesSearch && matchesStatus;
    });

    return (
      <div className="space-y-6">
        {/* Actions Bar */}
        <div className="bg-white p-4 lg:p-6 rounded-3xl shadow-xl shadow-[#0f3d3e]/5 border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
           <div className="relative flex-1 max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Search orders, customers..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-50 border-2 border-gray-50 focus:border-[#0f3d3e]/10 focus:bg-white pl-12 pr-4 py-3 rounded-2xl outline-none transition-all text-sm font-bold"
              />
           </div>
           <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 custom-scrollbar-horizontal">
              {['ALL', ...Object.values(OrderStatus)].map(status => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border-2 ${filterStatus === status ? 'bg-[#0f3d3e] text-[#c5a065] border-[#0f3d3e]' : 'bg-white text-gray-400 border-gray-100 hover:border-gray-200'}`}
                >
                  {status.replace(/_/g, ' ')}
                </button>
              ))}
           </div>
        </div>

        {/* Data Grid Table */}
        <div className="bg-white rounded-[2rem] shadow-2xl shadow-[#0f3d3e]/5 border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            {/* Desktop Table View */}
            <table className="hidden md:table min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Order / Customer</th>
                    <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Fulfillment</th>
                    <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Status</th>
                    <th className="px-8 py-5 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Amount</th>
                    <th className="px-8 py-5 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredOrders.map(o => (
                    <tr key={o.id} className="group hover:bg-[#F8F9FA] transition-colors">
                        <td className="px-8 py-6">
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-gray-100 text-[#0f3d3e] flex items-center justify-center font-black text-xs uppercase group-hover:scale-110 transition-transform">
                                 {o.customer.name[0]}
                              </div>
                              <div className="flex flex-col min-w-0">
                                 <span className="text-sm font-black text-[#0f3d3e] tracking-tight truncate">{o.customer.name}</span>
                                 <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{o.id} • {o.date}</span>
                              </div>
                           </div>
                        </td>
                        <td className="px-8 py-6">
                           <div className="flex flex-col">
                              <div className="flex items-center gap-1.5">
                                 <div className={`w-1.5 h-1.5 rounded-full ${o.paymentMethod === 'PREPAID' ? 'bg-green-500' : 'bg-blue-500'}`}></div>
                                 <span className="text-xs font-black text-[#0f3d3e] tracking-tight">{o.paymentMethod}</span>
                              </div>
                              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mt-1">{o.paymentStatus}</span>
                           </div>
                        </td>
                        <td className="px-8 py-6">
                           <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                             o.status === OrderStatus.DELIVERED ? 'bg-green-100 text-green-700' :
                             o.status === OrderStatus.CANCELLED ? 'bg-red-100 text-red-700' :
                             o.status === OrderStatus.SHIPPED ? 'bg-blue-100 text-blue-700' :
                             o.status === OrderStatus.ORDERED ? 'bg-orange-100 text-orange-700' :
                             o.status === OrderStatus.PAID ? 'bg-emerald-100 text-emerald-700' :
                             o.status === OrderStatus.PROCESSING ? 'bg-indigo-100 text-indigo-700' :
                             'bg-yellow-100 text-yellow-700'
                           }`}>
                             {o.status.replace(/_/g, ' ')}
                           </span>
                        </td>
                        <td className="px-8 py-6 text-right">
                           <span className="text-sm font-black text-[#0f3d3e] tracking-tight">₹{o.totalAmount.toLocaleString()}</span>
                        </td>
                        <td className="px-8 py-6 text-right">
                           <button 
                             onClick={() => setSelectedOrder(o)} 
                             className="inline-flex items-center gap-2 bg-[#0f3d3e]/5 text-[#0f3d3e] px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#0f3d3e] hover:text-white transition-all shadow-sm active:scale-95"
                           >
                             <Eye size={14} /> Details
                           </button>
                        </td>
                    </tr>
                  ))}
                </tbody>
            </table>

            {/* Mobile Cards View */}
            <div className="md:hidden divide-y divide-gray-100">
               {filteredOrders.map(o => (
                 <div key={o.id} className="p-6 space-y-4 hover:bg-gray-50 transition-colors" onClick={() => setSelectedOrder(o)}>
                    <div className="flex justify-between items-start">
                       <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gray-100 text-[#0f3d3e] flex items-center justify-center font-black">
                             {o.customer.name[0]}
                          </div>
                          <div>
                             <p className="text-sm font-black text-[#0f3d3e]">{o.customer.name}</p>
                             <p className="text-[10px] font-bold text-gray-400 uppercase">{o.id}</p>
                          </div>
                       </div>
                       <span className="text-sm font-black text-[#0f3d3e]">₹{o.totalAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl">
                       <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status</span>
                          <span className={`text-[10px] font-black uppercase mt-0.5 ${
                             o.status === OrderStatus.DELIVERED ? 'text-green-600' :
                             o.status === OrderStatus.CANCELLED ? 'text-red-600' :
                             o.status === OrderStatus.SHIPPED ? 'text-blue-600' :
                             'text-orange-600'
                          }`}>{o.status}</span>
                       </div>
                       <div className="flex flex-col text-right">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Method</span>
                          <span className="text-[10px] font-black text-[#0f3d3e] mt-0.5">{o.paymentMethod}</span>
                       </div>
                       <button className="bg-[#0f3d3e] text-white p-2 rounded-lg"><Eye size={14}/></button>
                    </div>
                 </div>
               ))}
            </div>
            {filteredOrders.length === 0 && (
               <div className="py-20 flex flex-col items-center justify-center text-center">
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4 text-gray-300">
                     <Search size={40} />
                  </div>
                  <h4 className="text-lg font-black text-[#0f3d3e] tracking-tight">No Results Found</h4>
                  <p className="text-sm text-gray-400 font-bold max-w-xs mt-2 italic">Try adjusting your filters or search keywords to find what you're looking for.</p>
               </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const handleUpdateStatus = async (orderId: string, updates: Partial<Order>) => {
    setIsUpdatingStatus(true);
    try {
      await updateOrderStatus(orderId, updates);
      setSelectedOrder(prev => prev ? { ...prev, ...updates } : null);
    } catch (e) {
      console.error("Failed to update order:", e);
      alert("Update Failed: " + (e as Error).message);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const renderOrderDetailsModal = () => {
    if (!selectedOrder) return null;
    const o = selectedOrder;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedOrder(null)} />
        <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95">
          {/* Header */}
          <div className="bg-[#0f3d3e] text-white p-6 flex justify-between items-start">
             <div>
               <h3 className="text-xl font-bold flex items-center gap-2">Order #{o.id}</h3>
               <div className="flex flex-col gap-1 mt-2">
                 <span className="text-xs text-white/80 font-mono">
                    {o.createdAt ? new Date(o.createdAt).toLocaleString() : o.date}
                 </span>
                 <div>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${o.paymentMethod === 'PREPAID' ? 'bg-green-500 text-white' : 'bg-orange-500 text-white'}`}>{o.paymentMethod}</span>
                 </div>
               </div>
             </div>
             <button onClick={() => setSelectedOrder(null)} className="text-white/70 hover:text-white"><X size={24} /></button>
          </div>
          
          {/* Content */}
          <div className="p-6 overflow-y-auto space-y-6">
            {/* Customer Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                  <h4 className="text-sm font-bold text-gray-500 uppercase mb-3 flex items-center gap-2"><User size={16}/> Customer</h4>
                  <p className="font-bold text-lg">{o.customer.name}</p>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mt-1"><Phone size={14}/> {o.customer.phone}</div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mt-1"><Mail size={14}/> {o.customer.email}</div>
               </div>
               <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 relative group">
                  <h4 className="text-sm font-bold text-gray-500 uppercase mb-3 flex items-center gap-2"><MapPin size={16}/> Shipping Address</h4>
                  <p className="text-sm leading-relaxed whitespace-pre-line">
                    {o.customer.address_line1}
                    <br/>
                    {o.customer.city}, {o.customer.state} - {o.customer.pincode}
                  </p>
                  <button 
                    onClick={() => copyAddressToClipboard(o)}
                    className="absolute top-4 right-4 bg-white border border-gray-300 text-gray-600 px-3 py-1 rounded text-xs font-bold hover:bg-[#0f3d3e] hover:text-white flex items-center gap-1 transition-colors shadow-sm"
                  >
                     {copiedAddress ? <Check size={14}/> : <Copy size={14}/>} {copiedAddress ? 'Copied' : 'Copy'}
                  </button>
               </div>
            </div>

            {/* Tracking URL Input */}
            <div className="bg-[#c5a065]/10 p-5 rounded-2xl border border-[#c5a065]/20">
               <label className="text-[10px] font-black text-[#0f3d3e] uppercase tracking-widest mb-2 block">Shipment Tracking URL</label>
                <div className="flex gap-2">
                  <input 
                    id="trackingUrlInput"
                    type="text" 
                    placeholder="Paste tracking link here (e.g. shiprocket, delhivery)" 
                    defaultValue={o.trackingUrl || ''}
                    onBlur={(e) => handleUpdateStatus(o.id, { trackingUrl: e.target.value })}
                    className="flex-1 bg-white border border-gray-200 p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#0f3d3e]/20"
                  />
              <button 
                type="button" 
                onClick={() => {
                  const input = document.getElementById('trackingUrlInput') as HTMLInputElement;
                  if (input && !isUpdatingStatus) handleUpdateStatus(o.id || '', { trackingUrl: input.value });
                }}
                disabled={isUpdatingStatus}
                className="bg-[#0f3d3e] text-white px-4 rounded-xl hover:bg-[#0a2b2c] transition-colors disabled:opacity-50"
              >
                {isUpdatingStatus ? <Loader2 size={18} className="animate-spin" /> : <Check size={18}/>}
              </button>
                </div>
               <p className="text-[9px] text-[#0f3d3e]/50 font-bold uppercase mt-2">Changes are saved automatically when you click outside the field.</p>
            </div>

            {/* Items */}
            <div>
              <h4 className="text-sm font-bold text-gray-500 uppercase mb-3 flex items-center gap-2"><Package size={16}/> Items Ordered</h4>
              <div className="border rounded-xl overflow-hidden bg-white">
                {/* Desktop View Table */}
                <table className="hidden md:table min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {o.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-3 flex items-center gap-3">
                           <img src={item.imageUrl} className="w-10 h-10 rounded object-cover border" />
                           <div>
                             <div className="font-medium text-sm">{item.productName}</div>
                             <div className="text-xs text-gray-500">Size: {item.size}</div>
                           </div>
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-gray-600">{item.sku}</td>
                        <td className="px-4 py-3 text-sm">{item.quantity}</td>
                        <td className="px-4 py-3 text-sm font-bold text-right">₹{item.price * item.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {/* Mobile View List */}
                <div className="md:hidden divide-y divide-gray-100">
                  {o.items.map((item, idx) => (
                    <div key={idx} className="p-4 bg-gray-50/30">
                       <div className="flex gap-4">
                         <div className="relative">
                            <img src={item.imageUrl} className="w-16 h-16 rounded-xl object-cover border-2 border-white shadow-sm" />
                            <div className="absolute -top-2 -right-2 bg-[#0f3d3e] text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black border-2 border-white">
                               {item.quantity}
                            </div>
                         </div>
                         <div className="flex-1 min-w-0">
                           <div className="text-sm font-black text-[#0f3d3e] line-clamp-2 leading-tight">{item.productName}</div>
                           <div className="flex items-center gap-3 mt-2">
                             <div className="bg-white px-2 py-0.5 rounded border border-gray-100 text-[10px] font-black text-gray-500 uppercase tracking-tighter">Size: {item.size}</div>
                             <div className="text-[10px] font-mono text-gray-400">#{item.sku?.split('-')[1] || item.sku}</div>
                           </div>
                         </div>
                         <div className="text-right">
                            <div className="text-sm font-black text-[#0f3d3e]">₹{item.price * item.quantity}</div>
                            <div className="text-[10px] text-gray-400 font-bold">₹{item.price} x {item.quantity}</div>
                         </div>
                       </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end mt-4">
                 <div className="text-xl font-bold bg-[#0f3d3e]/5 px-4 py-2 rounded-lg border border-[#0f3d3e]/10">Total: ₹{o.totalAmount}</div>
              </div>
            </div>

            {/* Manual Tools */}
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl">
                <h4 className="text-sm font-bold text-blue-900 mb-2">Manual Fulfillment Steps (No Automation)</h4>
                <ol className="list-decimal list-inside text-sm text-blue-800 space-y-1">
                    <li>Copy the address above.</li>
                    <li>Go to Qikink.com and place the order manually.</li>
                    <li>Once done, and you get tracking URL, paste it in the field above.</li>
                    <li>Update status to <strong>"Shipped"</strong> below.</li>
                </ol>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-6 border-t bg-gray-50 flex flex-wrap items-center justify-between gap-4">
             <div className="flex flex-wrap items-center gap-3">
                <div className="flex flex-col bg-white border border-gray-200 p-2 px-3 rounded-xl shadow-sm">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Order Status</span>
                  <div className="flex items-center gap-2">
                    <select 
                      value={o.status}
                      disabled={isUpdatingStatus}
                      onChange={(e) => {
                        const newStatus = e.target.value as OrderStatus;
                        if (newStatus && o.id) handleUpdateStatus(o.id, { status: newStatus });
                      }}
                      className="bg-transparent font-black text-xs text-[#0f3d3e] outline-none cursor-pointer disabled:opacity-50 appearance-none min-w-[120px]"
                    >
                      {Object.values(OrderStatus).map(status => (
                        <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                    <div className="text-gray-400"><Eye size={10}/></div>
                  </div>
                </div>

                <div className="flex flex-col bg-white border border-gray-200 p-2 px-3 rounded-xl shadow-sm">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Payment Status</span>
                  <div className="flex items-center gap-2">
                    <select 
                      value={o.paymentStatus}
                      disabled={isUpdatingStatus}
                      onChange={(e) => handleUpdateStatus(o.id, { paymentStatus: e.target.value as any })}
                      className="bg-transparent font-black text-xs text-[#0f3d3e] outline-none cursor-pointer disabled:opacity-50 appearance-none min-w-[100px]"
                    >
                      {['PENDING', 'PAID', 'FAILED'].map(ps => (
                        <option key={ps} value={ps}>{ps}</option>
                      ))}
                    </select>
                    <div className="text-gray-400"><Eye size={10}/></div>
                  </div>
                </div>
                {isUpdatingStatus && <Loader2 size={16} className="animate-spin text-[#0f3d3e]"/>}
             </div>
             
             <div className="flex gap-2 w-full sm:w-auto mt-4 sm:mt-0">
                <button onClick={() => setSelectedOrder(null)} className="flex-1 sm:flex-none px-6 py-3 text-gray-500 font-bold hover:bg-gray-200 rounded-xl transition-colors text-xs uppercase tracking-widest">Close</button>
             </div>
          </div>
        </div>
      </div>
    );
  };

  const renderProducts = () => (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl shadow-xl shadow-[#0f3d3e]/5 border border-gray-100 flex items-center justify-between">
         <div className="flex flex-col">
            <h3 className="text-xl font-black text-[#0f3d3e] tracking-tight">Master Catalog</h3>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{products.length} Products Available</p>
         </div>
         <button 
           onClick={() => { setEditingProduct(null); setProductImages([]); setIsProductFormOpen(true); }} 
           className="bg-[#0f3d3e] text-[#c5a065] px-6 py-3.5 rounded-2xl flex items-center gap-2 font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-[#0f3d3e]/20"
         >
           <Plus size={18}/> New Product
         </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
        {products.map(p => (
            <div key={p.id} className="group bg-white rounded-[2.5rem] border border-gray-100 shadow-xl shadow-[#0f3d3e]/5 overflow-hidden flex flex-col hover:border-[#c5a065]/30 hover:shadow-2xl transition-all duration-500">
               <div className="relative h-64 overflow-hidden">
                  <img src={p.images[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  <div className="absolute top-6 left-6">
                     <span className="bg-white/90 backdrop-blur-md text-[#0f3d3e] px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border border-white/50 shadow-sm">{p.category}</span>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-8">
                     <div className="flex gap-2 w-full">
                        <button onClick={() => { setEditingProduct(p); setProductImages(p.images); setIsProductFormOpen(true); }} className="flex-1 bg-white text-[#0f3d3e] py-3 rounded-xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-[#c5a065] hover:text-[#0f3d3e] transition-colors"><Edit2 size={16}/> Edit</button>
                        <button onClick={() => deleteProductFromDb(p.id)} className="w-12 h-12 bg-red-500 text-white rounded-xl flex items-center justify-center hover:bg-red-600 transition-colors"><Trash2 size={18}/></button>
                     </div>
                  </div>
               </div>
               <div className="p-8 flex flex-col flex-1">
                  <h3 className="font-black text-xl text-[#0f3d3e] tracking-tight group-hover:text-[#c5a065] transition-colors line-clamp-1">{p.title}</h3>
                  <p className="text-gray-400 text-sm mt-2 font-medium whitespace-pre-wrap">{p.description}</p>
                  <div className="mt-8 pt-6 border-t border-gray-50 flex justify-between items-center">
                     <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Base Price</span>
                        <div className="flex items-center gap-2">
                           <span className="text-2xl font-black text-[#0f3d3e]">₹{p.price.toLocaleString()}</span>
                           {p.originalPrice && <span className="text-xs text-gray-400 line-through">₹{p.originalPrice}</span>}
                        </div>
                     </div>
                     <div className="flex flex-col items-end">
                        <div className="bg-green-50 px-3 py-1 rounded-lg">
                           <span className="text-[10px] font-black text-green-600 uppercase tracking-widest italic">In Stock</span>
                        </div>
                        {p.availableSizes && p.availableSizes.length > 0 && (
                          <span className="text-[8px] font-black text-gray-300 uppercase tracking-widest mt-1">{p.availableSizes.join(', ')}</span>
                        )}
                     </div>
                  </div>
               </div>
            </div>
        ))}
      </div>

      {products.length === 0 && (
         <div className="bg-white p-20 rounded-[3rem] text-center border-2 border-dashed border-gray-100 shadow-sm">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 text-gray-300"><Plus size={40}/></div>
            <h4 className="text-2xl font-black text-[#0f3d3e] tracking-tight">Your catalog is empty</h4>
            <p className="text-gray-400 mt-2 font-medium max-w-sm mx-auto">Start adding products to populate your storefront and begin accepting orders.</p>
         </div>
      )}
    </div>
  );

  const renderAIStudio = () => {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="bg-gradient-to-br from-[#0f3d3e] to-[#0a2b2c] p-10 rounded-[3rem] text-white relative overflow-hidden shadow-2xl">
           <div className="relative z-10 max-w-2xl">
              <div className="inline-flex items-center gap-2 bg-[#c5a065]/20 text-[#c5a065] px-4 py-2 rounded-full border border-[#c5a065]/30 mb-6">
                 <Sparkles size={16} />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em]">Sopiq Intelligence</span>
              </div>
              <h2 className="text-4xl font-black tracking-tight mb-4 leading-tight">Merchant AI Studio</h2>
              <p className="text-white/60 text-lg font-medium leading-relaxed mb-8">Elevate your store with AI-powered marketing, product descriptions, and trend analysis. Professional tools for professional merchants.</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <button className="bg-[#c5a065] text-[#0f3d3e] p-6 rounded-[2rem] text-left hover:scale-105 transition-all shadow-xl shadow-black/10 flex flex-col gap-4 group">
                    <div className="w-12 h-12 rounded-2xl bg-[#0f3d3e] text-white flex items-center justify-center group-hover:rotate-12 transition-transform"><Plus size={24}/></div>
                    <div>
                       <h4 className="font-black text-sm uppercase tracking-widest">Product Copy</h4>
                       <p className="text-xs text-[#0f3d3e]/70 mt-1 font-bold">Generate high-converting product descriptions in seconds.</p>
                    </div>
                 </button>
                 <button className="bg-white/10 backdrop-blur-md border border-white/10 p-6 rounded-[2rem] text-left hover:bg-white/20 transition-all flex flex-col gap-4 group">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 text-white flex items-center justify-center group-hover:scale-110 transition-transform"><TrendingUp size={24}/></div>
                    <div>
                       <h4 className="font-black text-sm uppercase tracking-widest text-white">Trend Analysis</h4>
                       <p className="text-xs text-white/60 mt-1 font-bold italic">Analyze your sales data to predict the next big mover.</p>
                    </div>
                 </button>
              </div>
           </div>
           {/* Decorative elements */}
           <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] bg-[#c5a065] rounded-full blur-[120px] opacity-20 animate-pulse"></div>
        </div>

        <div className="bg-white p-12 rounded-[3.5rem] border border-gray-100 shadow-2xl shadow-[#0f3d3e]/5 flex flex-col items-center justify-center text-center relative overflow-hidden">
           <div className="w-24 h-24 bg-gray-50 rounded-[2.5rem] flex items-center justify-center mb-8 text-[#0f3d3e] shadow-inner shadow-black/5 rotate-3 hover:rotate-0 transition-transform duration-500">
              <Database size={40} className="opacity-20" />
           </div>
           <h3 className="text-2xl font-black text-[#0f3d3e] tracking-tight mb-3 italic">Intelligence Engine Ready</h3>
           <p className="text-gray-400 font-bold max-w-md mx-auto leading-relaxed">We're finalizing the neural connection between your store's performance data and Gemini Pro. Premium insights arriving soon.</p>
           
           <div className="mt-10 flex gap-4">
              <div className="flex -space-x-4">
                 {[1,2,3,4].map(i => (
                    <div key={i} className="w-12 h-12 rounded-full border-4 border-white bg-gray-100 flex items-center justify-center overflow-hidden">
                       <img src={`https://picsum.photos/seed/merchant${i}/100/100`} alt="Merchant" referrerPolicy="no-referrer" />
                    </div>
                 ))}
              </div>
              <div className="text-left flex flex-col justify-center">
                 <p className="text-[10px] font-black text-[#0f3d3e] uppercase">Sopiq Elite</p>
                 <p className="text-[10px] font-bold text-gray-400 uppercase">Beta Testers Engaged</p>
              </div>
           </div>
        </div>
      </div>
    );
  };

  const renderSettings = () => (
    <div className="max-w-xl mx-auto bg-white p-8 rounded-2xl border shadow-xl shadow-[#0f3d3e]/5 space-y-6">
      <h2 className="text-2xl font-bold text-[#0f3d3e] border-b pb-4">Merchant Settings</h2>
      
      <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3 text-green-800">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
          <div>
              <div className="font-bold">System Status: LIVE</div>
              <div className="text-xs mt-0.5">Firebase Cloud Database is active and secured.</div>
          </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-xs font-bold uppercase text-gray-500 tracking-wider">Razorpay Key ID (For Prepaid)</label>
          <input type="password" value={settingsKeys.razorpayId} onChange={e => setSettingsKeys({...settingsKeys, razorpayId: e.target.value})} className="w-full border-gray-200 border p-3 rounded-xl mt-1 focus:ring-2 focus:ring-[#0f3d3e] outline-none transition-all" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-gray-500 tracking-wider">Gemini AI Key (Marketing Content)</label>
          <input type="password" value={settingsKeys.geminiKey} onChange={e => setSettingsKeys({...settingsKeys, geminiKey: e.target.value})} className="w-full border-gray-200 border p-3 rounded-xl mt-1 focus:ring-2 focus:ring-[#0f3d3e] outline-none transition-all" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold uppercase text-gray-500 tracking-wider">WhatsApp Contact Number</label>
            <input type="text" placeholder="e.g. 919876543210" value={settingsKeys.whatsappNumber} onChange={e => setSettingsKeys({...settingsKeys, whatsappNumber: e.target.value})} className="w-full border-gray-200 border p-3 rounded-xl mt-1 focus:ring-2 focus:ring-[#0f3d3e] outline-none transition-all" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-gray-500 tracking-wider">WhatsApp Channel URL</label>
            <input type="text" placeholder="https://whatsapp.com/channel/..." value={settingsKeys.whatsappChannel} onChange={e => setSettingsKeys({...settingsKeys, whatsappChannel: e.target.value})} className="w-full border-gray-200 border p-3 rounded-xl mt-1 focus:ring-2 focus:ring-[#0f3d3e] outline-none transition-all" />
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-6">
        <button onClick={() => { 
          localStorage.setItem('razorpay_key_id', settingsKeys.razorpayId); 
          localStorage.setItem('gemini_api_key', settingsKeys.geminiKey);
          localStorage.setItem('whatsapp_number', settingsKeys.whatsappNumber);
          localStorage.setItem('whatsapp_channel_url', settingsKeys.whatsappChannel);
          alert('Settings updated successfully!');
        }} className="bg-[#0f3d3e] text-[#c5a065] px-8 py-3 rounded-xl font-bold hover:bg-[#0a2b2c] transition-all transform active:scale-95 shadow-lg">Save Configuration</button>
      </div>
      
      <div className="border-t pt-6 mt-8">
        <h3 className="text-red-600 font-bold mb-2 flex items-center gap-2 italic uppercase text-xs tracking-widest">Danger Zone</h3>
        <button onClick={() => {
          if (confirm("Reset local storage? This will clear keys and local cart.")) {
            localStorage.clear();
            window.location.reload();
          }
        }} className="border border-red-200 text-red-600 px-4 py-2 rounded-lg hover:bg-red-50 text-xs font-bold transition-colors">Clear Local Cache</button>
      </div>
    </div>
  );

  const renderStore = () => (
    <>
      <StoreFront 
        products={products} 
        cart={cart} 
        onAddToCart={handleAddToCart} 
        onRemoveFromCart={handleRemoveFromCart} 
        onUpdateCartQuantity={handleUpdateCartQuantity}
        onCheckout={handleCheckout} 
        onNavigateToAdmin={handleMerchantLoginRequest} 
        onGetOrderDetail={getOrderDetail} 
        onGetMyOrders={getMyOrders}
        whatsappNumber={settingsKeys.whatsappNumber}
        whatsappChannel={settingsKeys.whatsappChannel}
      />
      <AdminLogin 
        isOpen={showLoginModal} 
        onClose={() => setShowLoginModal(false)} 
        onLogin={() => { 
          setIsVaultUnlocked(true); 
          setShowLoginModal(false); 
          navigate('/admin', { replace: true });
        }} 
      />
    </>
  );

  return (
    <Routes>
      <Route path="/" element={renderStore()} />
      <Route path="/product/:productId" element={renderStore()} />
      <Route path="/cart" element={renderStore()} />
      <Route path="/checkout" element={renderStore()} />
      <Route path="/track" element={renderStore()} />
      <Route path="/my-orders" element={renderStore()} />
      <Route path="/shipping" element={renderStore()} />
      <Route path="/returns" element={renderStore()} />
      <Route path="/contact" element={renderStore()} />
      <Route path="/size-guide" element={renderStore()} />
      <Route path="/about" element={renderStore()} />
      <Route path="/admin" element={
        isAuthenticated && isVaultUnlocked ? (
          <DashboardLayout 
            activeTab={activeAdminTab} 
            setActiveTab={setActiveAdminTab} 
            onLogout={handleLogout}
            userEmail={user?.email}
          >
            <div className="flex justify-between items-center mb-4 lg:hidden">
               <div className={`text-xs px-2 py-1 rounded border flex items-center gap-1 bg-green-100 text-green-800 border-green-200`}>
                  <div className={`w-2 h-2 rounded-full bg-green-600 animate-pulse`}></div>
                  Live
               </div>
            </div>
            {isProductFormOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                <div className="bg-white p-6 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
                   <form onSubmit={handleSaveProduct} className="space-y-4">
                     <h3 className="font-bold text-lg text-[#0f3d3e]">{editingProduct ? 'Edit' : 'Add'} Product</h3>
                     <input name="title" defaultValue={editingProduct?.title} placeholder="Product Title" required className="w-full border p-2 rounded focus:ring-2 focus:ring-[#0f3d3e] outline-none" />
                     <textarea name="description" defaultValue={editingProduct?.description} placeholder="Description" required className="w-full border p-2 rounded h-24 focus:ring-2 focus:ring-[#0f3d3e] outline-none" />
                     <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Current Price (₹)</label>
                          <input name="price" type="number" defaultValue={editingProduct?.price} placeholder="Price (₹)" required className="w-full border p-2 rounded focus:ring-2 focus:ring-[#0f3d3e] outline-none" />
                       </div>
                       <div className="space-y-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Original Price (₹) - For Offer</label>
                          <input name="originalPrice" type="number" defaultValue={editingProduct?.originalPrice} placeholder="Original Price (₹)" className="w-full border p-2 rounded focus:ring-2 focus:ring-[#0f3d3e] outline-none" />
                       </div>
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Stock Status</label>
                          <select name="stockStatus" defaultValue={editingProduct?.stockStatus || 'in_stock'} className="w-full border p-2 rounded focus:ring-2 focus:ring-[#0f3d3e] outline-none text-sm">
                             <option value="in_stock">In Stock</option>
                             <option value="low_stock">Low Stock</option>
                             <option value="out_of_stock">Out of Stock</option>
                          </select>
                       </div>
                       <div className="space-y-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Special Badge</label>
                          <input name="badge" defaultValue={editingProduct?.badge} placeholder="e.g. Best Seller" className="w-full border p-2 rounded focus:ring-2 focus:ring-[#0f3d3e] outline-none text-sm" />
                       </div>
                     </div>
                     <div className="space-y-1">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Category</label>
                        <select name="category" defaultValue={editingProduct?.category} className="w-full border p-2 rounded focus:ring-2 focus:ring-[#0f3d3e] outline-none">
                           {PRODUCT_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                        </select>
                     </div>
                     <div className="p-3 bg-gray-50 rounded-lg border">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Available Sizes</label>
                        <div className="flex flex-wrap gap-4">
                           {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map(s => (
                             <label key={s} className="flex items-center gap-2 cursor-pointer group">
                               <input 
                                 type="checkbox" 
                                 name={`size_${s}`} 
                                 defaultChecked={editingProduct ? editingProduct.availableSizes?.includes(s) : true}
                                 className="w-4 h-4 rounded border-gray-300 text-[#0f3d3e] focus:ring-[#0f3d3e]"
                               />
                               <span className="text-xs font-bold text-gray-600 group-hover:text-[#0f3d3e]">{s}</span>
                             </label>
                           ))}
                        </div>
                     </div>
                     <div className="p-3 bg-gray-50 rounded-lg border">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">SKU Mapping (Qikink)</label>
                        <p className="text-xs text-blue-600 mb-2">Copy "Store SKU" from Qikink for each size.</p>
                        <div className="grid grid-cols-3 gap-2">{['XS', 'S','M','L','XL','XXL'].map(s => <input key={s} name={`sku_${s}`} defaultValue={editingProduct?.variants?.[s]} placeholder={`${s} SKU`} className="border p-2 text-sm rounded w-full" />)}</div>
                     </div>
                     <div>
                        <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Images ({productImages.length})</label>
                        <div className="flex gap-2 flex-wrap mb-3">
                          {productImages.map((img, i) => (
                            <div key={i} className="relative group p-1">
                              <img src={img} className="w-20 h-24 object-cover rounded-xl border-2 border-white shadow-md bg-gray-50"/>
                              <button 
                                type="button"
                                onClick={() => setProductImages(prev => prev.filter((_, idx) => idx !== i))}
                                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-2 shadow-lg hover:bg-red-600 transition-colors z-10"
                                title="Remove Image"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          ))}
                        </div>
                        <div className="relative">
                          <input type="file" multiple onChange={handleImageUpload} className="w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#0f3d3e]/10 file:text-[#0f3d3e] hover:file:bg-[#0f3d3e]/20 cursor-pointer" />
                        </div>
                      </div>
                     <div className="flex justify-end gap-2 pt-4 border-t"><button type="button" onClick={() => setIsProductFormOpen(false)} className="text-gray-500 font-medium px-4">Cancel</button><button type="submit" className="bg-[#0f3d3e] text-white px-6 py-2 rounded-lg font-bold">Save Product</button></div>
                   </form>
                </div>
              </div>
            )}
            {selectedOrder && renderOrderDetailsModal()}
            {activeAdminTab === 'dashboard' && renderDashboard()}
            {activeAdminTab === 'orders' && renderOrders()}
            {activeAdminTab === 'products' && renderProducts()}
            {activeAdminTab === 'ai-tools' && renderAIStudio()}
            {activeAdminTab === 'settings' && renderSettings()}
          </DashboardLayout>
        ) : (
          <Navigate to="/" replace />
        )
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App = () => (
  <BrowserRouter>
    <AppLogic />
  </BrowserRouter>
);

export default App;
