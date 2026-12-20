"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Dialog, Field, Input, Select } from "@/components/ui";
import type { ProductInput } from "@/lib/store";
import { categories, productStatuses, type Product } from "@/lib/types";

const schema = (takenSkus: Set<string>) =>
  z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}-\d{3,6}$/, "Use the format ABC-1234")
      .refine((v) => !takenSkus.has(v), "This SKU is already used by another product"),
    category: z.enum(categories, { error: "Choose a category" }),
    price: z.number({ error: "Enter a price" }).positive("Price must be greater than 0").max(100_000, "Price looks too high"),
    stock: z.number({ error: "Enter stock quantity" }).int("Stock must be a whole number").min(0, "Stock cannot be negative"),
    status: z.enum(productStatuses),
  });

type FormValues = z.infer<ReturnType<typeof schema>>;

export function ProductFormDialog({
  open,
  onClose,
  product,
  allProducts,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  product: Product | null; // null = create
  allProducts: Product[];
  onSubmit: (values: ProductInput) => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={product ? "Edit product" : "New product"} description={product ? product.sku : "Add an item to the catalog"}>
      {/* Remount the form for each product so defaults reset cleanly */}
      {open && <ProductForm key={product?.id ?? "new"} product={product} allProducts={allProducts} onSubmit={onSubmit} onCancel={onClose} />}
    </Dialog>
  );
}

function ProductForm({
  product,
  allProducts,
  onSubmit,
  onCancel,
}: {
  product: Product | null;
  allProducts: Product[];
  onSubmit: (values: ProductInput) => void;
  onCancel: () => void;
}) {
  const taken = new Set(allProducts.filter((p) => p.id !== product?.id).map((p) => p.sku));
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema(taken)),
    mode: "onTouched",
    defaultValues: product
      ? { name: product.name, sku: product.sku, category: product.category, price: product.price, stock: product.stock, status: product.status }
      : { name: "", sku: "", category: undefined, price: undefined, stock: 0, status: "draft" },
  });

  const describedBy = (k: keyof FormValues) => (errors[k] ? `pf-${k}-error` : undefined);

  return (
    <form onSubmit={handleSubmit((v) => onSubmit(v))} noValidate className="space-y-4">
      <Field label="Product name" htmlFor="pf-name" error={errors.name?.message}>
        <Input id="pf-name" data-autofocus invalid={!!errors.name} aria-describedby={describedBy("name")} placeholder="Oak Side Table" {...register("name")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="SKU" htmlFor="pf-sku" error={errors.sku?.message} hint="Format: ABC-1234">
          <Input id="pf-sku" invalid={!!errors.sku} aria-describedby={describedBy("sku")} placeholder="FUR-1050" className="uppercase" {...register("sku")} />
        </Field>
        <Field label="Category" htmlFor="pf-category" error={errors.category?.message}>
          <Select id="pf-category" invalid={!!errors.category} aria-describedby={describedBy("category")} defaultValue="" {...register("category")}>
            <option value="" disabled>
              Select…
            </option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Price, USD" htmlFor="pf-price" error={errors.price?.message}>
          <Input id="pf-price" type="number" step="0.01" min="0" inputMode="decimal" invalid={!!errors.price} aria-describedby={describedBy("price")} placeholder="129.99" {...register("price", { valueAsNumber: true })} />
        </Field>
        <Field label="Stock" htmlFor="pf-stock" error={errors.stock?.message}>
          <Input id="pf-stock" type="number" step="1" min="0" inputMode="numeric" invalid={!!errors.stock} aria-describedby={describedBy("stock")} {...register("stock", { valueAsNumber: true })} />
        </Field>
      </div>
      <Field label="Status" htmlFor="pf-status">
        <Select id="pf-status" {...register("status")}>
          {productStatuses.map((s) => (
            <option key={s} value={s}>
              {s[0].toUpperCase() + s.slice(1)}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {product ? "Save changes" : "Create product"}
        </Button>
      </div>
    </form>
  );
}
