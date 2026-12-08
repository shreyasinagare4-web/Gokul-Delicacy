# Gokul Delicacy

Website for **Gokul Delicacy** (गोकुल डेलीकेसी), a pure vegetarian family restaurant on Deeg Road, Govardhan, Mathura, Uttar Pradesh.

Live site: https://shreyasinagare4-web.github.io/Gokul-Delicacy/

## Pages

| Page | What it has |
|---|---|
| `index.html` | Home: hero, popular dishes, about, why visit, photo strip, Google rating, visit details |
| `about.html` | The restaurant's story, cuisines and dining hall |
| `menu.html` | Menu by category with signature dishes (prices not listed yet) |
| `gallery.html` | Filterable photo gallery with a full-screen viewer |
| `contact.html` | Phone, WhatsApp, directions, opening hours, map and an enquiry form |

## Run locally

It is a static site with no build step:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

## Editing

- **Prices:** in `menu.html`, add `<span class="price">₹180</span>` before a dish's closing `</li>`.
- **Photos:** save a new photo over the same file name in `assets/images` (`name.webp` 1200 px wide, `name-sm.webp` 600 px wide).
- **Phone / WhatsApp / hours:** search the files for `917579622333` and `075796 22333`, and update `BUSINESS` at the top of `script.js`.

## Notes

- Plain HTML, CSS and JavaScript. Fonts (Yatra One, Hind) are self-hosted.
- Photos, phone number, opening hours and the 4.8 rating come from the restaurant's Google Maps listing (checked 8 December 2026).
