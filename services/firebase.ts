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

// --- SEEDING ---
export const initializeMockData = async () => {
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
};
