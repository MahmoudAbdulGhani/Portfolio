# Preventing unwanted sideways scrolling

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

## Touch WebKit: the document can fit and still pan

The desktop width fix alone left a second issue in iPhone emulation. An authored 10px scrollbar made the *visual* viewport narrower than the layout viewport. A plain scrolling page with that scrollbar reproduced the pan without any portfolio CSS or content beyond the scrollbar rule; an otherwise identical page using a native scrollbar did not. The custom scrollbar is now limited to fine pointers with hover. Touch devices retain their native scroll indicators.

| Touch WebKit · Contact | Layout width | Visible width, desktop fix alone → final | Sideways travel |
| --- | ---: | ---: | ---: |
| 320px | 320px | 310 → 320px | 10 → 0px |
| 390px | 390px | 380 → 390px | 10 → 0px |

## What was checked

- The desktop regressions each failed with 10px of actual travel on `f3e116c`; the touch regressions each failed with 10px still left on `b349e6a`. All six pass on the final candidate. They check wrapper bounds, document width, visible viewport width and real movement. The Contact submit control remains reachable by scrolling vertically.
- Compiled before/after comparison: the same three pages at 320, 390, 768 and 1440px in Chromium 158, Firefox 153 and WebKit 26.5. At 390px and above, header, page, heading and main content bounds did not change. Chromium and Firefox left the full 320px available in this environment.
- All 13 public pages (five primary routes and eight case studies) had zero sideways travel in desktop WebKit at 320px and touch WebKit at 320px and 390px. On both Cedar routes, the price and comparison stayed unbroken at every progress setting with 200% root text, including `160,000.00` and `$46,666.67`.
- 21 focused Playwright cases passed with retries disabled, including pinch/drag within the screenshot viewer, portrait/caption visibility after enabling sound, phone Contact form states and Cedar's motion and currency checks. Five calculation tests, typecheck, lint, production build/guard and both static CV checks passed.

These are browser-engine and emulation results; no physical iOS/Android device was used. No provider request or Contact delivery was needed.
