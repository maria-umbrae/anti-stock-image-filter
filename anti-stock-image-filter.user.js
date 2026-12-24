// ==UserScript==
// @name         Anti-Stock Image Search Filter
// @namespace    https://github.com/maria-umbrae/anti-stock-image-filter
// @version      1.1.0
// @description  Filters known stock-photo libraries, watermark previews and obvious image-search spam.
// @author       Community
// @homepageURL  https://github.com/maria-umbrae/anti-stock-image-filter
// @supportURL   https://github.com/maria-umbrae/anti-stock-image-filter/issues
// @updateURL    https://raw.githubusercontent.com/maria-umbrae/anti-stock-image-filter/main/anti-stock-image-filter.user.js
// @downloadURL  https://raw.githubusercontent.com/maria-umbrae/anti-stock-image-filter/main/anti-stock-image-filter.user.js
// @match        https://www.google.com/*
// @match        https://*.google.com/*
// @match        https://www.google.co.uk/*
// @match        https://www.google.de/*
// @match        https://www.google.fr/*
// @match        https://www.google.gr/*
// @match        https://www.google.ca/*
// @match        https://www.google.com.au/*
// @match        https://www.google.co.in/*
// @match        https://www.google.co.jp/*
// @match        https://google.ru/*
// @match        https://*.google.ru/*
// @match        https://images.google.com/*
// @match        https://images.google.ru/*
// @match        https://www.bing.com/images/*
// @match        https://bing.com/images/*
// @match        https://duckduckgo.com/*
// @match        https://yandex.ru/images/*
// @match        https://*.yandex.ru/images/*
// @match        https://yandex.com/images/*
// @match        https://*.yandex.com/images/*
// @match        https://yandex.by/images/*
// @match        https://yandex.kz/images/*
// @match        https://yandex.uz/images/*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==

