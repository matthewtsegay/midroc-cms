# Midroc Navbar & Hero Implementation — Status Report & Continuation Plan

## Phase 1 — Implementation Status Report

| Feature | Status | Notes |
|---------|--------|-------|
| **Full-screen hero** | ✅ Complete | `h-screen max-h-[960px] min-h-[620px]` with viewport-based height |
| **Rounded bottom corners** | ✅ Complete | `rounded-b-[36px] sm:rounded-b-[48px]` on hero section |
| **Image gradient overlay** | ⚠️ Partial | Uses `from-black/75 via-black/25 to-black/35` — very dark; needs lighter "editorial" gradient |
| **Hero background color** | ⚠️ Partial | Uses `bg-[#0b1f17]` for fallback; BrandFallback uses `bg-brand-dark` — should be more architectural |
| **Transparent homepage navbar** | ✅ Complete | TopBar: `border-white/15 bg-transparent`; Navbar: `tone="light"` (white text) |
| **Scrolled solid navbar** | ✅ Complete | 80px threshold; TopBar: `bg-[#F8F9F7]`; Navbar: `tone="dark"` (dark green text) |
| **Inner-page navbar behavior** | ✅ Complete | `isHome ? null : solid spacer`; always solid on inner pages |
| **Utility bar states** | ⚠️ Partial | Colors need updating per new spec (see below) |
| **Logo switching** | ✅ Complete | `BrandLogo variant={transparent ? "white" : "color"}` with white/color assets |
| **Mobile menu contrast** | ✅ Complete | Solid white drawer, dark green text/icons, gold focus rings |
| **Hero typography** | ✅ Complete | Responsive heading/description, eyebrow tagline, gold rule |
| **CTA styling** | ✅ Complete | Primary gold (`bg-[#D9A826]`), Secondary glass (`border-white/25 bg-white/10`) |
| **Carousel control positioning** | ✅ Complete | Bottom-right with slide counter, dots, prev/next arrows |
| **Dynamic slide integration** | ✅ Complete | Django API `hero_slides` with heading, subheading, image, CTA |
| **Animations** | ⚠️ Partial | Has slide-up/fade-up, image zoom (7s), but **missing**: timed fade-out (5.5s), Ken Burns (9s) |
| **Responsive behavior** | ✅ Complete | Breakpoints at 640px, 1024px, 1280px |
| **Hero content positioning** | ❌ Missing | Need `pt-28 sm:pt-32` for header clearance |
| **Timed text fade-out** | ❌ Missing | 5.5s fade-out with interaction reset |
| **Ken Burns animation** | ❌ Missing | 9s ease-in-out alternate, scale 1.0→1.08, gentle pan |
| **Video support** | ❌ Missing | API doesn't have video field; optional fallback |
| **Utility bar colors** | ⚠️ Partial | Need exact colors per spec |

---

## Phase 2 — Detailed Requirements

### 1. Hero Text — Timed Fade-Out (5.5s)

**Requirements:**
- Minimal content: eyebrow badge, concise H1, brief description, at most one primary CTA
- Content positioning: `pt-28 sm:pt-32` (below fixed header)
- Timed fade-out after **5.5 seconds** per slide
- CSS transitions: visible `opacity-100 translate-y-0` → hidden `opacity-0 -translate-y-2`
- Reset and show immediately on:
  - Slide change (prev/next/indicator)
  - User hover/focus on hero
- Keep visible during interaction/hover/focus
- Restart timer after interaction ends
- Clean up timers on slide change/unmount
- Respect `prefers-reduced-motion` (keep text visible)
- Hidden CTAs must not block keyboard access

**Implementation approach:**
- Add state: `isTextVisible` (boolean), `fadeTimerRef`
- Use `useEffect` for timer management with cleanup
- Reset timer on: slide change, mouse enter/leave, focus/blur
- CSS classes: `transition-opacity duration-500 translate-y-0 opacity-100` / `opacity-0 -translate-y-2`
- Check `prefers-reduced-motion` media query

### 2. Hero Content Positioning

**Requirements:**
- Add `pt-28 sm:pt-32` to Container to clear fixed header
- Current: `pb-28 pt-32 sm:pb-32 sm:pt-36`
- Change to: `pt-28 sm:pt-32` (or similar) for proper header clearance

### 3. Ken Burns Animation (heroKenBurns)

**Requirements:**
- CSS keyframe animation: `heroKenBurns`
- Duration: `9s`
- Timing: `ease-in-out`
- Direction: `alternate`
- Initial scale: `1.0`
- Maximum scale: `1.08`
- Gentle pan: `translate3d` (horizontal or vertical)
- GPU-friendly: `transform` only
- Animate **only active slide**
- Prevent layout overflow
- Apply to active slide image only

**CSS:**
```css
@keyframes heroKenBurns {
  0% { transform: scale(1) translate3d(0, 0, 0); }
  100% { transform: scale(1.08) translate3d(1%, 1%, 0); }
}

.hero-ken-burns {
  animation: heroKenBurns 9s ease-in-out alternate infinite;
}
```

### 4. Video Support (Optional)

**Current API:** HeroSlide model only has `image` field (no video field)
**Decision:** Implement conditional video support — if `slide.video` exists in API response, use `<video>`; otherwise fallback to `<Image>`
**Video requirements:**
- `<video src={...} autoPlay muted loop playsInline className="w-full h-full object-cover" />`
- Same editorial gradient overlay: `bg-gradient-to-t from-black/70 via-black/20 to-black/30`
- Fallback to image when no video
- Preserve existing image optimization
- Do not modify Django backend

