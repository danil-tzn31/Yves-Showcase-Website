# Yves fan portfolio

A non-commercial fan site for Yves. The site is built as a loop: a ring hub with one room per release (Loop, I Did, Soft Error, Nail, Cute & Anxiety), each with its own scroll direction and interaction.

## Run it

```bash
npm install
npm run dev
```

## Images

Original photos live in `yves media resources/` (ignored by git). To regenerate the optimized versions in `public/img/`:

```bash
npm run images
```

This writes AVIF and WebP files at 640, 1280 and 2048 px wide, plus `src/data/images.json`, which the site reads to build responsive `<picture>` tags.

## Stack

Vite, vanilla JS, GSAP + ScrollTrigger, Lenis.

## Fonts

Barber (display), Parasitype (dotted accent), Finesse (text). Check each foundry's licence before publishing.
