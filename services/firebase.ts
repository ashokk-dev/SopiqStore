import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  deleteDoc, 
  setDoc, 
  query, 
  orderBy,
  getDocs
} from 'firebase/firestore';
import { Order, Product } from "../types";
import { MOCK_PRODUCTS, MOCK_ORDERS } from "../constants";

// --- FIREBASE INITIALIZATION ---
let db: any = null;

const initFirebase = () => {
  try {
    const configStr = localStorage.getItem('firebase_config');
    if (configStr) {
      // Parse the JSON config entered by the user
      const firebaseConfig = JSON.parse(configStr);
      
      // Initialize only if not already initialized
      if (!getApps().length) {
        initializeApp(firebaseConfig);
      } else {
        getApp();
      }
      
      db = getFirestore();
      console.log("🔥 Firebase initialized successfully! System is LIVE.");
    } else {
      console.log("⚠️ No Firebase Config found. System is in LOCAL MODE.");
    }
  } catch (e) {
    console.error("Firebase init failed (Invalid Config):", e);
    // db remains null, app falls back to localStorage
  }
};

// Initialize immediately
initFirebase();

// --- LOCAL STORAGE HELPERS (Fallback) ---
const notifyLocalSubscribers = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('sopiq_storage_update'));
  }
};

// --- SUBSCRIPTIONS ---

export const subscribeToOrders = (callback: (orders: Order[]) => void) => {
  // 1. If Firebase is active, use Real-time Listener (Live Mode)
  if (db) {
    try {
      const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
      return onSnapshot(q, (snapshot) => {
        const orders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
        callback(orders);
      }, (error) => {
        console.error("Firestore Error:", error);
        // If permission denied or other error, fallback to empty or local? 
        // For now, we let the UI show empty state or handle error.
      });
    } catch (e) {
      console.error("Error setting up Firestore listener:", e);
    }
  }

  // 2. Fallback to LocalStorage (Local Mode)
  const loadLocal = () => {
    try {
      const saved = localStorage.getItem('sopiq_orders');
      callback(saved ? JSON.parse(saved) : MOCK_ORDERS);
    } catch (e) {
      callback(MOCK_ORDERS);
    }
  };
  
  loadLocal();
  // Listen for changes in other tabs/windows
  window.addEventListener('sopiq_storage_update', loadLocal);
  window.addEventListener('storage', (e) => { if (e.key === 'sopiq_orders') loadLocal(); });

  return () => {
    window.removeEventListener('sopiq_storage_update', loadLocal);
    window.removeEventListener('storage', loadLocal);
  };
};

export const subscribeToProducts = (callback: (products: Product[]) => void) => {
  // 1. Live Mode
  if (db) {
    return onSnapshot(collection(db, "products"), (snapshot) => {
      const products = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Product));
      callback(products);
    });
  }

  // 2. Local Mode
  const loadLocal = () => {
    try {
      const saved = localStorage.getItem('sopiq_products');
      callback(saved ? JSON.parse(saved) : MOCK_PRODUCTS);
    } catch (e) {
      callback(MOCK_PRODUCTS);
    }
  };

  loadLocal();
  window.addEventListener('sopiq_storage_update', loadLocal);
  window.addEventListener('storage', (e) => { if (e.key === 'sopiq_products') loadLocal(); });

  return () => {
    window.removeEventListener('sopiq_storage_update', loadLocal);
    window.removeEventListener('storage', loadLocal);
  };
};

// --- ACTIONS ---

export const addNewOrder = async (order: Order) => {
  if (db) {
    // Save to Firestore with specific ID
    await setDoc(doc(db, "orders", order.id), order);
    return;
  }

  // Local Fallback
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
  if (db) {
    const orderRef = doc(db, "orders", orderId);
    await updateDoc(orderRef, updates);
    return;
  }

  // Local Fallback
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
   if (db) {
     await setDoc(doc(db, "products", product.id), product);
     return;
   }

   // Local Fallback
   let products: Product[] = [];
   try {
     const saved = localStorage.getItem('sopiq_products');
     products = saved ? JSON.parse(saved) : [...MOCK_PRODUCTS];
   } catch {
     products = [...MOCK_PRODUCTS];
   }
   products.push(product);
   localStorage.setItem('sopiq_products', JSON.stringify(products));
   notifyLocalSubscribers();
};

export const updateProductInDb = async (product: Product) => {
  if (db) {
    await setDoc(doc(db, "products", product.id), product);
    return;
  }

  // Local Fallback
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
    if (db) {
      await deleteDoc(doc(db, "products", productId));
      return;
    }

    // Local Fallback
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

// --- INITIAL DATA SEEDING ---
export const initializeMockData = async () => {
    if (db) {
      // If connected to Firebase, check if empty and seed
      try {
        const snapshot = await getDocs(collection(db, "products"));
        if (snapshot.empty) {
          console.log("Seeding Firestore with Default Products...");
          for (const p of MOCK_PRODUCTS) {
             await setDoc(doc(db, "products", p.id), p);
          }
        }
      } catch (e) {
        console.error("Error seeding data:", e);
      }
      return;
    }

    // Local Seeding
    if (!localStorage.getItem('sopiq_products')) {
        localStorage.setItem('sopiq_products', JSON.stringify(MOCK_PRODUCTS));
    }
    if (!localStorage.getItem('sopiq_orders')) {
        localStorage.setItem('sopiq_orders', JSON.stringify(MOCK_ORDERS));
    }
    notifyLocalSubscribers();
};