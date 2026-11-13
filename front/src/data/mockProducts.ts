import type { Category, Product, ProductVariant } from "@/types/models";

// ⚠️ DEMO DATA ONLY.
// Placeholder products with generated placeholder images, used while there
// is no backend. Delete this file once the real API is connected
// (set VITE_USE_MOCKS=false).

const COLORS = {
  black: { name: "Black", hex: "#1f1f1f", ink: "#ffffff" },
  white: { name: "White", hex: "#efeeea", ink: "#333333" },
  grey: { name: "Grey", hex: "#9aa0a6", ink: "#ffffff" },
  navy: { name: "Navy", hex: "#1e2a44", ink: "#ffffff" },
  olive: { name: "Olive", hex: "#5b6b3f", ink: "#ffffff" },
  sand: { name: "Sand", hex: "#d9c9a6", ink: "#4a4030" },
  rust: { name: "Rust", hex: "#b4531f", ink: "#ffffff" },
} as const;

type ColorKey = keyof typeof COLORS;

const VIEWS = ["Front", "Back", "Detail"];

function svgImage(bg: string, ink: string, label: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">` +
    `<rect width="800" height="1000" fill="${bg}"/>` +
    `<path d="M250 250l100-50c30 40 70 40 100 0l100 50 80 120-80 40v380H250V410l-80-40z" ` +
    `fill="none" stroke="${ink}" stroke-opacity="0.35" stroke-width="6"/>` +
    `<text x="400" y="880" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" ` +
    `fill="${ink}" fill-opacity="0.8">${label}</text>` +
    `<text x="400" y="930" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" ` +
    `fill="${ink}" fill-opacity="0.5">DEMO IMAGE</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface Seed {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  basePrice: number; // cents
  compareAtPrice?: number; // cents
  colors: ColorKey[];
  sizes: string[];
  tags: string[];
  featured?: boolean;
  soldOut?: boolean;
  daysAgo: number;
}

function build(seed: Seed): Product {
  const variants: ProductVariant[] = [];
  seed.colors.forEach((c, ci) => {
    seed.sizes.forEach((s, si) => {
      const stock = seed.soldOut
        ? 0
        : (ci + si) % 5 === 4
          ? 0
          : 3 + ((ci * 3 + si * 2) % 9);
      variants.push({
        sku: `${seed.id}-${c}-${s.replace(/\s+/g, "").toUpperCase()}`,
        size: s,
        color: COLORS[c].name,
        colorHex: COLORS[c].hex,
        price: seed.basePrice,
        stock,
      });
    });
  });

  const images = VIEWS.map((view, i) => {
    const color = COLORS[seed.colors[i % seed.colors.length]];
    return {
      url: svgImage(color.hex, color.ink, `${seed.name} - ${view}`),
      alt: `${seed.name}, ${view.toLowerCase()} view`,
    };
  });

  const created = new Date(
    Date.now() - seed.daysAgo * 86_400_000,
  ).toISOString();

  return {
    id: seed.id,
    slug: seed.slug,
    name: seed.name,
    description: seed.description,
    category: seed.category,
    tags: seed.tags,
    images,
    variants,
    basePrice: seed.basePrice,
    compareAtPrice: seed.compareAtPrice,
    isActive: true,
    isFeatured: !!seed.featured,
    createdAt: created,
    updatedAt: created,
  };
}

const CLOTHING = ["S", "M", "L", "XL"];
const WAIST = ["28", "30", "32", "34"];
const ONE_SIZE = ["One size"];

export const mockCategories: Category[] = [
  {
    id: "c1",
    slug: "t-shirts",
    name: "T-shirts",
    description: "Everyday tees",
    isActive: true,
    sortOrder: 1,
  },
  {
    id: "c2",
    slug: "hoodies",
    name: "Hoodies",
    description: "Layers that last",
    isActive: true,
    sortOrder: 2,
  },
  {
    id: "c3",
    slug: "pants",
    name: "Pants",
    description: "Chinos and joggers",
    isActive: true,
    sortOrder: 3,
  },
  {
    id: "c4",
    slug: "jackets",
    name: "Jackets",
    description: "Outerwear",
    isActive: true,
    sortOrder: 4,
  },
  {
    id: "c5",
    slug: "accessories",
    name: "Accessories",
    description: "Finishing touches",
    isActive: true,
    sortOrder: 5,
  },
];

const seeds: Seed[] = [
  {
    id: "p01",
    slug: "essential-tee",
    name: "Essential Tee",
    category: "t-shirts",
    description:
      "A soft midweight cotton tee with a clean, regular fit. The one you reach for every day.",
    basePrice: 2900,
    colors: ["black", "white", "sand", "navy"],
    sizes: CLOTHING,
    tags: ["tee", "cotton", "basic"],
    featured: true,
    daysAgo: 3,
  },
  {
    id: "p02",
    slug: "boxy-heavyweight-tee",
    name: "Boxy Heavyweight Tee",
    category: "t-shirts",
    description:
      "Thick, structured cotton with a roomy boxy cut and a slightly cropped length.",
    basePrice: 3800,
    compareAtPrice: 4500,
    colors: ["black", "olive", "grey"],
    sizes: CLOTHING,
    tags: ["tee", "heavyweight", "boxy"],
    daysAgo: 12,
  },
  {
    id: "p03",
    slug: "long-sleeve-tee",
    name: "Long Sleeve Tee",
    category: "t-shirts",
    description: "The Essential Tee with sleeves. Ribbed cuffs, easy to layer.",
    basePrice: 3400,
    colors: ["white", "navy", "rust"],
    sizes: CLOTHING,
    tags: ["tee", "long sleeve"],
    daysAgo: 25,
  },
  {
    id: "p04",
    slug: "everyday-hoodie",
    name: "Everyday Hoodie",
    category: "hoodies",
    description:
      "Brushed-back fleece, double-lined hood and a kangaroo pocket. Warm without being bulky.",
    basePrice: 7900,
    colors: ["black", "grey", "navy"],
    sizes: CLOTHING,
    tags: ["hoodie", "fleece"],
    featured: true,
    daysAgo: 6,
  },
  {
    id: "p05",
    slug: "zip-hoodie",
    name: "Zip Hoodie",
    category: "hoodies",
    description:
      "Full-zip version of our fleece hoodie with metal hardware and side pockets.",
    basePrice: 8900,
    colors: ["olive", "sand"],
    sizes: CLOTHING,
    tags: ["hoodie", "zip"],
    daysAgo: 40,
  },
  {
    id: "p06",
    slug: "relaxed-chinos",
    name: "Relaxed Chinos",
    category: "pants",
    description:
      "Garment-washed cotton twill with a relaxed leg and a mid rise.",
    basePrice: 6900,
    colors: ["sand", "olive", "navy"],
    sizes: WAIST,
    tags: ["chinos", "twill"],
    daysAgo: 18,
  },
  {
    id: "p07",
    slug: "tapered-joggers",
    name: "Tapered Joggers",
    category: "pants",
    description:
      "Soft French terry joggers with a drawcord waist and tapered ankle.",
    basePrice: 5900,
    compareAtPrice: 7500,
    colors: ["black", "grey"],
    sizes: CLOTHING,
    tags: ["joggers", "terry"],
    daysAgo: 60,
  },
  {
    id: "p08",
    slug: "work-jacket",
    name: "Work Jacket",
    category: "jackets",
    description:
      "Sturdy cotton canvas with four pockets and a boxy shape. Gets better with wear.",
    basePrice: 12900,
    colors: ["olive", "sand", "rust"],
    sizes: CLOTHING,
    tags: ["jacket", "canvas", "workwear"],
    featured: true,
    daysAgo: 9,
  },
  {
    id: "p09",
    slug: "coach-jacket",
    name: "Coach Jacket",
    category: "jackets",
    description: "Lightweight snap-front jacket with a water-resistant shell.",
    basePrice: 10900,
    colors: ["black", "navy"],
    sizes: CLOTHING,
    tags: ["jacket", "lightweight"],
    daysAgo: 30,
  },
  {
    id: "p10",
    slug: "fleece-pullover",
    name: "Fleece Pullover",
    category: "jackets",
    description: "Cosy half-zip fleece. Currently sold out, check back soon.",
    basePrice: 9400,
    colors: ["sand", "grey"],
    sizes: CLOTHING,
    tags: ["fleece", "pullover"],
    soldOut: true,
    daysAgo: 80,
  },
  {
    id: "p11",
    slug: "wool-beanie",
    name: "Wool Beanie",
    category: "accessories",
    description: "Ribbed merino-blend beanie. Stretchy, warm and itch-free.",
    basePrice: 2400,
    colors: ["black", "grey", "rust"],
    sizes: ONE_SIZE,
    tags: ["beanie", "wool", "hat"],
    daysAgo: 15,
  },
  {
    id: "p12",
    slug: "canvas-tote",
    name: "Canvas Tote",
    category: "accessories",
    description:
      "Heavy canvas tote with an inner pocket and long shoulder straps.",
    basePrice: 2800,
    colors: ["sand", "black"],
    sizes: ONE_SIZE,
    tags: ["tote", "bag", "canvas"],
    featured: true,
    daysAgo: 21,
  },
];

export const mockProducts: Product[] = seeds.map(build);
