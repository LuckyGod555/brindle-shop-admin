"use client";

import { endOfDay, format, startOfDay, subDays } from "date-fns";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, DollarSign, Receipt, ShoppingBag, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { OrderStatusBadge, StockBadge } from "@/components/status";
import { Card, PageHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { categories, type Order } from "@/lib/types";
import { cn, delta, formatMoney, formatMoneyCompact, formatNumber } from "@/lib/utils";

const ranges = [7, 30, 90] as const;
const categoryColors = ["#059669", "#0ea5e9", "#8b5cf6", "#f59e0b", "#ec4899", "#64748b"];
const counts = (o: Order) => o.status !== "cancelled" && o.status !== "refunded";

function summarize(orders: Order[]) {
  const valid = orders.filter(counts);
  const revenue = valid.reduce((s, o) => s + o.total, 0);
  return {
    revenue,
    orders: valid.length,
    aov: valid.length ? revenue / valid.length : 0,
    customers: new Set(valid.map((o) => o.customer.email)).size,
  };
}

export default function DashboardPage() {
  const orders = useStore((s) => s.orders);
  const products = useStore((s) => s.products);
  const [range, setRange] = useState<(typeof ranges)[number]>(30);
  // Hovered category in the donut (or its legend): shown in the donut centre instead of a floating tooltip
  const [activeCat, setActiveCat] = useState<number | null>(null);

  const data = useMemo(() => {
    const end = endOfDay(new Date());
    const start = startOfDay(subDays(end, range - 1));
    const prevStart = subDays(start, range);
    const inRange = (o: Order, a: Date, b: Date) => {
      const t = new Date(o.createdAt);
      return t >= a && t <= b;
    };
    const current = orders.filter((o) => inRange(o, start, end));
    const previous = orders.filter((o) => inRange(o, prevStart, subDays(end, range)));

    // Daily revenue series
    const byDay = new Map<string, number>();
    for (let i = 0; i < range; i++) byDay.set(format(subDays(end, range - 1 - i), "yyyy-MM-dd"), 0);
    for (const o of current.filter(counts)) {
      const key = format(new Date(o.createdAt), "yyyy-MM-dd");
      byDay.set(key, (byDay.get(key) ?? 0) + o.total);
    }
    const series = [...byDay].map(([day, revenue]) => ({ day, label: format(new Date(day), "MMM d"), revenue: Math.round(revenue) }));

    // Revenue by category
    const cat = new Map<string, number>(categories.map((c) => [c, 0]));
    for (const o of current.filter(counts)) for (const it of o.items) cat.set(it.category, (cat.get(it.category) ?? 0) + it.qty * it.price);
    const byCategory = [...cat].map(([name, value]) => ({ name, value: Math.round(value) })).sort((a, b) => b.value - a.value);

    return { now: summarize(current), before: summarize(previous), series, byCategory };
  }, [orders, range]);

  const lowStock = useMemo(
    () => products.filter((p) => p.status === "active" && p.stock < 10).sort((a, b) => a.stock - b.stock).slice(0, 5),
    [products],
  );
  const recent = orders.slice(0, 6);
  const categoryTotal = data.byCategory.reduce((s, c) => s + c.value, 0);
  const share = (v: number) => (categoryTotal ? Math.round((v / categoryTotal) * 100) : 0);
  const active = activeCat === null ? null : data.byCategory[activeCat];

  const kpis = [
    { label: "Revenue", icon: DollarSign, value: formatMoney(data.now.revenue), d: delta(data.now.revenue, data.before.revenue) },
    { label: "Orders", icon: ShoppingBag, value: formatNumber(data.now.orders), d: delta(data.now.orders, data.before.orders) },
    { label: "Avg. order value", icon: Receipt, value: formatMoney(data.now.aov), d: delta(data.now.aov, data.before.aov) },
    { label: "Customers", icon: Users, value: formatNumber(data.now.customers), d: delta(data.now.customers, data.before.customers) },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Store performance for the last ${range} days, compared with the previous ${range}.`}
        actions={
          <div role="radiogroup" aria-label="Date range" className="inline-flex rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
            {ranges.map((r) => (
              <button
                key={r}
                role="radio"
                aria-checked={range === r}
                onClick={() => setRange(r)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition",
                  range === r ? "bg-white shadow-sm dark:bg-slate-900" : "text-slate-500 hover:text-slate-900 dark:hover:text-white",
                )}
              >
                {r}d
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, icon: Icon, value, d }) => (
          <Card key={label} className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
              <span className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                <Icon className="size-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">{value}</p>
            {d !== null && (
              <p className={cn("mt-1 flex items-center gap-1 text-sm", d >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
                {d >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                {Math.abs(d).toFixed(1)}%<span className="text-slate-400">vs previous {range}d</span>
              </p>
            )}
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="flex flex-col p-5 xl:col-span-2">
          <h2 className="font-semibold">Revenue</h2>
          <p className="text-sm text-slate-500">Daily, excluding cancelled and refunded orders</p>
          <div className="mt-4 h-72 xl:h-auto xl:min-h-72 xl:flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.series} margin={{ left: -12, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-200 dark:text-slate-800" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#94a3b8" }} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tickFormatter={(v: number) => formatMoneyCompact(v)} tick={{ fontSize: 12, fill: "#94a3b8" }} tickLine={false} axisLine={false} width={64} />
                <Tooltip
                  formatter={(v) => [formatMoney(Number(v)), "Revenue"]}
                  contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13, color: "#0f172a" }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold">Sales by category</h2>
          <p className="text-sm text-slate-500">Share of revenue</p>
          <div className="relative mt-2 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.byCategory}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={80}
                  paddingAngle={2}
                  stroke="none"
                  isAnimationActive={false}
                  onMouseEnter={(_, i) => setActiveCat(i)}
                  onMouseLeave={() => setActiveCat(null)}
                >
                  {data.byCategory.map((c, i) => (
                    <Cell
                      key={c.name}
                      fill={categoryColors[i % categoryColors.length]}
                      fillOpacity={activeCat === null || activeCat === i ? 1 : 0.3}
                      className="cursor-pointer outline-none transition-[fill-opacity]"
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              {active ? (
                <>
                  <span className="max-w-24 truncate text-xs text-slate-500">{active.name}</span>
                  <span className="font-bold">{formatMoneyCompact(active.value)}</span>
                  <span className="text-xs text-slate-500 tabular-nums">{share(active.value)}%</span>
                </>
              ) : (
                <>
                  <span className="text-xs text-slate-500">Total</span>
                  <span className="font-bold">{formatMoneyCompact(categoryTotal)}</span>
                </>
              )}
            </div>
          </div>
          <ul className="mt-4 space-y-1 text-sm">
            {data.byCategory.map((c, i) => (
              <li
                key={c.name}
                className={cn("-mx-2 flex items-center gap-2 rounded-md px-2 py-0.5 transition-colors", activeCat === i && "bg-slate-100 dark:bg-slate-800")}
                onMouseEnter={() => setActiveCat(i)}
                onMouseLeave={() => setActiveCat(null)}
              >
                <span className="size-2.5 rounded-full" style={{ background: categoryColors[i % categoryColors.length] }} />
                <span className="flex-1">{c.name}</span>
                <span className="text-slate-500 tabular-nums">{share(c.value)}%</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="font-semibold">Recent orders</h2>
            <Link href="/orders" className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recent.map((o) => (
                  <tr key={o.id}>
                    <td className="px-5 py-3 font-medium whitespace-nowrap">#{o.number}</td>
                    <td className="px-5 py-3 whitespace-nowrap">{o.customer.name}</td>
                    <td className="hidden px-5 py-3 whitespace-nowrap text-slate-500 sm:table-cell">{format(new Date(o.createdAt), "MMM d, HH:mm")}</td>
                    <td className="px-5 py-3">
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className="px-5 py-3 text-right font-medium tabular-nums">{formatMoney(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-amber-500" />
            <h2 className="font-semibold">Low stock</h2>
          </div>
          {lowStock.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">All active products are well stocked.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="text-xs text-slate-500">{p.sku}</span>
                  </span>
                  <StockBadge stock={p.stock} />
                </li>
              ))}
            </ul>
          )}
          <Link href="/products?stock=low" className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
            Manage inventory
          </Link>
        </Card>
      </div>
    </>
  );
}