(() => {
    'use strict';

    /*
     * Configuration
     * Set BLOCK_FREE_STOCK_SITES to false if you want to keep free stock libraries
     * such as Unsplash, Pexels and Pixabay in the results.
     */
    const BLOCK_FREE_STOCK_SITES = true;
    const SHOW_STATUS_PANEL = true;
    const MAX_IMAGES_PER_SCAN = 700;
    const RUSSIAN_UI = /^ru(?:-|$)/i.test(document.documentElement.lang || navigator.language || '');

    const PAID_STOCK_DOMAINS = [
        'shutterstock.com',
        'gettyimages.com',
        'istockphoto.com',
        'stock.adobe.com',
        'alamy.com',
        'dreamstime.com',
        'depositphotos.com',
        '123rf.com',
        'bigstockphoto.com',
        'pond5.com',
        'stocksy.com',
        'vectorstock.com',
        'canstockphoto.com',
        'agefotostock.com',
        'masterfile.com',
        'superstock.com',
        'imagebroker.com',
        'colourbox.com',
        'westend61.de',
        'imago-images.com',
        'photocase.com',
        'offset.com',
        'envato.com',
        'elements.envato.com',
        'freepik.com',
        'vecteezy.com',
        '123rf.net',
        // Established Russian stock libraries.
        'lori.ru',
        'pressfoto.ru',
        'photogenica.ru'
    ];

    const FREE_STOCK_DOMAINS = [
        'unsplash.com',
        'pexels.com',
        'pixabay.com',
        'burst.shopify.com',
        'kaboompics.com',
        'picjumbo.com',
        'gratisography.com',
        'rawpixel.com',
        'stockvault.net'
    ];

    const STOCK_BRAND_RE = /\b(?:shutterstock|getty\s*images?|istock(?:photo)?|adobe\s*stock|alamy|dreamstime|depositphotos|123rf|bigstock(?:photo)?|pond5|stocksy|vectorstock|canstockphoto|agefotostock|masterfile|superstock|imagebroker|colourbox|westend61|imago(?:\s*images)?|photocase|envato(?:\s*elements)?|freepik|vecteezy|lori\.ru|press\s*foto|photogenica)\b|фотодженика|прессфото|лори\s*\.ру/iu;

    const STOCK_OR_WATERMARK_RE = /(?:\bwatermark(?:ed)?\b|\bpreview\s+(?:image|photo|file)\b|\bsample\s+(?:image|photo)\b|\bcomp[_\s-]image\b|\blow[-\s]?res(?:olution)?\s+preview\b|\broyalty[-\s]?free\s+(?:stock\s+)?(?:photo|image|illustration|vector)\b|\bstock\s+(?:photo|image|picture|illustration|vector)\b|\blicensed\s+stock\b|\bfor\s+editorial\s+use\s+only\b|\bnot\s+for\s+(?:commercial\s+use|resale)\b|\bbuy\s+(?:this\s+)?(?:image|photo)\b|\bimage\s+ID\s*[:#]?\s*\d+|водян(?:ой|ого|ым)\s+знак(?:ом|а)?|изображени\p{L}*\s+с\s+водян(?:ым|ого)\s+знак|предпросмотр(?:\s+(?:изображени\p{L}*|фото|файла))?|превью(?:\s+(?:изображени\p{L}*|фото))?|стоков(?:ое|ая|ые|ый)\s+(?:фото|изображени\p{L}*|картинк\p{L}*)|фотосток|фотобанк|купить\s+(?:это\s+)?(?:изображени\p{L}*|фото|фотографи\p{L}*|снимок)|(?:изображени\p{L}*|фото|фотографи\p{L}*)\s+(?:прода[её]тся|доступн\p{L}*\s+по\s+лицензии)|только\s+для\s+редакционного\s+использования|не\s+для\s+коммерческого\s+использования|приобрести\s+лицензию|лицензия\s+на\s+использование)/iu;

    const AD_LABEL_RE = /(?:^|\s)(?:sponsored|advertisement|реклама|спонсировано|объявление|промо)(?:\s|$)/iu;
    const URL_KEYS = new Set([
        'url', 'u', 'image', 'img', 'imgurl', 'imgrefurl', 'murl', 'purl',
        'mediaurl', 'source', 'src', 'iai', 'original', 'origurl',
        'pageurl', 'sourceurl', 'img_href', 'imageurl'
    ]);

    const blockedCards = new Set();
    const blockedCardSet = new WeakSet();
    const scannedImages = new WeakSet();
    let showBlocked = false;
    let scanQueued = false;
    let lastImageMode = false;
    let statusLabel;
    let statusButton;

    const STOCK_STYLE_ID = 'anti-stock-image-search-style';
    if (!document.getElementById(STOCK_STYLE_ID)) {
        const style = document.createElement('style');
        style.id = STOCK_STYLE_ID;
        style.textContent = `
            [data-anti-stock-hidden="1"]:not([data-anti-stock-visible="1"]) {
                display: none !important;
            }
            #anti-stock-filter-status {
                position: fixed !important;
                right: 12px !important;
                bottom: 12px !important;
                z-index: 2147483647 !important;
                display: flex !important;
                align-items: center !important;
                gap: 9px !important;
                padding: 8px 10px !important;
                border: 1px solid rgba(255,255,255,.2) !important;
                border-radius: 9px !important;
                background: rgba(25,27,31,.94) !important;
                color: #fff !important;
                box-shadow: 0 2px 12px rgba(0,0,0,.28) !important;
                font: 12px/1.35 system-ui, sans-serif !important;
                opacity: .88 !important;
            }
            #anti-stock-filter-status button {
                border: 1px solid rgba(255,255,255,.3) !important;
                border-radius: 6px !important;
                padding: 4px 7px !important;
                background: #454a52 !important;
                color: #fff !important;
                cursor: pointer !important;
                font: inherit !important;
            }
            #anti-stock-filter-status button:hover {
                background: #5a626e !important;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    function isImageSearchPage() {
        const host = location.hostname.toLowerCase();
        const path = location.pathname.toLowerCase();
        const params = new URLSearchParams(location.search);

        if (/(^|\.)bing\.com$/i.test(host)) {
            return path.startsWith('/images/');
        }
        if (/(^|\.)duckduckgo\.com$/i.test(host)) {
            return ['ia', 'iax', 'iar'].some(key => (params.get(key) || '').toLowerCase() === 'images');
        }
        if (/(^|\.)yandex\.(?:ru|com|by|kz|uz)$/i.test(host)) {
            return path.startsWith('/images/');
        }
        if (/(^|\.)google\./i.test(host)) {
            if (host.startsWith('images.google.')) return true;
            return params.get('tbm') === 'isch' || params.get('udm') === '2';
        }
        return false;
    }

    function safeDecode(value) {
        let result = String(value || '');
        for (let i = 0; i < 2; i++) {
            try {
                const decoded = decodeURIComponent(result.replace(/\+/g, '%20'));
                if (decoded === result) break;
                result = decoded;
            } catch (_) {
                break;
            }
        }
        return result;
    }

    function normaliseText(value) {
        return String(value || '')
            .replace(/\\u0026/gi, '&')
            .replace(/&amp;/gi, '&')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function domainMatches(host, domain) {
        return host === domain || host.endsWith('.' + domain);
    }

    function isStockDomain(host) {
        if (PAID_STOCK_DOMAINS.some(domain => domainMatches(host, domain))) return true;
        return BLOCK_FREE_STOCK_SITES && FREE_STOCK_DOMAINS.some(domain => domainMatches(host, domain));
    }

    function inspectUrl(raw, foundUrls, textParts, depth = 0) {
        if (!raw || depth > 3) return;
        let value = normaliseText(raw);
        if (value.length > 8000) value = value.slice(0, 8000);

        // Bing stores useful source information in JSON inside data-m attributes.
        if ((value.startsWith('{') || value.startsWith('[')) && depth < 3) {
            try {
                const parsed = JSON.parse(value);
                inspectObject(parsed, foundUrls, textParts, depth + 1);
            } catch (_) {
                // Not JSON; continue with ordinary URL extraction.
            }
        }

        const decoded = safeDecode(value).replace(/\\\//g, '/');
        const urlPattern = /https?:\\?\/\\?\/[^\s"'<>\\]+|https?:\/\/[^\s"'<>]+/gi;
        const matches = decoded.match(urlPattern) || [];
        for (let candidate of matches) {
            candidate = candidate.replace(/[),.;\]}]+$/g, '').replace(/\\u0026/gi, '&');
            try {
                const parsed = new URL(candidate);
                foundUrls.add(parsed.href);
                // Search engines often wrap the original source URL in their own URL.
                for (const [key, val] of parsed.searchParams.entries()) {
                    if (URL_KEYS.has(key.toLowerCase()) && val) {
                        inspectUrl(val, foundUrls, textParts, depth + 1);
                    }
                }
            } catch (_) {
                // Ignore malformed URL fragments.
            }
        }

        // Also inspect URL-like query strings even when a full URL was not matched.
        try {
            const parsed = new URL(decoded);
            for (const [key, val] of parsed.searchParams.entries()) {
                if (URL_KEYS.has(key.toLowerCase()) && val) {
                    inspectUrl(val, foundUrls, textParts, depth + 1);
                }
            }
        } catch (_) {
            // Not itself a URL.
        }
    }

    function inspectObject(value, foundUrls, textParts, depth = 0) {
        if (depth > 4 || value == null) return;
        if (typeof value === 'string') {
            textParts.push(value);
            inspectUrl(value, foundUrls, textParts, depth + 1);
            return;
        }
        if (Array.isArray(value)) {
            for (const item of value.slice(0, 40)) inspectObject(item, foundUrls, textParts, depth + 1);
            return;
        }
        if (typeof value === 'object') {
            for (const [key, item] of Object.entries(value).slice(0, 60)) {
                if (typeof item === 'string') {
                    textParts.push(key + ': ' + item);
                    if (URL_KEYS.has(key.toLowerCase()) || /url|image|media|source|title|desc|name/i.test(key)) {
                        inspectUrl(item, foundUrls, textParts, depth + 1);
                    }
                } else {
                    inspectObject(item, foundUrls, textParts, depth + 1);
                }
            }
        }
    }

    function getCardForImage(img) {
        const preferredSelectors = [
            '.tile--img',
            '.js-images-link',
            '.serp-item',
            '.ImagesSerp-Item',
            '[data-bem*="serp-item" i]',
            '[class*="ImagesSerp-Item" i]',
            '[data-testid*="image-result" i]',
            '.iusc',
            '.imgpt',
            '.imgContainer',
            '.imgres',
            '.isv-r',
            '.MjjYud',
            '.eA0Zlc',
            '[data-lpage]'
        ];

        for (const selector of preferredSelectors) {
            const card = img.closest(selector);
            if (card && card.querySelectorAll('img').length <= 3) return card;
        }

        let node = img.parentElement;
        let best = node;
        let bestScore = -100;
        let depth = 0;

        while (node && node !== document.body && depth < 9) {
            const imageCount = node.querySelectorAll('img').length;
            if (imageCount > 3) break;

            const cls = typeof node.className === 'string' ? node.className : '';
            const id = node.id || '';
            const text = normaliseText(node.innerText || node.textContent || '');
            const links = node.querySelectorAll('a[href]').length;
            let score = 0;

            if (/tile|result|image|imgpt|iusc|isv-r|mjjyud|thumbnail|thumb|card|gallery|item/i.test(cls + ' ' + id)) score += 5;
            if (/^(ARTICLE|FIGURE|LI)$/i.test(node.tagName)) score += 2;
            if (node.hasAttribute('data-m') || node.hasAttribute('data-lpage') || node.hasAttribute('data-idx') || node.hasAttribute('data-testid')) score += 2;
            if (links > 0) score += 2;
            if (text.length >= 5 && text.length <= 500) score += 2;
            if (imageCount === 1) score += 2;
            if (imageCount === 2 || imageCount === 3) score -= 2;
            if (links > 6) score -= 4;
            score -= depth * 0.35;

            if (score > bestScore) {
                bestScore = score;
                best = node;
            }
            node = node.parentElement;
            depth++;
        }
        return best || img.parentElement || img;
    }

    function collectEvidence(card, img) {
        const urls = new Set();
        const textParts = [];
        const addText = value => {
            const clean = normaliseText(value);
            if (clean) textParts.push(clean.slice(0, 4000));
        };

        addText(card.innerText || card.textContent);
        addText(img.alt);
        addText(img.title);
        addText(card.getAttribute('aria-label'));
        addText(card.getAttribute('title'));

        // Catch compact sponsored/ad badges without treating ordinary words like "ad" as ads.
        const possibleBadges = card.querySelectorAll('[aria-label], [title], [class*="sponsor" i], [class*="ad-badge" i], span, small');
        for (const badge of Array.from(possibleBadges).slice(0, 60)) {
            const label = normaliseText(
                badge.getAttribute('aria-label') || badge.getAttribute('title') || badge.innerText || badge.textContent
            );
            if (label.length <= 30 && /^(?:ad|ads|sponsored|advertisement|реклама|спонсировано|объявление)$/i.test(label)) {
                textParts.push('advertisement');
                break;
            }
        }

        const nodes = [card];
        let ancestor = card.parentElement;
        for (let i = 0; ancestor && i < 2 && ancestor !== document.body; i++, ancestor = ancestor.parentElement) {
            nodes.push(ancestor);
        }

        for (const root of nodes) {
            for (const attr of ['data-m', 'data-url', 'data-link', 'data-src', 'data-lpage', 'data-bem', 'href', 'title', 'aria-label']) {
                const value = root.getAttribute && root.getAttribute(attr);
                if (value) {
                    addText(value);
                    inspectUrl(value, urls, textParts);
                }
            }
        }

        const descendants = card.querySelectorAll('a[href], img, [data-m], [data-url], [data-link], [data-src], [data-bem], [title], [aria-label]');
        for (const element of Array.from(descendants).slice(0, 24)) {
            for (const attr of ['href', 'data-m', 'data-url', 'data-link', 'data-src', 'data-bem', 'src', 'srcset', 'alt', 'title', 'aria-label']) {
                const value = element.getAttribute && element.getAttribute(attr);
                if (value) {
                    if (attr === 'alt' || attr === 'title' || attr === 'aria-label') addText(value);
                    else inspectUrl(value, urls, textParts);
                }
            }
        }

        return {
            urls: Array.from(urls),
            text: textParts.join(' ').slice(0, 16000)
        };
    }

    function findBlockReason(evidence) {
        const text = normaliseText(evidence.text);

        if (STOCK_BRAND_RE.test(text)) return 'stock-agency-name';
        if (STOCK_OR_WATERMARK_RE.test(text)) return 'stock-or-watermark-label';
        if (AD_LABEL_RE.test(text)) return 'advertisement-label';

        for (const rawUrl of evidence.urls) {
            try {
                const url = new URL(rawUrl);
                const host = url.hostname.toLowerCase().replace(/^www\./, '');
                const pathAndQuery = (url.pathname + ' ' + url.search).toLowerCase();

                if (isStockDomain(host)) return 'stock-domain';
                if (/(?:^|[\/_-])(?:watermark(?:ed)?|preview|comp[-_]?image|stock[-_]?photo|royalty[-_]?free|предпросмотр|превью|водян(?:ой|ого|ым)[-_]?знак)(?:[\/_?.-]|$)/iu.test(pathAndQuery)) {
                    return 'stock-or-watermark-url';
                }
            } catch (_) {
                // Ignore unparseable URLs.
            }
        }
        return '';
    }

    function hideCard(card, reason) {
        if (!card || blockedCardSet.has(card)) return;
        blockedCardSet.add(card);
        blockedCards.add(card);
        card.setAttribute('data-anti-stock-hidden', '1');
        card.setAttribute('data-anti-stock-reason', reason);
        if (showBlocked) card.setAttribute('data-anti-stock-visible', '1');
        updateStatus();
    }

    function setCardVisibility(card, visible) {
        if (!card || !card.hasAttribute('data-anti-stock-hidden')) return;
        if (visible) {
            card.setAttribute('data-anti-stock-visible', '1');
        } else {
            card.removeAttribute('data-anti-stock-visible');
        }
    }

    function updateStatus() {
        if (!SHOW_STATUS_PANEL || !statusLabel || !statusButton) return;
        for (const card of Array.from(blockedCards)) {
            if (!card.isConnected) blockedCards.delete(card);
        }
        statusLabel.textContent = RUSSIAN_UI ? `Скрыто: ${blockedCards.size}` : `Hidden: ${blockedCards.size}`;
        statusButton.textContent = showBlocked
            ? (RUSSIAN_UI ? 'Скрыть снова' : 'Hide again')
            : (RUSSIAN_UI ? 'Показать' : 'Show');
        statusButton.disabled = blockedCards.size === 0;
        statusButton.style.opacity = blockedCards.size === 0 ? '.45' : '1';
    }

    function createStatusPanel() {
        if (!SHOW_STATUS_PANEL || document.getElementById('anti-stock-filter-status')) return;
        const panel = document.createElement('div');
        panel.id = 'anti-stock-filter-status';
        panel.setAttribute('role', 'status');

        statusLabel = document.createElement('span');
        statusButton = document.createElement('button');
        statusButton.type = 'button';
        statusButton.addEventListener('click', () => {
            showBlocked = !showBlocked;
            for (const card of blockedCards) setCardVisibility(card, showBlocked);
            updateStatus();
        });

        panel.append(statusLabel, statusButton);
        (document.body || document.documentElement).appendChild(panel);
        updateStatus();
    }

    function scan() {
        scanQueued = false;
        if (!isImageSearchPage()) return;
        createStatusPanel();

        const images = document.querySelectorAll('img');
        let processed = 0;
        let hasMore = false;

        for (const img of images) {
            if (!(img instanceof HTMLImageElement) || scannedImages.has(img)) continue;
            if (processed >= MAX_IMAGES_PER_SCAN) {
                hasMore = true;
                break;
            }
            scannedImages.add(img);
            processed++;

            if (img.closest('#anti-stock-filter-status')) continue;
            if (img.closest('[data-anti-stock-hidden="1"]')) continue;
            if (!img.isConnected) continue;

            const card = getCardForImage(img);
            if (!card || card.closest('#anti-stock-filter-status') || blockedCardSet.has(card)) continue;
            const evidence = collectEvidence(card, img);
            const reason = findBlockReason(evidence);
            if (reason) hideCard(card, reason);
        }

        updateStatus();
        // Process very large result pages in chunks, so items beyond the first batch are not missed.
        if (hasMore) queueScan();
    }

    function invalidateImages(node, includeDescendants = false) {
        if (!node) return;
        const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
        if (!element) return;

        if (element instanceof HTMLImageElement) scannedImages.delete(element);
        if (includeDescendants && element.querySelectorAll) {
            for (const img of element.querySelectorAll('img')) scannedImages.delete(img);
        }

        let card = element.closest && element.closest(
            '.serp-item, .ImagesSerp-Item, .tile--img, .js-images-link, .iusc, .imgpt, .imgContainer, .imgres, .isv-r, .MjjYud, .eA0Zlc, [data-testid*="image-result" i]'
        );
        if (!card) {
            let parent = element;
            for (let depth = 0; parent && parent !== document.body && depth < 8; depth++, parent = parent.parentElement) {
                const count = parent.querySelectorAll ? parent.querySelectorAll('img').length : 0;
                if (count > 0 && count <= 3) {
                    card = parent;
                    break;
                }
            }
        }
        if (card) {
            for (const img of card.querySelectorAll('img')) scannedImages.delete(img);
        }
    }

    function queueScan() {
        if (scanQueued) return;
        scanQueued = true;
        requestAnimationFrame(scan);
    }

    const observer = new MutationObserver(mutations => {
        if (!isImageSearchPage()) return;
        for (const mutation of mutations) {
            if (mutation.type === 'childList' && (mutation.addedNodes.length || mutation.removedNodes.length)) {
                invalidateImages(mutation.target, false);
                for (const node of mutation.addedNodes) invalidateImages(node, true);
                queueScan();
                return;
            }
            if (mutation.type === 'attributes') {
                invalidateImages(mutation.target, false);
                queueScan();
                return;
            }
        }
    });

    function start() {
        lastImageMode = isImageSearchPage();
        if (lastImageMode) {
            createStatusPanel();
            queueScan();
        }
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['src', 'srcset', 'alt', 'title', 'href', 'data-src', 'data-m', 'data-url', 'data-link', 'data-lpage', 'data-bem', 'data-testid']
        });

        window.addEventListener('popstate', queueScan, { passive: true });
        window.addEventListener('hashchange', queueScan, { passive: true });

        // Search sites sometimes switch tabs without a full page navigation.
        window.setInterval(() => {
            const nowImageMode = isImageSearchPage();
            if (nowImageMode !== lastImageMode) {
                lastImageMode = nowImageMode;
                if (nowImageMode) queueScan();
            }
        }, 1200);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
})();
