
import React, { useState, useEffect, useCallback, memo } from 'react';
import { 
  ShoppingCart, Star, X, Plus, Minus, ArrowRight, ShieldCheck, CreditCard, Banknote, Loader2, Lock, ShoppingBag, Truck, Phone, Mail, RotateCcw, Menu, ChevronRight, Package, Share2, Heart, Zap, AlertCircle, Clock, MapPin, MessageCircle, Video, CheckCircle, Printer, Download, User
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
  const [result, setResult] = useState<Order | 'NOT_FOUND' | null>(null);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const order = onGetOrderDetail(orderId.trim());
    setResult(order || 'NOT_FOUND');
  };

  return (
    <InfoModal title="Track Your Order" icon={Truck} onClose={onClose}>
      <form onSubmit={handleTrack} className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Order ID</label>
        <div className="flex space-x-2">
          <input 
            type="text" placeholder="e.g. ORD-5291" value={orderId} onChange={(e) => setOrderId(e.target.value)}
            className="flex-1 border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-[#0f3d3e] outline-none uppercase" required
          />
          <button type="submit" className={`${BRAND.primary} text-white px-6 py-3 rounded-lg font-bold hover:brightness-110`}>Track</button>
        </div>
      </form>
      {result === 'NOT_FOUND' && <div className="bg-red-50 text-red-700 p-4 rounded-lg flex items-center"><X size={18} className="mr-2" /> Order not found.</div>}
      {result && result !== 'NOT_FOUND' && (
        <div className="bg-gray-50 rounded-xl border border-gray-200 p-5 space-y-4">
          <div className="flex justify-between items-start border-b border-gray-200 pb-3">
            <div><span className="text-xs text-gray-500 uppercase font-bold">Status</span><h4 className={`text-lg font-bold ${BRAND.primaryText} mt-1`}>{result.status.replace(/_/g, ' ')}</h4></div>
            <div className="text-right"><span className="text-xs text-gray-500 uppercase font-bold">Date</span><p className="text-sm font-medium">{result.date}</p></div>
          </div>
          {result.status === 'SHIPPED' && result.trackingNumber && (
              <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                <p className="text-sm text-blue-800 font-bold mb-1">Shipped via {result.courier}</p>
                <p className="text-xs text-blue-600 mb-2">Tracking #: {result.trackingNumber}</p>
                {result.trackingUrl && <a href={result.trackingUrl} target="_blank" rel="noreferrer" className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700">Track Package</a>}
              </div>
          )}
          <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
              <div className={`${BRAND.secondary} h-2.5 rounded-full transition-all duration-1000`} style={{ width: result.status === 'DELIVERED' ? '100%' : result.status === 'SHIPPED' ? '75%' : result.status === 'SYNCED_TO_QIKINK' ? '50%' : '25%' }}></div>
          </div>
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

const OrderSuccessModal = memo(({ onClose }: { onClose: () => void }) => {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#0f3d3e]/90 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center animate-in zoom-in-95 duration-300">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="text-green-600 w-10 h-10 animate-in zoom-in duration-300 delay-150" />
        </div>
        <h2 className="text-2xl font-bold text-[#0f3d3e] mb-2">Order Confirmed!</h2>
        <p className="text-gray-600 mb-6">Thank you for shopping with SopiqStore. Your order has been received and is being processed.</p>
        
        <div className="space-y-3">
          <button onClick={() => window.print()} className="w-full border border-gray-200 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-50 flex items-center justify-center gap-2">
            <Printer size={18} /> Download Invoice
          </button>
          <button onClick={onClose} className={`w-full ${BRAND.primary} text-white py-3 rounded-xl font-bold hover:brightness-110`}>
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
});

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

const StoreFront: React.FC<StoreFrontProps> = ({ products, onAddToCart, cart, onRemoveFromCart, onCheckout, onNavigateToAdmin, onGetOrderDetail, onGetMyOrders }) => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [viewCheckout, setViewCheckout] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeInfoModal, setActiveInfoModal] = useState<'TRACK_ORDER' | 'SHIPPING' | 'RETURNS' | 'CONTACT' | 'MY_ORDERS' | 'SUCCESS' | null>(null);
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

  // Deep Linking
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pid = params.get('product_id');
    if (pid && products.length > 0) {
      const foundProduct = products.find(p => p.id === pid);
      if (foundProduct) {
        setSelectedProduct(foundProduct);
        setActiveImageIndex(0); setQuantity(1); setSize('M');
      }
    }
  }, [products]);

  const filteredProducts = activeCategory === 'All' ? products : products.filter(p => p.category === activeCategory);

  const openProduct = useCallback((p: Product) => {
    setSelectedProduct(p); setQuantity(1); setSize('M'); setActiveImageIndex(0);
    const newUrl = `${window.location.pathname}?product_id=${p.id}`;
    window.history.pushState({path: newUrl}, '', newUrl);
  }, []);
  
  const closeProductModal = useCallback(() => {
    setSelectedProduct(null);
    window.history.pushState({}, '', window.location.pathname);
  }, []);

  const handleAddToCart = useCallback(() => {
    if (selectedProduct) {
      onAddToCart(selectedProduct, quantity, size);
      closeProductModal();
      setIsCartOpen(true);
    }
  }, [selectedProduct, quantity, size, onAddToCart, closeProductModal]);
  
  const handleBuyNow = useCallback(() => {
    if (selectedProduct) {
      onAddToCart(selectedProduct, quantity, size);
      closeProductModal();
      setIsCartOpen(true);
      setViewCheckout(true);
    }
  }, [selectedProduct, quantity, size, onAddToCart, closeProductModal]);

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
  const handleCloseInfoModal = useCallback(() => setActiveInfoModal(null), []);
  const handleBackToCart = useCallback(() => setViewCheckout(false), []);
  const handleCheckoutSuccess = useCallback(() => { 
    setViewCheckout(false); 
    setIsCartOpen(false); 
    setActiveInfoModal('SUCCESS'); 
  }, []);
  const handleAdminNav = useCallback(() => { setIsCartOpen(false); onNavigateToAdmin(); }, [onNavigateToAdmin]);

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
              <button onClick={() => { setActiveInfoModal('MY_ORDERS'); setIsMenuOpen(false); }} className="w-full text-left px-6 py-4 border-b hover:bg-gray-50 flex items-center gap-3 text-[#0f3d3e] font-bold">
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
            <button className="relative p-2 text-white/80" onClick={() => { setIsCartOpen(true); setViewCheckout(false); }}>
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
          <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight animate-in fade-in slide-in-from-bottom-4 duration-700">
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

      {/* Products */}
      <div id="products" className="max-w-7xl mx-auto px-4 py-12 bg-white">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
            {filteredProducts.map((product) => (
              <div key={product.id} className="group bg-white rounded-xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden cursor-pointer" onClick={() => openProduct(product)}>
                <div className="aspect-square bg-gray-100 relative"><img src={product.images[0]} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"/>
                  <div className="absolute top-2 right-2 bg-[#CC0C39] text-white text-[10px] font-bold px-2 py-1 rounded-sm animate-pulse">20% OFF</div>
                </div>
                <div className="p-3 flex flex-col">
                  <h3 className="text-sm font-bold text-gray-900 mb-1 line-clamp-2">{product.title}</h3>
                  <div className="flex items-baseline gap-2"><span className={`text-lg font-bold ${BRAND.primaryText}`}>₹{product.price}</span><span className="text-xs text-gray-400 line-through">₹{Math.round(product.price * 1.2)}</span></div>
                </div>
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
                <li onClick={() => setActiveInfoModal('TRACK_ORDER')} className="cursor-pointer hover:text-white">Track Order</li>
                <li onClick={() => setActiveInfoModal('MY_ORDERS')} className="cursor-pointer hover:text-white font-bold text-[#c5a065]">My Orders</li>
                <li onClick={() => setActiveInfoModal('SHIPPING')} className="cursor-pointer hover:text-white">Shipping Policy</li>
                <li onClick={() => setActiveInfoModal('RETURNS')} className="cursor-pointer hover:text-white">Returns</li>
                <li onClick={() => setActiveInfoModal('CONTACT')} className="cursor-pointer hover:text-white">Contact Us</li>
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
      {activeInfoModal === 'SUCCESS' && <OrderSuccessModal onClose={handleCloseInfoModal} />}
      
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

      {activeInfoModal === 'CONTACT' && (
        <InfoModal title="Contact Us" icon={Phone} onClose={handleCloseInfoModal}>
          <div className="space-y-4">
            <p className="text-sm">Have a question? We are here to help!</p>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
               <Mail className="text-[#0f3d3e]" size={20} />
               <div>
                 <div className="text-xs font-bold uppercase text-gray-500">Email Support</div>
                 <a href="mailto:support@sopiqstore.com" className="text-blue-600 font-medium">support@sopiqstore.com</a>
               </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
               <MessageCircle className="text-green-600" size={20} />
               <div>
                 <div className="text-xs font-bold uppercase text-gray-500">WhatsApp</div>
                 <div className="font-medium">+91 98765 43210</div>
                 <div className="text-xs text-gray-400">Mon-Sat, 10 AM - 6 PM</div>
               </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
               <MapPin className="text-gray-400 mt-1" size={20} />
               <div>
                 <div className="text-xs font-bold uppercase text-gray-500">Registered Office</div>
                 <div className="text-sm text-gray-600">SopiqStore, 123 Fashion Street, Startup Hub, Bengaluru, India - 560001</div>
               </div>
            </div>
          </div>
        </InfoModal>
      )}

      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
          <div className="relative w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right">
             <div className={`${BRAND.primary} p-4 text-white flex justify-between`}>
               <h2 className="text-lg font-bold flex gap-2"><ShoppingBag size={20} className="text-[#c5a065]"/> Bag ({cartCount})</h2>
               <button onClick={() => setIsCartOpen(false)}><X size={20} /></button>
             </div>
             <div className="flex-1 overflow-y-auto bg-gray-50">
                {cart.length === 0 ? <div className="p-8 text-center text-gray-500">Your bag is empty</div> : (
                  viewCheckout ? (
                    <CheckoutForm cartTotal={cartTotal} onCheckout={onCheckout} onNavigateToAdmin={handleAdminNav} onBack={handleBackToCart} onSuccess={handleCheckoutSuccess} />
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
                        <button onClick={() => setViewCheckout(true)} className={`w-full ${BRAND.primary} text-white py-4 rounded-xl font-bold`}>Checkout Securely <ArrowRight size={18} className="inline ml-2 text-[#c5a065]" /></button>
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
                 <div className="text-[#007600] font-medium">In stock</div>
                 <div className="flex gap-2 mt-4">{['S','M','L','XL','XXL'].map(s => <button key={s} onClick={() => setSize(s)} className={`px-4 py-2 border rounded-full ${size === s ? 'border-[#007185] bg-[#f0fafa] text-[#0f3d3e]' : ''}`}>{s}</button>)}</div>
                 <div className="flex items-center border w-min rounded-md mt-4"><button onClick={() => setQuantity(Math.max(1,quantity-1))} className="p-2"><Minus size={16}/></button><span className="px-4">{quantity}</span><button onClick={() => setQuantity(quantity+1)} className="p-2"><Plus size={16}/></button></div>
                 <div className="mt-4"><h3 className="font-bold">About</h3><p className="text-sm text-gray-700">{selectedProduct.description}</p></div>
              </div>
           </div>
           <div className="fixed bottom-0 w-full bg-white border-t p-3 shadow-lg space-y-2">
              <button onClick={handleAddToCart} className={`w-full ${AMZ.yellowBtn} text-black py-3 rounded-full font-medium`}>Add to Cart</button>
              <button onClick={handleBuyNow} className={`w-full ${AMZ.orangeBtn} text-black py-3 rounded-full font-medium`}>Buy Now</button>
           </div>
        </div>
      )}
    </div>
  );
};

export default StoreFront;
