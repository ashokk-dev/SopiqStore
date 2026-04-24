
import React, { useState, useEffect, useCallback, memo } from 'react';
import { useNavigate, useParams, useLocation, Link } from 'react-router-dom';
import { 
  ShoppingCart, Star, X, Plus, Minus, ArrowRight, ShieldCheck, CreditCard, Banknote, Loader2, Lock, ShoppingBag, Truck, Phone, Mail, RotateCcw, Menu, ChevronRight, Package, Share2, Heart, Zap, AlertCircle, Clock, MapPin, MessageCircle, Video, CheckCircle, Printer, Download, User, Instagram
} from 'lucide-react';
import { Product, CartItem, Customer, Order } from '../types';
import { initiatePayment } from '../services/paymentService';
import SopiqLogo from './SopiqLogo';
import { PRODUCT_CATEGORIES } from '../constants';

interface StoreFrontProps {
  products: Product[];
  onAddToCart: (product: Product, quantity: number, size: string) => void;
  cart: CartItem[];
  onRemoveFromCart: (cartId: string) => void;
  onCheckout: (customer: Customer, paymentMethod: 'COD' | 'PREPAID') => void;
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
}) => (
  <div 
    key={product.id} 
    className="group bg-white rounded-xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden cursor-pointer flex flex-col h-full" 
    onClick={() => onOpen(product)}
  >
    <div className="aspect-square bg-gray-100 relative overflow-hidden">
      <img 
        src={product.images[0]} 
        alt={product.title} 
        loading="lazy"
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
      <div className="absolute top-2 right-2 bg-[#CC0C39] text-white text-[10px] font-bold px-2 py-1 rounded-sm animate-pulse">
        20% OFF
      </div>
    </div>
    <div className="p-3 flex flex-col flex-1">
      <h3 className="text-sm font-bold text-gray-900 mb-1 line-clamp-2">{product.title}</h3>
      <div className="flex items-baseline gap-2 mt-auto">
        <span className="text-lg font-bold text-[#0f3d3e]">₹{product.price}</span>
        <span className="text-xs text-gray-400 line-through">₹{Math.round(product.price * 1.2)}</span>
      </div>
    </div>
  </div>
));

const InfoModal = memo(({ title, icon: Icon, onClose, children }: { title: string, icon: any, onClose: () => void, children?: React.ReactNode }) => (
  <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
    <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
      <div className={`${BRAND.primary} p-4 flex justify-between items-center text-white shrink-0`}>
        <div className="flex items-center space-x-2">
          <Icon size={20} className="text-[#c5a065]" />
          <h3 className="font-bold text-lg">{title}</h3>
        </div>
        <button onClick={onClose} className="hover:text-[#c5a065] transition-colors"><X size={24} /></button>
      </div>
      <div className="p-6 overflow-y-auto text-gray-700 leading-relaxed">
        {children}
      </div>
      <div className="p-4 border-t bg-gray-50 text-center shrink-0">
        <button onClick={onClose} className="text-sm font-bold text-gray-500 hover:text-gray-800">Close</button>
      </div>
    </div>
  </div>
));

