import { Schema, model, type HydratedDocument } from "mongoose";

export interface IProduct {
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  stock: number;
  image: string;
  category: string;
  visible: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const wholeNumber = {
  validator: Number.isInteger,
  message: "{PATH} must be a whole number",
};

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: "", maxlength: 2000 },
    priceCents: {
      type: Number,
      required: true,
      min: 0,
      max: 100_000_000,
      validate: wholeNumber,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      max: 1_000_000,
      validate: wholeNumber,
    },
    image: { type: String, default: "", maxlength: 100 },
    category: { type: String, default: "", trim: true, maxlength: 40 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Product = model<IProduct>("Product", productSchema);
export type ProductDoc = HydratedDocument<IProduct>;

/** Shape the frontend expects (matches front/src/types/models.ts). */
export function toDto(p: ProductDoc) {
  return {
    id: p.id as string,
    slug: p.slug,
    name: p.name,
    description: p.description,
    priceCents: p.priceCents,
    stock: p.stock,
    image: p.image,
    category: p.category ?? "",
    visible: p.visible,
    createdAt: p.createdAt.getTime(),
  };
}
