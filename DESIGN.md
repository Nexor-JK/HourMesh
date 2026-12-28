# Design

> Maintained using frontend-god-mode. Read before changing the interface.
> Source of truth for HourMesh typography, color, motion, layout, and components.

## Aesthetic direction

A calm internship workspace with forest green, warm cream, sage accents, generous breathing room, and clear operational controls.

## Dials

- Design variance: 6/10 — asymmetric dashboard panels and a stable navigation shell.
- Motion intensity: 2/10 — brief transitions that support work.
- Visual density: 5/10 — compact tables with generous page spacing.

## Type stack

Geist Variable, self-hosted through `@fontsource-variable/geist`, for workspace headings and body text. Weight 400–650, tightly tracked display text, tabular numerals for time. The existing authentication illustration and identity are preserved. Email uses Segoe UI with Arial fallback because mail clients cannot reliably load web fonts.

## Color tokens

The established brand uses these exact sRGB values, shared with inline HTML email styles:

| Token | Value | Use |
| --- | --- | --- |
| Forest | `#183e36` | Navigation selection, clock panel, primary buttons |
| Ink | `#243c32` | Main text |
| Warm cream | `#fbfaf5` | Email surface |
| Paper | `#f8f9f3` | Workspace background |
| Surface | `#fffef9` | Panels and controls |
| Sage | `#e7ecdf` | Secondary surfaces |
| Lime | `#d9e6a8` | Soft emphasis against forest |
| Muted green | `#526747` | Secondary text |
| Border | `#dfe3d6` | Dividers |

Status colors supplement the palette with muted amber and clay. Never communicate status through color alone. Avoid pure black/white, neon accents, and decorative gradients.

## Shadows and motion

Shadows are subtle and tinted toward forest. CSS uses `cubic-bezier(0.16, 1, 0.3, 1)` with short opacity/transform reveals. No perpetual animation, bounce, width/height animation, or animation library. Reduced-motion preferences disable transitions and reveals.

## Layout

232px desktop sidebar, 77px top bar, maximum 1400px page content. A 36px preview banner clearly labels fictional data. The sidebar becomes a native dialog below 1000px; content stacks below 700px. Tables become labeled rows on small screens. Dialogs scroll within the viewport. Reading copy stays short and left aligned.

## Components

Phosphor SVG icons, initials avatars, workspace selector, navigation sidebar/mobile drawer, page search, account menu, clock panel, progress panel, metric strip, accessible SVG chart, agenda, filterable tables, week calendar, request forms/review queue, people and group lists, message threads, notification feed, profile form, email preview iframe, audit log, inline feedback, toast, and native modal dialogs.

## Voice and accessibility

Warm, concrete language; buttons describe their actions. Use meaningful labels, keyboard focus rings, semantic headings/tables/forms, native modal focus containment, inline validation, and live feedback. Provide empty and denied states for live workspaces. Do not put internal credentials or infrastructure details into ordinary user actions. Fictional data belongs only in explicitly labeled previews.

## Last updated

2026-12-28 — Added intern, supervisor, and administrator workspaces and all 13 authentication/security email designs.
