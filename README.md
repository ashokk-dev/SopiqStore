# SopiqStore (PODFlow)

**SopiqStore** is a full-stack Print-on-Demand (POD) e-commerce platform designed to automate operations with **Qikink**. It features a customer-facing storefront and a comprehensive merchant dashboard.

## 🚀 Features

### 🛒 StoreFront
- **Modern UI:** Built with React & Tailwind CSS.
- **Cart & Checkout:** Local storage cart with Razorpay payment integration.
- **Real-time Order Tracking:** Users can track status via Order ID.

### ⚡ Merchant Dashboard
- **Analytics:** Visual charts for revenue and sales trends.
- **Product Management:** Add/Edit products with variants (Size S-XXL).
- **Gemini AI Integration:** Auto-generate product titles, descriptions, and SEO tags.
- **Qikink Automation:** One-click sync to push orders to Qikink for fulfillment.

## 🛠️ Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, Recharts.
- **Backend:** Netlify Functions (Serverless Node.js).
- **Database:** Firebase Firestore (Real-time) + LocalStorage fallback.
- **AI:** Google Gemini API (via `@google/genai`).
- **Payments:** Razorpay.

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/sopiqstore.git
   cd sopiqstore
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run Locally**
   ```bash
   npm run dev
   ```

## 🔑 Configuration (Admin Settings)

Once the app is running, navigate to the **Admin Dashboard** (Login: `admin123`) and go to **Settings** to configure your API keys:

- **Razorpay Key ID:** For payments.
- **Qikink Client ID/Secret:** For order automation.
- **Gemini API Key:** For AI content generation.

*Note: Keys are stored securely in your browser's LocalStorage.*

## ☁️ Deployment

This project is configured for **Netlify**.

1. Connect your GitHub repo to Netlify.
2. Netlify will detect the `netlify.toml` file.
3. **Environment Variables (Netlify Dashboard):**
   - `ADMIN_PASSWORD`: Custom password for the dashboard (default: `admin123`).
   - `VITE_FIREBASE_API_KEY`: (Optional) For Firebase persistence.

## 📄 License

MIT License.
