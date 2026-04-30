
import React, { useState, useEffect, useCallback, memo, useMemo } from 'react';
import { useNavigate, useParams, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingCart, Star, X, Plus, Minus, ArrowRight, ShieldCheck, CreditCard, Banknote, Loader2, Lock, ShoppingBag, Truck, Phone, Mail, RotateCcw, Menu, ChevronRight, Package, Share2, Heart, Zap, AlertCircle, Clock, MapPin, MessageCircle, Video, CheckCircle, Printer, Download, User, Instagram, ArrowLeft, Search, Maximize2, Columns as Pinterest, Copy, Info
} from 'lucide-react';
import { Product, CartItem, Customer, Order, OrderStatus } from '../types';
import { initiatePayment } from '../services/paymentService';
import SopiqLogo from './SopiqLogo';
import { PRODUCT_CATEGORIES } from '../constants';

interface StoreFrontProps {
  products: Product[];
  onAddToCart: (product: Product, quantity: number, size: string) => void;
  cart: CartItem[];
  onRemoveFromCart: (cartId: string) => void;
  onUpdateCartQuantity: (cartId: string, delta: number) => void;
  onCheckout: (customer: Customer, paymentMethod: 'COD' | 'PREPAID') => Promise<string | undefined>;
  onNavigateToAdmin: () => void;
  onGetOrderDetail: (orderId: string) => Order | undefined;
  onGetMyOrders: () => Order[];
  whatsappNumber?: string;
  whatsappChannel?: string;
}

const BRAND = {
  primary: 'bg-[#0f3d3e]', 
  primaryText: 'text-[#0f3d3e]',
  secondary: 'bg-[#c5a065]', 
  secondaryText: 'text-[#c5a065]',
};

const AMZ = {
  yellowBtn: 'bg-[#ffd814] hover:bg-[#f7ca00]',
  orangeBtn: 'bg-[#ffa41c] hover:bg-[#fa8900]',
  linkBlue: 'text-[#007185]',
  stockGreen: 'text-[#007600]'
};

const CATEGORIES = ['All', ...PRODUCT_CATEGORIES];

const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1920', // Clothing Store
  'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1920', // Fashion
  'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&q=80&w=1920', // Coats
  'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=1920'  // Lifestyle
];

// --- Sub-Components (Memoized for Performance) ---

