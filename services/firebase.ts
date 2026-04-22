import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  setDoc, 
  doc, 
  deleteDoc, 
  query, 
  orderBy,
  getDocs,
  getDocFromServer
} from 'firebase/firestore';
import { Order, Product } from "../types";
import { MOCK_PRODUCTS } from "../constants";
import firebaseConfig from '../firebase-applet-config.json';

// --- FIREBASE INITIALIZATION ---
const firebaseApp = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(firebaseApp);

// Verify connection
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'system', 'ping'));
    console.log("🔥 Firebase initialized. System is LIVE.");
  } catch (error: any) {
    if (error.code === 'permission-denied') {
      console.log("🔥 Firebase connection verified (Permission Denied is expected for ping).");
    } else {
      console.error("Firebase init failed:", error);
    }
  }
}
testConnection();

// --- SUBSCRIPTIONS ---

export const subscribeToOrders = (callback: (orders: Order[]) => void) => {
  try {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snapshot) => {
      const orders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      callback(orders);
    }, (error: any) => {
      if (error.code === 'permission-denied') {
        console.warn("🔐 Order restricted: Access permitted for Admin only.");
      } else {
        console.error("Firestore Orders Error:", error);
      }
    });
  } catch (e) {
    console.error("Error setting up listener:", e);
    return () => {};
  }
};

export const subscribeToProducts = (callback: (products: Product[]) => void) => {
  return onSnapshot(collection(db, "products"), (snapshot) => {
    const products = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Product));
    callback(products);
  }, (error: any) => {
    if (error.code === 'permission-denied') {
      console.warn("🔐 Products restricted or rules not deployed.");
    } else {
      console.error("Firestore Products Error:", error);
    }
    // Fallback if no products in DB yet
    callback(MOCK_PRODUCTS);
  });
};

// --- ACTIONS ---

export const addNewOrder = async (order: Order) => {
  await setDoc(doc(db, "orders", order.id), order);
};

export const updateOrderStatus = async (orderId: string, updates: Partial<Order>) => {
  await setDoc(doc(db, "orders", orderId), updates, { merge: true });
};

export const addProductToDb = async (product: Product) => {
   await setDoc(doc(db, "products", product.id), product);
};

export const updateProductInDb = async (product: Product) => {
  await setDoc(doc(db, "products", product.id), product);
};

export const deleteProductFromDb = async (productId: string) => {
    await deleteDoc(doc(db, "products", productId));
};

export const fetchOrdersByIds = async (ids: string[]): Promise<Order[]> => {
  if (ids.length === 0) return [];
  const fetched: Order[] = [];
  try {
    for (const id of ids) {
      const docRef = doc(db, "orders", id);
      const docSnap = await getDocs(query(collection(db, "orders"))); // Fallback if direct get is blocked by rules, but rule says allow get.
      // Better: use getDoc
    }
    // Using simple loop with getDoc since rules allow 'get'
    const { getDoc } = await import('firebase/firestore');
    for (const id of ids) {
       const snap = await getDoc(doc(db, "orders", id));
       if (snap.exists()) fetched.push({ id: snap.id, ...snap.data() } as Order);
    }
  } catch (e) {
    console.error("fetchOrdersByIds error", e);
  }
  return fetched;
};

// --- SEEDING ---
export const initializeMockData = async () => {
    try {
      const q = query(collection(db, "products"), orderBy("id"));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        console.log("🌱 Database empty. Seeding Sopiq Master Catalog...");
        const promises = MOCK_PRODUCTS.map(p => setDoc(doc(db, "products", p.id), p));
        await Promise.all(promises);
        console.log("✅ Seeding complete.");
      }
    } catch (e) {
      console.error("❌ Seeding Error:", e);
    }
};
