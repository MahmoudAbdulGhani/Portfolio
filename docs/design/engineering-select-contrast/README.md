# Cedar and Lobby: readable native dropdowns

On WebKit, the selected value was almost invisible even though the CSS background reported the portfolio's light paper color. The native control inherited the app's dark color scheme and painted a charcoal fill behind dark text. Both demos use a light palette, so their two selects now explicitly request the light native scheme. The native arrow, options, keyboard interaction and focus outline are retained.

| Selected value | Before | After |
| --- | --- | --- |
| Cedar · Average phase progress | ![75 percent, dark text on charcoal](cedar-before.png) | ![75 percent, dark text on a light native control](cedar-after.png) |
| Lobby · Fictional participant | ![Mira, invited, dark text on charcoal](lobby-before.png) | ![Mira, invited, dark text on a light native control](lobby-after.png) |

These are unedited control screenshots from the normal reader at a 390px viewport in touch WebKit emulation. The baseline is `d68f751`; the candidate uses the same public content snapshot in a fresh, normal compiled build. Both controls retained the same 315.125 × 51 CSS px dimensions at this width.

| Browser | Captured text / fill, before → after | Contrast | Before/after pairs |
| --- | --- | --- | ---: |
| WebKit 26.5 · 320px desktop, 390px touch | `#202629` / `#343434` → `#202629` / `#f4f4f4` | 1.23:1 → **13.93:1** | 16 |
| Chromium 158 · 1440px desktop, 390px touch | `#202629` / `#ecebe3` in both | 12.81:1 | 16 |
| Firefox 153 · 1440px desktop | `#202629` / `#ecebe3` in both | 12.81:1 | 8 |

Each profile covered both the Collection and reader, both selected values, and light and dark system preferences. The selected text and control dimensions stayed the same in all 40 pairs. In Chromium and Firefox the complete control crops were pixel-identical. In Chromium's emulated forced-colors modes, light and dark system palettes both retained 21:1.

The regression samples the **rendered label and fill** inside the closed select, excluding borders, focus rings and arrows. Its eight desktop/touch WebKit cases failed on the parent and passed on the fix without retries. It checks the [4.5:1 minimum for ordinary text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), without requiring any particular RGB color. All six adjacent narrow-page regressions passed too.

Tab and Shift+Tab returned visible keyboard focus in all three desktop engines. Keyboard type-ahead selected 25% in Cedar (USD 160,000.00) and Rowan in Lobby (blocked). Touch-emulated controls accepted taps, and selecting a different option updated the demo. Physical iOS/Android devices and their operating-system pickers were not tested.
