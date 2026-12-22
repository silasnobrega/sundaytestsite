# Sunday Water

After every UI change, compare the result to https://www.tesla.com/solarpanels before calling the work done. If spacing, type, buttons, photo framing, or sticky-bar rhythm is off Tesla’s product page, fix it in the same pass.

## Tesla bar (measured from tesla.com/solarpanels)

- Hero copy stays at the **bottom of the video** (user preference; do not move it to Tesla’s upper third). H1 weight 500.
- Buttons are **40×200, 4px radius**, no outline. Primary is a solid brand fill. Secondary is solid white. Never a dark glass chip on the video.
- Mid-page photos are **inset 48px with 8px radius**. Only the hero (and Tesla’s closing install band) go full-bleed. **Never put text, badges, or buttons on Silas’s photos.**
- H2 is **48/56, weight 500**. Body is **20/28**. Copy is **left-aligned** in a ~1104px column, 48px under the photo.
- Color is Sunday Water's, not Tesla's (user decision): use `--mint-soft`, `--mint`, `--sage` and `--ink` for tiles and bands, not gray or black. Tiles keep an 8px radius. Avoid repeating the same three-tile row.
- Sticky product bar is **48px, #f4f4f4, no shadow**.
- Specs are a **dark green (`--ink`) band** with muted green labels and white values.
- Vertical rhythm is generous (~150–220px).

## Frozen Sunday Water rules

- Hero headline and lede stay exactly as in commit `6251082`. Hero buttons are “Build My System” and “Book a Free Water Test” (user decision).
- In text, always “Sunday Water”, never “Sunday Water Co.” The logo is the exception: it reads “Sunday Water Co.” (user decision). Never edit the wording out of the logo files.
- Prices: Whole Home $4,795, Carbon + RO $3,495, Softener + RO $3,295. No discounts, monthly quotes, or deadlines.
- Frontend only. Plan key is `sundayWaterPlan`.
