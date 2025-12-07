export const handler = async (event, context) => {
  // CORS Headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  // Handle Preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers, 
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  try {
    const body = JSON.parse(event.body);
    const { clientId, clientSecret, orderData } = body;

    if (!clientId || !clientSecret) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Missing Qikink Credentials in Request' })
      };
    }

    // 1. Authenticate
    const authRes = await fetch("https://api.qikink.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
        scope: "*"
      })
    });

    if (!authRes.ok) {
      const errText = await authRes.text();
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: `Authentication Failed: ${errText}` })
      };
    }

    const authData = await authRes.json();
    const token = authData.access_token;

    // 2. Create Order
    const orderRes = await fetch("https://api.qikink.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(orderData)
    });

    const result = await orderRes.json();

    if (!orderRes.ok) {
      return {
        statusCode: orderRes.status,
        headers,
        body: JSON.stringify({ error: result.message || JSON.stringify(result.errors) || "Order Placement Failed" })
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(result)
    };

  } catch (error) {
    console.error("Netlify Function Error:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message || 'Internal Server Error' })
    };
  }
};