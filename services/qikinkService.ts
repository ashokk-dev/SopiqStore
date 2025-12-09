import { Order } from "../types";

/**
 * QIKINK API SERVICE (NETLIFY LIVE MODE)
 * 
 * Documentation: https://qikink.com/api/docs
 */

const PROXY_URL = "https://corsproxy.io/?";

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

  console.log(`🚀 Starting Sync for Order ${order.id}`);

  // DETECT ENVIRONMENT
  const isLiveEnvironment = window.location.hostname.includes('netlify.app');

  try {
    // --- STRATEGY 1: PRODUCTION BACKEND (NETLIFY) ---
    // If we are on the live site, we MUST use the backend function.
    if (isLiveEnvironment) {
      console.log("🌍 Environment: Live (Netlify). Calling Backend Function...");
      
      const response = await fetch('/.netlify/functions/qikink', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          clientSecret,
          orderData: payload
        })
      });

      // Handle Deployment Errors (404 = Function not found)
      if (response.status === 404) {
        throw new Error("Deployment Error: Backend function not found. Please ensure 'netlify.toml' is present in your repository and 'functions' directory is set to 'api'.");
      }

      // Handle Server Errors (500 = Script crash)
      if (response.status === 500) {
        const errorText = await response.text();
        throw new Error(`Server Error (500): ${errorText}`);
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || "Qikink API rejected the order.");
      }

      return data.order_id || `QK-LIVE-${Date.now()}`;
    } 
    
    // --- STRATEGY 2: LOCAL DEV FALLBACK (PROXY) ---
    // Only use this if we are NOT on the live site
    else {
      console.log("💻 Environment: Localhost. Using Proxy Fallback...");
      
      // 1. Authenticate via Proxy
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
        throw new Error(`Auth Failed (Proxy): ${authResponse.statusText}`);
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
         throw new Error(orderData.message || "Failed to create order via Proxy");
      }

      return orderData.order_id || `QK-PROXY-${Date.now()}`;
    }

  } catch (error: any) {
    console.error("❌ Sync Error Detail:", error);
    throw new Error(error.message || "Network Error: Could not connect to Qikink.");
  }
};