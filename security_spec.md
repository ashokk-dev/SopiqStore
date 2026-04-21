# Security Specification - SopiqStore

## Data Invariants
1. Orders must be created with a status of 'PENDING'.
2. Users can create orders without authentication (Guest Checkout).
3. Only authorized administrators (listed in 'admins' collection) can read all orders or update statuses.
4. Products are publicly readable.
5. Only admins can create, update, or delete products.

## The Dirty Dozen (Test Payloads)
1. **Unauthenticated Order Read**: Attempt to list all orders as a visitor. (Expected: Denied)
2. **Malicious Order ID Injection**: Attempt to create an order with a 2MB string as ID. (Expected: Denied)
3. **Price Spoofing**: Attempt to update a product's price as a guest. (Expected: Denied)
4. **Self-Paid Order**: Attempt to create an order with `paymentStatus: 'PAID'` for a COD order. (Expected: Denied by validation)
5. **Status Hijack**: Attempt to update an order status from 'PENDING' to 'DELIVERED' as a guest. (Expected: Denied)
6. **Product Deletion**: Attempt to delete a product as a guest. (Expected: Denied)
7. **Phantom Product Creation**: Attempt to create a product without a price. (Expected: Denied)
8. **Shadow Field Injection**: Attempt to create an order with extra hidden fields (e.g., `bypass: true`). (Expected: Denied)
9. **Identity Spoofing**: Attempt to update an admin document as a non-admin. (Expected: Denied)
10. **Terminal State Break**: Attempt to update an order after it has been cancelled. (Expected: Denied)
11. **Negative Price Order**: Attempt to create an order with a negative totalAmount. (Expected: Denied)
12. **Timestamp Forgery**: Attempt to use a past client timestamp for `createdAt` instead of server time. (Expected: Denied)
