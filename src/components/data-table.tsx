"use client";

import { flexRender, type Table } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Select } from "./ui";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    /** Extra classes for th/td, e.g. "hidden md:table-cell" or "text-right" */
    className?: string;
    /** The main column: takes all free width and may wrap, so the other (fixed-width) columns never shift when sorting or paging */
    grow?: boolean;
  }
}

export function DataTable<T>({
  table,
  onRowClick,
  emptyText = "No results match your filters.",
  className,
}: {
  table: Table<T>;
  onRowClick?: (row: T) => void;
  emptyText?: string;
  /** Classes for the <table>, e.g. a min-width so narrow screens scroll instead of squeezing columns */
  className?: string;
}) {
  const rows = table.getRowModel().rows;
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full table-fixed text-left text-sm", className)}>
        <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] text-slate-500 uppercase sm:text-xs dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => {
                const sorted = h.column.getIsSorted();
                return (
                  <th
                    key={h.id}
                    scope="col"
                    aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                    className={cn("px-2 py-3 font-medium whitespace-nowrap first:pl-3 last:pr-3 sm:px-3 sm:first:pl-4 sm:last:pr-4", h.column.columnDef.meta?.className)}
                  >
                    {h.isPlaceholder ? null : h.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={h.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-0.5 uppercase hover:text-slate-900 sm:gap-1 dark:hover:text-white"
                      >
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        {sorted === "asc" ? <ArrowUp className="size-3 sm:size-3.5" /> : sorted === "desc" ? <ArrowDown className="size-3 sm:size-3.5" /> : <ChevronsUpDown className="hidden size-3.5 opacity-40 sm:block" />}
                      </button>
                    ) : (
                      flexRender(h.column.columnDef.header, h.getContext())
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={table.getVisibleLeafColumns().length} className="px-4 py-16 text-center text-slate-500">
                <Inbox className="mx-auto mb-2 size-8 opacity-40" />
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                className={cn(
                  "transition-[background-color] hover:bg-slate-50 dark:hover:bg-slate-800/40",
                  row.getIsSelected() && "bg-brand-50/60 dark:bg-brand-500/5",
                  onRowClick && "cursor-pointer",
                )}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className={cn("px-2 py-3 first:pl-3 last:pr-3 sm:px-3 sm:first:pl-4 sm:last:pr-4", cell.column.columnDef.meta?.grow ? "sm:min-w-36" : "whitespace-nowrap", cell.column.columnDef.meta?.className)}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination<T>({ table }: { table: Table<T> }) {
  const { pageIndex, pageSize } = table.getState().pagination;
  const total = table.getFilteredRowModel().rows.length;
  const from = total === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min(total, (pageIndex + 1) * pageSize);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm sm:flex-row dark:border-slate-800">
      <p className="text-slate-500">
        Showing <span className="font-medium text-slate-900 dark:text-white">{from}–{to}</span> of{" "}
        <span className="font-medium text-slate-900 dark:text-white">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-slate-500">
          <span className="hidden sm:inline">Rows</span>
          <Select value={pageSize} onChange={(e) => table.setPageSize(Number(e.target.value))} className="h-8 w-20" aria-label="Rows per page">
            {[10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </label>
        <Button variant="secondary" size="icon" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page">
          <ChevronLeft className="size-4" />
        </Button>
        <span className="min-w-16 text-center text-slate-500 tabular-nums">
          {table.getPageCount() === 0 ? 0 : pageIndex + 1} / {table.getPageCount()}
        </span>
        <Button variant="secondary" size="icon" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page">
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
