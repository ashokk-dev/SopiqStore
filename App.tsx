
import React, { useState, useEffect, useCallback } from 'react';
import { Package, ShoppingCart, TrendingUp, Plus, Edit2, Trash2, Eye, X, User, MapPin, Phone, Mail, Calendar, CreditCard, Truck } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import DashboardLayout from './components/DashboardLayout';
import StatsCard from './components/StatsCard';
import StoreFront from './components/StoreFront';
import AdminLogin from './components/AdminLogin';
import { Order, OrderStatus, Product, AIContentResult, CartItem, Customer } from './types';
import { syncOrderToQikink } from './services/qikinkService';
import { 
  subscribeToOrders, 
  subscribeToProducts, 
  addNewOrder, 
  updateOrderStatus, 
  addProductToDb, 
  updateProductInDb, 
  deleteProductFromDb 
} from './services/firebase';
import { PRODUCT_CATEGORIES } from './constants';

const App = () => {
  const [viewMode, setViewMode] = useState<'store' | 'admin'>('store');
  const [activeAdminTab, setActiveAdminTab] = useState('dashboard');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  // -- REAL-TIME DATA --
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

  // Subscribe to Firestore on mount
  useEffect(() => {
    const unsubOrders = subscribeToOrders(setOrders);
    const unsubProducts = subscribeToProducts(setProducts);
    return () => {
      unsubOrders();
      unsubProducts();
    };
  }, []);

  useEffect(() => { localStorage.setItem('sopiq_cart', JSON.stringify(cart)); }, [cart]);

  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productImages, setProductImages] = useState<string[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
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
      customer, 
      items: cart, 
      totalAmount: cart.reduce((acc, item) => acc + (item.price * item.quantity), 0),
      status: OrderStatus.PENDING,
      date: new Date().toLocaleDateString('en-CA'), // Local Date YYYY-MM-DD (Used for Charts)
      createdAt: new Date().toISOString(), // Exact Timestamp (Used for Display)
      paymentMethod, 
      paymentStatus: paymentMethod === 'PREPAID' ? 'PAID' : 'PENDING'
    };

    // Send to Firestore (Real-Time DB)
    addNewOrder(newOrder);
    setCart([]);

    // Save to User's "My Orders" history in browser (for customer view)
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

    if (editingProduct) {
        updateProductInDb(productData);
    } else {
        addProductToDb(productData);
    }
    setIsProductFormOpen(false); setEditingProduct(null); setProductImages([]);
  };

  const handleSync = async (orderId: string) => {
    setSyncingId(orderId);
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    try {
      const qikinkId = await syncOrderToQikink(order);
      // Update in Firestore
      updateOrderStatus(orderId, { 
          status: OrderStatus.SYNCED_TO_QIKINK, 
          qikinkOrderId: qikinkId 
      });
      alert("Success! Order sent to Qikink. ID: " + qikinkId);
      // Close modal if open
      if (selectedOrder?.id === orderId) {
          setSelectedOrder(prev => prev ? { ...prev, status: OrderStatus.SYNCED_TO_QIKINK, qikinkOrderId: qikinkId } : null);
      }
    } catch (error: any) { alert("Sync Failed: " + error.message); } finally { setSyncingId(null); }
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
        {/* Mobile Responsive Grid: 2 cols on mobile, 4 on desktop */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          <StatsCard title="Total Revenue" value={`₹${totalRevenue}`} icon={<TrendingUp size={24}/>} trendUp={true} />
          <StatsCard title="Pending" value={orders.filter(o => o.status === OrderStatus.PENDING).length} icon={<ShoppingCart size={24}/>} />
          <StatsCard title="Products" value={products.length} icon={<Package size={24}/>} />
        </div>
        <div className="bg-white p-6 rounded-xl h-80 shadow-sm border border-gray-100">
           <h3 className="font-bold mb-4">Sales (Last 7 Days)</h3>
           <ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><XAxis dataKey="name"/><Tooltip/><Bar dataKey="sales" fill="#0f3d3e" /></BarChart></ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderOrders = () => (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Orders</h2>
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        {/* Mobile Responsive Table (Horizontal Scroll) */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date & Time</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap font-mono text-sm">{o.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {o.createdAt ? new Date(o.createdAt).toLocaleString() : o.date}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{o.customer.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${o.status === OrderStatus.SHIPPED ? 'bg-green-100 text-green-700' : o.status === OrderStatus.SYNCED_TO_QIKINK ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {o.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap font-bold">₹{o.totalAmount}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button onClick={() => setSelectedOrder(o)} className="text-[#0f3d3e] hover:bg-[#0f3d3e]/10 p-2 rounded-full transition-colors flex items-center gap-1 text-sm font-bold">
                          <Eye size={18} /> View
                        </button>
                      </td>
                  </tr>
                ))}
              </tbody>
          </table>
        </div>
      </div>
    </div>
  );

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
               <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                  <h4 className="text-sm font-bold text-gray-500 uppercase mb-3 flex items-center gap-2"><MapPin size={16}/> Shipping Address</h4>
                  <p className="text-sm leading-relaxed">
                    {o.customer.address_line1}<br/>
                    {o.customer.city}, {o.customer.state} - {o.customer.pincode}
                  </p>
               </div>
            </div>

            {/* Items */}
            <div>
              <h4 className="text-sm font-bold text-gray-500 uppercase mb-3 flex items-center gap-2"><Package size={16}/> Items Ordered</h4>
              <div className="border rounded-xl overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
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
              </div>
              <div className="flex justify-end mt-4">
                 <div className="text-xl font-bold">Total: ₹{o.totalAmount}</div>
              </div>
            </div>

            {/* Sync Status */}
            {o.qikinkOrderId && (
               <div className="bg-green-50 border border-green-200 p-4 rounded-xl flex items-center gap-3 text-green-800">
                  <Truck size={20} />
                  <div>
                    <span className="font-bold">Synced with Qikink</span>
                    <p className="text-xs">Qikink ID: {o.qikinkOrderId}</p>
                  </div>
               </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
             <button onClick={() => setSelectedOrder(null)} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-200 rounded-lg">Close</button>
             {o.status === OrderStatus.PENDING && (
                <button 
                  onClick={() => handleSync(o.id)} 
                  disabled={syncingId === o.id}
                  className="bg-[#0f3d3e] text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-[#0a2b2c] disabled:opacity-50"
                >
                  {syncingId === o.id ? 'Syncing...' : <><Truck size={18}/> Sync to Qikink</>}
                </button>
             )}
          </div>
        </div>
      </div>
    );
  };

  const renderProducts = () => (
    <div className="space-y-4">
      <div className="flex justify-end"><button onClick={() => { setEditingProduct(null); setProductImages([]); setIsProductFormOpen(true); }} className="bg-[#0f3d3e] text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm active:scale-95 transition-transform"><Plus size={18}/> Add Product</button></div>
      {/* Mobile Responsive Grid: 1 col on mobile, 3 on desktop */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {products.map(p => (
            <div key={p.id} className="bg-white p-4 rounded-xl border shadow-sm flex flex-col">
            <img src={p.images[0]} className="w-full h-48 object-cover rounded mb-3" />
            <h3 className="font-bold text-lg">{p.title}</h3>
            <div className="flex justify-between items-center mt-auto pt-4">
                <span className="font-bold text-[#0f3d3e]">₹{p.price}</span>
                <div className="flex gap-3">
                   <button onClick={() => { setEditingProduct(p); setProductImages(p.images); setIsProductFormOpen(true); }} className="text-blue-600 hover:bg-blue-50 p-1 rounded"><Edit2 size={18}/></button>
                   <button onClick={() => deleteProductFromDb(p.id)} className="text-red-600 hover:bg-red-50 p-1 rounded"><Trash2 size={18}/></button>
                </div>
            </div>
            </div>
        ))}
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="max-w-xl mx-auto bg-white p-6 rounded-xl border shadow-sm space-y-4">
      <h2 className="text-xl font-bold">API Configuration</h2>
      <p className="text-sm text-gray-500">API credentials are stored in local storage for security.</p>
      <div className="space-y-3">
        <div><label className="text-xs font-bold uppercase text-gray-500">Razorpay Key ID</label><input type="password" value={settingsKeys.razorpayId} onChange={e => setSettingsKeys({...settingsKeys, razorpayId: e.target.value})} className="w-full border p-2 rounded mt-1" /></div>
        <div><label className="text-xs font-bold uppercase text-gray-500">Qikink Client ID</label><input value={settingsKeys.qikinkId} onChange={e => setSettingsKeys({...settingsKeys, qikinkId: e.target.value})} className="w-full border p-2 rounded mt-1" /></div>
        <div><label className="text-xs font-bold uppercase text-gray-500">Qikink Secret</label><input type="password" value={settingsKeys.qikinkSecret} onChange={e => setSettingsKeys({...settingsKeys, qikinkSecret: e.target.value})} className="w-full border p-2 rounded mt-1" /></div>
        <div><label className="text-xs font-bold uppercase text-gray-500">Gemini AI Key</label><input type="password" value={settingsKeys.geminiKey} onChange={e => setSettingsKeys({...settingsKeys, geminiKey: e.target.value})} className="w-full border p-2 rounded mt-1" /></div>
      </div>
      <div className="flex justify-end pt-4">
        <button onClick={() => { 
          localStorage.setItem('razorpay_key_id', settingsKeys.razorpayId); 
          localStorage.setItem('qikink_client_id', settingsKeys.qikinkId); 
          localStorage.setItem('qikink_client_secret', settingsKeys.qikinkSecret); 
          localStorage.setItem('gemini_api_key', settingsKeys.geminiKey);
          alert('Saved!'); 
        }} className="bg-[#0f3d3e] text-white px-6 py-2 rounded font-bold hover:bg-[#0a2b2c]">Save Settings</button>
      </div>
      
      <div className="border-t pt-4 mt-8">
        <h3 className="text-red-600 font-bold mb-2">Danger Zone</h3>
        <button onClick={() => {
          if (confirm("Are you sure? This will wipe all test data (Orders/Products) from your browser.")) {
            localStorage.clear();
            window.location.reload();
          }
        }} className="border border-red-200 text-red-600 px-4 py-2 rounded hover:bg-red-50 text-sm">Reset App Data (Factory Reset)</button>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
             <form onSubmit={handleSaveProduct} className="space-y-4">
               <h3 className="font-bold text-lg text-[#0f3d3e]">{editingProduct ? 'Edit' : 'Add'} Product</h3>
               <input name="title" defaultValue={editingProduct?.title} placeholder="Product Title" required className="w-full border p-2 rounded focus:ring-2 focus:ring-[#0f3d3e] outline-none" />
               <textarea name="description" defaultValue={editingProduct?.description} placeholder="Description" required className="w-full border p-2 rounded h-24 focus:ring-2 focus:ring-[#0f3d3e] outline-none" />
               <div className="grid grid-cols-2 gap-4">
                 <input name="price" type="number" defaultValue={editingProduct?.price} placeholder="Price (₹)" required className="w-full border p-2 rounded" />
                 <select name="category" defaultValue={editingProduct?.category} className="w-full border p-2 rounded">
                    {PRODUCT_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                 </select>
               </div>
               <div className="p-3 bg-gray-50 rounded-lg border">
                  <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Variants (Store SKU)</label>
                  <p className="text-xs text-blue-600 mb-2">Copy "Store SKU" from your Qikink Dashboard for each size.</p>
                  <div className="grid grid-cols-3 gap-2">{['S','M','L','XL','XXL'].map(s => <input key={s} name={`sku_${s}`} defaultValue={editingProduct?.variants?.[s]} placeholder={`${s} SKU`} className="border p-2 text-sm rounded w-full" />)}</div>
               </div>
               <div>
                 <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Images</label>
                 <div className="flex gap-2 flex-wrap mb-2">{productImages.map((img, i) => <img key={i} src={img} className="w-16 h-16 object-cover rounded border"/>)}</div>
                 <input type="file" multiple onChange={handleImageUpload} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#0f3d3e]/10 file:text-[#0f3d3e] hover:file:bg-[#0f3d3e]/20" />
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
      {activeAdminTab === 'settings' && renderSettings()}
    </DashboardLayout>
  );
};
export default App;