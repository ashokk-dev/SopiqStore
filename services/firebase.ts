import { Order, Product } from "../types";
import { MOCK_PRODUCTS, MOCK_ORDERS } from "../constants";

// --- LOCAL STORAGE EVENT SYSTEM ---
// This ensures that when we save to localStorage, the UI updates instantly
const notifyLocalSubscribers = () => {
  if (typeof window !== 'undefined') {
    // Event for the current tab
    window.dispatchEvent(new Event('sopiq_storage_update'));
  }
};

// --- SUBSCRIPTIONS ---

export const subscribeToOrders = (callback: (orders: Order[]) => void) => {
  const loadLocal = () => {
    try {
      const saved = localStorage.getItem('sopiq_orders');
      // If nothing saved, default to MOCKs.
      callback(saved ? JSON.parse(saved) : MOCK_ORDERS);
    } catch (e) {
      callback(MOCK_ORDERS);
    }
  };
  
  // Load immediately
  loadLocal();
  
  // Listen for updates in the SAME tab
  window.addEventListener('sopiq_storage_update', loadLocal);
  
  // Listen for updates in OTHER tabs (e.g., Admin tab updates, Store tab listens)
  window.addEventListener('storage', (e) => {
    if (e.key === 'sopiq_orders') loadLocal();
  });

  return () => {
    window.removeEventListener('sopiq_storage_update', loadLocal);
    window.removeEventListener('storage', loadLocal);
  };
};

export const subscribeToProducts = (callback: (products: Product[]) => void) => {
  const loadLocal = () => {
    try {
      const saved = localStorage.getItem('sopiq_products');
      // If nothing is saved, show MOCK_PRODUCTS.
      // If saved data exists, use it.
      callback(saved ? JSON.parse(saved) : MOCK_PRODUCTS);
    } catch (e) {
      callback(MOCK_PRODUCTS);
    }
  };

  loadLocal();
  
  // Listen for updates in the SAME tab
  window.addEventListener('sopiq_storage_update', loadLocal);

  // Listen for updates in OTHER tabs
  window.addEventListener('storage', (e) => {
    if (e.key === 'sopiq_products') loadLocal();
  });

  return () => {
    window.removeEventListener('sopiq_storage_update', loadLocal);
    window.removeEventListener('storage', loadLocal);
  };
};

// --- ACTIONS ---

export const addNewOrder = async (order: Order) => {
  let currentOrders: Order[] = [];
  try {
      const saved = localStorage.getItem('sopiq_orders');
      currentOrders = saved ? JSON.parse(saved) : [...MOCK_ORDERS];
  } catch (e) {
      currentOrders = [...MOCK_ORDERS];
  }
  
  currentOrders.unshift(order);
  localStorage.setItem('sopiq_orders', JSON.stringify(currentOrders));
  notifyLocalSubscribers();
};

export const updateOrderStatus = async (orderId: string, updates: Partial<Order>) => {
  let orders: Order[] = [];
  try {
    const saved = localStorage.getItem('sopiq_orders');
    orders = saved ? JSON.parse(saved) : [...MOCK_ORDERS];
  } catch {
    orders = [...MOCK_ORDERS];
  }
  
  const updated = orders.map((o: Order) => o.id === orderId ? { ...o, ...updates } : o);
  localStorage.setItem('sopiq_orders', JSON.stringify(updated));
  notifyLocalSubscribers();
};

export const addProductToDb = async (product: Product) => {
   let products: Product[] = [];
   try {
     const saved = localStorage.getItem('sopiq_products');
     products = saved ? JSON.parse(saved) : [...MOCK_PRODUCTS];
   } catch {
     products = [...MOCK_PRODUCTS];
   }
   
   products.push(product);
   localStorage.setItem('sopiq_products', JSON.stringify(products));
   notifyLocalSubscribers(); // Triggers UI update
};

export const updateProductInDb = async (product: Product) => {
  let products: Product[] = [];
  try {
    const saved = localStorage.getItem('sopiq_products');
    products = saved ? JSON.parse(saved) : [...MOCK_PRODUCTS];
  } catch {
    products = [...MOCK_PRODUCTS];
  }

  const updated = products.map((p: Product) => p.id === product.id ? product : p);
  localStorage.setItem('sopiq_products', JSON.stringify(updated));
  notifyLocalSubscribers();
};

export const deleteProductFromDb = async (productId: string) => {
    let products: Product[] = [];
    try {
        const saved = localStorage.getItem('sopiq_products');
        products = saved ? JSON.parse(saved) : [...MOCK_PRODUCTS];
    } catch {
        products = [...MOCK_PRODUCTS];
    }

    const updated = products.filter((p: Product) => p.id !== productId);
    localStorage.setItem('sopiq_products', JSON.stringify(updated));
    notifyLocalSubscribers();
};

export const initializeMockData = async () => {
    // Only set if not already set, to prevent overwriting user data on reload
    if (!localStorage.getItem('sopiq_products')) {
        localStorage.setItem('sopiq_products', JSON.stringify(MOCK_PRODUCTS));
    }
    if (!localStorage.getItem('sopiq_orders')) {
        localStorage.setItem('sopiq_orders', JSON.stringify(MOCK_ORDERS));
    }
    notifyLocalSubscribers();
};