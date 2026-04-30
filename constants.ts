import { Order, OrderStatus, Product } from './types';

export const PRODUCT_CATEGORIES = [
  "T-Shirts",
  "Hoodies",
  "Men's Clothing",
  "Women's Clothing",
  "Kids",
  "Accessories",
  "Mugs",
  "Hats"
];

// Helper to get dates relative to today (Local Time YYYY-MM-DD)
// This is critical for chart alignment in the Dashboard
const getDaysAgo = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toLocaleDateString('en-CA'); 
};

// Mock Products simulating a POD inventory connected to Qikink
export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'p1',
    title: 'Code Sleep Repeat Tee',
    description: 'Premium cotton t-shirt for developers. High quality print, comfortable fit.',
    price: 499,
    variants: {
      'XS': 'TS-BLK-XS-001',
      'S': 'TS-BLK-S-001',
      'M': 'TS-BLK-M-001',
      'L': 'TS-BLK-L-001',
      'XL': 'TS-BLK-XL-001',
      'XXL': 'TS-BLK-XXL-001'
    },
    images: ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800'],
    category: 'T-Shirts'
  },
  {
    id: 'p2',
    title: 'Future AI Overlord Hoodie',
    description: 'Warm hoodie with futuristic graphic. Perfect for winter coding sessions.',
    price: 1299,
    variants: {
      'XS': 'HD-NVY-XS-002',
      'S': 'HD-NVY-S-002',
      'M': 'HD-NVY-M-002',
      'L': 'HD-NVY-L-002',
      'XL': 'HD-NVY-XL-002',
      'XXL': 'HD-NVY-XXL-002'
    },
    images: ['https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&q=80&w=800'],
    category: 'Hoodies'
  },
  {
    id: 'p3',
    title: 'Minimalist Coffee Mug',
    description: 'Ceramic mug for your morning brew. Dishwasher and microwave safe.',
    price: 299,
    variants: {
      'S': 'MG-WHT-STD-003',
      'M': 'MG-WHT-STD-003',
      'L': 'MG-WHT-STD-003',
      'XL': 'MG-WHT-STD-003',
      'XXL': 'MG-WHT-STD-003'
    },
    images: ['https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&q=80&w=800'],
    category: 'Mugs'
  },
  {
    id: 'p4',
    title: 'Urban Explorer Tote',
    description: 'Durable canvas tote bag for your daily essentials. Eco-friendly material.',
    price: 399,
    variants: {
      'S': 'TB-CNV-004',
      'M': 'TB-CNV-004',
      'L': 'TB-CNV-004',
      'XL': 'TB-CNV-004',
      'XXL': 'TB-CNV-004'
    },
    images: ['https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=800'],
    category: 'Accessories'
  },
  {
    id: 'p5',
    title: 'Retro Vibe Oversized Tee',
    description: 'Streetwear style oversized t-shirt with retro aesthetic.',
    price: 699,
    variants: {
      'XS': 'TS-OS-XS-005',
      'S': 'TS-OS-S-005',
      'M': 'TS-OS-M-005',
      'L': 'TS-OS-L-005',
      'XL': 'TS-OS-XL-005',
      'XXL': 'TS-OS-XXL-005'
    },
    images: ['https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80&w=800'],
    category: 'Men\'s Clothing'
  },
  {
    id: 'p6',
    title: 'Developer Life Cap',
    description: 'Classic dad hat with embroidered developer logo.',
    price: 349,
    variants: {
      'S': 'CP-BLK-006',
      'M': 'CP-BLK-006',
      'L': 'CP-BLK-006',
      'XL': 'CP-BLK-006',
      'XXL': 'CP-BLK-006'
    },
    images: ['https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&q=80&w=800'],
    category: 'Hats'
  },
  {
    id: 'p7',
    title: 'Cyberpunk City Hoodie',
    description: 'Neon styled graphic hoodie for night owls.',
    price: 1399,
    variants: {
      'XS': 'HD-BLK-XS-007',
      'S': 'HD-BLK-S-007',
      'M': 'HD-BLK-M-007',
      'L': 'HD-BLK-L-007',
      'XL': 'HD-BLK-XL-007',
      'XXL': 'HD-BLK-XXL-007'
    },
    images: ['https://images.unsplash.com/photo-1578632292335-df3abbb0d586?auto=format&fit=crop&q=80&w=800'],
    category: 'Hoodies'
  },
  {
    id: 'p8',
    title: 'Abstract Art Mug',
    description: 'Colorful abstract design on a sturdy ceramic mug.',
    price: 299,
    variants: {
      'S': 'MG-ART-008',
      'M': 'MG-ART-008',
      'L': 'MG-ART-008',
      'XL': 'MG-ART-008',
      'XXL': 'MG-ART-008'
    },
    images: ['https://images.unsplash.com/photo-1533561052604-33d257a6071a?auto=format&fit=crop&q=80&w=800'],
    category: 'Mugs'
  }
];

export const MOCK_ORDERS: Order[] = [
  {
    id: 'ORD-1001',
    date: getDaysAgo(1),
    createdAt: new Date(Date.now() - 86400000).toISOString(), 
    status: OrderStatus.PENDING,
    totalAmount: 499,
    customer: {
      name: 'Rahul Sharma',
      email: 'rahul@example.com',
      phone: '9876543210',
      address_line1: '123, MG Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038'
    },
    items: [
      {
        productId: 'p1',
        productName: 'Code Sleep Repeat Tee',
        sku: 'TS-BLK-M-001',
        quantity: 1,
        price: 499,
        imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800',
        size: 'M'
      }
    ],
    paymentMethod: 'PREPAID',
    paymentStatus: 'PAID'
  },
  {
    id: 'ORD-1002',
    date: getDaysAgo(0),
    createdAt: new Date().toISOString(),
    status: OrderStatus.SHIPPED,
    qikinkOrderId: 'QK-998877',
    totalAmount: 1598,
    courier: 'BlueDart',
    trackingNumber: '776655443322',
    trackingUrl: 'https://www.bluedart.com/track',
    customer: {
      name: 'Priya Singh',
      email: 'priya@example.com',
      phone: '9123456789',
      address_line1: 'Flat 4B, Green Heights',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001'
    },
    items: [
      {
        productId: 'p2',
        productName: 'Future AI Overlord Hoodie',
        sku: 'HD-NVY-L-002',
        quantity: 1,
        price: 1299,
        imageUrl: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&q=80&w=800',
        size: 'L'
      },
      {
        productId: 'p3',
        productName: 'Minimalist Coffee Mug',
        sku: 'MG-WHT-STD-003',
        quantity: 1,
        price: 299,
        imageUrl: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&q=80&w=800'
      }
    ],
    paymentMethod: 'PREPAID',
    paymentStatus: 'PAID'
  }
];