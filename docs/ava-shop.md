# Shopping: one cart at one store, and a hard stop at payment

Ava can find a thing, put it in one store's cart, show the cart and the total the
page shows, store a delivery address once, and walk to the payment form. She does
not take a card and does not place an order on her own. `--place` is only Andy's
yes, and it refuses unless an exact `order-request` matches the cart and total.

## The store

`memory/shops.jsonl` is append-only, one line per event:

```
{"kind":"search","query":"milk","store":"shop.example","results":[{"name":"Milk","price":"$3.50","currency":"USD","url":"https://shop.example/p/milk","store":"shop.example"}],"at":…}
{"kind":"pick","store":"shop.example","product":{…},"at":…}
{"kind":"cart","store":"shop.example","items":[…],"fees":[{"label":"Shipping","amount":"$2.00"}],"total":"$5.50","currency":"USD","at":…}
{"kind":"drop","store":"shop.example","name":"Milk","url":"https://shop.example/p/milk","at":…}
{"kind":"order-request","id":"or-000001","store":"shop.example","items":[…],"fees":[…],"total":"$5.50","currency":"USD","address":"12 Mabini St, Manila","placed":false,"at":…}
{"kind":"address","address":"12 Mabini St, Manila","at":…}
```

- **One cart per store.** A cart snapshot names one store, and every item in it
  must name that same store. A pick for another store starts that store's own
  cart; two stores never share a cart.
- **The last `cart` line for a store is its cart.** Every pick and drop writes a
  full snapshot. `latestCart()` reads backwards and parses only cart lines,
  instead of replaying every search and pick.
- **Prices are text, never a float.** `price`, fee `amount` and `total` are the
  strings the page showed (`"$3.50"`). Nothing parses them, adds them, or rounds
  them. `--cart` prints a total only when the page showed one; otherwise it says
  `Total: not shown on the page`. Fees are shown only when the page shows them.
- **The address is stored once.** The first `--address "<text>"` writes one
  `address` line. Later calls print the saved address and write nothing, and
  `--checkout` passes it to the browser on every checkout.
- **A card number is refused before anything is read or written.** Any argument to
  any command that contains a 13–19 digit card-shaped number (spaces or dashes
  allowed, Luhn checked) exits 2 with one line: `refused: that looks like a card
  number; Ava never asks for or stores a card`. `--check` fails if a card-shaped
  number is in the store. A card number is never requested, typed, or stored.

## The commands

```
node scripts/ava-shop.mjs --find "<what he said>" [--store <name>]
node scripts/ava-shop.mjs --pick <n>
node scripts/ava-shop.mjs --drop <n> [--store <name>]
node scripts/ava-shop.mjs --cart [--store <name>]
node scripts/ava-shop.mjs --address ["<delivery address>"]
node scripts/ava-shop.mjs --checkout [--store <name>]
node scripts/ava-shop.mjs --place [--store <name>] [--total "<page total>"]
node scripts/ava-shop.mjs --check
node scripts/ava-shop.mjs "/shop <what>" | "/cart" | "/place"
```

`--find` searches the configured stores **one at a time** through the browser
worker (`scripts/ava-browse-worker.mjs` ops `shopSearch`, `shopAdd`,
`shopCheckout`, `shopPlace`). It returns up to **8** products: name, price as
text, currency, url, and store. A store that fails to load prints one line and
stops; it does not retry and does not silently try the store again. A search that
finds nothing prints `nothing found for "<q>"; what should I try next?`.

`--pick <n>` takes result `n` from the latest search, opens its product page in
the browser, clicks the store's add control, reads the cart page's fees/total if
shown, then writes a `pick` line and a `cart` snapshot. `--drop <n>` removes item
`n` and writes a new snapshot with no total, because the old total is void.

`--checkout` opens the cart, applies the saved address, walks to the payment
form, and **stops there**. It never fills a card field and never clicks the
payment button. It writes a fresh `cart` snapshot with the page fees/total and
an `order-request` with the exact items, fees, total, currency and address, then
prints the store, items and total. If the store has no payment form or shows no
total, it prints one line and writes no request.

`--place` is the only path that can submit. It refuses unless an `order-request`
matches this store's current cart, items, fees and total **exactly**. A total
that moved by one cent is a different string and voids the yes. No request, a
changed item, a changed fee, or a request already placed all refuse before the
browser is called. A successful place appends a second `order-request` line with
`placed: true`; it never rewrites the first one.

The text commands answer from the same functions: `/shop <what>` searches and
records, `/cart` prints the cart, `/place` uses the same exact-match check and
submit path.

`node scripts/ava-shop.mjs --check` is `guards-shop` in `scripts/test-parts.mjs`
and in the `check:guards` chain. It fails on a malformed line, an unknown kind, a
numeric price/total, a card-shaped number, a secret shape, or a request placed
twice.

