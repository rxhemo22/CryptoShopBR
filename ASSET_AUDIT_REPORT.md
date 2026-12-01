# Asset Audit Report — TCA Store

**Audit Date:** 2026-12-01  
**Directory Audited:** `front/public/`

---

## 1. Asset Inventory & Optimization Results

| Asset | Before | After | Dimensions | Usage | Status |
|---|---|---|---|---|---|
| `home.png` -> `home.webp` | `5,601.4 KB` (PNG) | `592 KB` (WebP) | `1152x2048` | Homepage hero background ([HeroSection.vue](file:///C:/Users/owner/OneDrive/Desktop/store/front/src/components/layout/HeroSection.vue)) | **Optimized (-89.4%)**, added `fetchpriority="high"` |
| `login.jpg` | `2,072.4 KB` (PNG misnamed `.jpg`) | `121 KB` (Progressive JPEG) | `1312x1199` | Client Login, Forgot/Reset Password ([LoginView.vue](file:///C:/Users/owner/OneDrive/Desktop/store/front/src/views/account/LoginView.vue)) | **Optimized (-94.2%)**, fixed format |
| `admin.jpg` | `101.9 KB` (JPEG) | `102 KB` (JPEG) | `1080x1080` | Admin Login ([AdminLoginView.vue](file:///C:/Users/owner/OneDrive/Desktop/store/front/src/views/admin/AdminLoginView.vue)) | Already optimal |
| `register.jpg` | `62.4 KB` (JPEG) | `62 KB` (JPEG) | `736x1308` | Registration & Email Verification ([RegisterView.vue](file:///C:/Users/owner/OneDrive/Desktop/store/front/src/views/account/RegisterView.vue)) | Already optimal |
| `track.jpg` | `44.7 KB` (JPEG) | `45 KB` (JPEG) | `770x880` | Order Tracking (`/order`, [OrderView.vue](file:///C:/Users/owner/OneDrive/Desktop/store/front/src/views/OrderView.vue)) | Wired into `/order` via `AuthLayout` |
| `favicon.svg` | `0.8 KB` (SVG) | `0.8 KB` (SVG) | Vector (`64x64`) | Site favicon & header brand icon | Recolored to cannabis/emerald palette |

- **Total public image payload:** Reduced from **7,882.8 KB (~7.7 MB)** to **922 KB** (**-88.3%**).
- **Accessibility:** Decorative background/split-panel images use `alt=""` and `aria-hidden="true"`; product images use `alt="product.name"` and `loading="lazy"`.
- **Missing / Unused Assets:** Removed `home.png` after converting to `home.webp` and updating `HeroSection.vue`. No broken image references remain.
