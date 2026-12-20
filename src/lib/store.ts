"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { seedData } from "./seed";
import type { Order, OrderStatus, Product, Role, TeamMember } from "./types";
import { uid } from "./utils";

export type ProductInput = Omit<Product, "id" | "createdAt">;

type State = {
  products: Product[];
  orders: Order[];
  team: TeamMember[];
  sessionUserId: string | null;
  seeded: boolean;
};

type Actions = {
  ensureSeeded: () => void;
  resetDemo: () => void;
  signIn: (userId: string) => void;
  signOut: () => void;
  addProduct: (input: ProductInput) => Product;
  updateProduct: (id: string, input: ProductInput) => void;
  deleteProducts: (ids: string[]) => void;
  setOrderStatus: (id: string, status: OrderStatus) => void;
  addMember: (m: Omit<TeamMember, "id">) => void;
  setMemberRole: (id: string, role: Role) => void;
  removeMember: (id: string) => void;
};

const empty: State = { products: [], orders: [], team: [], sessionUserId: null, seeded: false };

/**
 * All demo data lives in the browser (localStorage), so the deployed demo needs no backend.
 * Hydration is manual (see StoreHydrator) to keep server and client renders identical.
 */
export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...empty,
      ensureSeeded: () => {
        if (!get().seeded) set({ ...seedData(), seeded: true });
      },
      resetDemo: () => set((s) => ({ ...seedData(), seeded: true, sessionUserId: s.sessionUserId })),
      signIn: (userId) => set({ sessionUserId: userId }),
      signOut: () => set({ sessionUserId: null }),

      addProduct: (input) => {
        const product: Product = { ...input, id: `p_${uid()}`, createdAt: new Date().toISOString() };
        set((s) => ({ products: [product, ...s.products] }));
        return product;
      },
      updateProduct: (id, input) => set((s) => ({ products: s.products.map((p) => (p.id === id ? { ...p, ...input } : p)) })),
      deleteProducts: (ids) => set((s) => ({ products: s.products.filter((p) => !ids.includes(p.id)) })),

      setOrderStatus: (id, status) => set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, status } : o)) })),

      addMember: (m) => set((s) => ({ team: [...s.team, { ...m, id: `u_${uid()}` }] })),
      setMemberRole: (id, role) => set((s) => ({ team: s.team.map((m) => (m.id === id ? { ...m, role } : m)) })),
      removeMember: (id) => set((s) => ({ team: s.team.filter((m) => m.id !== id) })),
    }),
    {
      name: "brindle-admin",
      // Bump when the seed changes: older saved data is dropped and regenerated
      version: 2,
      migrate: () => ({ ...empty }) as State & Actions,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);

/** The signed-in team member (null when signed out or removed). */
export const useCurrentUser = () =>
  useStore((s) => s.team.find((m) => m.id === s.sessionUserId) ?? null);
