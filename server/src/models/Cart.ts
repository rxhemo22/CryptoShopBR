import { Schema, model, type HydratedDocument } from "mongoose";

export interface ICart {
  sessionId: string;
  items: { productId: string; qty: number }[];
  expiresAt: Date;
}

const cartSchema = new Schema<ICart>(
  {
    sessionId: { type: String, required: true, unique: true },
    items: [{ productId: String, qty: Number, _id: false }],
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Cart = model<ICart>("Cart", cartSchema);
export type CartDoc = HydratedDocument<ICart>;
