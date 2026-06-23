# The Warren — Brand Reference

## Name

| Context | Use |
| --- | --- |
| Product / brand name | **The Warren** |
| Repository slug | `r1-warren` |
| Tagline | *The largest open library of Rabbit R1 Creations* |

## Palette

Defined in [`shared/warren-tokens.css`](shared/warren-tokens.css). Canonical hex values:

| Token | Hex | Role |
| --- | --- | --- |
| `--soil` | `#0C0703` | Deepest background |
| `--earth` | `#1E0F08` | Primary page background |
| `--burrow` | `#3A2218` | Card/panel background |
| `--amber` | `#C46A10` | Primary accent |
| `--gold` | `#D4841A` | Hover / highlight accent, `theme-color` |
| `--bright-gold` | `#E8A820` | Active / CTA accent |
| `--parchment` | `#F0E4CC` | Primary text |
| `--stone` | `#C4A882` | Secondary text |
| `--muted` | `#9A7A58` | Tertiary / placeholder text |

**LED semantic colors** (status signals only — not brand palette):

| Token | Hex | Meaning |
| --- | --- | --- |
| `--led-green` | `#639922` | Success / online |
| `--led-red` | `#E24B4A` | Error / alert |
| `--led-amber` | `#EF9F27` | Warning / pending |
| `--led-teal` | `#1D9E75` | Info / active |
| `--led-blue` | `#378ADD` | Navigation / link |

## Typography

- **Display / headings:** Playfair Display (400, 700, 900)
- **Body / UI:** Inter (300, 400, 500, 600)
- **Monospace:** system-ui monospace stack

Google Fonts load string:
```
https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&family=Inter:wght@300;400;500;600&display=swap
```

## Motif

Warren / burrow / rabbit. Visual elements: burrow-hole arches, warm earthy gradients,
rabbit-ear silhouettes, root textures. Favicon: 🐰 on amber rounded rectangle.

## Voice

Warm, maker-confident. "Handcrafted in the burrow." Not corporate; not ironic.

## On-Device (R1) Surface

Separate token sheet: [`shared/r1-warren.css`](shared/r1-warren.css). Dark surface ramp,
`system-ui` font, 44 px minimum touch targets, LED semantic vars. Optional opt-in — don't force-apply
to all 987 apps.

## Assets

Place in [`assets/images/`](assets/images/):

| File | Size | Purpose |
| --- | --- | --- |
| `og-cover.png` | 1200×630 | Social share / OG image |
| `icon-512.png` | 512×512 | PWA maskable icon, apple-touch-icon |
| `icon-192.png` | 192×192 | PWA icon |

All three are currently placeholder references — generate from the motif before public launch.