const TrackOrderModal = memo(({ onClose, onGetOrderDetail }: { onClose: () => void; onGetOrderDetail: (id: string) => Order | undefined; }) => {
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
    // If status is CANCELLED, show red bar? Or just handle the main flow
    if (status === OrderStatus.CANCELLED) return 0;
    return ((index + 1) / sequence.length) * 100;
  };

  return (
    <InfoModal title="Track Your Order" icon={Truck} onClose={onClose}>
      <form onSubmit={handleTrack} className="space-y-4 mb-6">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Order ID</label>
          <input 
            type="text" placeholder="e.g. ORD-1234" value={orderId} onChange={(e) => setOrderId(e.target.value)}
            className="w-full border border-gray-200 rounded-xl p-3.5 focus:ring-2 focus:ring-[#0f3d3e] outline-none uppercase font-mono font-bold" required
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Registered Phone</label>
          <input 
            type="tel" placeholder="10-digit mobile number" value={phone} onChange={(e) => setPhone(e.target.value)}
            className="w-full border border-gray-200 rounded-xl p-3.5 focus:ring-2 focus:ring-[#0f3d3e] outline-none font-bold" required
          />
        </div>
        <button type="submit" className={`w-full ${BRAND.primary} text-white py-4 rounded-xl font-black uppercase tracking-widest hover:brightness-110 shadow-lg shadow-[#0f3d3e]/20 transition-all active:scale-95`}>
          Check Status
        </button>
      </form>
      {result === 'NOT_FOUND' && <div className="bg-red-50 text-red-700 p-4 rounded-lg flex items-center"><X size={18} className="mr-2" /> Order not found.</div>}
      {result && result !== 'NOT_FOUND' && (
        <div className="bg-gray-50 rounded-xl border border-gray-200 p-5 space-y-4">
          <div className="flex justify-between items-start border-b border-gray-200 pb-3">
            <div><span className="text-xs text-gray-500 uppercase font-bold">Status</span><h4 className={`text-lg font-bold ${BRAND.primaryText} mt-1`}>{result.status.replace(/_/g, ' ')}</h4></div>
            <div className="text-right"><span className="text-xs text-gray-500 uppercase font-bold">Date</span><p className="text-sm font-medium">{result.date}</p></div>
          </div>
          
          <div className="pt-2">
            <div className="flex justify-between text-[10px] uppercase font-black tracking-widest text-gray-400 mb-2">
               <span>Placed</span>
               <span className={result.status === OrderStatus.PROCESSING || result.status === OrderStatus.SHIPPED || result.status === OrderStatus.DELIVERED ? 'text-[#0f3d3e]' : ''}>Processing</span>
               <span className={result.status === OrderStatus.SHIPPED || result.status === OrderStatus.DELIVERED ? 'text-[#0f3d3e]' : ''}>Shipped</span>
               <span className={result.status === OrderStatus.DELIVERED ? 'text-[#0f3d3e]' : ''}>Delivered</span>
            </div>
            <div className="h-2.5 w-full bg-gray-200 rounded-full overflow-hidden shadow-inner">
               <div 
                 className={`h-full transition-all duration-1000 ${result.status === OrderStatus.CANCELLED ? 'bg-red-500 w-full' : 'bg-[#c5a065]'}`} 
                 style={{ width: `${result.status === OrderStatus.CANCELLED ? 100 : getStatusProgress(result.status)}%` }} 
               />
            </div>
            {result.status === OrderStatus.CANCELLED && <p className="text-[10px] font-bold text-red-500 mt-2 uppercase tracking-widest text-center">This order has been cancelled</p>}
          </div>

          {(result.trackingNumber || result.courier) && (
              <div className="bg-[#0f3d3e]/5 p-4 rounded-2xl border border-[#0f3d3e]/10 space-y-3">
                 <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Courier</span>
                    <span className="text-xs font-black text-[#0f3d3e] uppercase">{result.courier || 'TBA'}</span>
                 </div>
                 <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Tracking ID</span>
                    <span className="text-xs font-mono font-black text-[#0f3d3e]">{result.trackingNumber}</span>
                 </div>
                 {result.trackingUrl && (
                    <a href={result.trackingUrl} target="_blank" rel="noreferrer" className="block text-center bg-[#0f3d3e] text-[#c5a065] py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:brightness-110 shadow-lg active:scale-95 transition-all">Track Package</a>
                 )}
              </div>
          )}
        </div>
      )}
    </InfoModal>
  );
});

