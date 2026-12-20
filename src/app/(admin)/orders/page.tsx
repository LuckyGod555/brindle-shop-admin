"use client";

import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { format, subDays } from "date-fns";
import { Download, Lock, MapPin, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DataTable, Pagination } from "@/components/data-table";
import { OrderStatusBadge } from "@/components/status";
import { Card, Dialog, Field, Input, PageHeader, Select, Button } from "@/components/ui";
import { downloadCsv } from "@/lib/csv";
import { can } from "@/lib/permissions";
import { useCurrentUser, useStore } from "@/lib/store";
import { orderStatuses, type Order, type OrderStatus } from "@/lib/types";
import { cn, formatMoney } from "@/lib/utils";

const periods = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
] as const;

export default function OrdersPage() {
  const orders = useStore((s) => s.orders);
  const setOrderStatus = useStore((s) => s.setOrderStatus);
  const canUpdate = can(useCurrentUser()?.role, "order:update");

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [period, setPeriod] = useState<string>("30");
  const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }]);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = orders.find((o) => o.id === openId) ?? null;

  // Orders within the period (status counts are shown for this set)
  const inPeriod = useMemo(() => {
    const from = subDays(new Date(), Number(period)).toISOString();
    return orders.filter((o) => o.createdAt >= from);
  }, [orders, period]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: inPeriod.length };
    for (const o of inPeriod) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [inPeriod]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, "");
    return inPeriod.filter(
      (o) =>
        (status === "all" || o.status === status) &&
        (!q || String(o.number).includes(q) || o.customer.name.toLowerCase().includes(q) || o.customer.email.includes(q)),
    );
  }, [inPeriod, query, status]);

  const columns = useMemo<ColumnDef<Order>[]>(
    () => [
      { accessorKey: "number", header: "Order", cell: ({ getValue }) => <span className="font-medium">#{getValue<number>()}</span>, meta: { className: "w-19 sm:w-24" } },
      {
        id: "customer",
        accessorFn: (o) => o.customer.name,
        header: "Customer",
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.customer.name}</p>
            <p className="hidden text-xs text-slate-500 sm:block">{row.original.customer.email}</p>
          </div>
        ),
        meta: { grow: true },
      },
      {
        accessorKey: "createdAt",
        header: "Date",
        cell: ({ getValue }) => <span className="text-slate-500">{format(new Date(getValue<string>()), "MMM d, HH:mm")}</span>,
        meta: { className: "hidden w-32 md:table-cell" },
      },
      {
        id: "items",
        accessorFn: (o) => o.items.reduce((s, i) => s + i.qty, 0),
        header: "Items",
        meta: { className: "hidden w-20 xl:table-cell" },
      },
      { accessorKey: "status", header: "Status", cell: ({ getValue }) => <OrderStatusBadge status={getValue<OrderStatus>()} />, meta: { className: "w-22 sm:w-28" } },
      { accessorKey: "total", header: "Total", cell: ({ getValue }) => <span className="font-medium tabular-nums">{formatMoney(getValue<number>())}</span>, meta: { className: "w-22 text-right sm:w-28" } },
    ],
    [],
  );

  // TanStack Table is not React-Compiler-safe; the compiler is off in this project.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filtered,
    columns,
    getRowId: (o) => o.id,
    state: { sorting },
    onSortingChange: setSorting,
    autoResetPageIndex: true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <>
      <PageHeader
        title="Orders"
        description="Click an order to see details and update its status."
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              downloadCsv(
                "orders.csv",
                table.getSortedRowModel().rows.map(({ original: o }) => ({
                  Order: o.number,
                  Date: format(new Date(o.createdAt), "yyyy-MM-dd HH:mm"),
                  Customer: o.customer.name,
                  Email: o.customer.email,
                  Status: o.status,
                  Total: o.total,
                })),
              )
            }
          >
            <Download className="size-4" /> Export CSV
          </Button>
        }
      />

      {/* Status tabs */}
      <div className="mb-4">
        <div role="tablist" aria-label="Order status" className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
          {(["all", ...orderStatuses] as const).map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={status === s}
              onClick={() => setStatus(s)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap capitalize transition",
                status === s ? "bg-white shadow-sm dark:bg-slate-900" : "text-slate-500 hover:text-slate-900 dark:hover:text-white",
              )}
            >
              {s}
              <span className="inline-flex h-5 min-w-6 items-center justify-center rounded-full bg-slate-200 px-1.5 text-[11px] leading-none font-semibold text-slate-600 tabular-nums dark:bg-slate-700 dark:text-slate-300">{counts[s] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by order #, customer or email…" className="pl-9" aria-label="Search orders" />
          </div>
          <Select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period" className="sm:w-44">
            {periods.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
        </div>
        <DataTable table={table} onRowClick={(o) => setOpenId(o.id)} />
        <Pagination table={table} />
      </Card>

      <Dialog open={!!open} onClose={() => setOpenId(null)} side="right" title={open ? `Order #${open.number}` : ""} description={open ? format(new Date(open.createdAt), "EEEE, MMM d yyyy 'at' HH:mm") : undefined}>
        {open && (
          <div className="space-y-6">
            <Field label="Status" htmlFor="order-status">
              {canUpdate ? (
                <Select
                  id="order-status"
                  value={open.status}
                  onChange={(e) => {
                    const next = e.target.value as OrderStatus;
                    setOrderStatus(open.id, next);
                    toast.success(`Order #${open.number} marked as ${next}`);
                  }}
                >
                  {orderStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s[0].toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </Select>
              ) : (
                <div className="flex items-center gap-2">
                  <OrderStatusBadge status={open.status} />
                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    <Lock className="size-3" /> Viewers can’t change status
                  </span>
                </div>
              )}
            </Field>

            <section>
              <h3 className="text-sm font-medium">Customer</h3>
              <div className="mt-2 rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
                <p className="font-medium">{open.customer.name}</p>
                <p className="text-slate-500">{open.customer.email}</p>
                <p className="mt-1 flex items-center gap-1 text-slate-500">
                  <MapPin className="size-3.5" /> {open.customer.city}
                </p>
              </div>
            </section>

            <section>
              <h3 className="text-sm font-medium">Items</h3>
              <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
                {open.items.map((it, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 p-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{it.name}</span>
                      <span className="text-xs text-slate-500">
                        {it.category} · {it.qty} × {formatMoney(it.price)}
                      </span>
                    </span>
                    <span className="tabular-nums">{formatMoney(it.qty * it.price)}</span>
                  </li>
                ))}
                <li className="flex justify-between p-3 font-semibold">
                  <span>Total</span>
                  <span className="tabular-nums">{formatMoney(open.total)}</span>
                </li>
              </ul>
            </section>
          </div>
        )}
      </Dialog>
    </>
  );
}
