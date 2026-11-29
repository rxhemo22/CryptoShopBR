import { Schema, model } from "mongoose";
import { normalizeHome, type HomeContent } from "../utils/homeContent.js";

export interface SettingsDto {
  storeName: string;
  tagline: string;
  currency: string;
  contact: string;
  shippingCents: number;
  paymentInstructions: string;
  home: HomeContent;
}

const settingsSchema = new Schema({
  key: { type: String, required: true, unique: true },
  storeName: String,
  tagline: String,
  currency: String,
  contact: String,
  shippingCents: Number,
  paymentInstructions: String,
  home: Schema.Types.Mixed,
});

const Settings = model("Settings", settingsSchema);

export async function getSettings(): Promise<SettingsDto> {
  const s = await Settings.findOne({ key: "main" }).lean();
  return {
    storeName: s?.storeName || "TCA Store",
    tagline: s?.tagline ?? "",
    currency: s?.currency || "GBP",
    contact: s?.contact ?? "",
    shippingCents: s?.shippingCents ?? 0,
    paymentInstructions: s?.paymentInstructions ?? "",
    home: normalizeHome(s?.home),
  };
}

export async function saveSettings(next: SettingsDto): Promise<SettingsDto> {
  await Settings.updateOne({ key: "main" }, { $set: next }, { upsert: true });
  return getSettings();
}