const MyOrdersModal = memo(({ onClose, orders }: { onClose: () => void; orders: Order[] }) => {
  return (
    <InfoModal title="My Order History" icon={Package} onClose={onClose}>
      {orders.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <ShoppingBag size={48} className="mx-auto mb-2 opacity-20" />
          <p>No orders found on this device.</p>
          <button onClick={onClose} className="mt-4 text-[#0f3d3e] font-bold">Start Shopping</button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
               <div className="flex justify-between items-start mb-2">
                 <div>
                   <span className="text-xs font-bold text-gray-400">ORDER ID</span>
                   <div className="font-mono font-bold text-[#0f3d3e]">{order.id}</div>
                 </div>
                 <span className={`px-2 py-1 rounded text-xs font-bold ${order.status === 'SHIPPED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{order.status}</span>
               </div>
               <div className="text-sm text-gray-600 mb-3">
                 {order.items.map(i => i.productName).join(', ')}
               </div>
               <div className="flex justify-between items-center pt-2 border-t border-gray-50">
                 <span className="font-bold">₹{order.totalAmount}</span>
                 <span className="text-xs text-gray-400">{order.date}</span>
               </div>
            </div>
          ))}
        </div>
      )}
    </InfoModal>
  );
});

const OrderSuccessModal = memo(({ onClose, orderId }: { onClose: () => void, orderId?: string }) => {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#0f3d3e]/90 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-8 text-center animate-in zoom-in-95 duration-300">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="text-green-600 w-12 h-12 animate-in zoom-in duration-300 delay-150" />
        </div>
        <h2 className="text-2xl font-black text-[#0f3d3e] mb-2 uppercase tracking-tight">Order Confirmed!</h2>
        
        {orderId && (
          <div className="bg-gray-50 border-2 border-dashed border-gray-200 p-4 rounded-xl mb-4 group relative">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Order ID</span>
            <div className="text-xl font-mono font-black text-[#0f3d3e] select-all cursor-copy">{orderId}</div>
            <p className="text-[10px] text-gray-400 mt-2 font-bold italic">Keep this ID safe for tracking</p>
          </div>
        )}

        <p className="text-sm font-bold text-green-700 bg-green-50 py-2 rounded-lg mb-4 flex items-center justify-center gap-2">
          <ShieldCheck size={16}/> 100% Secured Order
        </p>
        
        <p className="text-gray-500 text-xs mb-6 leading-relaxed">
          Thank you! Use your <span className="font-bold text-[#0f3d3e]">Order ID + Phone Number</span> to track your shipment in the footer menu.
        </p>
        
        <div className="space-y-3">
          <button onClick={() => window.print()} className="w-full border-2 border-gray-100 text-gray-900 py-3.5 rounded-xl font-bold hover:border-[#0f3d3e] flex items-center justify-center gap-2 transition-all">
            <Printer size={18} /> Download Invoice
          </button>
          <button onClick={onClose} className={`w-full ${BRAND.primary} text-[#c5a065] py-4 rounded-xl font-black uppercase tracking-widest hover:brightness-110 shadow-lg`}>
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
});

const SizeGuideModal = memo(({ onClose }: { onClose: () => void }) => (
  <InfoModal title="Size Chart (Inches)" icon={Clock} onClose={onClose}>
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead className="bg-[#0f3d3e] text-[#c5a065]">
          <tr>
            <th className="p-3 text-left border border-[#c5a065]/20">Size</th>
            <th className="p-3 text-left border border-[#c5a065]/20">Chest</th>
            <th className="p-3 text-left border border-[#c5a065]/20">Length</th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {[['S','38','26'],['M','40','27'],['L','42','28'],['XL','44','29'],['XXL','46','30']].map(([s,c,l]) => (
            <tr key={s} className="border-b">
              <td className="p-3 font-bold border">{s}</td>
              <td className="p-3 border">{c}"</td>
              <td className="p-3 border">{l}"</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="mt-6 p-4 bg-blue-50 rounded-xl text-blue-800 text-xs font-medium">
      <p>💡 <strong>Tip:</strong> If you are unsure about the size, measure a similar t-shirt that fits you perfectly and compare it with the chart above.</p>
    </div>
  </InfoModal>
));

const CheckoutForm = memo(({ cartTotal, onCheckout, onNavigateToAdmin, onBack, onSuccess }: { cartTotal: number; onCheckout: (c: Customer, m: 'COD' | 'PREPAID') => void; onNavigateToAdmin: () => void; onBack: () => void; onSuccess: () => void; }) => {
  const [formData, setFormData] = useState<Customer>({ name: '', email: '', phone: '', address_line1: '', city: '', state: '', pincode: '' });
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'PREPAID'>('PREPAID');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [showGateway, setShowGateway] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  
  const isRazorpayConfigured = typeof window !== 'undefined' && !!localStorage.getItem('razorpay_key_id');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentMethod === 'PREPAID') {
        if (!isRazorpayConfigured) {
          setPaymentError("Payment Gateway not configured. Please contact support or use COD.");
          return;
        }
        handlePayment();
    } else {
      onCheckout(formData, 'COD');
      onSuccess();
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
      onCheckout(formData, 'PREPAID');
      onSuccess();
    } else {
      setIsProcessingPayment(false);
      setShowGateway(false);
      setPaymentError(result.error || "Payment Failed");
    }
  };

  if (showGateway) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
        <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-[#c5a065]">
          <div className="p-6 text-center">
             <h2 className={`text-3xl font-bold ${BRAND.primaryText}`}>₹{cartTotal}</h2>
             <div className="flex flex-col items-center justify-center py-8">
               <Loader2 size={48} className={`animate-spin mb-4 text-[#c5a065]`} />
               <p className="text-gray-600 font-medium">Opening Razorpay Secure...</p>
             </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white">
      <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-900">Shipping Details</h3>
          <button onClick={onBack} className="text-sm text-gray-500 hover:text-[#0f3d3e]">Edit Cart</button>
      </div>
      {!isRazorpayConfigured && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="text-red-600 shrink-0 mt-0.5" size={18} />
            <div>
                <h4 className="text-sm font-bold text-red-800">Setup Required</h4>
                <p className="text-xs text-red-700 mt-1">Razorpay Key is missing. Online payments won't work. <button onClick={onNavigateToAdmin} className="underline font-bold ml-1">Fix in Settings</button></p>
            </div>
          </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Full Name</label><input required className="w-full p-3 border border-gray-300 rounded-lg bg-white text-gray-900 outline-none focus:ring-2 focus:ring-[#0f3d3e]" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="John Doe" /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email</label><input required type="email" className="w-full p-3 border border-gray-300 rounded-lg bg-white text-gray-900 outline-none focus:ring-2 focus:ring-[#0f3d3e]" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="john@example.com" /></div>
            <div><label className="block text-xs font-bold text-gray-500 uppercase mb-1">Phone</label><input required type="tel" className="w-full p-3 border border-gray-300 rounded-lg bg-white text-gray-900 outline-none focus:ring-2 focus:ring-[#0f3d3e]" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="9876543210" /></div>
        </div>
        <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Address</label>
            <input required className="w-full p-3 border border-gray-300 rounded-lg bg-white text-gray-900 outline-none focus:ring-2 focus:ring-[#0f3d3e] mb-3" value={formData.address_line1} onChange={e => setFormData({...formData, address_line1: e.target.value})} placeholder="Street Address" />
            <div className="grid grid-cols-2 gap-3 mb-3">
              <input required placeholder="City" className="w-full p-3 border border-gray-300 rounded-lg bg-white text-gray-900 outline-none focus:ring-2 focus:ring-[#0f3d3e]" value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} />
              <input required placeholder="State" className="w-full p-3 border border-gray-300 rounded-lg bg-white text-gray-900 outline-none focus:ring-2 focus:ring-[#0f3d3e]" value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} />
            </div>
            <input required placeholder="Pincode" className="w-full p-3 border border-gray-300 rounded-lg bg-white text-gray-900 outline-none focus:ring-2 focus:ring-[#0f3d3e]" value={formData.pincode} onChange={e => setFormData({...formData, pincode: e.target.value})} />
        </div>
        
        <div className="mt-8 pt-4 border-t border-gray-100">
          <h4 className="text-sm font-bold text-gray-900 mb-3">Payment Method</h4>
          {paymentError && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4 border border-red-100 flex items-center"><AlertCircle size={16} className="mr-2 shrink-0"/>{paymentError}</div>}
          <div className="grid grid-cols-2 gap-3">
            <label className={`cursor-pointer border rounded-xl p-4 flex flex-col items-center justify-center space-y-2 transition-all ${paymentMethod === 'PREPAID' ? 'border-[#0f3d3e] bg-[#0f3d3e]/5 ring-1 ring-[#0f3d3e]' : 'border-gray-200 hover:border-gray-300 bg-white'}`}>
              <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'PREPAID'} onChange={() => setPaymentMethod('PREPAID')} />
              <CreditCard size={24} className={paymentMethod === 'PREPAID' ? 'text-[#0f3d3e]' : 'text-gray-400'} /><span className={`font-bold text-sm ${paymentMethod === 'PREPAID' ? 'text-[#0f3d3e]' : 'text-gray-600'}`}>Online Pay</span>
            </label>
            <label className={`cursor-pointer border rounded-xl p-4 flex flex-col items-center justify-center space-y-2 transition-all ${paymentMethod === 'COD' ? 'border-[#0f3d3e] bg-[#0f3d3e]/5 ring-1 ring-[#0f3d3e]' : 'border-gray-200 hover:border-gray-300 bg-white'}`}>
              <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
              <Banknote size={24} className={paymentMethod === 'COD' ? 'text-[#0f3d3e]' : 'text-gray-400'} /><span className={`font-bold text-sm ${paymentMethod === 'COD' ? 'text-[#0f3d3e]' : 'text-gray-600'}`}>COD</span>
            </label>
          </div>
        </div>

        <button type="submit" className={`w-full ${BRAND.primary} text-white py-4 rounded-xl font-bold hover:bg-[#0a2b2c] mt-6 shadow-xl flex justify-center items-center gap-2 text-lg transform active:scale-95 transition-transform`}>
          {paymentMethod === 'PREPAID' ? <>Pay ₹{cartTotal}</> : <>Place Order (COD)</>} <ArrowRight size={20} className="text-[#c5a065]" />
        </button>
      </form>
    </div>
  );
});

// --- Main StoreFront Component ---

const StoreFront: React.FC<StoreFrontProps> = ({ products, onAddToCart, cart, onRemoveFromCart, onCheckout, onNavigateToAdmin, onGetOrderDetail, onGetMyOrders, whatsappNumber, whatsappChannel }) => {
  const navigate = useNavigate();
  const { productId } = useParams();
  const location = useLocation();

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [viewCheckout, setViewCheckout] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeJournalPost, setActiveJournalPost] = useState<any>(null);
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

  const filteredProducts = React.useMemo(() => 
    activeCategory === 'All' ? products : products.filter(p => p.category === activeCategory),
    [products, activeCategory]
  );

  const openProduct = useCallback((p: Product) => {
    navigate(`/product/${p.id}`);
  }, [navigate]);
  
  const closeProductModal = useCallback(() => {
    navigate('/');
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
  const handleCloseInfoModal = useCallback(() => navigate('/'), [navigate]);
  const handleBackToCart = useCallback(() => navigate('/cart'), [navigate]);
  const handleCheckoutSuccess = useCallback((orderId?: string) => { 
    setSuccessOrderId(orderId);
    navigate('/');
    // We can't navigate to SUCCESS if it's not a route yet, but we have the effect
    // Actually let's make SUCCESS a logic or a route if possible
    // For now we use the effect in StoreFront to show SUCCESS if orderId is set but path is /
    setActiveInfoModal('SUCCESS');
  }, [navigate]);
  const handleAdminNav = useCallback(() => { navigate('/'); onNavigateToAdmin(); }, [navigate, onNavigateToAdmin]);

  return (
    <div className="min-h-screen bg-white font-sans text-gray-900">
      <div className={`fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-[#0f3d3e] text-white px-6 py-3 rounded-full shadow-xl transition-all duration-300 z-[100] flex items-center space-x-2 ${showToast.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
        <div className="w-2 h-2 bg-[#c5a065] rounded-full animate-pulse"></div><span className="font-medium text-sm">{showToast.message}</span>
      </div>
      
      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)} />
          <div className="relative w-80 bg-white h-full shadow-2xl animate-in slide-in-from-left duration-200 overflow-y-auto">
            <div className={`${BRAND.primary} p-4 text-white flex justify-between items-center`}>
              <div className="flex items-center gap-2"><SopiqLogo size="small" /><span className="text-xl font-bold"><span className="text-[#c5a065]">Sopiq</span>Store</span></div>
              <button onClick={() => setIsMenuOpen(false)}><X size={24} /></button>
            </div>
            <div className="py-2">
              <button onClick={() => { navigate('/my-orders'); setIsMenuOpen(false); }} className="w-full text-left px-6 py-4 border-b hover:bg-gray-50 flex items-center gap-3 text-[#0f3d3e] font-bold">
                 <Package size={20}/> My Orders
              </button>
              {CATEGORIES.map((cat) => (
                <button key={cat} onClick={() => { setActiveCategory(cat); setIsMenuOpen(false); document.getElementById('products')?.scrollIntoView({behavior: 'smooth'}); }} className={`w-full text-left px-6 py-4 border-b hover:bg-gray-50 flex justify-between ${activeCategory === cat ? 'bg-orange-50 font-bold text-[#0f3d3e]' : 'text-gray-700'}`}>
                  <span>{cat}</span><ChevronRight size={18} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Button */}
      {whatsappNumber && (
        <a 
          href={`https://wa.me/${whatsappNumber}`} 
          target="_blank" 
          rel="noreferrer"
          className="fixed bottom-6 right-6 z-[100] bg-[#25D366] text-white p-4 rounded-full shadow-2xl hover:scale-110 active:scale-90 transition-all group flex items-center gap-2 overflow-hidden max-w-[60px] hover:max-w-[200px] duration-500"
        >
          <MessageCircle size={28} className="shrink-0" />
          <span className="font-bold whitespace-nowrap text-sm pr-2">Chat with us</span>
        </a>
      )}

      {/* Navbar */}
      <nav className={`sticky top-0 z-40 ${BRAND.primary} shadow-lg`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between h-16 items-center">
            <div className="flex items-center">
              <button onClick={() => setIsMenuOpen(true)} className="mr-4 text-white hover:text-[#c5a065]"><Menu size={28} /></button>
              <div className="cursor-pointer flex items-center gap-2" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
                <SopiqLogo size="small" />
                <span className="text-xl sm:text-2xl font-bold text-white"><span className="text-[#c5a065]">Sopiq</span>Store</span>
              </div>
            </div>
            <button className="relative p-2 text-white/80" onClick={() => navigate('/cart')}>
              <ShoppingCart size={24} />{cartCount > 0 && <span className={`absolute top-0 right-0 ${BRAND.secondary} text-[#0f3d3e] text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full`}>{cartCount}</span>}
            </button>
        </div>
      </nav>

      {/* Banner */}
      <div className="bg-gradient-to-r from-red-600 to-red-800 text-white px-4 py-2 flex items-center justify-center space-x-4 shadow-md sticky top-16 z-30">
        <Zap className="fill-yellow-400 text-yellow-400 animate-pulse hidden sm:block" size={20} />
        <div className="text-center"><span className="font-bold text-yellow-300 uppercase tracking-wide mr-2">DHAMAKA SALE</span><span className="text-sm">Ends in: </span><span className="font-mono font-bold bg-black/20 px-2 py-0.5 rounded ml-1">{String(timeLeft.hours).padStart(2,'0')}:{String(timeLeft.minutes).padStart(2,'0')}:{String(timeLeft.seconds).padStart(2,'0')}</span></div>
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
        {/* Dark Overlay for text readability */}
        <div className="absolute inset-0 bg-black/50" />
        
        {/* Content */}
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
          
          {/* Carousel Indicators */}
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
      <div id="products" className="max-w-7xl mx-auto px-4 py-8 bg-white">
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
            { title: "The Art of Minimalist Fashion", date: "April 15, 2024", img: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=800", excerpt: "Discover why less is more in the modern wardrobe. We explore the curated lifestyle." },
            { title: "Why Bio-washed Cotton Matters", date: "April 10, 2024", img: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=800", excerpt: "The secret behind our ultra-soft feel. Hint: It's all in the enzyme treatment." },
            { title: "SOPIC: Behind the Design", date: "April 05, 2024", img: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=800", excerpt: "Meet the creators bringing your favorite prints to life. A peek into our studio." }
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

      {/* Footer */}
      <footer className={`${BRAND.primary} pt-16 pb-8 text-white/80`}>
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4"><SopiqLogo size="small" /><span className="text-xl font-bold"><span className="text-[#c5a065]">Sopiq</span>Store</span></div>
              <div className="flex gap-4 mt-6">
                 <div className="flex flex-col items-center"><ShieldCheck size={24} className="text-[#c5a065] mb-1"/><span className="text-[10px] uppercase">Secure Pay</span></div>
                 <div className="flex flex-col items-center"><Truck size={24} className="text-[#c5a065] mb-1"/><span className="text-[10px] uppercase">Fast Ship</span></div>
                 <div className="flex flex-col items-center"><RotateCcw size={24} className="text-[#c5a065] mb-1"/><span className="text-[10px] uppercase">Easy Returns</span></div>
              </div>
            </div>
            <div>
              <h4 className="font-bold text-[#c5a065] mb-4">Customer Care</h4>
              <ul className="space-y-2 text-sm text-white/60">
                <li onClick={() => navigate('/track')} className="cursor-pointer hover:text-white">Track Order</li>
                <li onClick={() => navigate('/my-orders')} className="cursor-pointer hover:text-white font-bold text-[#c5a065]">My Orders</li>
                <li onClick={() => setActiveInfoModal('SHIPPING')} className="cursor-pointer hover:text-white">Shipping Policy</li>
                <li onClick={() => setActiveInfoModal('RETURNS')} className="cursor-pointer hover:text-white">Returns</li>
                <li onClick={() => setActiveInfoModal('CONTACT')} className="cursor-pointer hover:text-white">Contact Us</li>
                {whatsappChannel && (
                  <li>
                    <a href={whatsappChannel} target="_blank" rel="noreferrer" className="text-[#25D366] font-bold hover:underline flex items-center gap-1 mt-2">
                       <MessageCircle size={14}/> SopiqStore Channel
                    </a>
                  </li>
                )}
              </ul>
            </div>
            <div className="flex flex-col md:flex-row justify-between items-center border-t border-white/10 pt-8 w-full col-span-1 md:col-span-3 mt-8">
              <p className="text-sm">© 2024 SopiqStore.</p>
              <button onClick={onNavigateToAdmin} className="text-xs hover:text-[#c5a065] mt-2 md:mt-0">Merchant Login</button>
            </div>
        </div>
      </footer>

      {/* Modals & Cart */}
      {activeInfoModal === 'TRACK_ORDER' && <TrackOrderModal onClose={handleCloseInfoModal} onGetOrderDetail={onGetOrderDetail} />}
      {activeInfoModal === 'MY_ORDERS' && <MyOrdersModal onClose={handleCloseInfoModal} orders={onGetMyOrders()} />}
      {activeInfoModal === 'SUCCESS' && <OrderSuccessModal onClose={handleCloseInfoModal} orderId={successOrderId} />}
      {activeInfoModal === 'SIZE_GUIDE' && <SizeGuideModal onClose={handleCloseInfoModal} />}
      
      {activeInfoModal === 'SHIPPING' && (
        <InfoModal title="Shipping Policy" icon={Truck} onClose={handleCloseInfoModal}>
          <div className="space-y-4">
             <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
               <h4 className="font-bold text-[#0f3d3e] flex items-center gap-2 mb-2"><Clock size={18}/> Processing Time</h4>
               <p className="text-sm">Since every product is made to order, please allow <strong>2-3 business days</strong> for printing and quality check.</p>
             </div>
             <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
               <h4 className="font-bold text-[#0f3d3e] flex items-center gap-2 mb-2"><Truck size={18}/> Delivery Time</h4>
               <p className="text-sm">Once shipped, delivery typically takes <strong>4-7 business days</strong> across India. Metro cities usually receive orders faster.</p>
             </div>
             <p className="text-xs text-gray-500 mt-2">* Delays may occur during public holidays or extreme weather conditions.</p>
          </div>
        </InfoModal>
      )}

      {activeInfoModal === 'RETURNS' && (
        <InfoModal title="Returns & Exchanges" icon={RotateCcw} onClose={handleCloseInfoModal}>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="text-green-600 shrink-0 mt-1" size={20} />
              <div>
                <h4 className="font-bold text-gray-900">Damaged or Defective?</h4>
                <p className="text-sm mt-1">We offer a <strong>Free Replacement</strong> if you receive a damaged, misprinted, or defective item. Please report within 7 days of delivery.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Video className="text-blue-600 shrink-0 mt-1" size={20} />
              <div>
                 <h4 className="font-bold text-gray-900">Unboxing Video Required</h4>
                 <p className="text-sm mt-1">To claim a refund/replacement for missing items or damage, an unboxing video is mandatory.</p>
              </div>
            </div>
            <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 text-sm">
               <span className="font-bold text-orange-800">Note on Sizes:</span> Since products are custom printed for you, we cannot offer returns for size issues. Please check the size chart carefully before ordering.
            </div>
          </div>
        </InfoModal>
      )}

      {activeJournalPost && (
        <InfoModal title="Journal Details" icon={Zap} onClose={() => setActiveJournalPost(null)}>
           <div className="space-y-6">
              <img src={activeJournalPost.img} className="w-full aspect-video object-cover rounded-2xl shadow-md" alt="" />
              <div>
                 <h2 className="text-2xl font-black text-[#0f3d3e] tracking-tight">{activeJournalPost.title}</h2>
                 <p className="text-xs font-bold text-[#c5a065] uppercase mt-1">{activeJournalPost.date}</p>
              </div>
              <p className="text-gray-600 leading-relaxed font-medium">{activeJournalPost.excerpt}</p>
              <div className="bg-gray-50 p-6 rounded-2xl border border-dashed border-gray-200 text-center">
                 <p className="text-sm text-gray-400 font-bold italic">Full editorial content is being finalized by our style team. Check back soon for the deep dive!</p>
              </div>
           </div>
        </InfoModal>
      )}

      {activeInfoModal === 'CONTACT' && (
        <InfoModal title="Contact Us" icon={Phone} onClose={handleCloseInfoModal}>
          <div className="space-y-4">
            <p className="text-sm">Have a question? We are here to help!</p>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
               <Mail className="text-[#0f3d3e]" size={20} />
               <div>
                 <div className="text-xs font-bold uppercase text-gray-500">Email Support</div>
                 <a href="mailto:moneygrowthhack7@gmail.com" className="text-blue-600 font-medium">moneygrowthhack7@gmail.com</a>
               </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
               <Instagram className="text-pink-600" size={20} />
               <div>
                 <div className="text-xs font-bold uppercase text-gray-500">Instagram</div>
                 <a href="https://instagram.com/sopiqstore" target="_blank" rel="noreferrer" className="text-pink-600 font-medium">@sopiqstore</a>
               </div>
            </div>
             <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
               <MapPin className="text-gray-400 mt-1" size={20} />
               <div>
                 <div className="text-xs font-bold uppercase text-gray-500">Location</div>
                 <div className="text-sm text-gray-600">India</div>
               </div>
            </div>
          </div>
        </InfoModal>
      )}

      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => navigate('/')} />
          <div className="relative w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right">
             <div className={`${BRAND.primary} p-4 text-white flex justify-between`}>
               <h2 className="text-lg font-bold flex gap-2"><ShoppingBag size={20} className="text-[#c5a065]"/> Bag ({cartCount})</h2>
               <button onClick={() => navigate('/')}><X size={20} /></button>
             </div>
             <div className="flex-1 overflow-y-auto bg-gray-50">
                {cart.length === 0 ? <div className="p-8 text-center text-gray-500">Your bag is empty</div> : (
                  viewCheckout ? (
                    <CheckoutForm 
                      cartTotal={cartTotal} 
                      onCheckout={onCheckout} 
                      onNavigateToAdmin={handleAdminNav} 
                      onBack={handleBackToCart} 
                      onSuccess={(id) => handleCheckoutSuccess(id)} 
                    />
                  ) : (
                    <div className="p-4 space-y-4">
                      {cart.map(item => (
                        <div key={item.cartId} className="flex gap-4 bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
                           <img src={item.imageUrl} className="w-16 h-16 rounded object-cover" alt="" />
                           <div className="flex-1">
                             <div className="flex justify-between"><h4 className="font-medium line-clamp-1">{item.productName}</h4><button onClick={() => onRemoveFromCart(item.cartId)}><X size={14}/></button></div>
                             <div className="text-xs text-gray-500">Size: {item.size} | Qty: {item.quantity}</div>
                             <div className="font-bold mt-1">₹{item.price}</div>
                           </div>
                        </div>
                      ))}
                      <div className="pt-4 border-t">
                        <div className="flex justify-between font-bold text-lg mb-4"><span>Total</span><span>₹{cartTotal}</span></div>
                        <button onClick={() => navigate('/checkout')} className={`w-full ${BRAND.primary} text-white py-4 rounded-xl font-bold`}>Checkout Securely <ArrowRight size={18} className="inline ml-2 text-[#c5a065]" /></button>
                      </div>
                    </div>
                  )
                )}
             </div>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white animate-in slide-in-from-bottom-10 overflow-y-auto">
           <div className="sticky top-0 bg-white/90 backdrop-blur p-3 flex justify-between z-10 shadow-sm">
              <button onClick={closeProductModal}><X size={24} /></button>
              <div className="flex gap-3">
                 <button onClick={(e) => handleShare(selectedProduct, e)}><Share2 size={20} /></button>
                 <button onClick={(e) => handleToggleWishlist(selectedProduct, e)}><Heart size={20} className={wishlist.includes(selectedProduct.id) ? "fill-red-500 text-red-500" : ""} /></button>
              </div>
           </div>
           <div className="pb-32">
              <img src={selectedProduct.images[activeImageIndex]} alt="" className="w-full max-h-[50vh] object-contain" />
              {selectedProduct.images.length > 1 && <div className="flex justify-center gap-2 mt-2">{selectedProduct.images.map((img, i) => <button key={i} onClick={() => setActiveImageIndex(i)} className={`w-12 h-12 border rounded ${i === activeImageIndex ? 'border-[#007185]' : ''}`}><img src={img} className="w-full h-full object-cover" /></button>)}</div>}
              <div className="p-4 space-y-3">
                 <h1 className="text-xl font-normal text-gray-900">{selectedProduct.title}</h1>
                 <div className="text-3xl font-normal">₹{selectedProduct.price}</div>
                 <div className="text-[#007600] font-medium flex items-center gap-2"><CheckCircle size={16}/> In stock | Ready to Dispatch</div>
                  
                  <div className="pt-4 space-y-4">
                    <div className="flex justify-between items-center bg-gray-50 p-2 rounded-lg">
                      <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Select Size</span>
                      <button onClick={() => setActiveInfoModal('SIZE_GUIDE')} className="text-xs font-black text-[#0f3d3e] underline hover:text-[#c5a065] transition-colors">Size Guide</button>
                    </div>
                    <div className="flex flex-wrap gap-2">{['S','M','L','XL','XXL'].map(s => <button key={s} onClick={() => setSize(s)} className={`w-12 h-12 border-2 rounded-xl font-bold transition-all ${size === s ? 'border-[#0f3d3e] bg-[#0f3d3e] text-[#c5a065] shadow-lg scale-110' : 'border-gray-100 hover:border-gray-200 text-gray-500'}`}>{s}</button>)}</div>
                  </div>

                  <div className="flex items-center gap-4 py-4">
                     <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Quantity</span>
                     <div className="flex items-center border-2 border-gray-100 rounded-xl overflow-hidden bg-gray-50">
                        <button onClick={() => setQuantity(Math.max(1,quantity-1))} className="p-3 hover:bg-gray-200 transition-colors"><Minus size={16}/></button>
                        <span className="px-6 font-black text-[#0f3d3e]">{quantity}</span>
                        <button onClick={() => setQuantity(quantity+1)} className="p-3 hover:bg-gray-200 transition-colors"><Plus size={16}/></button>
                     </div>
                  </div>

                  <div className="py-6 border-y border-gray-50 space-y-4">
                     <h3 className="text-sm font-black text-[#0f3d3e] uppercase tracking-[0.2em]">Product Details</h3>
                     <p className="text-sm text-gray-600 leading-relaxed font-medium">{selectedProduct.description}</p>
                  </div>

                  <div className="bg-green-50 p-4 rounded-2xl border border-green-100 flex items-center gap-3">
                     <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-green-600 shadow-sm"><RotateCcw size={20}/></div>
                     <div>
                        <p className="text-xs font-black text-green-800 uppercase tracking-widest">7-Day Easy Returns</p>
                        <p className="text-[10px] text-green-700 font-medium tracking-tight">Report damage within 7 days for free replacement.</p>
                     </div>
                  </div>
              </div>
           </div>
           <div className="fixed bottom-0 w-full bg-white/90 backdrop-blur-md border-t p-4 shadow-2xl space-y-3 lg:static lg:bg-transparent lg:shadow-none lg:p-0">
               <div className="flex gap-3">
                  <button onClick={handleAddToCart} className="flex-1 bg-white border-2 border-[#0f3d3e] text-[#0f3d3e] py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-[#0f3d3e]/5 transition-all active:scale-95">Add to Bag</button>
                  <button onClick={handleBuyNow} className={`flex-[1.5] ${AMZ.orangeBtn} text-black py-4 rounded-2xl font-black uppercase tracking-widest shadow-lg shadow-orange-200 active:scale-95 transition-all`}>Buy Now</button>
               </div>
               <p className="text-[10px] text-center text-gray-400 font-bold uppercase tracking-tighter">Fast Delivery Across India 🇮🇳</p>
           </div>
        </div>
      )}
    </div>
  );
};

export default StoreFront;
