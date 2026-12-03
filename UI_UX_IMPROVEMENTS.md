# UI/UX & Design Improvements — TCA Store

1. **Forest and Emerald Design System (`tokens.css`, `base.css`, `theme.css`, `home.css`, `polish.css`):**
   - Replaced navy/amber tokens with deep forest-obsidian dark surfaces (`#07110b`, `#0d1c13`, `#14291c`), hemp-sage light shop surfaces (`#eef3ed`, `#dfe9df`, `#fbfdfb`), and emerald accents (`#2eb84d`, `#4be06b`, `#156829` on light for WCAG AA contrast).
   - Eliminated remaining hardcoded navy/gold RGBA values across all stylesheets, `index.html`, and `favicon.svg`.

2. **Full-Page Split Auth & Order Tracking Layout (`AuthLayout.vue`, `App.vue`):**
   - Removed the narrow `.container.page` wrapper on `/login`, `/admin/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, and `/order`.
   - Implemented a full-viewport (`min-height: calc(100svh - 73px)`) two-column split layout on desktop with full-bleed photography on the left and a spacious elevated card (`max-width: 540px`) on the right.
   - Added crisp inline SVG icons (zero emojis) inside form headers, input fields, password show/hide toggles, and submit buttons.

3. **Responsive Multi-Device Fixes:**
   - Stacked `AuthLayout` vertically under `900px` with a `240px–380px` top hero image fading cleanly into the form card below.
   - Updated `.line` cart rows in `base.css` to stack quantity controls below `520px` so `320px–375px` mobile screens never cramp or overflow.

4. **Ecommerce Conversion & Accessibility:**
   - Added a stock-bounded quantity selector (`-`/`+`) and fallback image placeholder on `ProductDetailView.vue`.
   - Standardized all primary CTAs to `.btn-gold` (removing legacy `.btn-blue` usage).
   - Maintained `44px+` touch targets, visible `:focus-visible` outlines, semantic landmarks, and `prefers-reduced-motion` support.
   - Added `AgeGate.vue` controlled by `ageGateEnabled` (`default: true`). **Legal note:** A click-through 18+ dialog is a notice, not age verification. This shop sells general goods only; if any age-restricted product is ever added, the owner must get UK legal advice and implement real age verification first.
