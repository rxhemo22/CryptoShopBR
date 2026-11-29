import { imageIdFromUrl } from "./text.js";

export interface HomeFeature {
  title: string;
  text: string;
  image: string;
}

export interface HomeContent {
  announcement: { enabled: boolean; text: string; link: string };
  hero: {
    headline: string;
    subline: string;
    image: string;
    buttonLabel: string;
  };
  features: HomeFeature[];
  story: { title: string; text: string; image: string };
  instagram: string;
}

export function defaultHome(): HomeContent {
  return {
    announcement: { enabled: false, text: "", link: "" },
    hero: { headline: "", subline: "", image: "", buttonLabel: "Shop now" },
    features: [],
    story: { title: "", text: "", image: "" },
    instagram: "",
  };
}

type Parsed = { ok: true; value: HomeContent } | { ok: false; error: string };

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};

/** Checks every field and whitelists the shape, so nothing unexpected is ever stored. */
export function parseHome(input: unknown): Parsed {
  const errs: string[] = [];

  const str = (v: unknown, max: number, label: string): string => {
    if (v === undefined || v === null) return "";
    if (typeof v !== "string") {
      errs.push(`${label} must be text.`);
      return "";
    }
    const t = v.trim();
    if (t.length > max)
      errs.push(`${label} is too long (max ${max} characters).`);
    return t;
  };
  const link = (v: unknown, label: string): string => {
    const t = str(v, 200, label);
    if (
      t === "" ||
      (t.startsWith("/") && !t.startsWith("//")) ||
      /^https:\/\//i.test(t)
    )
      return t;
    errs.push(`${label} must start with / or https://`);
    return "";
  };
  const img = (v: unknown, label: string): string => {
    const t = str(v, 100, label);
    if (t === "" || imageIdFromUrl(t)) return t;
    errs.push(`${label} must be an uploaded image.`);
    return "";
  };

  const b = obj(input);
  const an = obj(b.announcement);
  const he = obj(b.hero);
  const st = obj(b.story);

  const rawFeatures = Array.isArray(b.features) ? b.features : [];
  if (rawFeatures.length > 6) errs.push("You can have up to 6 features.");
  const features: HomeFeature[] = rawFeatures.slice(0, 6).map((f, i) => {
    const o = obj(f);
    const title = str(o.title, 60, `Feature ${i + 1} title`);
    if (!title) errs.push(`Feature ${i + 1} needs a title.`);
    return {
      title,
      text: str(o.text, 400, `Feature ${i + 1} text`),
      image: img(o.image, `Feature ${i + 1} image`),
    };
  });

  const handle = str(b.instagram, 31, "Instagram handle").replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{0,30}$/.test(handle))
    errs.push(
      "Instagram handle can only use letters, numbers, dots and underscores.",
    );

  const value: HomeContent = {
    announcement: {
      enabled: an.enabled === true,
      text: str(an.text, 140, "Announcement text"),
      link: link(an.link, "Announcement link"),
    },
    hero: {
      headline: str(he.headline, 60, "Headline"),
      subline: str(he.subline, 160, "Subline"),
      image: img(he.image, "Hero image"),
      buttonLabel: str(he.buttonLabel, 24, "Button label") || "Shop now",
    },
    features,
    story: {
      title: str(st.title, 80, "Story title"),
      text: str(st.text, 1200, "Story text"),
      image: img(st.image, "Story image"),
    },
    instagram: handle,
  };

  const first = errs[0];
  return first ? { ok: false, error: first } : { ok: true, value };
}

/** Lenient read for stored data: anything invalid falls back to the defaults instead of breaking the site. */
export function normalizeHome(raw: unknown): HomeContent {
  const r = parseHome(raw ?? {});
  return r.ok ? r.value : defaultHome();
}

/** Every uploaded image the homepage uses (so the cleanup job never deletes them). */
export function homeImages(h: HomeContent): string[] {
  return [
    h.hero.image,
    h.story.image,
    ...h.features.map((f) => f.image),
  ].filter(Boolean);
}
