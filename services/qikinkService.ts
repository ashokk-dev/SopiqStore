import { Order } from "../types";

/**
 * QIKINK API SERVICE (NETLIFY LIVE MODE)
 * 
 * Documentation: https://qikink.com/api/docs
 */

const PROXY_URL = "https://corsproxy.io/?";
const RETRY_DELAY_MS = 2000;

export const syncOrderToQikink = async (order: Order): Promise<string> => {
  const clientId = localStorage.getItem('qikink_client_id');
  const clientSecret = localStorage.getItem('qikink_client_secret');

  if (!clientId || !clientSecret) {
    throw new Error("Missing Qikink Credentials. Please go to Admin > Settings.");
  }

  // Prepare Payload
  const payload = {
    order_number: order.id,
    order_date: order.date, // YYYY-MM-DD
    payment_method: order.paymentMethod === 'PREPAID' ? 'prepaid' : 'cod',
    shipping_address: {
      first_name: order.customer.name.split(' ')[0],
      last_name: order.customer.name.split(' ')[1] || '',
      address1: order.customer.address_line1,
      city: order.customer.city,
      state: order.customer.state,
      zip: order.customer.pincode,
      country: "IN", // CRITICAL: ISO Code required by Qikink
      phone: order.customer.phone,
      email: order.customer.email
    },
    line_items: order.items.map(item => ({
      sku: item.sku, 
      quantity: item.quantity,
      selling_price: item.price
    }))
  };

  // Helper function to perform the sync logic
  const attemptSync = async (attemptNumber: number): Promise<string> => {
    console.log(`🚀 Syncing order with Qikink (Attempt ${attemptNumber})...`);

    try {
      // Attempt 1: Try using the Netlify Backend (Production)
      try {
        const response = await fetch('/.netlify/functions/qikink', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId,
            clientSecret,
            orderData: payload
          })
        });

        // If backend exists (200-499), parse it. 
        if (response.status !== 404 && response.status !== 500) {
           const data = await response.json();
           if (!response.ok) {
             const errorMessage = data.error || data.message || "Backend Sync Failed";
             throw new Error(errorMessage);
           }
           return data.order_id || `QK-NETLIFY-${Date.now()}`;
        }
      } catch (e: any) {
        // If it's a specific logic error, don't fallback. Only fallback on connection/404 errors.
        if (e.message && !e.message.includes('token') && !e.message.includes('fetch') && !e.message.includes('JSON')) {
           throw e; 
        }
        console.warn(`Backend unreachable (Attempt ${attemptNumber}), falling back to proxy...`, e);
      }

      // Attempt 2: Fallback to CORS Proxy (Localhost / Direct)
      console.log(`⚠️ Using Proxy Fallback (Attempt ${attemptNumber})...`);
      
      // 1. Get Access Token via Proxy
      const authUrl = `${PROXY_URL}${encodeURIComponent("https://api.qikink.com/oauth/token")}`;
      const authResponse = await fetch(authUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grant_type: "client_credentials",
          client_id: clientId,
          client_secret: clientSecret,
          scope: "*"
        })
      });

      if (!authResponse.ok) {
        throw new Error(`Auth Failed: ${authResponse.statusText}`);
      }

      const authData = await authResponse.json();
      const token = authData.access_token;

      // 2. Create Order via Proxy
      const orderUrl = `${PROXY_URL}${encodeURIComponent("https://api.qikink.com/v1/orders")}`;
      const orderResponse = await fetch(orderUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
         const msg = orderData.message || (orderData.errors ? JSON.stringify(orderData.errors) : "Failed to create order");
         throw new Error(msg);
      }

      return orderData.order_id || `QK-PROXY-${Date.now()}`;

    } catch (error: any) {
      throw new Error(error.message || "Network Error: Could not connect to Qikink.");
    }
  };

  // --- Main Execution with Retry Logic ---
  try {
    return await attemptSync(1);
  } catch (firstError: any) {
    console.warn(`⚠️ Sync Attempt 1 Failed: ${firstError.message}. Retrying in ${RETRY_DELAY_MS/1000}s...`);
    
    // Wait for the delay
    await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));

    try {
      return await attemptSync(2);
    } catch (secondError: any) {
      console.error(`❌ Sync Failed after 2 attempts.`);
      throw secondError;
    }
  }
};