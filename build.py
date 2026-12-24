#!/usr/bin/env python3
"""Assemble index.html from the _src parts, data.json and the inlined assets.

    python3 build.py          draft preview: banner and noindex (default)
    python3 build.py --live   live site: no banner, indexable

The page itself is one file: font, logo, CSS and the main script are inlined.
Two things load beside it: the first picture of the ute (img/stills), and, once
the page is up, the studio in assets/ (the 3D ute, its renderer and the map).
The page works without the studio: browsers that cannot run it get the stills.
"""
import base64
import datetime as dt
import hashlib
import html
import json
import pathlib
from urllib.parse import quote
import sys
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "_src"
LIVE = "--live" in sys.argv[1:]


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


def data_uri(relative, mime):
    raw = (ROOT / relative).read_bytes()
    return f"data:{mime};base64," + base64.b64encode(raw).decode("ascii")


def esc(value):
    return html.escape(str(value or "").strip(), quote=True)


def version(*paths):
    """A short fingerprint of some files, so browsers fetch them again only when they change."""
    digest = hashlib.sha256()
    for path in paths:
        digest.update((ROOT / path).read_bytes())
    return "?v=" + digest.hexdigest()[:10]


def tel(number):
    return "tel:" + "".join(ch for ch in number if ch.isdigit() or ch == "+")


def intl_digits(number):
    """Australian number to international digits for WhatsApp: 0412 345 678 -> 61412345678."""
    digits = "".join(ch for ch in number if ch.isdigit())
    if number.strip().startswith("+"):
        return digits
    if digits.startswith("0"):
        return "61" + digits[1:]
    return digits


def stamp(moment):
    hour = moment.hour % 12 or 12
    ampm = "am" if moment.hour < 12 else "pm"
    return f"{moment:%a} {moment.day} {moment:%b %Y}, {hour}:{moment.minute:02d} {ampm}"


def join_names(names):
    if len(names) <= 1:
        return "".join(names)
    return ", ".join(names[:-1]) + " and " + names[-1]


def is_number_or_blank(value):
    """A price is a number, or null while it is still pending."""
    if value is None:
        return True
    return isinstance(value, (int, float)) and not isinstance(value, bool) and value >= 0


