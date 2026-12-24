# Detailed By Jarrad: website

Edit `data.json`, then build:

    python3 build.py          # draft preview: banner and noindex (default)
    python3 build.py --live   # live site, once the owner has approved it

Then publish: `index.html`, `assets/` and `img/` are what visitors get.

## What to fill in (data.json)

- `phone`, `email`, `hours`, `suburbs`: contact details and service areas. Blank values are hidden on the site. The towns must match `_src/map.json`.
- `services[].prices`: the price for each vehicle size (`small`, `medium`, `large`). `null` shows "Price on request".
- `services[].group`: which menu group the service sits in (`service_groups`).
- `dirt_levels[].quote_only`: when `true`, choosing that level shows "Quoted from your photos" in place of a price.
- `form_endpoint`: the address that receives quote requests and photos.
- `photo_limit`: the most photos a customer can add (6 by default).
- `reviews.json`: the Google reviews, rating and link.
- `story.json`: the words of the scroll story. Every quote has to be word for word from `reviews.json`, or the build stops.

## Hiding the packages

Set `services_enabled` to `false` in `data.json` to hide the services list and the estimate form. The estimate buttons become a text link to the owner. Set it to `true` (or remove the line) to bring everything back. Nothing is deleted either way.

## How the page behaves

- **The studio**: one 3D scene sits behind the whole page. It is Jarrad's rig from the badge, built for this site. The page shows a still picture of it straight away, then swaps in the live one once the page has loaded (about 0.9 MB, fetched in the background).
- **Hero**: the ute arrives covered in red dirt. Visitors wipe it off with the mouse or a finger. The badge's ring is the cloth, and it fills up as the ute comes clean.
- **Story**: six stops, driven by scrolling: dirt, wash, polish, protection, inside, handed back. On the polish stop the inspection light follows the pointer. On the last stop visitors can try a paint colour, and the ute keeps it for the rest of the page.
- **Areas**: the floor becomes a map of the Tablelands roads. Pick a town and the ute drives there. The button below then texts Jarrad with that town in the message.
- **Clothing**: the back print on moving cloth. Add photos in `merch.json` when they are ready.
- **Contact**: headlights out of the dark, then a message builder: three taps write the first text.
- **Slower devices** get a lower drawing resolution by themselves. Browsers without 3D, visitors with "reduce motion" on, and anyone saving data get the stills in `img/stills` and a drawn map instead. Everything else works the same.
- Nothing is drawn while the scene is off screen or standing still.

To see the version without 3D, add `?studio=off` to the address. `?studio=force` runs the 3D even where it would be slow.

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
- `assets/`: the studio: its script, the 3D ute, the map and the print.
- `img/stills/`: pictures of the studio, wide and tall. `img/og.jpg` is the picture shown when the link is shared.
- `build.py`: assembles `index.html` and stamps the "Site updated" time in Brisbane time.
- `tools/studio/`: the source of the 3D scene and the ute, and the scripts that rebuild them (`tools/studio/build.sh`).
- `tools/tests/site.py`: checks the whole page: links, messages, cart, quote form, reviews, keyboard, and 18 screen sizes. Run it before publishing.
- `fonts/`: Archivo, subset to Latin and self-hosted (SIL Open Font License, see `fonts/OFL-Archivo.txt`).

## Going back

The version before the 3D studio is commit `03519bc`. To bring it back: `git checkout 03519bc -- . && git commit -m "Bring back the previous version"`, then push.
