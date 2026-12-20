"use client";

import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import { format } from "date-fns";
import { Download, Lock, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { toast } from "sonner";
import { DataTable, Pagination } from "@/components/data-table";
import { ProductStatusBadge, StockBadge } from "@/components/status";
import { Button, Card, ConfirmDialog, Input, PageHeader, Select } from "@/components/ui";
import { downloadCsv } from "@/lib/csv";
import { can } from "@/lib/permissions";
import { useCurrentUser, useStore, type ProductInput } from "@/lib/store";
import { categories, productStatuses, type Product } from "@/lib/types";
import { formatMoney } from "@/lib/utils";
import { ProductFormDialog } from "./product-form";

type StockFilter = "all" | "in" | "low" | "out";

export default function ProductsPage() {
  return (
    <Suspense>
      <Products />
    </Suspense>
  );
}

function Products() {
  const params = useSearchParams();
  const products = useStore((s) => s.products);
  const { addProduct, updateProduct, deleteProducts } = useStore();
  const role = useCurrentUser()?.role;
  const canCreate = can(role, "product:create");
  const canEdit = can(role, "product:update");
  const canDelete = can(role, "product:delete");

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [stock, setStock] = useState<StockFilter>(() => (["in", "low", "out"].includes(params.get("stock") ?? "") ? (params.get("stock") as StockFilter) : "all"));
  const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<string[] | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
        (category === "all" || p.category === category) &&
        (status === "all" || p.status === status) &&
        (stock === "all" || (stock === "out" ? p.stock === 0 : stock === "low" ? p.stock > 0 && p.stock < 10 : p.stock >= 10)),
    );
  }, [products, query, category, status, stock]);

  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      ...(canDelete
        ? [
            {
              id: "select",
              enableSorting: false,
              header: ({ table }) => (
                <input
                  type="checkbox"
                  aria-label="Select all on this page"
                  className="size-4 accent-brand-600"
                  checked={table.getIsAllPageRowsSelected()}
                  ref={(el) => {
                    if (el) el.indeterminate = table.getIsSomePageRowsSelected();
                  }}
                  onChange={table.getToggleAllPageRowsSelectedHandler()}
                />
              ),
              cell: ({ row }) => (
                <input
                  type="checkbox"
                  aria-label={`Select ${row.original.name}`}
                  className="size-4 accent-brand-600"
                  checked={row.getIsSelected()}
                  onChange={row.getToggleSelectedHandler()}
                  onClick={(e) => e.stopPropagation()}
                />
              ),
              meta: { className: "w-11" },
            } satisfies ColumnDef<Product>,
          ]
        : []),
      {
        accessorKey: "name",
        header: "Product",
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.name}</p>
            <p className="text-xs text-slate-500">{row.original.sku}</p>
          </div>
        ),
        meta: { grow: true },
      },
      { accessorKey: "category", header: "Category", meta: { className: "hidden w-28 md:table-cell lg:hidden xl:table-cell" } },
      { accessorKey: "price", header: "Price", cell: ({ getValue }) => <span className="tabular-nums">{formatMoney(getValue<number>())}</span>, meta: { className: "w-24 text-right" } },
      { accessorKey: "stock", header: "Stock", cell: ({ getValue }) => <StockBadge stock={getValue<number>()} />, meta: { className: "w-30" } },
      { accessorKey: "status", header: "Status", cell: ({ getValue }) => <ProductStatusBadge status={getValue<Product["status"]>()} />, meta: { className: "hidden w-26 sm:table-cell" } },
      {
        accessorKey: "createdAt",
        header: "Added",
        cell: ({ getValue }) => <span className="text-slate-500">{format(new Date(getValue<string>()), "MMM d, yyyy")}</span>,
        meta: { className: "hidden w-30 xl:table-cell" },
      },
      ...(canEdit || canDelete
        ? [
            {
              id: "actions",
              header: () => <span className="sr-only">Actions</span>,
              enableSorting: false,
              cell: ({ row }) => (
                <div className="flex justify-end gap-1">
                  {canEdit && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${row.original.name}`}
                      onClick={() => {
                        setEditing(row.original);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  )}
                  {canDelete && (
                    <Button variant="ghost" size="icon" aria-label={`Delete ${row.original.name}`} className="hover:text-red-600" onClick={() => setToDelete([row.original.id])}>
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              ),
              meta: { className: "w-26 text-right" },
            } satisfies ColumnDef<Product>,
          ]
        : []),
    ],
    [canDelete, canEdit],
  );

  // TanStack Table is not React-Compiler-safe; the compiler is off in this project.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filtered,
    columns,
    getRowId: (p) => p.id,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    enableRowSelection: canDelete,
    autoResetPageIndex: true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const selectedIds = Object.keys(rowSelection).filter((id) => filtered.some((p) => p.id === id));
  const hasFilters = query || category !== "all" || status !== "all" || stock !== "all";

  const save = (values: ProductInput) => {
    if (editing) {
      updateProduct(editing.id, values);
      toast.success(`“${values.name}” updated`);
    } else {
      addProduct(values);
      toast.success(`“${values.name}” created`);
    }
    setFormOpen(false);
  };

  return (
    <>
      <PageHeader
        title="Products"
        description={`${products.length} products in the catalog`}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() =>
                downloadCsv(
                  "products.csv",
                  table.getSortedRowModel().rows.map(({ original: p }) => ({ SKU: p.sku, Name: p.name, Category: p.category, Price: p.price, Stock: p.stock, Status: p.status })),
                )
              }
            >
              <Download className="size-4" /> Export CSV
            </Button>
            {canCreate ? (
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="size-4" /> Add product
              </Button>
            ) : (
              <span className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-slate-100 px-3 text-sm text-slate-500 dark:bg-slate-800">
                <Lock className="size-4" /> Read-only access
              </span>
            )}
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 xl:flex-row xl:items-center dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or SKU…" className="pl-9" aria-label="Search products" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:flex">
            <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category" className="xl:w-40">
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className="xl:w-36">
              <option value="all">All statuses</option>
              {productStatuses.map((s) => (
                <option key={s} value={s}>
                  {s[0].toUpperCase() + s.slice(1)}
                </option>
              ))}
            </Select>
            <Select value={stock} onChange={(e) => setStock(e.target.value as StockFilter)} aria-label="Filter by stock" className="xl:w-36">
              <option value="all">Any stock</option>
              <option value="in">In stock</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
            </Select>
          </div>
          {hasFilters && (
            <Button
              variant="ghost"
              onClick={() => {
                setQuery("");
                setCategory("all");
                setStatus("all");
                setStock("all");
              }}
            >
              <X className="size-4" /> Clear
            </Button>
          )}
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-brand-50/60 px-4 py-2.5 text-sm dark:border-slate-800 dark:bg-brand-500/5">
            <span>
              <strong>{selectedIds.length}</strong> selected
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setRowSelection({})}>
                Deselect
              </Button>
              <Button variant="danger" size="sm" onClick={() => setToDelete(selectedIds)}>
                <Trash2 className="size-4" /> Delete selected
              </Button>
            </div>
          </div>
        )}

        {/* With row actions the table needs ~32rem; below that it scrolls instead of squeezing the fixed columns */}
        <DataTable table={table} className={canEdit || canDelete ? "min-w-lg" : undefined} />
        <Pagination table={table} />
      </Card>

      <ProductFormDialog open={formOpen} onClose={() => setFormOpen(false)} product={editing} allProducts={products} onSubmit={save} />

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          deleteProducts(toDelete);
          setRowSelection({});
          toast.success(toDelete.length === 1 ? "Product deleted" : `${toDelete.length} products deleted`);
        }}
        title={toDelete && toDelete.length > 1 ? `Delete ${toDelete.length} products?` : "Delete product?"}
        description="Deleted products disappear from the catalog. Existing orders keep their line items. You can restore everything with “Reset demo data”."
      />
    </>
  );
}
