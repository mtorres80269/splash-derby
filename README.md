# Splash Derby

An original race name picker (working title): ducks, turtles, rabbits, horses and race cars.

    npm install
    npm run dev     # http://localhost:5173
    npm test
    npm run build

The finishing order is drawn with `crypto.getRandomValues` before the race starts; the animation only plays it out.

## Selling Premium

1. Put your GCash number, name and contact in `src/shop.ts`.
2. When a buyer pays, make a code: `node scripts/license.mjs issue "Buyer name" 365` (use 3 for an event pass).
3. Send the code to the buyer. They paste it in the Premium window.

`.keys/private.json` signs the codes. Back it up; it is not committed. The check runs in the browser, so it stops ordinary users, not developers.

Not built yet: accounts, automatic payments, audience join by QR code.
