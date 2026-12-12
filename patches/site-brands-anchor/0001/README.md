# The `#brands` deep link lands under the rail — one line of scroll offset

Against site `main` **2b9f197**. Publish only: this set was cut from a
working-tree edit and the consumer was not pushed.

## The fault

`/reader-mode` carries a `#brands` anchor on the "Brands & collaborators"
section (`components/ReaderTicker.js`, `<section id="brands">`). The reader's
rail is fixed, so following the link scrolled the section's top — which is 2.5 to
4.5 rem of padding — to the very top of the viewport, and the heading opened
under the rail.

## The fix

`app/ReaderReference.css` gives `.rd-brands` the same offset the three
destinations already use:

```css
.page.rd .rd-brands { … scroll-margin-top: calc(var(--rd-nav-height) + 0.75rem); }
```

`--rd-nav-height` is the reader's own rail height including the safe-area inset
(`app/ReaderTokens.css`), and `#work`, `#about` and `#lab` already scroll with
exactly `calc(var(--rd-nav-height) + 0.75rem)`. This is one declaration copying
an existing pattern, not a new number.

## How to land it

```sh
cd shycodelix-site
git apply --check patches/site-brands-anchor/0001/brands-scroll-offset.patch
git apply         patches/site-brands-anchor/0001/brands-scroll-offset.patch
```

## What was checked, and what was not

Read, not run: `ReaderTicker.js` renders `<section id="brands">` and the heading
`<h2 id="rd-brands-title">Brands &amp; collaborators</h2>`; `ReaderReference.css`
styles `.rd-brands` with no `scroll-margin-top`; `ReaderTokens.css` sets
`scroll-margin-top: calc(var(--rd-nav-height) + 0.75rem)` on `#work`, `#about`
and `#lab`; `--rd-nav-height` is `calc(3.4rem + env(safe-area-inset-top, 0px))`.

**Not checked here:** the landing in a browser. There is no shell on this
machine, so neither the patch nor the page was rendered. Andy's own read at 390
is the proof this item wants, and `git apply --check` is the first thing to run.
