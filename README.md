# Sunday Water

Three-page site for Sunday Water: a Learn landing page at `/`, a three-screen configurator at `/order`, and a free test booking form at `/water-test`.

## Local

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

- `/` is the Learn page.
- `/order` is the configurator. `recommend.js` picks the system and explains why.
- `/water-test` books a free kitchen-sink test, with no system to choose (`water-test.js`).
- `/order?system=whole`, `/order?system=carbon`, and `/order?system=softener` open with that system selected.

## Systems

- Whole Home: $4,795
- Carbon + RO: $3,495
- Softener + RO: $3,295

Every system includes free reverse osmosis, a spare filter set, a fridge and ice-maker hookup where it is within reach, a 10-minute kitchen-sink test, and a proof retest. $500 deposit at signing ($0 if financed). 90-day removal and refund guarantee. Licensed CT plumbers. HIC.0707727. 475-241-4486. silas@sundaywaterct.com.

## Plan delivery

"Lock My Plan" and "Book My Free Test" email the details to silas@sundaywaterct.com through [FormSubmit](https://formsubmit.co) (`plan-delivery.js`). There is no server or account. The first plan sent from the live site triggers an activation email to that inbox; click its link once. Until then, customers see a "didn't send" message with your phone and email.
