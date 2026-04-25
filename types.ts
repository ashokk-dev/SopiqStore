
export enum OrderStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  ORDERED = 'ORDERED',
  PROCESSING = 'PROCESSING',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED'
}

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  availableSizes?: string[];
  variants: Record<string, string>; // Maps Size (S, M, L) to Qikink Store SKU
  images: string[];
  category: string;
  stockStatus?: 'in_stock' | 'out_of_stock' | 'low_stock';
  badge?: string;
}

export interface Customer {
  name: string;
  email: string;
  phone: string;
  address_line1: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string; // The resolved specific SKU for the variant purchased
  quantity: number;
  price: number;
  imageUrl: string; // Snapshot of the specific image variant bought
  size?: string;
}

export interface Order {
  id: string;
  customer: Customer;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  date: string; // YYYY-MM-DD for grouping/charts
  createdAt: string; // ISO Timestamp for exact display
  qikinkOrderId?: string;
  paymentMethod: 'COD' | 'PREPAID';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED';
  // Tracking Info
  trackingNumber?: string;
  courier?: string;
  trackingUrl?: string;
}

export interface AIContentResult {
  title: string;
  description: string;
  tags: string[];
}

export interface CartItem extends OrderItem {
  cartId: string;
}