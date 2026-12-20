import { subDays, subHours } from "date-fns";
import { categories, type Category, type Order, type OrderStatus, type Product, type ProductStatus, type TeamMember } from "./types";

/** Small deterministic PRNG so every reset produces the same shop. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const catalog: Record<Category, { nouns: string[]; price: [number, number] }> = {
  Furniture: { nouns: ["Lounge Chair", "Side Table", "Bookshelf", "Bench", "Desk", "Stool", "Sideboard", "Coffee Table"], price: [89, 899] },
  Lighting: { nouns: ["Pendant Lamp", "Floor Lamp", "Table Lamp", "Wall Sconce", "String Lights", "Desk Lamp"], price: [29, 349] },
  Kitchen: { nouns: ["Chef Knife", "Dutch Oven", "Cutting Board", "Pour-Over Set", "Spice Rack", "Mixing Bowls", "Tea Kettle"], price: [19, 289] },
  Textiles: { nouns: ["Linen Throw", "Wool Rug", "Cushion Cover", "Duvet Set", "Bath Towels", "Table Runner"], price: [24, 459] },
  Decor: { nouns: ["Ceramic Vase", "Wall Mirror", "Planter", "Candle Set", "Art Print", "Wall Clock"], price: [15, 219] },
  Outdoor: { nouns: ["Garden Chair", "Lantern", "Hammock", "Fire Pit", "Planter Box", "Parasol"], price: [35, 649] },
};
const adjectives = ["Oak", "Nordic", "Terra", "Halden", "Marlow", "Juniper", "Ashby", "Coast", "Fjord", "Willow", "Basalt", "Cedar", "Ember"];
const firstNames = ["Olivia", "Liam", "Emma", "Noah", "Ava", "Lucas", "Mia", "Ethan", "Sofia", "Mason", "Isla", "Leo", "Chloe", "Owen", "Zoe", "Elijah", "Nora", "Caleb", "Aria", "Henry", "Maya", "Jack", "Lena", "Ryan"];
const lastNames = ["Smith", "Garcia", "Nguyen", "Patel", "Brown", "Kowalski", "Martin", "Rossi", "Silva", "Kim", "Murphy", "Novak", "Fischer", "Dubois", "Haddad", "Larsen", "Walker", "Costa"];
const cities = ["Austin", "Denver", "Seattle", "Chicago", "Boston", "Portland", "Miami", "Toronto", "Atlanta", "San Diego", "Brooklyn", "Phoenix"];

export function seedData(now = new Date()) {
  const rnd = mulberry32(42);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
  const between = (min: number, max: number) => min + rnd() * (max - min);

  // --- Products
  const products: Product[] = [];
  const used = new Set<string>();
  let n = 1;
  for (const category of categories) {
    const { nouns, price } = catalog[category];
    for (let i = 0; i < 8; i++) {
      let name: string;
      do name = `${pick(adjectives)} ${pick(nouns)}`;
      while (used.has(name));
      used.add(name);
      const r = rnd();
      const status: ProductStatus = r < 0.82 ? "active" : r < 0.93 ? "draft" : "archived";
      const stockRoll = rnd();
      products.push({
        id: `p${n}`,
        name,
        sku: `${category.slice(0, 3).toUpperCase()}-${String(1000 + n)}`,
        category,
        price: Math.round(between(price[0], price[1])) - 0.01,
        stock: stockRoll < 0.12 ? 0 : stockRoll < 0.25 ? Math.floor(between(1, 10)) : Math.floor(between(10, 180)),
        status,
        createdAt: subDays(now, Math.floor(between(30, 400))).toISOString(),
      });
      n++;
    }
  }

  // --- Orders: 90 days, upward trend, busier weekends
  const sellable = products.filter((p) => p.status !== "draft");
  const orders: Order[] = [];
  let number = 10001;
  for (let day = 89; day >= 0; day--) {
    const date = subDays(now, day);
    const weekend = [0, 6].includes(date.getDay());
    const trend = 1 + (89 - day) / 120;
    const count = Math.round(between(5, 11) * trend * (weekend ? 1.35 : 1));
    for (let k = 0; k < count; k++) {
      const lines = rnd() < 0.6 ? 1 : rnd() < 0.8 ? 2 : 3;
      const items = Array.from({ length: lines }, () => {
        const p = pick(sellable);
        return { productId: p.id, name: p.name, category: p.category, qty: rnd() < 0.8 ? 1 : 2, price: p.price };
      });
      const total = Math.round(items.reduce((s, i) => s + i.qty * i.price, 0) * 100) / 100;
      const r = rnd();
      let status: OrderStatus;
      if (r < 0.04) status = "cancelled";
      else if (r < 0.06) status = "refunded";
      else if (day > 10) status = "delivered";
      else if (day > 4) status = rnd() < 0.5 ? "shipped" : "delivered";
      else if (day > 1) status = rnd() < 0.6 ? "paid" : "shipped";
      else status = rnd() < 0.55 ? "pending" : "paid";
      const first = pick(firstNames);
      const last = pick(lastNames);
      orders.push({
        id: `o${number}`,
        number,
        customer: { name: `${first} ${last}`, email: `${first}.${last}@example.com`.toLowerCase(), city: pick(cities) },
        items,
        total,
        status,
        createdAt: subHours(date, Math.floor(between(0, 23))).toISOString(),
      });
      number++;
    }
  }
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const team: TeamMember[] = [
    { id: "u1", name: "Alex Morgan", email: "alex@brindle.example", role: "admin" },
    { id: "u2", name: "Priya Shah", email: "priya@brindle.example", role: "manager" },
    { id: "u3", name: "Tom Becker", email: "tom@brindle.example", role: "viewer" },
    { id: "u4", name: "Jade Wilson", email: "jade@brindle.example", role: "manager" },
  ];

  return { products, orders, team };
}