## One order at a time

An order request stays **open** while it is unplaced and its store's latest
cart still matches it item for item, fee for fee and total for total. While one
store has an open request, `--checkout` at a second store refuses with
`one order at a time — <store> has open order request <id>; place it or drop
that cart first`. Placing that order (`--place`) closes the request; changing
or dropping its cart voids it, so the other store can go ahead. The same store
may ask again to refresh its own request. `openOrderRequests()` is the pure
view of that state, and `scripts/test-ava-shop-order.mjs` proves the property.

## Store config

The store list is `registry/shops.json` (or `AVA_SHOPS_CONFIG`). **No live store
adapter is shipped in the file.** Put one store per entry; a store is matched by
name and never invented from a lookup:

```json
{
  "stores": [
    {
      "name": "shop.example",
      "search": "https://shop.example/search?q={query}",
      "cart": "https://shop.example/cart",
      "add": "button.add",
      "checkout": "button.checkout",
      "checkoutUrl": "https://shop.example/checkout",
      "addressSelector": "#address",
      "continueSelector": "button.continue",
      "place": "button.place",
      "selectors": {
        "item": ".product", "name": ".name", "price": ".price", "link": "a",
        "currency": "USD", "total": ".total",
        "fees": { "row": ".fee", "label": ".label", "amount": ".amount" }
      }
    }
  ]
}
```

Every selector is site-specific. A real store has to be checked against its own
DOM before `--find` or `--checkout` is trusted.

## Numbers

At **10 000 events** (9 998 searches with 8 products each, plus one cart
snapshot), reading the cart is **0.005 ms** with `latestCart()` against
**67.418 ms to 96.218 ms** for the full replay (`shopState()`) on this VM —
**14 486× to 21 377× faster** across two measured runs, so the 100× rule is met
for this read. The before is the obvious full parse and replay of every line; the
after is a backward search for the latest `cart` snapshot, which every mutation
writes. The ratio shrinks if the latest cart is at the start of a huge file, or
if every line is a cart line.

## Rule 2: lines deleted

**0 old shopping lines existed to delete**; this part adds new modules. Changed
existing files are touched only for the requested wiring: `package.json`,
`scripts/test-parts.mjs`, `scripts/ava-browse-worker.mjs`, `scripts/test-ava-browse.mjs`
and docs. Rule (b), delete half of what you touch, is **not met** in this pass.

## Properties and invariants

- A product price is text; a number passed as a price throws; results are capped
  at 8 (`test-ava-shop.mjs`).
- One cart is one store; mixing stores throws; two stores keep two carts.
- Every write is an append: new text starts with the old text byte for byte.
- The address is stored once; the second call writes no line and checkout reuses
  it (CLI test records the exact address the browser received).
- A card-shaped number pasted into any command exits 2 and writes nothing;
  `--check` catches one already in the store.
- Checkout stops at the payment form and writes the exact request; a shop that
  never reaches a payment form writes no request.
- `--place` with no request refuses before the browser; a total moved by one cent
  refuses and writes nothing; an already placed request refuses again.
- A failing store produces one line, one browser call, and no retry.
- An empty search says so and asks what to try next.
- `--check` rejects malformed lines, unknown kinds, numeric totals, card numbers
  and double placement.

## The real limits

- **No live store is verified here.** Chromium cannot start in this container
  (libglib is missing), and `registry/shops.json` ships empty. The browser
  protocol is tested with a stub; the worker ops and selectors are not run
  against a real checkout.
- **Payment can still ask for a card.** `--place` only clicks the configured
  place control and never fills a card field. If the store requires card details,
  the order stays with Andy.
- **Card detection is a shape check.** A card number with fewer than 13 digits,
  a non-Luhn test number, or one split with other characters can avoid the
  check; `--check` is the same shape check. The refusal is a guard, not a vault.
  Counterexample found in testing: a 13-digit epoch-millisecond `at` value can
  pass Luhn and look card-shaped, so `--check` strips the generated `at` field
  before scanning; a card hidden inside `at` itself would not be caught (the CLI
  never lets a caller set `at`).
- **Fees depend on selectors.** If the page shows fees in a shape the config does
  not match, the store records `Fees: not shown on the page`; total is still only
  the page's text when `selectors.total` matches.
- **Address is one free-text field.** A store with separate street/city/postcode
  fields needs its adapter extended; the saved address is passed to the one
  configured `addressSelector`.
- **The journal read is O(bytes scanned) backwards.** The fast path assumes every
  cart mutation wrote a `cart` snapshot; a hand-written journal that omits one
  would make `--cart` read an older snapshot.
- **Two writers at the same instant are last-write-wins.** The store is read,
  appended and written back like the other JSONL stores.
- **Nothing places an order without `--place`.** The checkout stop and the
  exact-match gate are code; a store whose `place` selector does something else
  is the config's responsibility.
