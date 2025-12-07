
// services/paymentService.ts

/**
 * PAYMENT GATEWAY INTEGRATION GUIDE (Razorpay)
 * 
 * 1. This service initiates the Razorpay Checkout Modal.
 * 2. It requires 'razorpay_key_id' to be set in localStorage (via Admin Settings).
 */

interface PaymentResult {
  success: boolean;
  paymentId?: string;
  error?: string;
}

export const initiatePayment = async (amount: number, currency: string = 'INR'): Promise<PaymentResult> => {
  const keyId = localStorage.getItem('razorpay_key_id');

  if (!keyId) {
    alert("CRITICAL ERROR: Razorpay Key ID is missing.\nPlease login as Admin > Settings and enter your Key ID.");
    return { success: false, error: "Configuration Missing" };
  }

  // Load Razorpay Script if not present (fallback)
  if (!(window as any).Razorpay) {
    return { success: false, error: "Razorpay SDK not loaded. Please refresh." };
  }

  return new Promise((resolve) => {
    const options = {
      key: keyId,
      amount: amount * 100, // Amount in paise
      currency: currency,
      name: "SopiqStore",
      description: "Apparel Order Payment",
      image: "/logo.png",
      handler: function (response: any) {
        // Payment Success
        resolve({
          success: true,
          paymentId: response.razorpay_payment_id
        });
      },
      modal: {
        ondismiss: function() {
          resolve({ success: false, error: "Payment Cancelled by User" });
        }
      },
      prefill: {
        name: "", // Can be filled if we pass customer data to this function
        contact: ""
      },
      theme: {
        color: "#0f3d3e"
      }
    };

    try {
      const rzp1 = new (window as any).Razorpay(options);
      rzp1.on('payment.failed', function (response: any){
          resolve({ success: false, error: response.error.description });
      });
      rzp1.open();
    } catch (err) {
      resolve({ success: false, error: "Failed to open payment gateway." });
    }
  });
};