const ProductCard = memo(({ product, onOpen }: { 
  product: Product; 
  onOpen: (p: Product) => void;
}) => {
  const discountPerc = product.originalPrice 
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  const isOutOfStock = product.stockStatus === 'out_of_stock';
    
  return (
    <div 
      key={product.id} 
      className="group bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden cursor-pointer flex flex-col h-full relative transition-all duration-300" 
      onClick={() => onOpen(product)}
    >
      <div className="aspect-square bg-gray-50 relative overflow-hidden">
        <img 
          src={product.images[0]} 
          alt={product.title} 
          loading="lazy"
          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${isOutOfStock ? 'grayscale opacity-60' : ''}`}
        />
        <div className="absolute top-2 left-2 flex flex-col gap-1.5 pointer-events-none">
          {discountPerc > 0 && !isOutOfStock && (
            <div className="bg-[#CC0C39] text-white text-[10px] font-black px-2 py-0.5 rounded shadow-sm">
              {discountPerc}% OFF
            </div>
          )}
          {product.badge && !isOutOfStock && (
            <div className="bg-[#0f3d3e] text-[#c5a065] text-[10px] font-black px-2 py-0.5 rounded shadow-sm">
              {product.badge}
            </div>
          )}
          {isOutOfStock && (
            <div className="bg-gray-900 text-white text-[10px] font-black px-2 py-0.5 rounded shadow-sm">
              OUT OF STOCK
            </div>
          )}
        </div>
      </div>
      <div className="p-4 flex flex-col flex-1">
        <h3 className="text-xs font-bold text-gray-900 mb-1.5 line-clamp-2 uppercase tracking-tight leading-relaxed">{product.title}</h3>
        <div className="flex items-baseline gap-2 mt-auto">
          <span className="text-lg font-black text-[#0f3d3e]">₹{product.price}</span>
          {product.originalPrice && (
            <span className="text-[10px] text-gray-400 line-through font-bold">₹{product.originalPrice}</span>
          )}
        </div>
      </div>
    </div>
  );
});

const InfoPage = memo(({ title, icon: Icon, children, onBack }: { title: string, icon: any, children: React.ReactNode, onBack: () => void }) => (
  <div className="bg-white min-h-screen">
    <div className={`${BRAND.primary} p-6 flex items-center gap-4 text-white sticky top-0 z-50`}>
      <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full transition-colors"><ArrowLeft size={24} /></button>
      <div className="flex items-center gap-2">
        <Icon size={24} className="text-[#c5a065]" />
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
      </div>
    </div>
    <div className="max-w-4xl mx-auto px-6 py-12 text-gray-700 leading-relaxed space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {children}
    </div>
  </div>
));

const TrackOrderPage = memo(({ onBack, onGetOrderDetail }: { onBack: () => void; onGetOrderDetail: (id: string) => Order | undefined; }) => {
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState<Order | 'NOT_FOUND' | null>(null);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const id = orderId.trim().toUpperCase();
    const order = onGetOrderDetail(id);
    
    // Security Check: Match BOTH ID and Phone (last 10 digits)
    const submittedPhone = phone.replace(/\D/g, '').slice(-10);
    if (order && order.customer.phone.replace(/\D/g, '').slice(-10) === submittedPhone) {
      setResult(order);
    } else {
      setResult('NOT_FOUND');
    }
  };

  const getStatusProgress = (status: OrderStatus) => {
    const sequence = [OrderStatus.PENDING, OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED];
    const index = sequence.indexOf(status);
    if (status === OrderStatus.CANCELLED) return 0;
    return ((index + 1) / sequence.length) * 100;
  };

  return (
    <InfoPage title="Track Your Order" icon={Truck} onBack={result ? () => setResult(null) : onBack}>
      <div className="max-w-lg mx-auto">
        <form onSubmit={handleTrack} className="space-y-6 bg-gray-50 p-8 rounded-[2rem] border border-gray-100 shadow-xl shadow-black/5 mb-10">
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-1">Order ID</label>
            <input 
              type="text" placeholder="e.g. ORD-1234" value={orderId} onChange={(e) => setOrderId(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-2xl p-4 focus:ring-2 focus:ring-[#0f3d3e] outline-none uppercase font-mono font-black text-lg" required
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-1">Registered Phone</label>
            <input 
              type="tel" placeholder="10-digit mobile number" value={phone} onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-2xl p-4 focus:ring-2 focus:ring-[#0f3d3e] outline-none font-black text-lg" required
            />
          </div>
          <button type="submit" className={`w-full ${BRAND.primary} text-[#c5a065] py-5 rounded-2xl font-black uppercase tracking-[0.2em] hover:brightness-110 shadow-2xl shadow-[#0f3d3e]/30 transition-all active:scale-95`}>
            Check Real-time Status
          </button>
        </form>

        {result === 'NOT_FOUND' && (
          <div className="bg-red-50 text-red-700 p-6 rounded-3xl border border-red-100 flex items-center animate-in shake duration-500">
            <AlertCircle size={24} className="mr-3 shrink-0" />
            <p className="font-bold">Order not found. Please double check your details.</p>
          </div>
        )}

        {result && result !== 'NOT_FOUND' && (
          <div className="bg-white rounded-[2.5rem] border border-gray-100 p-8 space-y-8 shadow-2xl shadow-black/5">
            <div className="flex justify-between items-start border-b border-gray-100 pb-6">
              <div>
                <span className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Current Status</span>
                <h4 className={`text-3xl font-black ${BRAND.primaryText} mt-1 tracking-tight`}>{result.status.replace(/_/g, ' ')}</h4>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Order Date</span>
                <p className="text-sm font-black text-[#c5a065] mt-1">{result.date}</p>
              </div>
            </div>
            
            <div className="pt-2">
              <div className="flex justify-between text-[10px] uppercase font-black tracking-widest text-gray-300 mb-4">
                 <span>Placed</span>
                 <span className={result.status === OrderStatus.PROCESSING || result.status === OrderStatus.SHIPPED || result.status === OrderStatus.DELIVERED ? 'text-[#0f3d3e]' : ''}>Processing</span>
                 <span className={result.status === OrderStatus.SHIPPED || result.status === OrderStatus.DELIVERED ? 'text-[#0f3d3e]' : ''}>Shipped</span>
                 <span className={result.status === OrderStatus.DELIVERED ? 'text-[#0f3d3e]' : ''}>Delivered</span>
              </div>
              <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden shadow-inner p-0.5">
                 <div 
                   className={`h-full rounded-full transition-all duration-1000 ${result.status === OrderStatus.CANCELLED ? 'bg-red-500 w-full' : 'bg-[#c5a065]'}`} 
                   style={{ width: `${result.status === OrderStatus.CANCELLED ? 100 : getStatusProgress(result.status)}%` }} 
                 />
              </div>
              {result.status === OrderStatus.CANCELLED && <p className="text-[10px] font-black text-red-500 mt-4 uppercase tracking-[0.2em] text-center bg-red-50 py-2 rounded-lg">This order has been cancelled</p>}
            </div>

            {(result.trackingNumber || result.courier) && (
                <div className="bg-[#0f3d3e] p-8 rounded-[2rem] text-white space-y-6 shadow-2xl">
                   <div className="flex justify-between items-center border-b border-white/10 pb-4">
                      <span className="text-[10px] font-black text-white/50 uppercase tracking-widest">Logistics Partner</span>
                      <span className="text-sm font-black text-[#c5a065] uppercase tracking-widest">{result.courier || 'TBA'}</span>
                   </div>
                   <div className="flex justify-between items-center border-b border-white/10 pb-4">
                      <span className="text-[10px] font-black text-white/50 uppercase tracking-widest">Tracking Number</span>
                      <span className="text-sm font-mono font-black text-white">{result.trackingNumber}</span>
                   </div>
                   {result.trackingUrl && (
                      <a href={result.trackingUrl} target="_blank" rel="noreferrer" className="block text-center bg-[#c5a065] text-[#0f3d3e] py-4 rounded-2xl text-xs font-black uppercase tracking-[0.2em] hover:brightness-110 shadow-xl active:scale-95 transition-all">Track your shipment</a>
                   )}
                </div>
            )}

            <div className="bg-gray-50 p-6 rounded-2xl border border-dashed border-gray-200">
               <h5 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Summary</h5>
               <div className="space-y-3">
                  {result.items.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm items-center">
                       <span className="text-gray-600 font-bold">{item.productName} <span className="text-gray-400 text-xs font-medium">x {item.quantity}</span></span>
                       <span className="font-black text-[#0f3d3e]">₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-gray-200 flex justify-between font-black text-[#0f3d3e] text-lg">
                     <span>Total Paid</span>
                     <span>₹{result.totalAmount}</span>
                  </div>
               </div>
            </div>
          </div>
        )}
      </div>
    </InfoPage>
  );
});

const MyOrdersPage = memo(({ onBack, orders }: { onBack: () => void; orders: Order[] }) => {
  return (
    <InfoPage title="Order History" icon={Package} onBack={onBack}>
      {orders.length === 0 ? (
        <div className="text-center py-20 bg-gray-50 rounded-[3rem] border-2 border-dashed border-gray-100">
          <ShoppingBag size={80} className="mx-auto mb-6 text-gray-200" />
          <h2 className="text-2xl font-black text-[#0f3d3e] tracking-tight">Your history is clear</h2>
          <p className="text-gray-400 font-bold text-sm mt-2 max-w-xs mx-auto italic">Looks like you haven't placed any orders from this device yet.</p>
          <button onClick={onBack} className="mt-8 bg-[#0f3d3e] text-[#c5a065] px-10 py-4 rounded-full font-black text-xs uppercase tracking-widest shadow-xl hover:scale-105 transition-all">Explore Collections</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {orders.map(order => (
            <div key={order.id} className="bg-white border border-gray-100 rounded-[2.5rem] p-8 shadow-xl shadow-black/5 hover:shadow-2xl hover:border-[#c5a065]/30 transition-all group overflow-hidden relative">
               <div className="flex justify-between items-start mb-6">
                 <div>
                   <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Order ID</span>
                   <div className="font-mono text-xl font-black text-[#0f3d3e] group-hover:text-[#c5a065] transition-colors">{order.id}</div>
                 </div>
                 <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                   order.status === OrderStatus.DELIVERED ? 'bg-green-100 text-green-700' :
                   order.status === OrderStatus.CANCELLED ? 'bg-red-100 text-red-700' :
                   'bg-orange-100 text-orange-700'
                 }`}>{order.status}</span>
               </div>
               <div className="space-y-3 mb-8">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-4">
                       <img src={item.imageUrl} className="w-12 h-12 rounded-xl object-cover border border-gray-100" alt="" />
                       <div className="min-w-0 flex-1">
                          <p className="text-sm font-black text-[#0f3d3e] line-clamp-1">{item.productName}</p>
                          <p className="text-[10px] font-bold text-gray-400 uppercase">{item.size} • Qty {item.quantity}</p>
                       </div>
                    </div>
                  ))}
               </div>
               <div className="flex justify-between items-center pt-6 border-t border-gray-50 mt-auto">
                 <div className="flex flex-col">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Amount</span>
                    <span className="text-xl font-black text-[#0f3d3e]">₹{order.totalAmount}</span>
                 </div>
                 <div className="flex flex-col text-right">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Date</span>
                    <span className="text-xs font-bold text-gray-400">{order.date}</span>
                 </div>
               </div>
            </div>
          ))}
        </div>
      )}
    </InfoPage>
  );
});

const Toast = memo(({ message, visible, onHide }: { message: string, visible: boolean, onHide: () => void }) => {
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(onHide, 3000);
      return () => clearTimeout(timer);
    }
  }, [visible, onHide]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -100, x: '-50%' }}
          animate={{ opacity: 1, y: 20, x: '-50%' }}
          exit={{ opacity: 0, y: -100, x: '-50%' }}
          className="fixed left-1/2 z-[300] bg-[#0f3d3e] text-[#c5a065] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border border-white/10"
        >
          <div className="w-8 h-8 bg-[#c5a065] rounded-full flex items-center justify-center">
            <CheckCircle className="text-[#0f3d3e]" size={18} />
          </div>
          <span className="font-black uppercase tracking-widest text-xs">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

const OrderSuccessPage = memo(({ onBack, orderId }: { onBack: () => void, orderId?: string }) => {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 bg-[#0f3d3e]/80 backdrop-blur-lg overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative bg-white rounded-[3rem] shadow-2xl max-w-xl w-full p-8 sm:p-12 text-center overflow-hidden my-auto"
      >
        <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-green-400 to-green-600"></div>
        
        <div className="w-24 h-24 bg-green-50 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-inner">
          <CheckCircle className="text-green-600 w-12 h-12" />
        </div>

        <div className="inline-block px-4 py-1.5 bg-green-100 text-green-700 rounded-full text-[10px] font-black uppercase tracking-widest mb-4">
           Transaction Successful
        </div>
        
        <h2 className="text-4xl font-black text-[#0f3d3e] mb-4 uppercase tracking-tighter leading-none">
          Order Placed!
        </h2>
        
        {orderId && (
          <div className="bg-gray-50 border-2 border-dashed border-gray-200 p-6 rounded-[2rem] mb-8 relative group">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1 block">Tracking ID</span>
            <div className="text-2xl font-mono font-black text-[#0f3d3e] select-all cursor-copy tracking-tighter flex items-center justify-center gap-2">
              {orderId}
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(orderId);
                  alert('Copied to clipboard!');
                }}
                className="p-2 hover:bg-gray-200 rounded-lg transition-colors text-gray-400"
              >
                <Copy size={16} />
              </button>
            </div>
            <p className="text-[10px] text-[#c5a065] mt-3 font-black uppercase tracking-widest">Screenshot this for your records</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
           <div className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded-2xl border border-gray-100">
              <ShieldCheck className="text-[#c5a065] mb-2" size={24}/>
              <span className="text-[10px] font-black text-[#0f3d3e] uppercase tracking-widest text-center">100% Secure<br/>Payment</span>
           </div>
           <div className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded-2xl border border-gray-100">
              <Truck className="text-[#c5a065] mb-2" size={24}/>
              <span className="text-[10px] font-black text-[#0f3d3e] uppercase tracking-widest text-center">Hassle-Free<br/>Delivery</span>
           </div>
        </div>

        <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl text-left mb-10 flex gap-3">
           <Info className="text-blue-500 shrink-0 mt-0.5" size={20} />
           <p className="text-blue-900 text-xs font-medium leading-relaxed">
             We've sent a detailed confirmation to your email. Your order will be processed within 24-48 hours.
           </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4">
          <button onClick={() => window.print()} className="flex-1 border-2 border-gray-100 text-[#0f3d3e] py-4 rounded-2xl font-black uppercase tracking-widest hover:border-[#0f3d3e] flex items-center justify-center gap-2 transition-all text-sm">
            <Printer size={18} /> Invoice
          </button>
          <button onClick={onBack} className={`flex-1 ${BRAND.primary} text-[#c5a065] py-4 rounded-2xl font-black uppercase tracking-widest hover:brightness-110 shadow-2xl shadow-[#0f3d3e]/30 active:scale-95 transition-all text-sm`}>
            Keep Shopping
          </button>
        </div>
      </motion.div>
    </div>
  );
});

const SizeGuidePage = memo(({ onBack, whatsappNumber }: { onBack: () => void; whatsappNumber?: string }) => {
  const [unit, setUnit] = useState<'inches' | 'cms'>('inches');
  
  const sizeData = [
    { size: 'XS', shoulder: 18, chest: 36 },
    { size: 'S', shoulder: 19, chest: 38 },
    { size: 'M', shoulder: 20, chest: 40 },
    { size: 'L', shoulder: 21, chest: 42 },
    { size: 'XL', shoulder: 22, chest: 44 },
    { size: 'XXL', shoulder: 23, chest: 46 },
  ];

  const convert = (val: number) => unit === 'inches' ? val.toString() : Math.round(val * 2.54).toString();

  return (
    <InfoPage title="Sizing Guide" icon={Maximize2} onBack={onBack}>
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-black text-[#0f3d3e] tracking-tight uppercase mb-6">To Fit Body Measurements</h2>
          
          <div className="flex justify-center gap-2 mb-8">
            <button 
              onClick={() => setUnit('inches')}
              className={`px-8 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all ${unit === 'inches' ? 'bg-[#0f3d3e] text-[#c5a065] shadow-lg' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}
            >
              inches
            </button>
            <button 
              onClick={() => setUnit('cms')}
              className={`px-8 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all ${unit === 'cms' ? 'bg-[#0f3d3e] text-[#c5a065] shadow-lg' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}
            >
              cms
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-gray-100 shadow-2xl shadow-black/5 bg-white">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="p-6 text-left font-black uppercase tracking-widest text-[10px] text-gray-400">Sopiq size</th>
                <th className="p-6 text-left font-black uppercase tracking-widest text-[10px] text-gray-400">To fit Shoulder</th>
                <th className="p-6 text-left font-black uppercase tracking-widest text-[10px] text-gray-400">To fit Chest</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sizeData.map((row) => (
                <tr key={row.size} className="hover:bg-gray-50/50 transition-colors">
                  <td className="p-6 font-black text-[#0f3d3e] text-lg">{row.size}</td>
                  <td className="p-6 font-bold text-gray-600">{convert(row.shoulder)}</td>
                  <td className="p-6 font-bold text-gray-600">{convert(row.chest)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-16 space-y-12">
          <div className="text-center">
            <h3 className="text-sm font-black text-[#0f3d3e] uppercase tracking-[0.3em] mb-8">How to Measure</h3>
            <div className="bg-gray-50 rounded-[3rem] p-12 border border-gray-100 flex flex-col md:flex-row items-center gap-12">
              <div className="w-full md:w-1/2 flex justify-center">
                <div className="relative w-48 h-80 opacity-60">
                   {/* Measurement Illustration Placeholder */}
                   <svg viewBox="0 0 100 200" className="w-full h-full text-[#0f3d3e]" fill="currentColor">
                     <path d="M50 10c-5 0-9 4-9 9 0 4 3 7 7 8v5l-15 10-2 20c-5 2-8 7-8 13v40l10 60v20h10v-20h14v20h10v-20l10-60V65c0-6-3-11-8-13l-2-20-15-10v-5c4-1 7-4 7-8 0-5-4-9-9-9z"/>
                   </svg>
                   <div className="absolute top-[25%] left-0 w-full h-px bg-red-400/50 border-t border-dashed border-red-500"></div>
                   <div className="absolute top-[25%] right-[-40px] text-[8px] font-black uppercase text-red-500">Shoulder</div>
                   
                   <div className="absolute top-[40%] left-0 w-full h-px bg-red-400/50 border-t border-dashed border-red-500"></div>
                   <div className="absolute top-[40%] right-[-40px] text-[8px] font-black uppercase text-red-500">Chest</div>
                </div>
              </div>
              <div className="w-full md:w-1/2 space-y-6">
                <div className="space-y-2">
                  <h4 className="text-[10px] font-black text-[#c5a065] uppercase tracking-widest">Shoulder</h4>
                  <p className="text-xs font-bold text-gray-500 italic">Measure from one tip of the shoulder to the other.</p>
                </div>
                <div className="space-y-2">
                  <h4 className="text-[10px] font-black text-[#c5a065] uppercase tracking-widest">Chest</h4>
                  <p className="text-xs font-bold text-gray-500 italic">Measure around your body, under your arms, across the fullest part of your chest.</p>
                </div>
                <div className="pt-4 border-t border-gray-200">
                  <p className="text-[10px] font-black text-[#0f3d3e] uppercase leading-relaxed">Tip: If you don't find an exact match, go for the next size.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#0f3d3e] text-white p-10 rounded-[3rem] shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
            <div className="space-y-2">
              <h4 className="text-xl font-black tracking-tight">Still not sure about your fit?</h4>
              <p className="text-sm font-bold text-white/60 italic">We're always happy to help you find the right style.</p>
            </div>
            {whatsappNumber && (
              <a 
                href={`https://wa.me/${whatsappNumber}`} 
                target="_blank" 
                rel="noreferrer"
                className="bg-[#25D366] text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center gap-3 hover:scale-105 transition-all shadow-xl"
              >
                <MessageCircle size={20} />
                Chat on WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </InfoPage>
  );
});

const CheckoutForm = memo(({ cartTotal, onCheckout, onNavigateToAdmin, onBack, onSuccess }: { cartTotal: number; onCheckout: (c: Customer, m: 'COD' | 'PREPAID') => Promise<string | undefined>; onNavigateToAdmin: () => void; onBack: () => void; onSuccess: (id?: string) => void; }) => {
  const [formData, setFormData] = useState<Customer>({ name: '', email: '', phone: '', address_line1: '', city: '', state: '', pincode: '' });
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'PREPAID'>('PREPAID');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [showGateway, setShowGateway] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  
  const isRazorpayConfigured = typeof window !== 'undefined' && !!localStorage.getItem('razorpay_key_id');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentMethod === 'PREPAID') {
        if (!isRazorpayConfigured) {
          setPaymentError("Payment Gateway not configured. Please contact support or use COD.");
          return;
        }
        handlePayment();
    } else {
      setIsProcessingPayment(true);
      const orderId = await onCheckout(formData, 'COD');
      setIsProcessingPayment(false);
      onSuccess(orderId);
    }
  };

  const handlePayment = async () => {
    setIsProcessingPayment(true);
    setPaymentError(null);
    setShowGateway(true);
    const result = await initiatePayment(cartTotal);
    if (result.success) {
      setIsProcessingPayment(false);
      setShowGateway(false);
      const orderId = await onCheckout(formData, 'PREPAID');
      onSuccess(orderId);
    } else {
      setIsProcessingPayment(false);
      setShowGateway(false);
      setPaymentError(result.error || "Payment Failed");
    }
  };

  if (showGateway) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-gray-100">
          <div className="p-10 text-center space-y-6">
             <div className="flex justify-center">
                <Loader2 size={40} className="animate-spin text-[#0f3d3e]" />
             </div>
             <div className="space-y-2">
                <h2 className="text-xl font-bold text-gray-900 tracking-tight">Processing Payment</h2>
                <p className="text-sm text-gray-500">Secure gateway: ₹{cartTotal}</p>
             </div>
          </div>
        </div>
      </div>
    );
  }

  const inputClass = "w-full p-4 bg-gray-50 border border-gray-100 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0f3d3e]/10 focus:border-[#0f3d3e] outline-none transition-all text-sm font-medium text-gray-900 placeholder:text-gray-400";
  const labelClass = "text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1 block";

  return (
    <div className="bg-white">
      <div className="flex justify-between items-end mb-8">
          <div className="space-y-1">
             <h3 className="text-2xl font-bold text-gray-900 tracking-tight">Checkout</h3>
             <p className="text-xs text-gray-500 font-medium italic">Enter your shipping details below</p>
          </div>
          <button onClick={onBack} className="text-xs font-bold text-[#c5a065] border-b border-[#c5a065]">Edit Bag</button>
      </div>

      {!isRazorpayConfigured && (
          <div className="mb-8 bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-start gap-4">
             <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0">
                <AlertCircle className="text-amber-600" size={20} />
             </div>
            <div className="pt-0.5">
                <h4 className="text-sm font-bold text-amber-900">COD Available Only</h4>
                <p className="text-xs text-amber-700 mt-1">Payment gateway is down. <button onClick={onNavigateToAdmin} className="underline font-bold">Fix in Merchant Portal</button></p>
            </div>
          </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-4">
           {/* SHIPPING INFO */}
           <div className="space-y-4">
             <div>
                <label className={labelClass}>Customer Name</label>
                <input required className={inputClass} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Full name" />
             </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div><label className={labelClass}>Email Address</label><input required type="email" className={inputClass} value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="name@email.com" /></div>
                 <div><label className={labelClass}>Mobile Number</label><input required type="tel" className={inputClass} value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="Phone number" /></div>
             </div>
             <div>
                <label className={labelClass}>Shipping Address</label>
                <div className="space-y-3">
                   <input required className={inputClass} value={formData.address_line1} onChange={e => setFormData({...formData, address_line1: e.target.value})} placeholder="Street address, colony, floor" />
                   <div className="grid grid-cols-2 gap-3">
                     <input required placeholder="City" className={inputClass} value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} />
                     <input required placeholder="State" className={inputClass} value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} />
                   </div>
                   <input required placeholder="Pincode" className={inputClass} value={formData.pincode} onChange={e => setFormData({...formData, pincode: e.target.value})} />
                </div>
             </div>
           </div>

           {/* PAYMENT OPTION */}
           <div className="pt-4 space-y-4">
             <label className={labelClass}>Payment Method</label>
             {paymentError && <div className="bg-red-50 text-red-600 p-4 rounded-xl text-xs border border-red-100 flex items-center gap-3"><AlertCircle size={16}/>{paymentError}</div>}
             <div className="grid grid-cols-2 gap-4">
               <label className={`cursor-pointer border-2 rounded-2xl p-4 flex items-center gap-4 transition-all ${paymentMethod === 'PREPAID' ? 'border-[#0f3d3e] bg-[#0f3d3e]/5' : 'border-gray-100 bg-white hover:border-gray-200'}`}>
                 <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'PREPAID'} onChange={() => setPaymentMethod('PREPAID')} />
                 <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${paymentMethod === 'PREPAID' ? 'bg-[#0f3d3e] text-[#c5a065]' : 'bg-gray-100 text-gray-400'}`}>
                    <Plus size={20} />
                 </div>
                 <div className="flex flex-col">
                    <span className={`font-bold text-sm ${paymentMethod === 'PREPAID' ? 'text-[#0f3d3e]' : 'text-gray-400'}`}>Online Pay</span>
                    <span className="text-[10px] text-gray-500 font-medium leading-none mt-0.5">Secure Checkout</span>
                  </div>
               </label>
               
               <label className={`cursor-pointer border-2 rounded-2xl p-4 flex items-center gap-4 transition-all ${paymentMethod === 'COD' ? 'border-[#0f3d3e] bg-[#0f3d3e]/5' : 'border-gray-100 bg-white hover:border-gray-200'}`}>
                 <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
                 <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${paymentMethod === 'COD' ? 'bg-[#0f3d3e] text-[#c5a065]' : 'bg-gray-100 text-gray-400'}`}>
                    <Banknote size={20} />
                 </div>
                 <div className="flex flex-col">
                    <span className={`font-bold text-sm ${paymentMethod === 'COD' ? 'text-[#0f3d3e]' : 'text-gray-400'}`}>COD</span>
                    <span className="text-[10px] text-gray-500 font-medium leading-none mt-0.5">Cash on Delivery</span>
                  </div>
               </label>
             </div>
           </div>
        </div>

        <button type="submit" className="w-full bg-[#0f3d3e] text-[#c5a065] h-16 rounded-2xl font-black uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-all flex items-center justify-center gap-3">
          {paymentMethod === 'PREPAID' ? `Pay ₹${cartTotal}` : 'Confirm Order (COD)'}
          <ArrowRight size={20} />
        </button>

        <div className="mt-6 bg-gray-50 p-4 rounded-2xl flex items-center gap-3 border border-gray-100">
          <Lock className="text-green-600" size={24} />
          <div className="space-y-0.5">
            <p className="text-[10px] font-black text-gray-900 uppercase tracking-widest">100% Secure Checkout</p>
            <p className="text-[8px] text-gray-400 font-bold uppercase">SSL Encrypted Gateway • UPI & Cards Accepted</p>
          </div>
        </div>
      </form>
    </div>
  );
});

const Header = memo(({ cartCount, onMenuOpen, showBack, onBack, onSearchToggle, isSearchOpen, searchQuery, onSearchChange }: { cartCount: number, onMenuOpen: () => void, showBack?: boolean, onBack?: () => void, onSearchToggle: () => void, isSearchOpen: boolean, searchQuery: string, onSearchChange: (val: string) => void }) => {
  const navigate = useNavigate();
  return (
    <nav className="sticky top-0 z-[60] bg-[#0f3d3e] shadow-xl border-b border-white/5 min-h-16 sm:min-h-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center min-h-16 sm:min-h-20 py-2.5 sm:py-4">
        <div className="flex justify-between items-center w-full">
          <div className="flex items-center gap-3">
            {showBack ? (
              <button onClick={onBack || (() => navigate(-1))} className="p-2 -ml-2 text-white hover:bg-white/10 rounded-full transition-all">
                <ArrowLeft size={24} />
              </button>
            ) : (
              <button onClick={onMenuOpen} className="p-2 -ml-2 text-white hover:bg-[#c5a065] hover:text-[#0f3d3e] rounded-xl transition-all">
                <Menu size={28} />
              </button>
            )}
            <Link to="/" replace={true} className="flex items-center gap-3 group">
              <SopiqLogo size="small" className="group-hover:scale-110 transition-transform" />
              <span className="text-xl sm:text-2xl font-black text-white tracking-tighter">
                <span className="text-[#c5a065]">Sopiq</span>Store
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/track" className="hidden sm:flex items-center gap-2 text-white/60 hover:text-[#c5a065] text-[10px] font-black uppercase tracking-widest px-4 transition-colors">
              <Truck size={16}/> Track Order
            </Link>
            <button 
              onClick={onSearchToggle}
              className={`p-3 rounded-2xl transition-all ${isSearchOpen ? 'bg-[#c5a065] text-[#0f3d3e]' : 'text-white hover:bg-white/10'}`}
            >
              <Search size={24} />
            </button>
            <button className="relative p-3 text-white hover:bg-white/10 rounded-2xl transition-all group" onClick={() => navigate('/cart')}>
              <ShoppingCart size={24} className="group-hover:scale-110 transition-transform" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#c5a065] text-[#0f3d3e] text-[10px] font-black w-6 h-6 flex items-center justify-center rounded-full border-2 border-[#0f3d3e] animate-in zoom-in">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
        
        {isSearchOpen && (
          <div className="mt-4 animate-in slide-in-from-top-2 duration-300">
            <div className="relative">
              <input 
                type="text"
                placeholder="Search products, styles, trends..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                autoFocus
                className="w-full bg-white/10 border border-white/20 rounded-2xl px-12 py-4 text-white placeholder-white/40 focus:bg-white/20 outline-none transition-all font-bold"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
              {searchQuery && (
                <button 
                  onClick={() => onSearchChange('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
});

// --- Main StoreFront Component ---

const StoreFront: React.FC<StoreFrontProps> = ({ products, onAddToCart, cart, onRemoveFromCart, onUpdateCartQuantity, onCheckout, onNavigateToAdmin, onGetOrderDetail, onGetMyOrders, whatsappNumber, whatsappChannel }) => {
  const navigate = useNavigate();
  const { productId } = useParams();
  const location = useLocation();

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [viewCheckout, setViewCheckout] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeJournalPost, setActiveJournalPost] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeInfoModal, setActiveInfoModal] = useState<'TRACK_ORDER' | 'SHIPPING' | 'RETURNS' | 'CONTACT' | 'MY_ORDERS' | 'SUCCESS' | 'SIZE_GUIDE' | null>(null);
  const [successOrderId, setSuccessOrderId] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState('M');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [showToast, setShowToast] = useState<{message: string, visible: boolean}>({ message: '', visible: false });
  const [timeLeft, setTimeLeft] = useState({ hours: 14, minutes: 45, seconds: 30 });
  const [currentHeroIndex, setCurrentHeroIndex] = useState(0);

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 23, minutes: 59, seconds: 59 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Hero Carousel Interval
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentHeroIndex((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 5000); // Change image every 5 seconds
    return () => clearInterval(interval);
  }, []);

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  // Sync state with URL
  useEffect(() => {
    if (productId) {
      const found = products.find(p => p.id === productId);
      if (found) {
        setSelectedProduct(found);
      }
    } else {
      setSelectedProduct(null);
    }

    if (location.pathname === '/cart') {
      setIsCartOpen(true);
      setViewCheckout(false);
    } else if (location.pathname === '/checkout') {
      setIsCartOpen(true);
      setViewCheckout(true);
    } else if (location.pathname === '/track') {
      setActiveInfoModal('TRACK_ORDER');
    } else if (location.pathname === '/my-orders') {
      setActiveInfoModal('MY_ORDERS');
    } else if (location.pathname === '/') {
      setIsCartOpen(false);
      setViewCheckout(false);
      const routeModals = ['TRACK_ORDER', 'MY_ORDERS', 'SUCCESS'];
      if (routeModals.includes(activeInfoModal as string)) {
        setActiveInfoModal(null);
      }
    }
  }, [productId, location.pathname, products]);

  const filteredProducts = React.useMemo(() => {
    return products.filter(p => {
      const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
      const matchesSearch = !searchQuery || 
                           p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           p.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, activeCategory, searchQuery]);

  const openProduct = useCallback((p: Product) => {
    navigate(`/product/${p.id}`);
  }, [navigate]);
  
  const closeProductModal = useCallback(() => {
    navigate(-1);
  }, [navigate]);

  const handleAddToCart = useCallback(() => {
    if (selectedProduct) {
      onAddToCart(selectedProduct, quantity, size);
      navigate('/cart');
    }
  }, [selectedProduct, quantity, size, onAddToCart, navigate]);
  
  const handleBuyNow = useCallback(() => {
    if (selectedProduct) {
      onAddToCart(selectedProduct, quantity, size);
      navigate('/checkout');
    }
  }, [selectedProduct, quantity, size, onAddToCart, navigate]);

  const showNotification = useCallback((msg: string) => {
    setShowToast({ message: msg, visible: true });
    setTimeout(() => setShowToast({ message: '', visible: false }), 3000);
  }, []);

  const handleToggleWishlist = useCallback((product: Product, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (wishlist.includes(product.id)) {
      setWishlist(prev => prev.filter(id => id !== product.id));
      showNotification("Removed from Wishlist");
    } else {
      setWishlist(prev => [...prev, product.id]);
      showNotification("Added to Wishlist");
    }
  }, [wishlist, showNotification]);

  const handleShare = useCallback(async (product: Product, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const shareUrl = `${window.location.origin}${window.location.pathname}?product_id=${product.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: product.title, text: `Check out ${product.title} on SopiqStore!`, url: shareUrl }); } catch (err) {}
    } else {
      await navigator.clipboard.writeText(shareUrl);
      showNotification("Link copied to clipboard!");
    }
  }, [showNotification]);

  // Callbacks for modal/checkout handlers
  const handleCloseInfoModal = useCallback(() => navigate(-1), [navigate]);
  const handleBackToCart = useCallback(() => navigate(-1), [navigate]);
  const handleCheckoutSuccess = useCallback((orderId?: string) => { 
    setSuccessOrderId(orderId);
    showNotification("Order Placed Successfully!");
    navigate('/', { replace: true });
    setActiveInfoModal('SUCCESS');
  }, [navigate, showNotification]);
  const handleAdminNav = useCallback(() => { onNavigateToAdmin(); }, [onNavigateToAdmin]);

  const path = location.pathname;

  const renderHome = () => (
    <>
      <Header 
        cartCount={cartCount} 
        onMenuOpen={() => setIsMenuOpen(true)} 
        onSearchToggle={() => setIsSearchOpen(!isSearchOpen)} 
        isSearchOpen={isSearchOpen} 
        searchQuery={searchQuery} 
        onSearchChange={setSearchQuery} 
      />
      
      {/* Banner */}
      <div className="bg-gradient-to-r from-red-600 to-red-800 text-white px-4 py-1 sm:py-2 flex items-center justify-center space-x-4 shadow-md sticky top-16 sm:top-20 z-30">
        <Zap className="fill-yellow-400 text-yellow-400 animate-pulse hidden sm:block w-4 h-4 sm:w-5 sm:h-5" />
        <div className="text-center">
          <span className="font-bold text-yellow-300 uppercase tracking-wide mr-2 text-[10px] sm:text-base">DHAMAKA SALE</span>
          <span className="text-xs sm:text-sm">Ends in: </span>
          <span className="font-mono font-bold bg-black/20 px-1.5 py-0.5 rounded ml-1 text-xs sm:text-base">
            {String(timeLeft.hours).padStart(2,'0')}:{String(timeLeft.minutes).padStart(2,'0')}:{String(timeLeft.seconds).padStart(2,'0')}
          </span>
        </div>
      </div>

      {/* Animated Marquee */}
      <div className="bg-[#0a2b2c] overflow-hidden relative z-20 border-b border-[#c5a065]/20 shadow-sm h-10 flex items-center">
         <div className="flex animate-marquee whitespace-nowrap">
            {[...Array(2)].map((_, i) => (
               <div key={i} className="flex items-center shrink-0">
                  <div className="flex items-center mx-8"><span className="text-green-400 mr-2">✔</span><span className="text-gray-200 font-medium text-sm">Cash on Delivery Available!</span></div>
                  <div className="flex items-center mx-8"><span className="bg-[#c5a065] text-[#0f3d3e] text-[10px] font-black px-2 py-0.5 rounded mr-2 animate-pulse">OFFER</span><span className="text-white font-bold text-sm">FLAT 20% OFF on Prepaid Orders</span></div>
               </div>
            ))}
         </div>
         <style>{`.animate-marquee { animation: marquee 20s linear infinite; } @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }`}</style>
      </div>

      {/* Hero Carousel */}
      <div className="relative h-[500px] flex items-center justify-center overflow-hidden">
        {HERO_IMAGES.map((img, index) => (
          <div 
            key={index}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ease-in-out ${index === currentHeroIndex ? 'opacity-100' : 'opacity-0'}`}
            style={{ backgroundImage: `url(${img})` }}
          />
        ))}
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto text-white">
          <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight animate-in fade-in slide-in-from-bottom-4 duration-700 drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]">
            Elegance in <span className="text-[#c5a065] font-serif italic">Every Thread</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-200 mb-8 max-w-2xl mx-auto">
            Custom designed apparel that speaks your language. Premium quality, exclusive prints, delivered to your doorstep.
          </p>
          <button 
            className="bg-[#c5a065] text-[#0f3d3e] px-10 py-4 rounded-full font-bold text-lg hover:bg-[#d4b075] transition-all shadow-[0_0_20px_rgba(197,160,101,0.4)] hover:shadow-[0_0_30px_rgba(197,160,101,0.6)] transform hover:-translate-y-1" 
            onClick={() => document.getElementById('products')?.scrollIntoView({behavior: 'smooth'})}
          >
            Shop Now - 20% OFF
          </button>
          
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex space-x-2">
            {HERO_IMAGES.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentHeroIndex(index)}
                className={`w-2 h-2 rounded-full transition-all ${index === currentHeroIndex ? 'bg-[#c5a065] w-6' : 'bg-white/50 hover:bg-white'}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div id="products" className="max-w-7xl mx-auto px-4 py-16">
        <div className="mb-12 text-center">
           <h2 className="text-3xl font-black text-[#0f3d3e] uppercase tracking-tighter mb-2">Our Curation</h2>
           <div className="w-20 h-1 bg-[#c5a065] mx-auto"></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
           {filteredProducts.map(p => (
              <ProductCard 
                key={p.id} 
                product={p} 
                onOpen={openProduct} 
              />
           ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="text-center py-20 bg-gray-50 rounded-2xl">
             <ShoppingBag size={64} className="mx-auto text-gray-200 mb-4" />
             <h3 className="text-xl font-bold text-gray-400">No products found</h3>
          </div>
        )}
      </div>

      {/* Blog Section */}
      <div className="max-w-7xl mx-auto px-4 py-20 border-t border-gray-50">
        <div className="flex justify-between items-end mb-10">
          <div>
            <h2 className="text-3xl font-black text-[#0f3d3e] tracking-tight uppercase">The Style <span className="text-[#c5a065] italic font-serif">Journal</span></h2>
            <p className="text-gray-400 font-bold text-xs uppercase tracking-widest mt-2">Insights, Trends & Community Stories</p>
          </div>
          <button className="text-[10px] font-black text-[#0f3d3e] uppercase tracking-widest border-b-2 border-[#c5a065] pb-1 hover:text-[#c5a065] transition-all">Read All Stories</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { title: "The Art of Minimalist Fashion", date: "April 15, 2026", img: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=800", excerpt: "Discover why less is more in the modern wardrobe. We explore the curated lifestyle." },
            { title: "Why Bio-washed Cotton Matters", date: "April 10, 2026", img: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=800", excerpt: "The secret behind our ultra-soft feel. Hint: It's all in the enzyme treatment." },
            { title: "SOPIQ: Behind the Design", date: "April 05, 2026", img: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=800", excerpt: "Meet the creators bringing your favorite prints to life. A peek into our studio." }
          ].map((post, i) => (
            <div key={i} onClick={() => setActiveJournalPost(post)} className="group cursor-pointer">
              <div className="aspect-[16/10] overflow-hidden rounded-2xl mb-4 shadow-lg ring-1 ring-black/5">
                <img src={post.img} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="" />
              </div>
              <h3 className="text-lg font-black text-[#0f3d3e] tracking-tight group-hover:text-[#c5a065] transition-colors line-clamp-1">{post.title}</h3>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-2">{post.date} • Style Guide</p>
            </div>
          ))}
        </div>
      </div>

      <footer className={`${BRAND.primary} pt-16 pb-8 text-white/80 mt-20`}>
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4"><SopiqLogo size="small" /><span className="text-xl font-bold"><span className="text-[#c5a065]">Sopiq</span>Store</span></div>
              <p className="text-sm text-white/40 mb-6 font-medium">Crafting high-quality essential wear with a focus on design, quality, and timeless style. Join our community and define your aesthetic.</p>
              <div className="flex gap-4">
                 {[ShieldCheck, Truck, RotateCcw].map((Icon, i) => (
                   <div key={i} className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-[#c5a065] hover:bg-white/10 transition-all"><Icon size={24}/></div>
                 ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-8">
              <div>
                <h4 className="font-black text-[#c5a065] uppercase tracking-widest text-xs mb-6">Explore</h4>
                <ul className="space-y-4 text-xs font-bold uppercase tracking-widest text-white/40">
                  <li onClick={() => { setIsMenuOpen(false); navigate('/track'); }} className="cursor-pointer hover:text-white transition-colors text-white font-black underline decoration-[#c5a065] underline-offset-8">Track Status</li>
                  <li onClick={() => { setIsMenuOpen(false); navigate('/my-orders'); }} className="cursor-pointer hover:text-[#c5a065] transition-colors text-[#c5a065]">My History</li>
                  <li onClick={() => { setIsMenuOpen(false); navigate('/shipping'); }} className="cursor-pointer hover:text-white transition-colors">Shipping</li>
                  <li onClick={() => { setIsMenuOpen(false); navigate('/about'); }} className="cursor-pointer hover:text-white transition-colors">About Us</li>
                </ul>
              </div>
              <div>
                <h4 className="font-black text-[#c5a065] uppercase tracking-widest text-xs mb-6">Support</h4>
                <ul className="space-y-4 text-xs font-bold uppercase tracking-widest text-white/40">
                  <li onClick={() => navigate('/returns')} className="cursor-pointer hover:text-white transition-colors">Returns</li>
                  <li onClick={() => navigate('/shipping')} className="cursor-pointer hover:text-white transition-colors">Shipping</li>
                  <li onClick={() => navigate('/contact')} className="cursor-pointer hover:text-white transition-colors">Contact</li>
                  <li onClick={() => navigate('/privacy')} className="cursor-pointer hover:text-white transition-colors">Privacy Policy</li>
                  <li onClick={() => navigate('/size-guide')} className="cursor-pointer hover:text-white transition-colors">Size Guide</li>
                </ul>
              </div>
            </div>
            <div>
               <h4 className="font-black text-[#c5a065] uppercase tracking-widest text-xs mb-6">Newsletter</h4>
               <p className="text-xs text-white/40 mb-4 font-bold">Get 10% off your next purchase.</p>
               <form onSubmit={(e) => { e.preventDefault(); showNotification("Thank you for subscribing!"); }} className="flex gap-2">
                 <input type="email" required placeholder="YOUR@EMAIL.COM" className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-widest outline-none focus:border-[#c5a065] transition-colors" />
                 <button type="submit" className="bg-[#c5a065] text-[#0f3d3e] p-3 rounded-xl hover:scale-105 transition-all"><ArrowRight size={20}/></button>
               </form>
            </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
           <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">© 2026 SopiqStore. All Rights Reserved.</p>
           <div className="flex gap-8">
              <button onClick={onNavigateToAdmin} className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] hover:text-[#c5a065]">Merchant Access</button>
           </div>
        </div>
      </footer>
    </>
  );

  const renderProductDetails = () => {
    if (!selectedProduct) return null;
    const relatedProducts = products
      .filter(p => p.category === selectedProduct.category && p.id !== selectedProduct.id)
      .slice(0, 4);

    const sizes = selectedProduct.availableSizes && selectedProduct.availableSizes.length > 0 
      ? selectedProduct.availableSizes 
      : ['XS', 'S','M','L','XL','XXL'];

    const discountPerc = selectedProduct.originalPrice 
      ? Math.round(((selectedProduct.originalPrice - selectedProduct.price) / selectedProduct.originalPrice) * 100)
      : 20;

    return (
      <div className="min-h-screen bg-white">
        <Header 
          cartCount={cartCount} 
          onMenuOpen={() => setIsMenuOpen(true)} 
          showBack 
          onBack={closeProductModal}
          onSearchToggle={() => setIsSearchOpen(!isSearchOpen)} 
          isSearchOpen={isSearchOpen} 
          searchQuery={searchQuery} 
          onSearchChange={setSearchQuery} 
        />
        
        <div className="max-w-4xl mx-auto">
           {/* IMAGE GALLERY */}
           <div className="relative">
              <div className="aspect-[4/5] bg-gray-50 relative overflow-hidden group">
                 <img src={selectedProduct.images[activeImageIndex]} alt="" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                 
                 {/* Navigation Arrows */}
                 {selectedProduct.images.length > 1 && (
                   <>
                     <button 
                       onClick={() => setActiveImageIndex((prev) => (prev === 0 ? selectedProduct.images.length - 1 : prev - 1))}
                       className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/80 backdrop-blur rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                     >
                       <ArrowLeft size={20} />
                     </button>
                     <button 
                       onClick={() => setActiveImageIndex((prev) => (prev === selectedProduct.images.length - 1 ? 0 : prev + 1))}
                       className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/80 backdrop-blur rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                     >
                       <ArrowRight size={20} />
                     </button>
                   </>
                 )}

                 <div className="absolute top-4 right-4 flex flex-col gap-2">
                   <button 
                     onClick={(e) => handleToggleWishlist(selectedProduct, e)} 
                     className="p-3 bg-white/90 backdrop-blur rounded-full shadow-sm"
                   >
                     <Heart size={22} className={wishlist.includes(selectedProduct.id) ? "fill-red-500 text-red-500" : "text-gray-400"} />
                   </button>
                   <button onClick={(e) => handleShare(selectedProduct, e)} className="p-3 bg-white/90 backdrop-blur rounded-full shadow-sm">
                     <Share2 size={22} className="text-gray-400" />
                   </button>
                 </div>

                 {/* Pagination Dots */}
                 {selectedProduct.images.length > 1 && (
                   <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
                     {selectedProduct.images.map((_, i) => (
                       <button 
                         key={i} 
                         onClick={() => setActiveImageIndex(i)}
                         className={`w-1.5 h-1.5 rounded-full transition-all ${activeImageIndex === i ? 'bg-[#0f3d3e] w-4' : 'bg-white/50'}`}
                       />
                     ))}
                   </div>
                 )}
              </div>
              
              {/* Thumbnails */}
              {selectedProduct.images.length > 1 && (
                <div className="flex gap-2 px-5 mt-4 overflow-x-auto no-scrollbar">
                   {selectedProduct.images.map((img, i) => (
                     <button 
                       key={i} 
                       onClick={() => setActiveImageIndex(i)}
                       className={`w-16 h-20 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${activeImageIndex === i ? 'border-[#0f3d3e] scale-105' : 'border-transparent opacity-60'}`}
                     >
                       <img src={img} className="w-full h-full object-cover" alt="" />
                     </button>
                   ))}
                </div>
              )}
           </div>

           {/* CONTENT SECTION */}
           <div className="px-5 py-8 space-y-8 pb-32">
              <div className="space-y-4">
                 <div className="flex items-center gap-2">
                    <div className="bg-[#0f3d3e]/5 text-[#0f3d3e] px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest">{selectedProduct.category}</div>
                    {discountPerc > 0 && <div className="bg-red-50 text-red-600 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest">{discountPerc}% OFF</div>}
                 </div>
                 <h1 className="text-2xl font-black text-gray-900 tracking-tight leading-tight uppercase">{selectedProduct.title}</h1>
                 <div className="flex items-center gap-3">
                    <span className="text-3xl font-black text-[#0f3d3e]">₹{selectedProduct.price}</span>
                    {selectedProduct.originalPrice && (
                       <span className="text-lg text-gray-400 line-through font-bold">₹{selectedProduct.originalPrice}</span>
                    )}
                 </div>
                 
                 <div className="flex flex-wrap gap-4 pt-2">
                   <div className="flex items-center gap-2 text-green-700 font-black text-[10px] uppercase tracking-widest">
                      <CheckCircle size={16} /> <span>Cash on Delivery Available</span>
                   </div>
                   <div className="flex items-center gap-2 text-blue-700 font-black text-[10px] uppercase tracking-widest">
                      <ShieldCheck size={16} /> <span>7 Day Replacement Guarantee</span>
                   </div>
                   <div className="flex items-center gap-2 text-[#c5a065] font-black text-[10px] uppercase tracking-widest">
                      <Star size={16} className="fill-[#c5a065]" /> <span>Trusted by 1000+ customers</span>
                   </div>
                 </div>
              </div>

              {/* SIZE SELECTION */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                   <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Select Size</p>
                   <button onClick={() => navigate('/size-guide')} className="text-xs font-black text-[#0f3d3e] border-b-2 border-[#c5a065]">Size Guide</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizes.map(s => (
                    <button 
                      key={s} 
                      onClick={() => setSize(s)} 
                      className={`min-w-[55px] h-14 flex items-center justify-center rounded-2xl font-black transition-all border-2 text-sm ${size === s ? 'bg-[#0f3d3e] border-[#0f3d3e] text-[#c5a065] shadow-lg' : 'bg-white border-gray-100 text-gray-400 hover:border-gray-200'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* QUANTITY */}
              <div className="space-y-4">
                 <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Quantity</p>
                 <div className="flex items-center bg-gray-50 p-2 rounded-2xl border border-gray-100 w-fit">
                    <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-12 h-12 flex items-center justify-center hover:bg-white rounded-xl transition-all shadow-sm"><Minus size={18} className="text-gray-400" /></button>
                    <span className="w-14 text-center font-black text-xl text-[#0f3d3e]">{quantity}</span>
                    <button onClick={() => setQuantity(quantity + 1)} className="w-12 h-12 flex items-center justify-center hover:bg-white rounded-xl transition-all shadow-sm"><Plus size={18} className="text-gray-400" /></button>
                 </div>
              </div>

              {/* PRODUCT DETAILS */}
              <div className="space-y-4 pt-8 border-t border-gray-100">
                 <h4 className="text-xs font-black text-[#0f3d3e] uppercase tracking-widest">Description</h4>
                 <p className="text-gray-600 text-[15px] leading-relaxed font-medium whitespace-pre-wrap">{selectedProduct.description}</p>
              </div>

              {/* TRUST BANNER */}
              <div className="bg-[#0f3d3e] p-6 rounded-[2.5rem] flex items-center gap-6 shadow-2xl shadow-[#0f3d3e]/20">
                 <div className="w-14 h-14 rounded-2xl bg-[#c5a065] flex items-center justify-center shrink-0 shadow-lg text-[#0f3d3e]">
                    <RotateCcw size={28} />
                 </div>
                 <div>
                    <p className="font-black text-[#c5a065] text-sm uppercase tracking-widest">7-Day Easy Returns</p>
                    <p className="text-[10px] text-white/50 mt-1 font-bold leading-relaxed">received a defect or damaged? Report within 7 days. Professional Support Included.</p>
                 </div>
              </div>

              {/* RELATED PRODUCTS */}
              {relatedProducts.length > 0 && (
                <div className="pt-12 border-t border-gray-100 pb-10">
                  <h3 className="text-lg font-black text-[#0f3d3e] mb-8 uppercase tracking-tight">Style Suggestions</h3>
                  <div className="grid grid-cols-2 gap-4">
                     {relatedProducts.map(p => (
                        <ProductCard product={p} onOpen={openProduct} key={p.id} />
                     ))}
                  </div>
                </div>
              )}
           </div>
        </div>

        {/* STICKY FOOTER */}
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-100 p-4 shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
           <div className="max-w-lg mx-auto space-y-4">
              <div className="flex gap-4">
                <button 
                  onClick={handleAddToCart} 
                  disabled={selectedProduct.stockStatus === 'out_of_stock'}
                  className={`flex-1 h-16 rounded-2xl border-2 ${selectedProduct.stockStatus === 'out_of_stock' ? 'border-gray-200 text-gray-300' : 'border-[#0f3d3e] text-[#0f3d3e] hover:bg-gray-50'} font-bold uppercase tracking-widest text-[15px] transition-all active:scale-95`}
                >
                  {selectedProduct.stockStatus === 'out_of_stock' ? 'Sold Out' : 'Add to Bag'}
                </button>
                <button 
                  onClick={handleBuyNow} 
                  disabled={selectedProduct.stockStatus === 'out_of_stock'}
                  className={`flex-1 h-16 rounded-2xl ${selectedProduct.stockStatus === 'out_of_stock' ? 'bg-gray-100 text-gray-300' : 'bg-[#ffae33] text-gray-900 shadow-[0_4px_15px_rgba(255,174,51,0.3)] hover:brightness-105'} font-bold uppercase tracking-widest text-[15px] transition-all active:scale-95`}
                >
                  {selectedProduct.stockStatus === 'out_of_stock' ? 'Unavailable' : 'Buy Now'}
                </button>
              </div>
              <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                 Fast Delivery Across India 🇮🇳
              </div>
           </div>
        </div>
      </div>
    );
  };

  const renderCart = () => (
    <div className="min-h-screen bg-[#F8F9FA]">
       <Header 
         cartCount={cartCount} 
         onMenuOpen={() => setIsMenuOpen(true)} 
         showBack 
         onBack={() => navigate(-1)} 
         onSearchToggle={() => setIsSearchOpen(!isSearchOpen)} 
         isSearchOpen={isSearchOpen} 
         searchQuery={searchQuery} 
         onSearchChange={setSearchQuery} 
       />
       <div className="max-w-2xl mx-auto px-4 py-8 pb-32">
          <div className="flex flex-col gap-1 mb-8">
             <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Shopping Bag</h1>
             <p className="text-sm text-gray-500 font-medium">You have {cart.length} items in your bag</p>
          </div>

          <div className="space-y-4">
             {cart.length === 0 ? (
               <div className="bg-white p-12 rounded-3xl border border-gray-100 text-center space-y-6 shadow-sm">
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                     <ShoppingBag size={32} />
                  </div>
                  <div className="space-y-2">
                    <p className="text-lg font-bold text-gray-900">Your bag is empty</p>
                    <p className="text-sm text-gray-500">Looks like you haven't added anything yet.</p>
                  </div>
                  <button onClick={() => navigate('/')} className="w-full bg-[#0f3d3e] text-white px-10 py-4 rounded-xl font-bold text-sm uppercase tracking-widest">Explore Collection</button>
               </div>
             ) : (
               <>
                 <div className="space-y-3">
                    {cart.map(item => (
                       <div key={item.cartId} className="bg-white p-4 rounded-2xl border border-gray-100 flex gap-4 shadow-sm relative overflow-hidden group">
                          <div className="w-24 h-32 bg-gray-50 rounded-xl overflow-hidden shrink-0 border border-gray-100">
                             <img src={item.imageUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                          </div>
                          <div className="flex-1 flex flex-col py-1">
                             <div className="flex justify-between items-start gap-2">
                                <h4 className="text-base font-bold text-gray-900 line-clamp-1">{item.productName}</h4>
                                <button onClick={() => onRemoveFromCart(item.cartId)} className="text-gray-300 hover:text-red-500 transition-colors p-1">
                                   <X size={18} />
                                </button>
                             </div>
                             <p className="text-xs font-semibold text-gray-400 mt-1 uppercase tracking-wider">Size: {item.size}</p>
                             
                                 <div className="mt-auto flex justify-between items-end">
                                    <div className="flex items-center bg-gray-50 border border-gray-100 rounded-lg p-1">
                                       <button 
                                          onClick={() => onUpdateCartQuantity(item.cartId, -1)}
                                          className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-gray-900 transition-colors"
                                          aria-label="Decrease quantity"
                                       >
                                          <Minus size={16} />
                                       </button>
                                       <span className="w-8 text-center text-base font-black text-[#0f3d3e]">{item.quantity}</span>
                                       <button 
                                          onClick={() => onUpdateCartQuantity(item.cartId, 1)}
                                          className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-gray-900 transition-colors"
                                          aria-label="Increase quantity"
                                       >
                                          <Plus size={16} />
                                       </button>
                                    </div>
                                    <div className="text-lg font-bold text-[#0f3d3e]">₹{item.price * item.quantity}</div>
                                 </div>
                          </div>
                       </div>
                    ))}
                 </div>
                 
                 {/* PRICE SUMMARY */}
                 <div className="mt-8 bg-white p-6 rounded-3xl border border-gray-100 space-y-4 shadow-sm">
                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest border-b border-gray-50 pb-3">Price Summary</p>
                    <div className="space-y-3">
                       <div className="flex justify-between text-sm font-medium text-gray-500">
                          <span>Subtotal</span>
                          <span>₹{cartTotal}</span>
                       </div>
                       <div className="flex justify-between text-sm font-medium text-gray-500">
                          <span>Shipping</span>
                          <span className="text-green-600">FREE</span>
                       </div>
                       <div className="h-[1px] bg-gray-50 my-2"></div>
                       <div className="flex justify-between items-center text-gray-900">
                          <span className="text-base font-bold">Total Amount</span>
                          <span className="text-2xl font-bold">₹{cartTotal}</span>
                       </div>
                    </div>
                 </div>

                 {/* STICKY FOOTER CART */}
                 <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-t border-gray-100 p-4 shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
                    <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
                       <div className="flex flex-col">
                          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total</span>
                          <span className="text-xl font-bold text-gray-900">₹{cartTotal}</span>
                       </div>
                       <button onClick={() => navigate('/checkout')} className="bg-[#0f3d3e] text-[#c5a065] px-10 py-4 rounded-xl font-black text-xs uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-all">Checkout</button>
                    </div>
                 </div>
               </>
             )}
          </div>
       </div>
    </div>
  );

  const renderCheckout = () => (
    <div className="min-h-screen bg-white">
       <Header 
         cartCount={cartCount} 
         onMenuOpen={() => setIsMenuOpen(true)} 
         showBack 
         onBack={() => navigate(-1)} 
         onSearchToggle={() => setIsSearchOpen(!isSearchOpen)} 
         isSearchOpen={isSearchOpen} 
         searchQuery={searchQuery} 
         onSearchChange={setSearchQuery} 
       />
       <div className="max-w-4xl mx-auto px-4 py-8 md:py-16 lg:flex gap-12">
          <div className="lg:w-3/5">
             <CheckoutForm 
               cartTotal={cartTotal} 
               onCheckout={onCheckout} 
               onNavigateToAdmin={handleAdminNav} 
               onBack={handleBackToCart} 
               onSuccess={(id) => handleCheckoutSuccess(id)} 
             />
          </div>
          <div className="lg:w-2/5 mt-10 lg:mt-0">
             <div className="bg-gray-50 p-8 rounded-3xl border border-gray-100 sticky top-32">
                <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-6 border-b border-gray-200 pb-3">Your Order</h4>
                <div className="space-y-6 max-h-[35vh] overflow-y-auto pr-2 no-scrollbar">
                   {cart.map(item => (
                      <div key={item.cartId} className="flex gap-4">
                         <div className="w-12 h-16 bg-gray-100 rounded-lg overflow-hidden shrink-0">
                            <img src={item.imageUrl} className="w-full h-full object-cover" />
                         </div>
                         <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 line-clamp-1">{item.productName}</p>
                            <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">{item.size} x {item.quantity}</p>
                         </div>
                         <p className="text-sm font-bold text-gray-900">₹{item.price * item.quantity}</p>
                      </div>
                   ))}
                </div>
                <div className="mt-8 pt-6 border-t-2 border-dashed border-gray-200 space-y-4">
                   <div className="flex justify-between text-xs font-bold text-gray-400 uppercase tracking-widest">
                      <span>Subtotal</span>
                      <span className="text-gray-900">₹{cartTotal}</span>
                   </div>
                   <div className="flex justify-between text-xs font-bold text-green-600 uppercase tracking-widest">
                      <span>Delivery</span>
                      <span>FREE</span>
                   </div>
                   <div className="flex justify-between items-center text-gray-900 pt-4">
                      <span className="text-xs font-black uppercase tracking-widest">Total</span>
                      <span className="text-3xl font-bold">₹{cartTotal}</span>
                   </div>
                </div>

                <div className="mt-8 bg-white p-4 rounded-2xl flex items-center gap-3">
                   <Lock className="text-green-600" size={24} />
                   <div className="space-y-0.5">
                      
                      
                   </div>
                </div>
             </div>
          </div>
       </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FDFDFD] font-sans text-gray-900 selection:bg-[#c5a065] selection:text-[#0f3d3e]">
      <div className={`fixed bottom-10 left-1/2 transform -translate-x-1/2 bg-[#0f3d3e] text-white px-8 py-4 rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.3)] transition-all duration-500 z-[100] flex items-center space-x-3 ${showToast.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8 pointer-events-none'}`}>
        <div className="w-2.5 h-2.5 bg-[#c5a065] rounded-full animate-pulse shadow-[0_0_10px_rgba(197,160,101,0.8)]"></div>
        <span className="font-black text-xs uppercase tracking-[0.2em]">{showToast.message}</span>
      </div>
      
      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-[100] flex">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setIsMenuOpen(false)} />
          <div className="relative w-full max-w-[320px] bg-white h-full shadow-2xl animate-in slide-in-from-left duration-400 flex flex-col">
            {/* Menu Header */}
            <div className="p-6 flex justify-between items-center border-b border-gray-50">
               <SopiqLogo size="small" />
               <button onClick={() => setIsMenuOpen(false)} className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-50 text-gray-400 hover:text-gray-900 transition-colors">
                  <X size={20} />
               </button>
            </div>
            
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-6 py-8 no-scrollbar">
              <div className="space-y-10">
                {/* Main Links */}
                <div className="space-y-6">
                   <p className="text-[10px] font-black text-gray-300 uppercase tracking-[0.3em] ml-1">Main Menu</p>
                   <nav className="flex flex-col gap-5">
                      {[
                        { label: 'Shop All', path: '/', icon: ShoppingBag },
                        { label: 'Track Order', path: '/track', icon: Truck },
                        { label: 'My Orders', path: '/my-orders', icon: Package },
                        { label: 'Our Story', path: '/about', icon: Heart }
                      ].map(item => (
                        <Link 
                         key={item.path}
                         to={item.path} 
                         onClick={() => setIsMenuOpen(false)} 
                         className="flex items-center gap-4 text-xl font-bold text-gray-900 group"
                        >
                          <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 group-hover:bg-[#0f3d3e] group-hover:text-[#c5a065] transition-all">
                             <item.icon size={20} />
                          </div>
                          <span className="group-hover:translate-x-1 transition-transform">{item.label}</span>
                        </Link>
                      ))}
                   </nav>
                </div>

                {/* Collections Card */}
                <div className="space-y-5">
                   <p className="text-[10px] font-black text-gray-300 uppercase tracking-[0.3em] ml-1">Collections</p>
                   <div className="grid grid-cols-2 gap-3">
                      {CATEGORIES.map((cat) => (
                        <button 
                          key={cat} 
                          onClick={() => { setActiveCategory(cat); setIsMenuOpen(false); navigate('/'); setTimeout(() => document.getElementById('products')?.scrollIntoView({behavior: 'smooth'}), 100); }} 
                          className={`p-4 rounded-2xl text-left border transition-all ${activeCategory === cat ? 'bg-[#0f3d3e] border-[#0f3d3e] text-[#c5a065]' : 'bg-white border-gray-100 text-gray-600'}`}
                        >
                          <p className="text-xs font-black uppercase tracking-widest">{cat}</p>
                          <p className={`text-[9px] mt-1 ${activeCategory === cat ? 'text-[#c5a065]/60' : 'text-gray-400'}`}>Explore New arrivals</p>
                        </button>
                      ))}
                   </div>
                </div>

                {/* Socials / Contact */}
                <div className="bg-gray-50 p-6 rounded-3xl space-y-4">
                   <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Social Community</p>
                   <div className="flex justify-center gap-6">
                      <a href="https://pinterest.com/sopiqstore" className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-gray-400 hover:text-[#0f3d3e] shadow-sm"><Pinterest size={20}/></a>
                      <a href={`mailto:moneygrowthhack7@gmail.com`} className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-gray-400 hover:text-[#0f3d3e] shadow-sm"><Mail size={20}/></a>
                      <a href={`https://wa.me/${whatsappNumber}`} className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-gray-400 hover:text-[#0f3d3e] shadow-sm"><MessageCircle size={20}/></a>
                   </div>
                </div>
              </div>
            </div>

            {/* Menu Footer */}
            <div className="p-6 border-t border-gray-50 space-y-4">
               <button onClick={onNavigateToAdmin} className="w-full py-4 rounded-xl border border-dashed border-gray-200 text-[10px] font-black text-gray-400 uppercase tracking-widest hover:border-[#c5a065] hover:text-[#c5a065] transition-all">Merchant Entrance</button>
               <div className="flex justify-between items-center px-1">
                  <span className="text-[9px] font-bold text-gray-300 uppercase">Version 2.4.0</span>
                  <Link to="/contact" onClick={() => setIsMenuOpen(false)} className="text-[9px] font-bold text-[#c5a065] uppercase hover:underline">Help center</Link>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Floating */}
      {whatsappNumber && (
        <a 
          href={`https://wa.me/${whatsappNumber}`} 
          target="_blank" 
          rel="noreferrer"
          className="fixed bottom-10 right-10 z-[80] bg-[#25D366] text-white p-5 rounded-full shadow-[0_20px_50px_rgba(37,211,102,0.4)] hover:scale-110 active:scale-95 transition-all group flex items-center gap-3 overflow-hidden max-w-[68px] hover:max-w-[240px] duration-700"
        >
          <MessageCircle size={28} className="shrink-0" />
          <span className="font-black uppercase tracking-widest text-xs whitespace-nowrap pr-4">Style Support</span>
        </a>
      )}

      {/* Routing Controller */}
      {path === '/' && !activeInfoModal && renderHome()}
      {path.startsWith('/product/') && renderProductDetails()}
      {path === '/cart' && renderCart()}
      {path === '/checkout' && renderCheckout()}
      {path === '/track' && <TrackOrderPage onBack={() => navigate(-1)} onGetOrderDetail={onGetOrderDetail} />}
      {path === '/my-orders' && <MyOrdersPage onBack={() => navigate(-1)} orders={onGetMyOrders()} />}
      {path === '/size-guide' && <SizeGuidePage onBack={() => navigate(-1)} whatsappNumber={whatsappNumber} />}
      
      {path === '/privacy' && (
        <InfoPage title="Privacy Policy" icon={Lock} onBack={() => navigate(-1)}>
          <div className="space-y-8">
            <section className="space-y-4">
              <h3 className="text-xl font-black text-[#0f3d3e] uppercase">Your Data Security</h3>
              <p className="text-gray-600 font-medium leading-relaxed">At SopiqStore, we respect your privacy. We only collect information necessary to fulfill your orders and provide a personalized luxury shopping experience. Your payment details are processed through encrypted gateways (Razorpay) and are never stored on our servers.</p>
            </section>
            <section className="space-y-4">
              <h3 className="text-xl font-black text-[#0f3d3e] uppercase">Usage of Information</h3>
              <p className="text-gray-600 font-medium leading-relaxed">We use your mobile number and email to send order updates, tracking information, and exclusive community drops. We never sell your data to third parties. Your aesthetic is your business; keeping your data safe is ours.</p>
            </section>
            <div className="bg-gray-50 p-8 rounded-3xl border border-gray-100 flex items-center gap-4">
               <ShieldCheck className="text-[#c5a065]" size={32} />
               <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">100% GDPR Compliant & SSL Encrypted</p>
            </div>
          </div>
        </InfoPage>
      )}

      {/* Modals & Overlays */}
      <Toast message={showToast.message} visible={showToast.visible} onHide={() => setShowToast(prev => ({ ...prev, visible: false }))} />

      {activeInfoModal === 'SUCCESS' && <OrderSuccessPage onBack={() => { setActiveInfoModal(null); navigate('/'); }} orderId={successOrderId} />}

      {path === '/about' && (
        <InfoPage title="About SopiqStore" icon={SopiqLogo} onBack={() => navigate(-1)}>
          <div className="max-w-4xl mx-auto space-y-16">
            <div className="text-center space-y-6">
               <SopiqLogo size="large" className="mx-auto" />
               <h2 className="text-5xl font-black text-[#0f3d3e] tracking-tighter uppercase">The <span className="text-[#c5a065] italic font-serif">Sopiq</span> Story</h2>
               <p className="text-xl text-gray-500 font-medium leading-relaxed max-w-2xl mx-auto italic">"Born from a passion for minimalist design and high-fidelity comfort, SopiqStore is more than just a brand – it's an aesthetic movement."</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
               <div className="space-y-6">
                  <h3 className="text-2xl font-black text-[#0f3d3e] uppercase tracking-tight">Our Philosophy</h3>
                  <p className="text-gray-600 leading-relaxed font-medium">We believe that what you wear is an extension of your identity. In a world of fast fashion and fleeting trends, SopiqStore stands for intentionality. Every thread, every print, and every silhouette is carefully curated to offer you apparel that feels as good as it looks.</p>
                  <p className="text-gray-600 leading-relaxed font-medium">We don't just sell clothes; we provide a canvas for your self-expression. Our designs are inspired by the synergy between urban landscapes and minimalist art.</p>
               </div>
               <div className="bg-[#0f3d3e] p-10 rounded-[4rem] text-white space-y-8 shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#c5a065]/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700"></div>
                  <h3 className="text-2xl font-black text-[#c5a065] uppercase tracking-tight">The Sopiq Standard</h3>
                  <div className="space-y-6">
                     {[
                        { title: "Premium Bio-Wash", desc: "Ultra-soft finish that stays fresh wash after wash." },
                        { title: "Eco-Conscious Printing", desc: "Non-toxic, high-fidelity prints that never fade." },
                        { title: "Made to Order", desc: "Reducing waste by producing exactly what our community needs." }
                     ].map((item, i) => (
                        <div key={i} className="flex gap-4">
                           <div className="w-8 h-8 rounded-full bg-[#c5a065] flex items-center justify-center text-[#0f3d3e] font-black shrink-0">{i+1}</div>
                           <div>
                              <p className="font-black text-sm uppercase tracking-widest">{item.title}</p>
                              <p className="text-xs text-white/50 font-medium mt-1">{item.desc}</p>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>

            <div className="border-y border-gray-100 py-16 text-center space-y-10">
               <h3 className="text-3xl font-black text-[#0f3d3e] uppercase tracking-tight">Join the Movement</h3>
               <div className="flex flex-wrap justify-center gap-12">
                  <div className="space-y-2">
                     <p className="text-4xl font-black text-[#c5a065]">50K+</p>
                     <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Happy Creators</p>
                  </div>
                  <div className="space-y-2">
                     <p className="text-4xl font-black text-[#c5a065]">100%</p>
                     <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Quality Assurance</p>
                  </div>
                  <div className="space-y-2">
                     <p className="text-4xl font-black text-[#c5a065]">24/7</p>
                     <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Style Support</p>
                  </div>
               </div>
            </div>

            <div className="bg-gray-50 p-12 rounded-[4rem] border border-gray-100 text-center space-y-8">
               <div className="max-w-2xl mx-auto space-y-4">
                  <h4 className="text-2xl font-black text-[#0f3d3e] uppercase tracking-tight">Our Mission</h4>
                  <p className="text-gray-500 font-medium leading-relaxed italic">"To elevate the everyday wardrobe by merging artistic vision with high-quality craftsmanship, ensuring every piece we deliver is a testament to style and durability."</p>
               </div>
               <button onClick={() => navigate('/')} className="bg-[#0f3d3e] text-[#c5a065] px-12 py-5 rounded-2xl font-black uppercase tracking-widest shadow-2xl hover:brightness-110 active:scale-95 transition-all">Start Exploring</button>
            </div>
          </div>
        </InfoPage>
      )}

      {path === '/shipping' && (
        <InfoPage title="Shipping Policy" icon={Truck} onBack={() => navigate(-1)}>
          <div className="space-y-12">
            <section className="bg-gray-50 p-10 rounded-[3rem] border border-gray-100">
               <h4 className="text-2xl font-black text-[#0f3d3e] uppercase tracking-tight mb-6 flex items-center gap-4"><Clock size={28} className="text-[#c5a065]"/> Processing Time</h4>
               <p className="text-gray-600 font-medium leading-relaxed">Since every product is custom-printed just for you, please allow <strong>2 to 4 business days</strong> for production and quality checks. We don't believe in mass storage – we believe in fresh quality for every customer.</p>
            </section>
            
            <section className="p-10 border-2 border-dashed border-gray-100 rounded-[3rem]">
               <h4 className="text-2xl font-black text-[#0f3d3e] uppercase tracking-tight mb-6 flex items-center gap-4"><Package size={28} className="text-[#c5a065]"/> Delivery Estimates</h4>
               <div className="space-y-6">
                 <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm">
                    <span className="font-black text-[#0f3d3e] uppercase tracking-widest text-xs">Metro Cities</span>
                    <span className="font-black text-[#c5a065] text-lg">3-5 Days</span>
                 </div>
                 <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm">
                    <span className="font-black text-[#0f3d3e] uppercase tracking-widest text-xs">Rest of India</span>
                    <span className="font-black text-[#c5a065] text-lg">5-8 Days</span>
                 </div>
               </div>
               <p className="text-[10px] text-gray-400 mt-8 font-bold uppercase tracking-[0.2em] text-center">Shipping partners include BlueDart, Delhivery & Ecom Express</p>
            </section>
          </div>
        </InfoPage>
      )}

      {path === '/returns' && (
        <InfoPage title="Refund & Returns" icon={RotateCcw} onBack={() => navigate(-1)}>
          <div className="space-y-12">
             <div className="flex flex-col md:flex-row gap-10">
                <div className="flex-1 bg-red-50/50 p-10 rounded-[3rem] border border-red-100">
                   <h4 className="text-xl font-black text-red-900 uppercase tracking-tight mb-4 flex items-center gap-3"><AlertCircle size={24}/> Return Policy</h4>
                   <p className="text-sm font-medium text-red-800/80 leading-relaxed italic">"Because every garment is custom-printed on demand, we cannot accept returns for size-related issues or changes of mind."</p>
                </div>
                <div className="flex-1 bg-green-50/50 p-10 rounded-[3rem] border border-green-100">
                   <h4 className="text-xl font-black text-green-900 uppercase tracking-tight mb-4 flex items-center gap-3"><CheckCircle size={24}/> We've Got You Covered</h4>
                   <p className="text-sm font-medium text-green-800/80 leading-relaxed">We offer a <strong>100% Free Replacement</strong> if you receive a misprinted, damaged, or defective item. Your satisfaction is our absolute priority.</p>
                </div>
             </div>

             <section className="bg-[#0f3d3e] text-white p-12 rounded-[4rem] shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-[#c5a065]/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2"></div>
                <h4 className="text-2xl font-black uppercase tracking-tighter mb-8 flex items-center gap-4 text-[#c5a065] underline decoration-4 underline-offset-8 decoration-white/10">Requirement for Claims</h4>
                <div className="space-y-8">
                   <div className="flex items-start gap-6">
                      <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center shrink-0 font-black">1</div>
                      <p className="text-sm font-medium text-white/70">An <strong>unboxing video</strong> is mandatory for all claims relating to damages or missing items. Ensure the package seal is visible before opening.</p>
                   </div>
                   <div className="flex items-start gap-6">
                      <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center shrink-0 font-black">2</div>
                      <p className="text-sm font-medium text-white/70">Claims must be raised within <strong>7 days</strong> of delivery via our official support channels.</p>
                   </div>
                </div>
             </section>
          </div>
        </InfoPage>
      )}

      {path === '/contact' && (
        <InfoPage title="Contact Us" icon={Phone} onBack={() => navigate(-1)}>
          <div className="max-w-3xl mx-auto space-y-12">
            <div className="text-center mb-16">
               <h2 className="text-4xl font-black text-[#0f3d3e] tracking-tighter uppercase mb-4">Let's <span className="text-[#c5a065] italic font-serif">Connect</span></h2>
               <p className="text-gray-400 font-bold text-sm uppercase tracking-widest">Available MON-SAT | 10:00 AM - 07:00 PM</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <a href="mailto:moneygrowthhack7@gmail.com" className="group bg-white p-10 rounded-[3rem] border border-gray-100 shadow-xl shadow-black/5 hover:bg-[#0f3d3e] transition-all duration-500">
                  <Mail size={48} className="text-[#c5a065] mb-6 group-hover:scale-110 transition-transform" />
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 group-hover:text-white/40">Email Support</h4>
                  <p className="text-lg font-black text-[#0f3d3e] group-hover:text-white transition-colors break-all">moneygrowthhack7@gmail.com</p>
               </a>
               
               <a href="https://pinterest.com/sopiqstore" target="_blank" rel="noreferrer" className="group bg-white p-10 rounded-[3rem] border border-gray-100 shadow-xl shadow-black/5 hover:bg-[#E60023] transition-all duration-500">
                  <Pinterest size={48} className="text-[#c5a065] mb-6 group-hover:scale-110 group-hover:text-white transition-all" />
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 group-hover:text-white/40">Pinterest Boards</h4>
                  <p className="text-lg font-black text-[#0f3d3e] group-hover:text-white transition-colors">@sopiqstore</p>
               </a>
            </div>

            <div className="bg-gray-50 p-10 rounded-[3rem] border border-gray-100 text-center">
               <div className="w-16 h-16 bg-[#0f3d3e] text-[#c5a065] rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl"><MapPin size={32}/></div>
               <h4 className="text-sm font-black text-[#0f3d3e] uppercase tracking-widest mb-2">Based In</h4>
               <p className="text-gray-500 font-bold">India 🇮🇳</p>
               <p className="text-[10px] text-gray-300 font-black uppercase tracking-[0.3em] mt-8">Dispatching Premium Trends Nationwide</p>
            </div>
          </div>
        </InfoPage>
      )}

      {activeJournalPost && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-black/80 backdrop-blur-xl animate-in fade-in duration-500" onClick={() => setActiveJournalPost(null)} />
           <div className="relative bg-white rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.5)] max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-500">
              <div className="absolute top-8 right-8 z-20">
                <button onClick={() => setActiveJournalPost(null)} className="p-3 bg-white/90 backdrop-blur-lg rounded-full text-[#0f3d3e] shadow-2xl hover:scale-110 active:scale-95 transition-all outline-none border border-black/5"><X size={24} /></button>
              </div>
              
              <div className="overflow-y-auto custom-scrollbar">
                <div className="relative h-[400px]">
                  <img src={activeJournalPost.img} className="w-full h-full object-cover" alt="" />
                  <div className="absolute inset-0 bg-gradient-to-t from-white via-white/20 to-transparent"></div>
                  <div className="absolute bottom-10 left-10 right-10">
                    <div className="flex items-center gap-3 mb-4">
                       <span className="bg-[#c5a065] text-[#0f3d3e] text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">Editorial</span>
                       <span className="text-white drop-shadow-md font-black text-[10px] uppercase tracking-widest">{activeJournalPost.date}</span>
                    </div>
                    <h2 className="text-4xl md:text-5xl font-black text-[#0f3d3e] tracking-tighter leading-none">{activeJournalPost.title}</h2>
                  </div>
                </div>
                
                <div className="p-10 md:p-16 space-y-10">
                   <p className="text-2xl font-serif italic text-gray-400 leading-relaxed">"{activeJournalPost.excerpt}"</p>
                   
                   <div className="text-gray-700 leading-[1.8] font-medium space-y-6">
                      <p>At SopiqStore, fashion is more than just fabric—it's a narrative. Each curation in our Journal reflects the synergy between modern trends and timeless craftsmanship.</p>
                      <p>We believe in the power of conscious apparel. That's why we obsess over bio-washed cotton and high-fidelity prints. This article dives deep into the philosophy of our latest drops and why we believe your wardrobe deserves a story worth telling.</p>
                   </div>

                   <div className="bg-[#0f3d3e]/5 p-10 rounded-[2.5rem] border border-[#0f3d3e]/10 text-center">
                      <Package size={48} className="text-[#c5a065] mx-auto mb-6" />
                      <h4 className="text-sm font-black text-[#0f3d3e] uppercase tracking-widest mb-4">More Stories Coming Soon</h4>
                      <p className="text-xs text-gray-400 font-bold italic">Our writers are working hard to bring you more style insights. Stay tuned to our Pinterest for drop alerts.</p>
                   </div>
                </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default StoreFront;
