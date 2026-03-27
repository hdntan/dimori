# Design System — Dimori

## Product Context
- **What this is:** A project management tool for outsourcing teams to manage services, credentials, and environment variables
- **Who it's for:** Development teams managing client projects, internal tool
- **Space/industry:** Dev tools, project management, secrets management (peers: Linear, Vercel, Supabase, Doppler, Infisical)
- **Project type:** Web app / dashboard

## Aesthetic Direction
- **Direction:** Industrial/Utilitarian — function-first, data-dense, monospace accents
- **Decoration level:** Intentional — subtle grid patterns, no decorative gradients or blobs
- **Mood:** Trustworthy and workday-comfortable. Like a well-made tool you reach for every morning. Linear's precision meets Vercel's cleanliness, but warmer.
- **Reference sites:** linear.app, vercel.com, supabase.com, railway.com, doppler.com, infisical.com

## Typography
- **Display/Hero:** Satoshi (font-display) — geometric, confident, not overused. Gives Dimori a face without being loud. Loaded via Fontshare CDN.
- **Body:** DM Sans (font-sans) — clean readability, great at small sizes. Self-hosted via @fontsource/dm-sans.
- **UI/Labels:** DM Sans (same as body)
- **Data/Tables:** JetBrains Mono (font-mono) — the dev tool standard, supports tabular-nums. Self-hosted via @fontsource/jetbrains-mono.
- **Code:** JetBrains Mono
- **Loading:** Satoshi via `https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700,900&display=swap`, others self-hosted via fontsource
- **Scale:** Use Tailwind defaults (text-xs through text-6xl). Display headings use font-display + font-black + tracking-tight.

## Color
- **Approach:** Restrained — one accent + neutrals
- **Primary accent:** Blue 600 (#2563EB) — trustworthy, differentiated from green/purple security tools. Blue 500 (#3B82F6) in dark mode for brightness.
- **Neutrals:** Slate gray scale (cooler than zinc, more character). --slate-50 through --slate-950.
- **Semantic:** success (emerald-500 #10B981), warning (amber-500 #F59E0B), error (rose-500 #F43F5E), info (sky-500 #0EA5E9)
- **Dark mode:** Slate-950 background, slate-50 foreground, blue-500 accent (brighter than light mode). Semantic colors stay consistent, backgrounds use reduced opacity.

## Spacing
- **Base unit:** 4px (Tailwind default)
- **Density:** Comfortable — not cramped like Linear, not spacious like Notion
- **Scale:** 2xs(2px) xs(4px) sm(8px) md(16px) lg(24px) xl(32px) 2xl(48px) 3xl(64px)

## Layout
- **Approach:** Grid-disciplined — strict columns, predictable alignment
- **Grid:** Tailwind container with 2rem padding, max 1400px
- **Max content width:** 1400px (2xl breakpoint)
- **Border radius:** sm (rounded-sm: 2px for inputs/buttons), md (rounded-md: 6px for cards), lg (rounded-lg: 8px for dialogs)

## Motion
- **Approach:** Minimal-functional — framer-motion for page transitions only
- **Easing:** enter(ease-out) exit(ease-in) move(ease-in-out)
- **Duration:** micro(50-100ms) short(150-250ms) medium(250-400ms)
- **Guidelines:** Keep the hero entrance animation. Remove decorative animations elsewhere. State transitions (hover, focus) use CSS transitions only.

## CSS Architecture
- **Files:** `_colors.css` (palette), `_theme.css` (light/dark tokens), `_fonts.css` (font imports), `index.css` (global styles)
- **Dark mode:** `darkMode: 'class'` in Tailwind config. The `useTheme` hook toggles `.dark` on `<html>`.
- **CSS variables:** All colors use HSL format for alpha-value compatibility with Tailwind.
- **Font classes:** `font-sans` (DM Sans), `font-display` (Satoshi), `font-mono` (JetBrains Mono)

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-03-27 | Replaced zinc with slate neutrals | Cooler tone, more character for a dev tool |
| 2026-03-27 | Blue #2563EB as primary accent | Trust color, differentiated from green/purple competitors |
| 2026-03-27 | Satoshi + DM Sans + JetBrains Mono | Three fonts, three jobs: display, body, code |
| 2026-03-27 | Light-default with strong dark mode | Daily-use internal tool, light is easier for long sessions |
| 2026-03-27 | Removed IBM Plex Sans | Replaced by DM Sans (body) and Satoshi (display) |
| 2026-03-27 | Focus ring uses primary blue | Input focus borders now use --primary instead of --foreground |
