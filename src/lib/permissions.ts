import type { Role } from "./types";

export type Action =
  | "product:create"
  | "product:update"
  | "product:delete"
  | "order:update"
  | "team:view"
  | "team:manage";

const matrix: Record<Role, readonly Action[]> = {
  admin: ["product:create", "product:update", "product:delete", "order:update", "team:view", "team:manage"],
  manager: ["product:create", "product:update", "order:update", "team:view"],
  viewer: [],
};

export function can(role: Role | undefined, action: Action) {
  return !!role && matrix[role].includes(action);
}

export const roleInfo: Record<Role, { label: string; description: string }> = {
  admin: { label: "Admin", description: "Full access: products, orders, deletions and team roles." },
  manager: { label: "Manager", description: "Adds and edits products, updates order statuses. Cannot delete." },
  viewer: { label: "Viewer", description: "Read-only access to dashboards, products and orders." },
};
