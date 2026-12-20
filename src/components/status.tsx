import type { OrderStatus, ProductStatus, Role } from "@/lib/types";
import { Badge, type Tone } from "./ui";

const orderTone: Record<OrderStatus, Tone> = {
  pending: "amber",
  paid: "blue",
  shipped: "violet",
  delivered: "green",
  cancelled: "slate",
  refunded: "red",
};
const productTone: Record<ProductStatus, Tone> = { active: "green", draft: "amber", archived: "slate" };
const roleTone: Record<Role, Tone> = { admin: "violet", manager: "blue", viewer: "slate" };

export const OrderStatusBadge = ({ status }: { status: OrderStatus }) => <Badge tone={orderTone[status]} className="capitalize">{status}</Badge>;
export const ProductStatusBadge = ({ status }: { status: ProductStatus }) => <Badge tone={productTone[status]} className="capitalize">{status}</Badge>;
export const RoleBadge = ({ role }: { role: Role }) => <Badge tone={roleTone[role]} className="capitalize">{role}</Badge>;

export function StockBadge({ stock }: { stock: number }) {
  if (stock === 0) return <Badge tone="red">Out of stock</Badge>;
  if (stock < 10) return <Badge tone="amber">Low · {stock}</Badge>;
  return <span className="tabular-nums">{stock}</span>;
}