def main():
    data = json.loads((ROOT / "data.json").read_text(encoding="utf-8"))
    now = dt.datetime.now(ZoneInfo(data["timezone"]))

    services = data["services"]
    vehicles = data["vehicle_types"]
    dirts = data["dirt_levels"]

    sizes = [v["id"] for v in vehicles]
    for s in services:
        prices = s.get("prices")
        if prices is not None and not all(
            isinstance(prices.get(size), (int, float)) and prices[size] >= 0 for size in sizes
        ):
            raise SystemExit(f"Build stopped: '{s['name']}' needs a price for every vehicle size, or null.")

    name = esc(data["business_name"])
    owner = esc(data["owner"])
    facebook = esc(data["facebook_url"])
    phone = data.get("phone", "").strip()
    email = data.get("email", "").strip()
    hours = data.get("hours", "").strip()
    suburbs = [s.strip() for s in data.get("suburbs", []) if s.strip()]

    currency = data.get("currency", "$")

    def money_text(value):
        return f"{currency}{value:,.0f}"

    def price_block(s):
        prices = s.get("prices")
        if prices is None:
            return '<div class="menu__price"><span class="menu__figure menu__figure--ask">Price on request</span></div>'
        first = vehicles[0]
        return (
            f'<div class="menu__price" data-prices="{esc(json.dumps(prices))}">'
            f'<span class="menu__from">{esc(first.get("short", first["name"]))}</span>'
            f'<span class="menu__figure" data-value="{prices[first["id"]]}">{money_text(prices[first["id"]])}</span></div>'
        )

    def service_row(s):
        includes = "".join(f"<li>{esc(i)}</li>" for i in s.get("includes", []))
        includes_html = f'<ul class="menu__includes">{includes}</ul>' if includes else ""
        return (
            '<li class="menu__item">'
            f'<div class="menu__text"><h4>{esc(s["name"])}</h4>'
            f'<p>{esc(s["summary"])}</p>{includes_html}</div>'
            f"{price_block(s)}"
            '<button class="btn btn-line menu__add" type="button" '
            f'data-service="{esc(s["id"])}" data-name="{esc(s["name"])}" aria-pressed="false">'
            "Add to quote</button>"
            "</li>"
        )

    # One switch reprices the whole menu for the chosen vehicle size.
    size_switch = (
        '<div class="size-switch"><span class="size-switch__label" id="size-switch-label">Show prices for</span>'
        '<div class="seg-group" role="radiogroup" aria-labelledby="size-switch-label">'
        + "".join(
            f'<label class="seg"><input type="radio" name="menu-size" value="{esc(v["id"])}"{" checked" if i == 0 else ""}>'
            f'<span>{esc(v.get("short", v["name"]))}</span></label>'
            for i, v in enumerate(vehicles)
        )
        + "</div></div>"
    )

    service_rows = "\n      ".join(
        f'<div class="menu-group{" menu-group--dark" if g.get("dark") else ""}">'
        f'<h3 class="menu__group">{esc(g["name"])}</h3>\n      <ul class="menu">\n      '
        + "\n      ".join(service_row(s) for s in services if s.get("group") == g["id"])
        + "\n      </ul></div>"
        for g in data["service_groups"]
    )
    vehicle_options = "".join(
        f'<option value="{esc(v["id"])}">{esc(v["name"])}</option>' for v in vehicles
    )
    dirt_options = "".join(
        f'<option value="{esc(d["id"])}">{esc(d["name"])}</option>' for d in dirts
    )

    rv = json.loads((ROOT / "reviews.json").read_text(encoding="utf-8"))

    def review_li(r):
        size = len(r["text"])
        scale = "xl" if size < 70 else "l" if size < 150 else "m" if size < 240 else "s"
        return (
            f'<li class="review review--{scale}">'
            '<span class="stars" role="img" aria-label="5 out of 5 stars"></span>'
            f'<blockquote>{esc(r["text"])}</blockquote>'
            f'<p class="review__name">{esc(r["name"])}</p>'
            "</li>"
        )

    featured = int(rv.get("featured", 6))
    reviews_top = "\n      ".join(review_li(r) for r in rv["items"][:featured])
    reviews_rest = "\n        ".join(review_li(r) for r in rv["items"][featured:])
    reviews_all = "\n      ".join(review_li(r) for r in rv["items"])
    reviews_link = ""
    if rv.get("google_url", "").strip():
        reviews_link = (
            f' <a href="{esc(rv["google_url"])}" target="_blank" rel="noopener">Read them on Google</a>.'
        )

    # Every way to reach the owner. Each appears only when its detail is filled in.
    whatsapp = data.get("whatsapp", "").strip()
    messenger = data.get("messenger_url", "").strip()
    instagram = data.get("instagram_url", "").strip()
    tiktok = data.get("tiktok_url", "").strip()
    youtube = data.get("youtube_url", "").strip()
    google = data.get("google_url", "").strip()
    texting = bool(data.get("text_enabled", True))
    sms_body = "Hi " + data["owner"] + ", I'd like a quote for a car detail."

    def ways():
        out = []
        if phone:
            out.append(("Call", esc(phone), tel(phone), False))
            if texting:
                out.append(("Text", esc(phone), "sms:" + tel(phone)[4:] + "?&body=" + quote(sms_body), False))
        if whatsapp:
            out.append(("WhatsApp", esc(whatsapp), "https://wa.me/" + intl_digits(whatsapp) + "?text=" + quote(sms_body), True))
        if email:
            out.append(("Email", esc(email).replace("@", "<wbr>@"), "mailto:" + esc(email) + "?subject=" + quote("Quote request"), False))
        if messenger:
            out.append(("Messenger", "Message on Facebook", esc(messenger), True))
        out.append(("Facebook", "Detailed By Jarrad", facebook, True))
        if instagram:
            out.append(("Instagram", "Photos of recent work", esc(instagram), True))
        if tiktok:
            out.append(("TikTok", "Videos of recent work", esc(tiktok), True))
        if youtube:
            out.append(("YouTube", "Videos of recent work", esc(youtube), True))
        if google:
            out.append(("Google", "Reviews and business listing", esc(google), True))
        return out

    # Simple line symbols, drawn with the page's own colours. These are generic
    # symbols, not the companies' logos.
    icon_paths = {
        "Call": '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
        "Text": '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
        "WhatsApp": '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z"/>',
        "Messenger": '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z"/>',
        "Email": '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/>',
        "Facebook": '<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>',
        "Instagram": '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
        "TikTok": '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
        "YouTube": '<polygon points="6 3 20 12 6 21 6 3"/>',
        "Google": '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    }

    def icon(label):
        return (
            '<svg class="way__icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" '
            f'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{icon_paths.get(label, "")}</svg>'
        )

    contact_items = "\n        ".join(
        '<li><a class="way" href="' + href + '"'
        + (' target="_blank" rel="noopener"' if external else "")
        + f'><span class="way__badge">{icon(label)}</span>'
        + f'<span class="way__words"><span class="way__label">{label}</span><span class="way__detail">{detail}</span></span></a></li>'
        for label, detail, href, external in ways()
    )
    foot_ways = "\n      ".join(
        '<li><a href="' + href + '"' + (' target="_blank" rel="noopener"' if external else "") + f'>{icon(label)}{label}</a></li>'
        for label, detail, href, external in ways()
    )
    header_call = f'<a class="head-call" href="{tel(phone)}">Call</a>' if phone else ""
    # Hero: a call button beside the estimate button. Falls back to Facebook with no phone number.
    if phone:
        hero_call = (
            f'<a class="btn btn-ghost btn-call" href="{tel(phone)}" aria-label="Call now on {esc(phone)}">'
            '<svg class="btn-call__icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" '
            'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
            + icon_paths["Call"] + "</svg>Call now</a>"
        )
    else:
        hero_call = f'<a class="btn btn-ghost" href="{facebook}" target="_blank" rel="noopener">Message on Facebook</a>'

    # Merch store. Hidden until merch.json lists at least one product.
    merch = json.loads((ROOT / "merch.json").read_text(encoding="utf-8"))
    products = merch.get("products", [])

    def product_card(item):
        image = item.get("image", "").strip()
        if image and not (ROOT / image).is_file():
            raise SystemExit(f"Build stopped: merch image not found: {image}")
        if not isinstance(item.get("price"), (int, float)):
            raise SystemExit(f"Build stopped: merch item '{item.get('name')}' needs a price.")
        pid = esc(item["id"])
        picture = (
            f'<img class="product__img" src="{esc(image)}" alt="{esc(item["name"])}" '
            'width="640" height="640" loading="lazy" decoding="async">'
            if image else ""
        )
        price = f'{currency}{item["price"]:,.0f}' if float(item["price"]).is_integer() else f'{currency}{item["price"]:,.2f}'
        colours = f'<p class="product__fact">Colours: {esc(", ".join(item["colours"]))}</p>' if item.get("colours") else ""
        desc = f'<p>{esc(item["description"])}</p>' if item.get("description") else ""
        if item.get("sold_out"):
            action = '<div class="product__row"><span class="btn btn-line product__add is-off">Sold out</span></div>'
        else:
            sizes = item.get("sizes") or []
            chips = ""
            if sizes:
                chips = (
                    f'<fieldset class="sizes"><legend>Choose your size</legend><div class="sizes__row">'
                    + "".join(
                        f'<label class="size-chip"><input type="radio" name="size-{pid}" value="{esc(sz)}">'
                        f"<span>{esc(sz)}</span></label>"
                        for sz in sizes
                    )
                    + "</div></fieldset>"
                )
            action = (
                f"{chips}"
                '<button class="btn btn-primary product__add" type="button">Add to cart</button>'
                '<p class="product__msg" role="status" aria-live="polite"></p>'
            )
        return (
            f'<li class="product" data-product="{pid}" data-name="{esc(item["name"])}" '
            f'data-price="{round(item["price"] * 100)}">{picture}<div class="product__body"><h3>{esc(item["name"])}</h3>'
            f'<p class="product__price">{price}</p>{desc}{colours}{action}</div></li>'
        )

    if products:
        merch_intro = esc(merch.get("intro") or f"Shirts and hoodies from {data['business_name']}.")
        # Postage rates are stated in the cart only, never under the products.
        post_cfg = merch.get("postage") or {}

        def money(v):
            v = float(v)
            return f"${v:.0f}" if v == int(v) else f"${v:.2f}"

        post_flat = float(post_cfg.get("flat", 0) or 0)
        post_free = float(post_cfg.get("free_over", 0) or 0)
        if post_flat and post_free:
            post_rate = f" ({money(post_flat)}, free on orders of {money(post_free)} or more)"
        elif post_flat:
            post_rate = f" ({money(post_flat)})"
        else:
            post_rate = " (free)"
        merch_section = (
            '<section class="merch" id="merch" data-station="cloth" aria-labelledby="merch-title"><div class="wrap merch__layout">'
            f'<div class="merch__head"><h2 id="merch-title">Clothing</h2><p class="intro">{merch_intro}</p></div>'
            '<ul class="products">' + "".join(product_card(i) for i in products) + "</ul></div></section>"
        )
        nav_merch = '<a href="#merch">Clothing</a>'
        area_name = esc(data.get("area", ""))
        merch_cart = (
            '<button class="cart-fab" id="cart-fab" type="button" aria-haspopup="dialog" hidden>Cart (0)</button>'
            '<dialog class="drawer" id="cart" aria-labelledby="cart-title"><div class="drawer__inner">'
            '<div class="drawer__head"><h2 id="cart-title">Your cart</h2>'
            '<button class="btn btn-ghost btn-sm" type="button" data-close>Close</button></div>'
            '<ul class="cart-items" id="cart-items"></ul>'
            '<p class="note" id="cart-empty">Your cart is empty. Add a tee or hoodie from the Clothing section.</p>'
            '<div id="cart-checkout">'
            '<fieldset class="cart-delivery"><legend>Delivery</legend>'
            f'<label><input type="radio" name="cart-delivery" value="pickup" checked> Pickup or drop off on the {area_name} (free)</label>'
            f'<label><input type="radio" name="cart-delivery" value="post"> Post, Australia wide{post_rate}</label></fieldset>'
            '<dl class="cart-totals"><div><dt>Items</dt><dd id="cart-sub"></dd></div>'
            '<div><dt>Delivery</dt><dd id="cart-post"></dd></div>'
            '<div class="cart-total"><dt>Total</dt><dd id="cart-total"></dd></div></dl>'
            f'<p class="help">Send your order to {owner}. He replies to confirm it and arrange payment.</p>'
            '<div class="cart-actions"><a class="btn btn-primary" id="cart-sms" href="#merch">Order by text</a>'
            '<a class="btn btn-ghost" id="cart-email" href="#merch">Order by email</a></div>'
            "</div></div></dialog>"
        )
    else:
        merch_section = ""
        nav_merch = ""
        merch_cart = ""

    rating_inner = (
        f'<span class="rating__score">{esc(rv["rating"])}</span>'
        '<span class="rating__text"><span class="stars rating__stars" aria-hidden="true"></span>'
        f'<span class="rating__count">{int(rv["count"])} reviews on Google</span></span>'
    )
    rating_label = f'Rated {esc(rv["rating"])} out of 5 from {int(rv["count"])} reviews on Google'
    if rv.get("google_url", "").strip():
        rating_box = (
            f'<a class="rating" href="{esc(rv["google_url"])}" target="_blank" rel="noopener" '
            f'aria-label="{rating_label}. Read them on Google">{rating_inner}</a>'
        )
    else:
        rating_box = f'<div class="rating" role="img" aria-label="{rating_label}">{rating_inner}</div>'

    hero_rating = (
        f'<a class="hero__rating" href="#reviews" aria-label="{rating_label}. Read the reviews">'
        '<span class="stars" aria-hidden="true"></span>'
        f'<span>{esc(rv["rating"])} from {int(rv["count"])} Google reviews</span></a>'
    )

    # The scroll story. Every quote has to be a real one, word for word.
    story = json.loads((ROOT / "story.json").read_text(encoding="utf-8"))
    said = {r["name"]: r["text"] for r in rv["items"]}

    def act(a):
        quote_ = a["quote"]
        if quote_["text"] not in said.get(quote_["name"], ""):
            raise SystemExit(f"Build stopped: the quote from {quote_['name']} is not word for word in reviews.json.")
        extra = ""
        if a.get("colours"):
            extra = (
                '<fieldset class="colours" id="colours"><legend class="visually-hidden">Paint colour</legend>'
                + "".join(
                    f'<label class="colour"><input type="radio" name="colour" value="{esc(c[0])}"{" checked" if i == 0 else ""}>'
                    f'<span class="colour__chip" style="--c:{esc(c[2])}"></span><span class="visually-hidden">{esc(c[1])}</span></label>'
                    for i, c in enumerate(a["colours"])
                )
                + '</fieldset><p class="colours__name" id="colour-name" aria-live="polite">' + esc(a["colours"][0][1]) + "</p>"
            )
        hint = f'<span class="act__hint">{esc(a["hint"])}</span>' if a.get("hint") else ""
        words = f'<p class="act__text">{esc(a["text"])} {hint}</p>' if a["text"] else f'<p class="act__text act__hint">{esc(a.get("hint"))}</p>'
        return (
            f'<div class="act act--{esc(a["side"])}" id="act-{esc(a["id"])}" data-station="{esc(a["id"])}"><div class="act__pin"><div class="act__copy">'
            f'<h3>{esc(a["title"])}</h3>{words}{extra}'
            f'<figure class="said"><span class="stars" aria-hidden="true"></span><blockquote>{esc(quote_["text"])}</blockquote><figcaption>{esc(quote_["name"])}</figcaption></figure>'
            "</div></div></div>"
        )

    story_html = "\n    ".join(act(a) for a in story["acts"])

    # The road map: the studio drives on it; browsers without the studio get a drawing of the same roads.
    road_map = json.loads(read("map.json"))
    known = [t["n"] for t in road_map["towns"]]
    if suburbs and sorted(known) != sorted(suburbs):
        raise SystemExit("Build stopped: the towns in _src/map.json and data.json do not match.")
    map_x, map_y = road_map["lo"]
    map_w, map_h = road_map["size"]

    def flat(x, y):
        return f"{x - map_x:.1f} {map_h - (y - map_y):.1f}"

    roads_svg = "".join(
        '<path d="M' + "L".join(flat(r["p"][i], r["p"][i + 1]) for i in range(0, len(r["p"]), 2)) + '"/>' for r in road_map["roads"]
    )
    towns_svg = "".join(
        f'<g transform="translate({flat(t["x"], t["y"])})"><circle r="1.5"/><text x="2.6" y="1.1">{esc(t["n"])}</text></g>' for t in road_map["towns"]
    )
    map_svg = (
        f'<svg class="reach__map" viewBox="0 0 {map_w + 14:.0f} {map_h:.0f}" role="img" aria-label="Map of the towns {owner} covers">'
        f"<g>{roads_svg}</g>{towns_svg}</svg>"
    )

    def sms_link(text):
        return "sms:" + tel(phone)[4:] + "?&body=" + quote(text)

    can_text = bool(phone and texting)
    town_text = "Hi " + data["owner"] + ", I'd like a quote for a car detail in {town}."
    first_town = known[0]
    if can_text:
        town_cta = f'<a class="btn btn-primary" id="town-cta" href="{sms_link(town_text.format(town=first_town))}"><span>Text {owner} from <span id="town-name">{esc(first_town)}</span></span></a>'
    else:
        town_cta = f'<a class="btn btn-primary" id="town-cta" href="#contact"><span>Contact {owner} from <span id="town-name">{esc(first_town)}</span></span></a>'
    hours_line = f'<p class="reach__hours">{esc(hours)}</p>' if hours else ""
    reach = (
        '<section class="reach" id="areas" data-station="map" aria-labelledby="areas-title"><div class="reach__pin"><div class="reach__copy">'
        '<h2 id="areas-title">He comes to you</h2>'
        f'<p class="lead">{owner} covers the whole {esc(data.get("area", ""))}. Pick your town.</p>'
        '<ul class="town-list" id="town-list">'
        + "".join(f'<li><button type="button" data-town="{i}" aria-pressed="{"true" if i == 0 else "false"}">{esc(t)}</button></li>' for i, t in enumerate(known))
        + f'</ul><div class="reach__go">{town_cta}{hours_line}</div></div>{map_svg}'
        '<div class="town-labels" id="town-labels" aria-hidden="true">'
        + "".join(f'<span class="town-label" data-label="{i}"><b>{esc(t)}</b></span>' for i, t in enumerate(known))
        + "</div></div></section>"
    ) if suburbs else ""

    # Three taps that write the first message.
    def pills(name_, legend, options, checked=0):
        return (
            f'<fieldset class="pills"><legend>{esc(legend)}</legend><div class="pills__row">'
            + "".join(
                f'<label class="pill"><input type="radio" name="{name_}" value="{esc(value)}"{" checked" if i == checked else ""}><span>{esc(label)}</span></label>'
                for i, (value, label) in enumerate(options)
            )
            + "</div></fieldset>"
        )

    asker = ""
    if can_text or email:
        drives = [(v.get("short", v["name"]), v.get("short", v["name"])) for v in vehicles]
        ask_text = f"Hi {data['owner']}, I'd like a quote for a car detail."
        asker = (
            '<div class="asker" id="asker"><div class="asker__picks"><h3>Three taps and it is written</h3>'
            + pills("ask-car", "What do you drive?", drives, len(drives) - 1)
            + pills("ask-job", "What needs doing?", [("inside", "Inside"), ("outside", "Outside"), ("inside and out", "Inside and out")], 2)
            + pills("ask-town", "Where are you?", [(t, t) for t in known])
            + '</div><div class="asker__send"><p class="bubble" id="asker-text" aria-live="polite">' + esc(ask_text) + '</p><div class="actions">'
            + (f'<a class="btn btn-primary" id="asker-sms" href="{sms_link(ask_text)}">Text it to {owner}</a>' if can_text else "")
            + (f'<a class="btn btn-ghost" id="asker-mail" href="mailto:{esc(email)}?subject={quote("Quote request")}&amp;body={quote(ask_text)}">Email it instead</a>' if email else "")
            + "</div></div></div>"
        )

    finale_actions = (
        (f'<a class="btn btn-primary" href="sms:{tel(phone)[4:]}?&amp;body={quote(sms_body)}">Text {owner}</a>' if can_text else "") + hero_call
    )

    area_name = data.get("area", "").strip()
    if suburbs and area_name:
        areas = f'<p class="areas">We cover the {esc(area_name)}, including {esc(join_names(suburbs))}.</p>'
    elif suburbs:
        areas = f'<p class="areas">We cover {esc(join_names(suburbs))}.</p>'
    else:
        areas = ""

    if phone:
        sticky_second = f'<a class="btn btn-ghost" href="{tel(phone)}">Call</a>'
    else:
        sticky_second = '<a class="btn btn-ghost" href="#contact">Contact</a>' 
    foot_hours = f'<p class="hours">{esc(hours)}</p>' if hours else ""

    draft_bar = ""
    robots = ""
    if not LIVE:
        draft_bar = (
            f'<div class="draft-bar" role="note">Draft for {owner} to review. '
            + ("Some prices are still to be confirmed." if data.get("services_enabled", True) else "Packages are hidden for now.")
            + "</div>"
        )
        robots = '<meta name="robots" content="noindex, nofollow">'

    ld = json.loads(read("ld.json"))
    ld["name"] = data["business_name"]
    ld["description"] = data["tagline"]
    ld["sameAs"] = [data["facebook_url"]]
    ld["makesOffer"] = [
        {"@type": "Offer", "itemOffered": {"@type": "Service", "name": s["name"]}}
        for s in services
    ]
    if not data.get("services_enabled", True):
        ld.pop("makesOffer", None)
    same_as = [u for u in (data["facebook_url"], instagram, tiktok, youtube, google) if u]
    ld["sameAs"] = same_as
    if phone:
        ld["telephone"] = phone
    if email:
        ld["email"] = email
    if suburbs:
        ld["areaServed"] = suburbs
    if data.get("opening_hours"):
        ld["openingHours"] = data["opening_hours"]
    ld_tag = (
        '<script type="application/ld+json">'
        + json.dumps(ld, ensure_ascii=False, indent=2).replace("</", "<\\/")
        + "</script>"
    )

    values = {
        "{{BUSINESS}}": name,
        "{{OWNER}}": owner,
        "{{TAGLINE}}": esc(data["tagline"]),
        "{{FACEBOOK}}": facebook,
        "{{YEAR}}": str(now.year),
        "{{STAMP}}": f"{stamp(now)} {now.tzname()}",
        "{{STAMP_ISO}}": now.isoformat(timespec="minutes"),
        "{{SERVICES}}": service_rows,
        "{{AREAS}}": areas,
        "{{MERCH}}": merch_section,
        "{{RATING_BOX}}": rating_box,
        "{{HERO_RATING}}": hero_rating,
        "{{HERO_CALL}}": hero_call,
        "{{STORY_TITLE}}": esc(story["title"]),
        "{{STORY}}": story_html,
        "{{REACH}}": reach,
        "{{ASKER}}": asker,
        "{{FINALE_ACTIONS}}": finale_actions,
        "{{V}}": version("img/stills/hero-wide.webp", "img/stills/hero-tall.webp"),
        "{{SIZE_SWITCH}}": size_switch,
        "{{REVIEWS_ALL}}": reviews_all,
        "{{MERCH_CART}}": merch_cart,
        "{{AREA}}": esc(data.get("area", "")),
        "{{SITE_URL}}": esc(data.get("site_url", "")),
        "{{NAV_MERCH}}": nav_merch,
        "{{REVIEWS_TOP}}": reviews_top,
        "{{REVIEWS_REST}}": reviews_rest,
        "{{REVIEWS_LINK}}": reviews_link,
        "{{REVIEW_RATING}}": esc(rv["rating"]),
        "{{REVIEW_COUNT}}": str(int(rv["count"])),
        "{{REVIEW_SHOWN}}": str(len(rv["items"])),
        "{{VEHICLE_OPTIONS}}": vehicle_options,
        "{{DIRT_OPTIONS}}": dirt_options,
        "{{PHOTO_LIMIT}}": str(int(data.get("photo_limit", 6))),
        "{{CONTACT_WAYS}}": contact_items,
        "{{FOOT_WAYS}}": foot_ways,
        "{{HEADER_CALL}}": header_call,
        "{{FOOT_HOURS}}": foot_hours,
        "{{STICKY_SECOND}}": sticky_second,
        "{{DRAFT}}": draft_bar,
        "{{ROBOTS}}": robots,
        "{{LD}}": ld_tag,
        "{{LOGO_SMALL}}": data_uri("img/badge-96.webp", "image/webp"),
        "{{FONT_ARCHIVO}}": data_uri("fonts/archivo-subset.woff2", "font/woff2"),
        "{{FAVICON}}": data_uri("img/favicon-64.png", "image/png"),
        "{{APPLE_ICON}}": data_uri("img/apple-touch-180.png", "image/png"),
    }

    def fill(text):
        for key, value in values.items():
            text = text.replace(key, value)
        if "{{" in text:
            raise SystemExit("Build stopped: a placeholder was left unfilled.")
        return text

    config = {
        "owner": data["owner"],
        "formEndpoint": data.get("form_endpoint", "").strip(),
        "formMode": data.get("form_mode", "fetch"),
        "email": email,
        "currency": data.get("currency", "$"),
        "photoLimit": int(data.get("photo_limit", 6)),
        "services": {s["id"]: s.get("prices") for s in services},
        "dirts": [{"id": d["id"], "quote": bool(d.get("quote_only"))} for d in dirts],
        "merch": {
            "postage": round(float((merch.get("postage") or {}).get("flat", 0)) * 100),
            "freeOver": round(float((merch.get("postage") or {}).get("free_over", 0)) * 100),
            "phone": tel(phone)[4:] if phone else "",
            "area": data.get("area", ""),
        },
        "studio": {
            "base": "assets/",
            "v": version("assets/studio.js", "assets/ute.bin", "assets/badge.webp", "assets/map.png", "assets/print.webp"),
            "stills": "img/stills/",
            "stillsV": version(*sorted(str(f.relative_to(ROOT)) for f in (ROOT / "img/stills").glob("*.webp"))),
            "map": road_map,
        },
        "text": tel(phone)[4:] if can_text else "",
    }
    config_json = json.dumps(config, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

    page = "\n".join([
        "<!doctype html>",
        '<html lang="en-AU">',
        "<head>",
        fill(read("head.html")),
        f"<style>\n{fill(read('style.css'))}\n</style>",
        "</head>",
        "<body>",
        fill(read("body.html")),
        f"<script>window.SITE_CONFIG = {config_json};</script>",
        f"<script>\n{read('app.js')}\n</script>",
        "</body>",
        "</html>",
        "",
    ])

    # Packages switched off (services_enabled: false in data.json): the services list and the
    # estimate form stay in the file but are hidden, and the estimate buttons become a text link.
    if not data.get("services_enabled", True):
        contact_href = ("sms:" + tel(phone)[4:] + "?&body=" + quote(sms_body)) if (phone and texting) else "#contact"
        contact_label = f"Text {owner}" if (phone and texting) else "Contact"
        cta = '<a class="btn btn-primary" href="#quote">Get an estimate</a>'
        assert page.count(cta) == 2, "expected two estimate buttons"
        page = page.replace(cta, f'<a class="btn btn-primary" href="{contact_href}">{contact_label}</a>')
        page = page.replace("<body>", '<body class="services-off">', 1)
        page = page.replace('<a class="skip-link" href="#services">Skip to services</a>', '<a class="skip-link" href="#reviews">Skip to reviews</a>', 1)
        old_desc = "Choose your services, add photos of your car and get an estimate."
        assert page.count(old_desc) == 1
        page = page.replace(old_desc, "We come to you.")

    depth = 0
    for match in __import__("re").finditer(r"<section\b[^>]*>|</section>", page):
        tag = match.group(0)
        if tag.startswith("</"):
            depth -= 1
        else:
            if depth > 0 and 'class="estimate"' not in tag:
                raise SystemExit("Build stopped: a page section is nested inside another section.")
            depth += 1
    if depth != 0:
        raise SystemExit("Build stopped: unbalanced section tags.")

    out = ROOT / "index.html"
    out.write_text(page, encoding="utf-8")
    mode = "live" if LIVE else "draft"
    size_kb = len(page.encode("utf-8")) / 1024
    print(f"Built index.html ({mode}), stamped {stamp(now)} {now.tzname()}, {size_kb:.1f} KB")


if __name__ == "__main__":
    main()
