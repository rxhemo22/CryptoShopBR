import { Router } from "express";
import { validateBody } from "../middleware/validate.js";
import { getSettings, saveSettings } from "../models/Settings.js";
import { dropMissingImages } from "../services/images.js";
import { parseHome } from "../utils/homeContent.js";
import { error, success } from "../utils/response.js";
import { settingsSchema, type SettingsInput } from "../validators/settings.js";

const router = Router(); // mounted behind the admin guard in app.ts

router.get("/", async (_req, res) => {
  success(res, await getSettings());
});

// PUT /api/admin/settings  -- fields you leave out keep their stored value
router.put("/", validateBody(settingsSchema), async (req, res) => {
  const b = req.body as SettingsInput;
  const current = await getSettings();

  let home = current.home;
  if (b.home !== undefined) {
    const parsed = parseHome(b.home);
    if (!parsed.ok) {
      error(res, parsed.error, 400);
      return;
    }
    home = await dropMissingImages(parsed.value);
  }

  success(
    res,
    await saveSettings({
      storeName:
        b.storeName === undefined
          ? current.storeName
          : b.storeName || "TCA Store",
      tagline: b.tagline ?? current.tagline,
      currency: b.currency ?? current.currency,
      contact: b.contact ?? current.contact,
      shippingCents: b.shippingCents ?? current.shippingCents,
      paymentInstructions: b.paymentInstructions ?? current.paymentInstructions,
      ageGateEnabled: b.ageGateEnabled ?? current.ageGateEnabled,
      home,
    }),
  );
});

export default router;
