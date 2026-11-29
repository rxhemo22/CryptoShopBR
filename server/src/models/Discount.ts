import { Schema, model, type HydratedDocument } from "mongoose";

export interface IDiscount {
  code: string;
  type: "percent" | "fixed";
  value: number;
  active: boolean;
  usageCount: number;
  createdAt: Date;
}

const discountSchema = new Schema<IDiscount>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 30 },
    type: { type: String, enum: ["percent", "fixed"], required: true },
    value: { type: Number, required: true, min: 0 },
    active: { type: Boolean, default: true },
    usageCount: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const Discount = model<IDiscount>("Discount", discountSchema);
export type DiscountDoc = HydratedDocument<IDiscount>;
