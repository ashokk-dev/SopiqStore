import { initializeApp } from "firebase/app";
import * as firestore from "firebase/firestore";
import { Order, Product } from "../types";
import { MOCK_PRODUCTS, MOCK_ORDERS } from "../constants";

// Configuration from Environment Variables (Set these in Netlify)
// Using a helper to safely access env vars without crashing
const getEnv = (key: string) => {
  try {
    // @ts-ignore
    return import.meta.env?.[key];
  } catch {
    return undefined;
  }
};

const firebaseConfig = {
  apiKey: getEnv('VITE_FIREBASE_API_KEY'),
  authDomain: getEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: getEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: getEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: getEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: getEnv('VITE_FIREBASE_APP_ID')
};

// Initialize Firebase only if config is present
let db: any = null;
if (firebaseConfig.apiKey) {
  try {
    const app = initializeApp(firebaseConfig);
    db = firestore.getFirestore(app);
  } catch (e) {
    console.error("Firebase Init Failed:", e);
  }
}

// --- Subscription Helpers (Real-Time Listeners) ---

export const subscribeToOrders = (callback: (orders: Order[]) => void) => {
  if (!db) {
    // Fallback to LocalStorage/Mock if no DB
    const saved = localStorage.getItem('sopiq_orders');
    callback(saved ? JSON.parse(saved) : MOCK_ORDERS);
    return () => {};
  }

  const q = firestore.query(firestore.collection(db, "orders"), firestore.orderBy("date", "desc"));
  return firestore.onSnapshot(q, (snapshot) => {
    const orders = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Order));
    callback(orders);
  });
};

export const subscribeToProducts = (callback: (products: Product[]) => void) => {
  if (!db) {
    const saved = localStorage.getItem('sopiq_products');
    callback(saved ? JSON.parse(saved) : MOCK_PRODUCTS);
    return () => {};
  }

  const q = firestore.query(firestore.collection(db, "products"));
  return firestore.onSnapshot(q, (snapshot) => {
    const products = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Product));
    if (products.length === 0) {
        // Auto-seed if empty
        initializeMockData();
    }
    callback(products);
  });
};

// --- Action Helpers ---

export const addNewOrder = async (order: Order) => {
  if (!db) {
    // LocalStorage Fallback
    const orders = JSON.parse(localStorage.getItem('sopiq_orders') || '[]');
    orders.unshift(order);
    localStorage.setItem('sopiq_orders', JSON.stringify(orders));
    return;
  }
  // Use setDoc to preserve the custom ID we generated (ORD-XXXX)
  await firestore.setDoc(firestore.doc(db, "orders", order.id), order);
};

export const updateOrderStatus = async (orderId: string, updates: Partial<Order>) => {
  if (!db) {
    const orders = JSON.parse(localStorage.getItem('sopiq_orders') || '[]');
    const updated = orders.map((o: Order) => o.id === orderId ? { ...o, ...updates } : o);
    localStorage.setItem('sopiq_orders', JSON.stringify(updated));
    return;
  }
  await firestore.updateDoc(firestore.doc(db, "orders", orderId), updates);
};

export const addProductToDb = async (product: Product) => {
  if (!db) {
     const products = JSON.parse(localStorage.getItem('sopiq_products') || '[]');
     products.push(product);
     localStorage.setItem('sopiq_products', JSON.stringify(products));
     return;
  }
  await firestore.setDoc(firestore.doc(db, "products", product.id), product);
};

export const updateProductInDb = async (product: Product) => {
  if (!db) {
    const products = JSON.parse(localStorage.getItem('sopiq_products') || '[]');
    const updated = products.map((p: Product) => p.id === product.id ? product : p);
    localStorage.setItem('sopiq_products', JSON.stringify(updated));
    return;
  }
  await firestore.updateDoc(firestore.doc(db, "products", product.id), product);
};

export const deleteProductFromDb = async (productId: string) => {
    if(!db) {
        const products = JSON.parse(localStorage.getItem('sopiq_products') || '[]');
        const updated = products.filter((p: Product) => p.id !== productId);
        localStorage.setItem('sopiq_products', JSON.stringify(updated));
        return;
    }
    await firestore.deleteDoc(firestore.doc(db, "products", productId));
};

export const initializeMockData = async () => {
  if (!db) return;
  // Seed Products
  for (const p of MOCK_PRODUCTS) {
    await firestore.setDoc(firestore.doc(db, "products", p.id), p);
  }
};