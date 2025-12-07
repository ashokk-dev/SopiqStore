
import React, { useState, useEffect, useCallback } from 'react';
import { Package, ShoppingCart, TrendingUp, Truck, Plus, RefreshCw, Sparkles, CheckCircle, AlertCircle, ExternalLink, CreditCard, Edit2, Trash2, X, Save, Upload, RotateCcw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import DashboardLayout from './components/DashboardLayout';
import StatsCard from './components/StatsCard';
import StoreFront from './components/StoreFront';
import AdminLogin from './components/AdminLogin';
import { MOCK_ORDERS, MOCK_PRODUCTS } from './constants';
import { Order, OrderStatus, Product, AIContentResult, CartItem, Customer } from './types';
import { generateProductContent } from './services/geminiService';
import { syncOrderToQikink } from './services/qikinkService';

const App = () => {
  const [viewMode, setViewMode] = useState<'store' | 'admin'>('store');
  const [activeAdminTab, setActiveAdminTab] = useState('dashboard');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  // -- PERSISTED DATA --
  const [orders, setOrders] = useState<Order[]>(() => {
    try { 
      const saved = localStorage.getItem('sopiq_orders'); 
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : MOCK_ORDERS; 
    } catch { return MOCK_ORDERS; }
  });
  
  const [products, setProducts] = useState<Product[]>(() => {
    try { 
      const saved = localStorage.getItem('sopiq_products'); 
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : MOCK_PRODUCTS; 
    } catch { return MOCK_PRODUCTS; }
  });
  
  const [cart, setCart] = useState<CartItem[]>(() => {
    try { 
      const saved = localStorage.getItem('sopiq_cart'); 
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : []; 
    } catch { return []; }
  });

  useEffect(() => { localStorage.setItem('sopiq_orders', JSON.stringify(orders)); }, [orders]);
  useEffect(() => { localStorage.setItem('sopiq_products', JSON.stringify(products)); }, [products]);
  useEffect(() => { localStorage.setItem('sopiq_cart', JSON.stringify(cart)); }, [cart]);

  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productImages, setProductImages] = useState<string[]>([]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiResult, setAiResult] = useState<AIContentResult | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [settingsKeys, setSettingsKeys] = useState({
    razorpayId: localStorage.getItem('razorpay_key_id') || '',
    qikinkId: localStorage.getItem('qikink_client_id') || '',
    qikinkSecret: localStorage.getItem('qikink_client_secret') || '',
    geminiKey: localStorage.getItem('gemini_api_key') || ''
  });

  // --- Handlers (Memoized) ---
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

  const handleCheckout = useCallback((customer: Customer, paymentMethod: 'COD' | 'PREPAID') => {
    const newOrderId = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: newOrderId,
      customer, items: cart, totalAmount: cart.reduce((acc, item) => acc + (item.price * item.quantity), 0),
      status: OrderStatus.PENDING,
      date: new Date().toLocaleDateString('en-CA'), // Local Date YYYY-MM-DD
      paymentMethod, paymentStatus: paymentMethod === 'PREPAID' ? 'PAID' : 'PENDING'
    };
    setOrders(prev => [newOrder, ...prev]);
    setCart([]);

    // Save to User's "My Orders" history in browser
    try {
      const myOrders = JSON.parse(localStorage.getItem('sopiq_my_orders_list') || '[]');
      myOrders.unshift(newOrderId);
      localStorage.setItem('sopiq_my_orders_list', JSON.stringify(myOrders));
    } catch (e) { console.error("Failed to save user history", e); }

  }, [cart]);

  const getOrderDetail = useCallback((orderId: string) => orders.find(o => o.id === orderId || o.qikinkOrderId === orderId), [orders]);

  // Retrieve user's past orders from this browser
  const getMyOrders = useCallback(() => {
    try {
      const myOrderIds = JSON.parse(localStorage.getItem('sopiq_my_orders_list') || '[]');
      return orders.filter(o => myOrderIds.includes(o.id));
    } catch { return []; }
  }, [orders]);

  const handleMerchantLoginRequest = useCallback(() => {
    if (isAuthenticated) setViewMode('admin'); else setShowLoginModal(true);
  }, [isAuthenticated]);

  const handleSaveProduct = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const finalImages = productImages.length > 0 ? productImages : ['https://via.placeholder.com/800'];
    const variants: Record<string, string> = {};
    ['S', 'M', 'L', 'XL', 'XXL'].forEach(size => { const skuVal = formData.get(`sku_${size}`) as string; if (skuVal) variants[size] = skuVal; });

    const productData: Product = {
      id: editingProduct ? editingProduct.id : `p${Date.now()}`,
      title: formData.get('title') as string,
      description: formData.get('description') as string,
      price: Number(formData.get('price')),
      variants, images: finalImages, category: formData.get('category') as string,
    };
    if (editingProduct) setProducts(products.map(p => p.id === productData.id ? productData : p));
    else setProducts([...products, productData]);
    setIsProductFormOpen(false); setEditingProduct(null); setProductImages([]);
  };

  const handleSync = async (orderId: string) => {
    setSyncingId(orderId);
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    try {
      const qikinkId = await syncOrderToQikink(order);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: OrderStatus.SYNCED_TO_QIKINK, qikinkOrderId: qikinkId } : o));
      alert("Success! Order sent to Qikink. ID: " + qikinkId);
    } catch (error: any) { alert("Sync Failed: " + error.message); } finally { setSyncingId(null); }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      files.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => { if (typeof reader.result === 'string') setProductImages(prev => [...prev, reader.result as string]); };
        reader.readAsDataURL(file);
      });
    }
  };

  const renderDashboard = () => {
    const totalRevenue = orders.reduce((acc, order) => acc + (order.paymentStatus === 'PAID' ? order.totalAmount : 0), 0);
    const chartData = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toLocaleDateString('en-CA'); 
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const daySales = orders.filter(o => o.date === dateStr && o.paymentStatus === 'PAID').reduce((sum, o) => sum + o.totalAmount, 0);
      return { name: dayName, sales: daySales };
    });
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-4 gap-6">
          <StatsCard title="Total Revenue" value={`₹${totalRevenue}`} icon={<TrendingUp size={24}/>} trendUp={true} />
          <StatsCard title="Pending" value={orders.filter(o => o.status === OrderStatus.PENDING).length} icon={<ShoppingCart size={24}/>} />
          <StatsCard title="Products" value={products.length} icon={<Package size={24}/>} />
        </div>
        <div className="bg-white p-6 rounded-xl h-80"><h3 className="font-bold mb-4">Sales (Last 7 Days)</h3><ResponsiveContainer><BarChart data={chartData}><XAxis dataKey="name"/><Tooltip/><Bar dataKey="sales" fill="#0f3d3e" /></BarChart></ResponsiveContainer></div>
      </div>
    );
  };

  const renderOrders = () => (
    <div className="bg-white rounded-xl shadow border border-gray-200">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50"><tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th></tr></thead>
        <tbody>{orders.map(o => (
          <tr key={o.id}>
            <td className="px-6 py-4">{o.id}</td>
            <td className="px-6 py-4"><span className="px-2 py-1 rounded-full text-xs font-bold bg-gray-100">{o.status}</span></td>
            <td className="px-6 py-4">{o.status === 'PENDING' && <button onClick={() => handleSync(o.id)} disabled={syncingId === o.id} className="text-blue-600 font-bold">{syncingId === o.id ? 'Syncing...' : 'Sync Qikink'}</button>}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );

  const renderProducts = () => (
    <div className="space-y-4">
      <div className="flex justify-end"><button onClick={() => { setEditingProduct(null); setProductImages([]); setIsProductFormOpen(true); }} className="bg-[#0f3d3e] text-white px-4 py-2 rounded-lg flex items-center gap-2"><Plus size={18}/> Add Product</button></div>
      <div className="grid grid-cols-3 gap-6">{products.map(p => (
        <div key={p.id} className="bg-white p-4 rounded-xl border shadow-sm">
          <img src={p.images[0]} className="w-full h-40 object-cover rounded mb-2" />
          <h3 className="font-bold">{p.title}</h3>
          <p className="text-gray-500 text-sm mb-2">{Object.keys(p.variants || {}).length} Variants</p>
          <div className="flex justify-between"><button onClick={() => { setEditingProduct(p); setProductImages(p.images); setIsProductFormOpen(true); }} className="text-blue-600"><Edit2 size={16}/></button><button onClick={() => setProducts(products.filter(pr => pr.id !== p.id))} className="text-red-600"><Trash2 size={16}/></button></div>
        </div>
      ))}</div>
    </div>
  );

  const renderSettings = () => (
    <div className="max-w-xl bg-white p-6 rounded-xl border shadow-sm space-y-4">
      <h2 className="text-xl font-bold">API Configuration</h2>
      <div className="space-y-2">
        <label className="text-sm font-bold">Razorpay Key ID</label><input type="password" value={settingsKeys.razorpayId} onChange={e => setSettingsKeys({...settingsKeys, razorpayId: e.target.value})} className="w-full border p-2 rounded" />
        <label className="text-sm font-bold">Qikink Client ID</label><input value={settingsKeys.qikinkId} onChange={e => setSettingsKeys({...settingsKeys, qikinkId: e.target.value})} className="w-full border p-2 rounded" />
        <label className="text-sm font-bold">Qikink Secret</label><input type="password" value={settingsKeys.qikinkSecret} onChange={e => setSettingsKeys({...settingsKeys, qikinkSecret: e.target.value})} className="w-full border p-2 rounded" />
      </div>
      <div className="flex justify-between pt-4">
        <button onClick={() => { if(confirm('Reset App?')) { localStorage.clear(); location.reload(); } }} className="text-red-600 text-sm">Factory Reset</button>
        <button onClick={() => { localStorage.setItem('razorpay_key_id', settingsKeys.razorpayId); localStorage.setItem('qikink_client_id', settingsKeys.qikinkId); localStorage.setItem('qikink_client_secret', settingsKeys.qikinkSecret); alert('Saved!'); }} className="bg-[#0f3d3e] text-white px-4 py-2 rounded">Save</button>
      </div>
    </div>
  );

  if (viewMode === 'store') {
    return (
      <>
        <StoreFront 
          products={products} 
          cart={cart} 
          onAddToCart={handleAddToCart} 
          onRemoveFromCart={handleRemoveFromCart} 
          onCheckout={handleCheckout} 
          onNavigateToAdmin={handleMerchantLoginRequest} 
          onGetOrderDetail={getOrderDetail} 
          onGetMyOrders={getMyOrders}
        />
        <AdminLogin isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} onLogin={() => { setIsAuthenticated(true); setShowLoginModal(false); setViewMode('admin'); }} />
      </>
    );
  }

  return (
    <DashboardLayout activeTab={activeAdminTab} setActiveTab={setActiveAdminTab}>
      {isProductFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white p-6 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
             <form onSubmit={handleSaveProduct} className="space-y-4">
               <h3 className="font-bold text-lg">{editingProduct ? 'Edit' : 'Add'} Product</h3>
               <input name="title" defaultValue={editingProduct?.title} placeholder="Title" required className="w-full border p-2 rounded" />
               <input name="price" type="number" defaultValue={editingProduct?.price} placeholder="Price" required className="w-full border p-2 rounded" />
               <select name="category" defaultValue={editingProduct?.category} className="w-full border p-2 rounded"><option>T-Shirts</option><option>Hoodies</option><option>Mugs</option></select>
               <div className="grid grid-cols-3 gap-2">{['S','M','L','XL','XXL'].map(s => <input key={s} name={`sku_${s}`} defaultValue={editingProduct?.variants?.[s]} placeholder={`${s} SKU`} className="border p-1 text-sm rounded" />)}</div>
               <div className="flex gap-2">{productImages.map((img,i) => <img key={i} src={img} className="w-12 h-12 object-cover"/>)}<input type="file" multiple onChange={handleImageUpload} /></div>
               <div className="flex justify-end gap-2"><button type="button" onClick={() => setIsProductFormOpen(false)} className="text-gray-500">Cancel</button><button type="submit" className="bg-[#0f3d3e] text-white px-4 py-2 rounded">Save</button></div>
             </form>
          </div>
        </div>
      )}
      {activeAdminTab === 'dashboard' && renderDashboard()}
      {activeAdminTab === 'orders' && renderOrders()}
      {activeAdminTab === 'products' && renderProducts()}
      {activeAdminTab === 'settings' && renderSettings()}
    </DashboardLayout>
  );
};
export default App;
