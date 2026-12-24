# Anti-Stock Image Search Filter

Fed up with stock-photo spam and rubbish cluttering your image searches?

This userscript hides stock-photo results, watermarked previews, adverts and other unwanted clutter, leaving you with cleaner image-search results.

Supports Google Images, Bing Images, DuckDuckGo Images and Yandex Images. Recognises both English and Russian stock-photo labels.

## Supported search engines

- Google Images, Bing Images, and DuckDuckGo Images
- Yandex Images (`yandex.ru`, `yandex.com`, `yandex.by`, `yandex.kz`, and `yandex.uz`)

It filters major international stock providers and selected Russian photo libraries, including [Lori](https://lori.ru/), [PressFoto](https://www.pressfoto.ru/), and [Photogenica](https://photogenica.ru/).

## Installation

1. Install [Violentmonkey](https://chromewebstore.google.com/detail/violentmonkey/jinjaccalgkegednnccohejlnfdag) or [Tampermonkey](https://www.tampermonkey.net/) in Chrome or Chromium.
2. Open the [raw userscript file](https://raw.githubusercontent.com/maria-umbrae/anti-stock-image-filter/main/anti-stock-image-filter.user.js). Your userscript manager should offer to install it.
3. Confirm, then reload your image-search page.

Alternatively, create a new script in your manager's dashboard, paste the contents of `anti-stock-image-filter.user.js`, and save.

## Configuration

`BLOCK_FREE_STOCK_SITES` is set to `true` by default, so free stock libraries such as Unsplash, Pexels, and Pixabay are hidden too. Set it to `false` to keep those services.

A small counter shows how many cards were hidden. Use **Show** to reveal them temporarily.

## Limitations

Filtering is heuristic: search engines can change their page structure, so false positives and missed results are possible. The script does not block every `.ru` site, identify copyright status, or reliably recognise watermarks embedded in image pixels. It does not upload data or use external libraries. The userscript manager may contact GitHub to check for updates.

The script uses standard browser JavaScript and has no Linux- or FreeBSD-specific dependencies.
