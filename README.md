# StyleMatrix

**Build Looks. Define Style.**

StyleMatrix is a digital fashion styling studio for composing outfits, organizing wardrobes, building visual moodboards, matching harmonious colors, and curating multi page editorial lookbooks.

## Included Modules

1. **Fashion Dashboard** — Wardrobe overview, recent outfits, upcoming calendar plans, active style direction, and creative projects.
2. **Outfit Composer** — Layer based drag and drop canvas with resize, rotation, horizontal flip, opacity, tint controls, undo/redo, zoom, grid guides, autosave, clean preview mode, and PNG/PDF export.
3. **Digital Wardrobe** — Upload clothing photographs (with optional local browser background cleanup for plain backdrops) or pick studio garment silhouettes, filtered by type, color, season, and occasion.
4. **Style Board** — Interactive moodboard table for swatches, garment references, and direction notes with PNG export.
5. **Color Matching Studio** — Harmony generator (Editorial Neutral, Monochrome, Analogous, Complementary, Triadic) with automatic wardrobe color matching and saved palettes.
6. **Lookbook Creator** — Multi page editorial spreads linking saved outfits with cover, split, grid, single, and notes layouts plus landscape PDF export.
7. **Style Profiles** — Create and activate personal aesthetic profiles with keywords, seasons, and preferred swatches.
8. **Seasonal Collections** — Browse spring, summer, autumn, winter, and occasion focused looks and supporting pieces.
9. **Outfit Calendar** — Assign saved outfits to dates and occasions and track planned or worn status.
10. **Fashion Templates** — Six starting styling layouts for minimal, streetwear, casual, formal, vintage, and experimental directions.
11. **Export Studio** — Download outfit PNG/PDF sheets, moodboard PNG boards, lookbook PDFs, and full JSON backups.
12. **Project Library** — Organize, rename, duplicate, and edit styling briefs linking outfits, boards, and lookbooks.

## Architecture & Persistence

- **Frontend**: React, TypeScript, Vite, Tailwind CSS v4, Manrope typography, Phosphor icons, and jsPDF for local PDF generation.
- **Backend**: Express (`server.ts`) with modular API routers and zero external API keys or databases required.
- **Local JSON Storage** (`./data/*.json`): Automatic atomic writes with rotating backups inside `./data/backups/`.
- **Local Image Uploads** (`./uploads/`): Magic byte and MIME validated image storage served safely with path boundary checks.
- **Authentication**: Per user accounts with salted `scrypt` password hashing, timing safe verification, opaque SHA-256 hashed session tokens, `HttpOnly; Secure; SameSite=None; Partitioned` cookies, and in memory Bearer token support.

## Design Tokens

- Warm ivory canvas: `#F3EFE7`
- Espresso anchor: `#302923`
- Dusty rose accent: `#B87983` (accessible shade `#8F545E`)
- Muted olive support: `#92927A` (accessible shade `#5E5E4B`)
- Typeface: `Manrope`

## Running Locally

```bash
npm install
npm run dev
```

For production builds:

```bash
npm run build
npm start
```

The server listens on `http://localhost:3000`.
