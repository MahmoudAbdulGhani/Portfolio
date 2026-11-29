# Cedar · reading the full amount

On the normal Collection and case-study routes, changing progress to 25% at a 320px viewport and 200% root text used to strand the last zero of both the estimate and the amount over contract. At 75%, real cents could wrap the same way.

![Before and after at 320px, with 25% progress and 200% text](comparison-320.webp)

![Before and after at 390px, with 75% progress and 200% text](comparison-390.webp)

The unit can move above the price; the number and its cents stay together. When the comparison no longer fits beside the cross-beam, it gets a line above the artwork. The existing bolt-to-scale connection still touches the fixed contract mark. At the narrowest size the demo reclaims its padding and, if necessary, up to 6px from the outer page margin: in the 320px doubled-text capture the available width grows from 248 to 280px, while the main digits stay at 62.4px. No truncation, rounding, new runtime measurement, or change to the calculation.

## Verification

- The images are crops of the actual figure from the parent (`ab2f328`) and candidate production builds, using the same Chromium viewport, fonts, reduced-motion setting and read-only public data snapshot. Only the outer comparison labels were added. They are not recordings of a deployment.
- At ordinary text size the final matched captures of the figure were pixel-identical at 320, 390, 768 and 1440px. The sculpture file is unchanged.
- Browser regressions check each of the five progress settings on **both routes**. They measure the rendered glyphs of the integer, cents and comparison against the figure, including “No forecast.” They also check that the artwork stays next to the label at normal size and touches the rail when the comparison moves above it.
- Local verification: 18 Cedar Chromium tests, five Firefox tests, five WebKit tests and five calculation unit tests passed. Typecheck, lint, production build/guard, CV generation and strict static CV reference checks passed. Browser emulation is not a physical-device or spoken screen-reader check.
- A separate test gives the page just 310px at double text size, the space left by a classic scrollbar in a 320px window. The currency still fits. The proposed change does not change the shared page minimum or fix the separate horizontal scroll on other routes.
