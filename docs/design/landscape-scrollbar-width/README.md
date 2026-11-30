# A 320px window with a classic scrollbar

A 320px desktop WebKit window leaves 310px available when the vertical scrollbar occupies 10px. The portfolio wrapper used to require 320px anyway. Following the scrollbar's width with `min-width: min(320px, 100%)` removes the sideways movement without clipping content or changing the layout at ordinary widths.

| Page | Available width | Page width, before → after | Measured horizontal travel, before → after |
| --- | ---: | ---: | ---: |
| Cedar reader | 310px | 320 → 310px | 10 → 0px |
| Lobby reader | 310px | 320 → 310px | 10 → 0px |
| Contact | 310px | 320 → 310px | 10 → 0px |

| Contact · parent | Contact · candidate |
| --- | --- |
| ![Contact before the change at a 320px desktop WebKit window](contact-320-before.png) | ![Contact after the change at the same window size](contact-320-after.png) |

These are uncropped browser screenshots from compiled builds using the same saved public CMS data. The travel values come from actually scrolling each document; screenshots show its resting position. At 390px and 1440px the Contact screenshot files were identical before and after.

## What was checked

- The three new tests each failed with 10px of actual horizontal travel on parent `f3e116c` and passed with zero on the candidate. Each also checks that the wrapper's right edge fits the viewport, so masking overflow cannot make an oversized wrapper pass.
- Compiled before/after comparison: the same three pages at 320, 390, 768 and 1440px in Chromium 158, Firefox 153 and WebKit 26.5. At 390px and above, header, page, heading and main content bounds did not change. Chromium and Firefox left the full 320px available in this environment.
- On the candidate, all 13 public pages (five primary routes and all eight case studies) had zero document-level horizontal travel in desktop WebKit at 320px. In Cedar's Collection and reader, the price and comparison stayed unbroken at all five progress values with 200% root text, including `160,000.00` and `$46,666.67`.
- 16 focused Playwright cases passed with retries disabled, including a phone-sized Contact form and Cedar's existing motion, reduced-motion and currency checks. Five calculation tests, typecheck, lint, production build/guard and both static CV checks also passed.

These are browser-engine and emulation results; no physical iOS/Android device was used. No provider request or Contact delivery was needed.
