import { Schema, model, type HydratedDocument } from "mongoose";

export interface ICategory {
  name: string;
  slug: string;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Category = model<ICategory>("Category", categorySchema);
export type CategoryDoc = HydratedDocument<ICategory>;

export function toCategoryDto(c: CategoryDoc) {
  return { id: c.id as string, name: c.name, slug: c.slug, sortOrder: c.sortOrder };
}
