import { Schema, model, type HydratedDocument } from "mongoose";

export interface ISubscriber {
  email: string;
  token: string; // used in the one-click unsubscribe link
  consentAt: Date;
  createdAt: Date;
}

const subscriberSchema = new Schema<ISubscriber>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    token: { type: String, required: true, unique: true },
    consentAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const Subscriber = model<ISubscriber>("Subscriber", subscriberSchema);
export type SubscriberDoc = HydratedDocument<ISubscriber>;
