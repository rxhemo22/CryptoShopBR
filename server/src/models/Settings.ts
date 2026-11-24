import { Schema, model } from "mongoose";

export interface SettingsDto {
  storeName: string;
  tagline: string;
  currency: string;
  contact: string;
}

const settingsSchema = new Schema({
  key: { type: String, required: true, unique: true },
  storeName: String,
  tagline: String,
  currency: String,
  contact: String,
});

const Settings = model("Settings", settingsSchema);

export async function getSettings(): Promise<SettingsDto> {
  const s = await Settings.findOne({ key: "main" }).lean();
  return {
    storeName: s?.storeName || "Your Store",
    tagline: s?.tagline ?? "",
    currency: s?.currency || "USD",
    contact: s?.contact ?? "",
  };
}

export async function saveSettings(next: SettingsDto): Promise<SettingsDto> {
  await Settings.updateOne({ key: "main" }, { $set: next }, { upsert: true });
  return getSettings();
}
