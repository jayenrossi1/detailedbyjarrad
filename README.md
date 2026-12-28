# Detailed By Jarrad: website

Edit `data.json`, then build:

    python3 build.py          # draft preview: banner and noindex (default)
    python3 build.py --live   # live site, once the owner has approved it

Then publish: `index.html` and `img/` are what visitors get.

## What to fill in (data.json)

- `phone`, `email`, `hours`, `suburbs`: contact details and service areas. Blank values are hidden on the site. The towns must match `_src/map.json`.
- `services[].prices`: the price for each vehicle size (`small`, `medium`, `large`). `null` shows "Price on request".
- `services[].group`: which menu group the service sits in (`service_groups`).
- `dirt_levels[].quote_only`: when `true`, choosing that level shows "Quoted from your photos" in place of a price.
- `form_endpoint`: the address that receives quote requests and photos.
- `photo_limit`: the most photos a customer can add (6 by default).
- `reviews.json`: the Google reviews, rating and link.
- `work.json`: the words and pictures of the work section.

## Hiding the packages

Set `services_enabled` to `false` in `data.json` to hide the services list and the estimate form. The estimate buttons become a text link to the owner. Set it to `true` (or remove the line) to bring everything back. Nothing is deleted either way.

## How the page behaves

A normal website: nothing moves unless the visitor moves it.

- **Hero**: the ute from the badge, covered in red dirt with one stroke already wiped clean. Visitors can wipe off the rest with the mouse or a finger. It is two pictures, one on top of the other, so it runs on anything. The badge's ring is the cloth, and the small ring beside "Wipe the dirt off" fills up as the ute comes clean.
- **The work**: one wide picture and three smaller ones. When there are real photos of Jarrad's work, put them in `img/` and name them in `work.json`.
- **Reviews**: one at a time in big type. Swipe, or use the arrows.
- **Areas**: a road map with the eight towns as buttons. Tap one and the ute parks there, and the button beside it texts Jarrad with that town in the message.
- **Clothing**: the back print on black cloth. Add photos in `merch.json` when they are ready.
- **Contact**: text and call straight away, then a message builder: three taps write the first text.

## How the estimate works

Estimate = the chosen services' prices for the selected vehicle size, added together. It shows "To be confirmed" if any chosen service has no price yet, and "Quoted from your photos" for heavy jobs. The owner confirms the final price.

## Clothing store (merch.json)

The Clothing section and its menu link appear only when `products` has at least one item. Each product:

    {
      "id": "tee",
      "name": "Logo Tee",
      "price": 35,
      "description": "Heavyweight cotton, regular fit.",
      "sizes": ["S", "M", "L", "XL"],
      "colours": ["Black"],
      "image": "img/merch/logo-tee.webp",
      "sold_out": false
    }

- `image`: a square photo in `img/merch/`, about 900 px wide.
- `sold_out`: `true` replaces the button with "Sold out".
- `postage` (top level): `flat` is the postage price in dollars, and `free_over` is the order value at which postage is free. The rates are only shown in the cart, beside the Post option.

The cart sends the order to the owner by text or email. He confirms it and arranges payment.

## Files

- `index.html`: the built page. Never edit it by hand.
- `_src/`: page parts (head, body, CSS, JavaScript, JSON-LD, the road map). Edit these, then rebuild.
- `img/scene/`: every picture of the ute, all taken from one 3D scene. `img/og.jpg` is the picture shown when the link is shared.
- `build.py`: assembles `index.html` and stamps the "Site updated" time in Brisbane time.
- `tools/studio/`: the 3D ute and its studio. Not part of the website: it only takes the pictures. `tools/studio/make/pictures.py` takes them again after a change.
- `tools/tests/site.py`: checks the whole page: links, messages, the wipe, cart, quote form, reviews, keyboard, and 18 screen sizes. Run it before publishing.
- `fonts/`: Archivo, subset to Latin and self-hosted (SIL Open Font License, see `fonts/OFL-Archivo.txt`).

## Going back

- `2c40e00`: the version with the live 3D scene and the scrolling story.
- `03519bc`: the version before that.

To bring one back: `git checkout 2c40e00 -- . && git commit -m "Bring back an earlier version"`, then push.