**TypeScript:** Extend `HeroSlide` type with optional `video?: string` field

### 5. Navbar & Utility Bar — Exact Colors

#### A. Homepage at top (scrollY ≤ 80, pathname === '/')
- **Utility bar:** Transparent bg, white text `text-white/90`, hover `#F2C94C`
- **Main navbar:** Transparent bg, white text, white logo
- **Dropdowns:** Preserve existing behavior

#### B. Homepage scrolled (scrollY > 80) OR Inner pages (pathname !== '/')
- **Utility bar:** `bg-[#143D29]` solid, white text `text-white/95`, `border-b border-[#0e2c1e]`, `py-2`, hover `#F2C94C`
- **Main navbar:** `bg-white/95 backdrop-blur-md shadow-sm`, dark green links `text-[#143D29]`, full-color logo (no white card/box)
- **Inner pages:** Always solid state

#### C. Mobile Menu
- Always solid white drawer when open
- Dark green text/icons (`text-[#143D29]`)
- Gold focus rings
- Force solid state when open

#### D. Transitions
- Smooth transitions between states
- No layout shifts

### 6. Carousel Controls (Already Done ✅)
- Bottom-right glassmorphic pill
- Slide counter (01 / 03)
- Prev/Next arrows
- Clean, uncluttered

### 7. Global CSS Updates

| Item | Current | Required |
|------|---------|----------|
| `--background` | `#f6f7f9` | `#F8F9F7` |
| `--header-height` | `120px` (hardcoded) | Remove or keep as default |
| Hero gradient | `from-black/75 via-black/25 to-black/35` | `from-black/60 via-black/20 to-transparent` |
| Hero fallback bg | `bg-[#0b1f17]` | `bg-brand-dark` or `bg-[#0d1f18]` |
| Ken Burns animation | Missing | Add `heroKenBurns` keyframes |
| Hero zoom animation | 7s `hero-image-zoom` | Keep (for initial settle) + add Ken Burns |

---

## Phase 3 — Implementation Plan

### Task 1: Update `globals.css`
- [ ] Change `--background` to `#F8F9F7`
- [ ] Remove/keep `--header-height: 120px` as default
- [ ] Add `heroKenBurns` keyframes
- [ ] Update hero gradient overlay (will be applied in HeroSlider)

### Task 2: Update `HeroSlider.tsx`
- [ ] Add `pt-28 sm:pt-32` to Container
- [ ] Add timed fade-out logic (5.5s) with interaction reset
- [ ] Add `isTextVisible` state and timer management
- [ ] Apply fade transition classes to text block
- [ ] Add Ken Burns animation to active slide image
- [ ] Add video support (conditional on `slide.video`)
- [ ] Update gradient overlay to lighter editorial version
- [ ] Update fallback background to `bg-brand-dark`
- [ ] Fix secondary CTA href to use CMS page link
- [ ] Respect `prefers-reduced-motion` for text fade

### Task 3: Update Navbar/Utility Bar Colors
- [ ] Update `TopBar.tsx` with exact colors per spec
- [ ] Update `Navbar.tsx` tone classes for dark/light states
- [ ] Update `SiteHeaderShell.tsx` transparent logic if needed
- [ ] Update `MobileMenu.tsx` for solid white drawer with dark green
- [ ] Ensure logo has no white card/box in solid state

### Task 4: TypeScript Types
- [ ] Add optional `video?: string` to `HeroSlide` type

### Task 5: Validation
- [ ] `npm run test`
- [ ] `npm run lint`
- [ ] `npx tsc --noEmit`
- [ ] `npm run build`

---

## Files to Modify

| File | Changes |
|------|---------|
| `frontend/src/app/globals.css` | Background color, Ken Burns keyframes, gradient overlay |
| `frontend/src/components/home/HeroSlider.tsx` | Text fade-out, Ken Burns, video support, content positioning, gradient, fallback bg, CTA href |
| `frontend/src/components/layout/TopBar.tsx` | Exact color values for transparent/solid states |
| `frontend/src/components/layout/Navbar.tsx` | Tone classes for dark/light states |
| `frontend/src/components/layout/MobileMenu.tsx` | Solid white drawer, dark green text |
| `frontend/src/components/layout/SiteHeaderShell.tsx` | Verify transparent logic |
| `frontend/src/lib/api/types.ts` | Add optional `video` to `HeroSlide` |

---

## Validation Checklist

- [ ] Homepage: Transparent navbar + utility bar at scroll 0
- [ ] Homepage: Solid navbar + utility bar after 80px scroll
- [ ] Inner pages: Solid navbar always
- [ ] Mobile: White drawer, dark green text, gold focus
- [ ] Hero: 620-960px height, rounded bottom corners
- [ ] Hero: Architectural images visible through lighter gradient
- [ ] Hero: Text appears with `pt-28 sm:pt-32` clearance
- [ ] Hero: Text fades out after 5.5s, reappears on interaction
- [ ] Hero: Ken Burns movement on active slide (9s, alternate)
- [ ] Hero: Video plays if available, else image fallback
- [ ] Hero: Slide-up/fade-up text animations work
- [ ] Carousel: Controls at bottom-right, dots, prev/next
- [ ] CTAs: Primary gold, secondary glass, correct links
- [ ] Animations respect `prefers-reduced-motion`
- [ ] Responsive: Desktop, tablet, mobile
- [ ] Tests pass
- [ ] Lint passes
- [ ] TypeScript passes
- [ ] Build succeeds