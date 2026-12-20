export const categories = ["Furniture", "Lighting", "Kitchen", "Textiles", "Decor", "Outdoor"] as const;
export type Category = (typeof categories)[number];

export const productStatuses = ["active", "draft", "archived"] as const;
export type ProductStatus = (typeof productStatuses)[number];

export type Product = {
  id: string;
  name: string;
  sku: string;
  category: Category;
  price: number;
  stock: number;
  status: ProductStatus;
  createdAt: string; // ISO
};

export const orderStatuses = ["pending", "paid", "shipped", "delivered", "cancelled", "refunded"] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export type OrderItem = { productId: string; name: string; category: Category; qty: number; price: number };

export type Order = {
  id: string;
  number: number;
  customer: { name: string; email: string; city: string };
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string; // ISO
};

export const roles = ["admin", "manager", "viewer"] as const;
export type Role = (typeof roles)[number];

export type TeamMember = { id: string; name: string; email: string; role: Role };
