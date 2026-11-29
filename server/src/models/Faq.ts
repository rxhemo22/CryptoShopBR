import { Schema, model, type HydratedDocument } from "mongoose";

export interface IFaq {
  question: string;
  answer: string;
  sortOrder: number;
}

const faqSchema = new Schema<IFaq>(
  {
    question: { type: String, required: true, trim: true, maxlength: 200 },
    answer: { type: String, required: true, trim: true, maxlength: 2000 },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Faq = model<IFaq>("Faq", faqSchema);
export type FaqDoc = HydratedDocument<IFaq>;
