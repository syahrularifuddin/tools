# Catalog v2: the rest of JellyKit

Source: an inventory of jellykit.site (December 2026), all 12 categories, deduplicated against the 90 v1 tools. JellyKit is a **feature reference only**: write all code, wording and UI yourself; copy nothing (text, code, assets, layout).

Slugs follow JellyKit's where they're generic. Tools that already exist in v1 are not rebuilt (unix-timestamp, timestamp-converter, number-base-converter, statistics-calculator, aspect-ratio, dpi-print-size, px-rem-converter, viewport-units, grid-8px, golden-ratio, salary-converter, freelance-rate, roi-calculator, simple-interest, vat-calculator, mortgage-calculator, amount-in-words, qr-code-generator, vcard-qr-code, barcode-generator, tone-generator, noise-generator, metronome).

**Left out on purpose** (privacy contract; see DECISIONS.md):
- `http-client`: it sends requests to other servers.
- `javascript-playground`: it runs arbitrary code, which needs `eval`/script injection that the CSP forbids. `html-playground` is built as an HTML + CSS preview with scripts stripped.
- `pptx-to-pdf`: no permissive in-browser renderer exists.

Each batch is one builder. An **engine** is a folder with logic, tests and Tool.svelte; the slugs after the arrow are **presets** (meta.ts only, `engine` + `props`). Every slug, engine or preset, needs a working e2e block.

## B1 Text: case, lines, counts, extraction (category `text`)
- `case-converter` (engine, all cases at once with copy buttons) → `camel-case`, `pascal-case`, `snake-case`, `kebab-case`, `constant-case`, `dot-case`, `path-case`, `lowercase`, `uppercase`, `title-case`, `sentence-case`
- `slug-generator` (developer-friendly URL slugs, transliterate accents, max length, separator)
- `text-cleaner` (engine: a pipeline of line operations with toggles) → `remove-duplicate-lines`, `sort-lines` (alphabetical, natural, by length, reverse, case-insensitive), `reverse-lines`, `remove-empty-lines`, `shuffle-lines` (lib/random), `trim-whitespace`, `remove-extra-spaces`, `line-numbers` (add/remove), `smart-quotes` (curly → straight, and dashes/ellipsis), `strip-html-tags` (DOMParser, text only)
- `text-analyzer` (engine: words, characters with/without spaces, bytes UTF-8, sentences, paragraphs, lines, reading/speaking time, top words, Flesch reading ease for English) → `word-counter`, `character-counter`, `reading-time`, `sentence-counter`, `paragraph-counter`, `line-counter`
- `duplicate-word-finder` (overused words and accidental doubles "the the"), `repeated-phrase-finder` (n-grams 2–6)
- `extract-text` (engine) → `extract-urls`, `extract-emails`, `extract-hashtags`, `extract-mentions`, `extract-numbers`, `extract-phone-numbers` (dedupe, sort, count, copy/download)
- `find-replace` (plain or regex, case, whole word, preview of matches, replace all), `whitespace-visualizer` (show tabs, spaces, NBSP, zero-width, CR/LF, BOM; option to clean), `lorem-ipsum` (own word list, paragraphs/sentences/words, our own text only)

## B2 Text: styles, social, diff, Markdown (categories `text`, `social`)
- `fancy-text-generator` (engine, ~30 Unicode styles, copy each) → `bold-text-generator`, `italic-text-generator`, `cursive-text-generator`, `strikethrough-text`, `upside-down-text`, `small-caps-text`, `bubble-text`; and `fancy-to-plain-text` (reverse mapping, own engine or mode)
- Social (category `social`): `social-character-counter` (limits for X, Threads, Bluesky, Instagram caption, LinkedIn post, YouTube title/description, TikTok; count graphemes; URLs count as 23 on X), `caption-formatter`, `line-break-formatter` (preserve blank lines with invisible characters), `hashtag-formatter` (#CamelCase, dedupe, limit), `thread-splitter` (split long text into numbered posts per platform limit, at sentence/word boundaries)
- `text-redactor` (category `security`: emails, phones, card numbers (Luhn), IBAN-ish, IPs, URLs, custom words; block/■ or [REDACTED])
- `diff-checker` (engine, `diff` library: side-by-side and inline, words/lines/chars, ignore whitespace/case) → `text-diff`, `markdown-diff`
- Markdown (`marked` + `dompurify`, `turndown`): `markdown-editor` (split view, toolbar, word count, download .md/.html), `markdown-preview` (open a .md file), `markdown-to-html`, `html-to-markdown`, `markdown-toc` (GitHub-style anchors), `markdown-link-extractor`, `markdown-formatter` (normalise headings, list markers, emphasis, spacing; own formatter)

## B3 Developer: encoders, regex, URLs (category `developer`)
- `encoder` (engine, encode/decode with swap) → `base64` (text and file → Base64/data URL), `base64-decode` (to text or download as file), `url-encoder`, `url-decoder`, `html-entities`, `html-decode`, `hex-encoder`, `hex-decoder`, `binary-converter`, `ascii-converter`, `octal-converter`, `unicode-converter` (\u escapes), `code-point-converter` (U+), `base32-encoder` (RFC 4648), `rot13`, `morse-code` (with optional Web Audio playback), `json-escape`, `json-unescape`
- `unicode-inspector` (per character: code point, name category, UTF-8/16 bytes, grapheme clusters), `ascii-table` (128 rows: dec/hex/oct/bin/char/description, searchable)
- `regex-tester` (JS flavour: flags, live highlight, groups and named groups, replace preview, explanation of tokens; run in a worker with a timeout to survive catastrophic backtracking) → `regex-match-extractor`, `regex-splitter` as presets or small tools; `regex-escape`; `regex-library` (our own catalogue of ~40 common patterns with tests, "open in tester")
- URLs: `url-parser`, `url-cleaner` (strip tracking params: utm_*, fbclid, gclid, mc_*, igshid…, list editable), `utm-cleaner` (preset), `query-string-builder`, `query-string-parser`, `utm-builder` (category `social`), `github-url-parser` (owner/repo/branch/path; build raw/clone/zip/blame URLs as text only, no requests)
- `cron-helper` (5/6-field cron: explain in English, validate, next 10 run times in the user's time zone, presets)

## B4 Developer: JSON, YAML, XML, code formatters (categories `data`, `developer`)
- `json-studio` (engine: format/minify/validate with line:col errors, tree view, sort keys, stats, convert to YAML/CSV) → `json-formatter`, `json-validator`, `json-viewer`, `json-minifier`, `json-sort-keys`
- `json-flatten` / `json-unflatten` (dot and bracket paths), `json-schema` (draft 2020-12 inferred from samples), `json-diff` (structural, key order ignored, paths of changes), `json-path` (own JSONPath subset: `$`, `.key`, `['k']`, `[n]`, `[*]`, `..`, slices, filters `?(@.a > 1)` without eval), `json-to-typescript` (interfaces, optional fields from merged samples)
- `yaml-json` (both ways, `yaml` lib), `yaml-formatter`
- `xml-formatter` (pretty/minify via DOMParser + own serialiser), `xml-validator` (well-formedness with line numbers)
- `sql-formatter` (`sql-formatter` lib, dialect select, keyword case, indent), `sql-minifier`, `html-formatter`, `html-minifier`, `css-formatter`, `css-minifier` (own small, safe tokenizer-based formatters; never execute input)

## B5 Data: CSV, SQL generators, mock data, stats (categories `data`, `developer`)
- `csv-studio` (engine: parse RFC 4180 with delimiter/quote detection, table preview with virtual scrolling, column profile, clean, sort/filter, chart, export CSV/TSV/JSON/SQL) → `csv-analyzer`, `csv-cleaner`, `csv-chart` (bar, line, histogram, scatter, pie; own SVG), `csv-duplicates`, `csv-missing`, `csv-split-column`, `csv-merge-columns`, `csv-sort-filter`, `csv-validator`, `csv-formatter`, `tsv-to-csv`, `csv-to-tsv`, `csv-delimiter-converter`, `csv-to-json`, `json-to-csv`
- SQL: `csv-to-sql`, `json-to-sql` (INSERT + CREATE TABLE with inferred types; dialects MySQL, PostgreSQL, SQLite, SQL Server), `sql-insert-generator`, `sql-in-clause`
- Mock: `mock-data-generator` (engine: schema of fields (name, email, phone, address, company, date, number, UUID, boolean…), our own word lists incl. Indonesian names, seedable, JSON/CSV/SQL/TypeScript output) → `mock-json`, `mock-csv`
- Stats presets of v1 `statistics-calculator`: `standard-deviation`, `percentile-calculator` (extend the v1 engine with a `focus` prop; don't break its tests)

## B6 Developer: references, HTTP code, Git, networks (category `developer`)
- References (own data, own wording): `http-status`, `mime-lookup` (extension ⇄ type, ~300 entries), `http-headers-reference`, `git-commands` (task → command, with "undo" recipes)
- Device: `user-agent` (parse a pasted or the current UA, own parser), `browser-info` (screen, DPR, viewport, colour depth, touch, languages, time zone, features; nothing sent), `keyboard-tester` (key, code, keyCode, location, modifiers, repeat; on-screen keyboard highlight)
- HTTP code generators (text only, nothing is sent): `curl-converter` (parse cURL → fetch, Axios, Python requests, Go, PHP, Node), `curl-generator`, `fetch-generator`, `axios-generator`, `httpie-generator` (one engine + presets is fine)
- Git: `gitignore-generator` (own templates for ~40 stacks), `conventional-commit`, `git-branch-name`, `semver-calculator` (compare, bump, npm range satisfies), `semver-parser`
- Networks: `subnet-calculator` (IPv4/CIDR: network, broadcast, mask, wildcard, hosts, class, private), `cidr-splitter`, `ip-range-to-cidr`, `ipv6-calculator` (compress/expand, prefix, type), `ip-converter` (dotted ⇄ int ⇄ hex ⇄ binary ⇄ IPv4-mapped IPv6), `chmod-calculator` (checkboxes ⇄ octal ⇄ symbolic, umask, setuid/setgid/sticky)

## B7 Security: randomness, hashes, keys, encryption (category `security`)
- `password-generator` (length, sets, exclude ambiguous, entropy, strength), `passphrase-generator` (own word list of ≥2048 common English words written for this repo; separator, capitalise, digit), `pin-generator`, `random-string`, `random-hex`, `random-base64`, `secret-generator` (256-bit keys hex/Base64/Base64url)
- `hash-generator` (MD5 (own implementation, labelled insecure), SHA-1/256/384/512 via Web Crypto, HMAC, output hex/Base64), `file-hash` (category `files`; streaming chunks for big files; compare with expected checksum)
- `uuid-generator` (v4, v7, bulk, validate/parse), `nanoid-generator`
- JWT: `jwt-decoder` (header, claims with human dates, expiry status, verify HS256/384/512 with a secret, RS/ES/PS with a pasted public key via Web Crypto) → `jwt-inspect` preset; `jwt-generator` (sign HS*, RS*, PS*, ES*, EdDSA with pasted/generated keys)
- `totp-generator` (RFC 6238; Base32 secret; 30 s countdown; otpauth:// URI and QR via uqr)
- Keys (Web Crypto): `key-pair-generator` (Ed25519, ECDSA P-256/384, RSA; PEM/JWK), `ssh-key-generator` (OpenSSH id_ed25519/id_rsa formats, fingerprint SHA256), `rsa-key-generator`
- Encryption (AES-256-GCM, PBKDF2-SHA256 ≥ 600k iterations, random salt+IV, versioned format documented in `how`): `encrypt-text`, `decrypt-text`, `encrypt-file` and `decrypt-file` (category `files`, `.enc` container)

## B8 Design: colour and CSS generators (category `design`)
- `color-tools` (picker + HEX/RGB/HSL/HWB/HSV/CMYK/OKLCH/OKLab conversions, named colours), `contrast-checker` (WCAG 2.x ratio, AA/AAA for normal/large text and UI; APCA as informational), `palette-generator` (harmonies, tints/shades, Tailwind-like 50–950 scale, export CSS vars/JSON)
- CSS generators with live preview and copy: `gradient-generator` (linear/radial/conic, stops), `mesh-gradient-generator`, `css-shadow` (layered box-shadow), `text-shadow-generator`, `border-radius` (per corner, elliptical), `glassmorphism-generator`, `neumorphism-generator`, `neo-brutalism-generator`, `css-button-generator` (states), `css-blob-generator`, `css-noise-generator` (inline SVG turbulence as data URI), `css-pattern-generator`
- Type and spacing: `type-scale` (modular scale, clamp output), `spacing-calculator` (token scale px/rem), `clamp-generator`, `responsive-font-calculator`
- Fonts: `font-inspector` (open a local .ttf/.otf/.woff/.woff2 with `FontFace(name, arrayBuffer)`, specimen, glyph grid, metrics), `font-pairing` (system and generic families only; no web fonts)
- `css-playground` and `html-playground`: HTML (DOMPurify, no scripts, no remote URLs) + CSS rendered in a shadow root; no JavaScript execution

## B9 Images: convert, compress, resize, transform, metadata (category `images`)
- `image-convert` (engine; PNG/JPEG/WebP out, AVIF out only where `canvasToBlob` supports it; batch; ZIP) → `jpg-to-png`, `png-to-jpg`, `jpg-to-webp`, `png-to-webp`, `webp-to-jpg`, `webp-to-png`, `avif-to-jpg`, `avif-to-png`, `bmp-to-png`, `gif-to-png`, `batch-convert`
- `image-compress` (quality slider with live size/preview, target size search) → `image-optimizer` (one-click WebP), `batch-compress`
- `image-resize` (px/%/fit/fill, keep ratio, resampling via stepped downscale) → `batch-resize`
- `image-crop` (drag handles + ratio presets + numeric), `image-rotate` (90° steps + straighten), `image-flip`, `image-transform` (batch rotate/flip/crop/frame) → `batch-rotate`, `batch-crop`
- `batch-images` (pipeline: resize + convert + compress, ZIP)
- `image-metadata` (own EXIF/IPTC-lite/XMP reader for JPEG/PNG/WebP: camera, lens, dates, GPS with coordinates as text) → `exif-viewer` (category `security` preset); `remove-metadata` (lossless JPEG segment stripping; PNG chunk stripping; re-encode fallback) → `exif-remover` (category `security`)
- `image-dimensions`, `image-viewer` (zoom/pan, step through many), `image-to-base64`

## B10 Images: effects, analysis, redaction (category `images`, some `design`)
- `image-effects` (engine; pixel ops on canvas ImageData in a worker; live preview + strength) → `image-filters` (film-look presets), `grayscale-image`, `sepia-filter`, `invert-image`, `duotone-generator`, `posterize-image`, `threshold-image`, `emboss-image`, `edge-detection` (Sobel), `photo-to-sketch`, `halftone-generator`, `pixel-art-maker`, `colorize-image`, `vignette-effect`, `film-grain`, `blur-image`, `sharpen-image`, `gamma-correction`, `hue-shift`, `solarize-image`
- `color-blindness-simulator` (category `design`: images and palettes; Machado/Brettel matrices) → `image-color-blindness`
- `image-redact` (draw boxes: blur/pixelate/solid; the export contains no original pixels in those areas) → `image-pixelate`
- `image-compare` (slider, side-by-side, difference + score), `color-extractor` (k-means dominant colours), `image-palette` (CSS-ready palette), `image-to-ascii` (plain and coloured HTML, sanitised)

## B11 Images: frames, mockups, text on images (categories `images`, `social`)
- `image-border` (border, padding, shadow, background), `rounded-corners`, `circle-crop`, `profile-picture-maker` (category `social`: square/round avatar with zoom/pan)
- `image-combine` (rows/columns/grid) → `screenshot-stitch-vertical`, `screenshot-stitch-horizontal`; `image-split` (grid tiles, ZIP), `contact-sheet`
- Mockups (drawn by us with canvas, no assets from anywhere): `screenshot-studio` (background gradients, padding, shadow, window chrome) → `browser-mockup`, `macos-window-frame`, `windows-window-frame`; `phone-mockup`, `laptop-mockup`
- Text: `add-text-to-image` (positioned text with outline/shadow, system fonts) → `add-caption` (caption bar), `meme-generator` (top/bottom text, Impact-like system fallback), `image-watermark` (text or logo image, tiled/corner, batch)
- `social-image-resizer` (category `social`: fit/fill to platform sizes)

## B12 Images: generators, icons, SVG, backgrounds, GIF (categories `images`, `design`, `social`)
- `social-image-maker` (category `social`, engine: template canvas with title/subtitle/background, size presets) → `og-image-maker`, `instagram-post-image`, `instagram-story-image`, `x-post-image`, `x-header-image`, `linkedin-post-image`, `linkedin-banner-image`, `youtube-thumbnail-image`, `youtube-banner-image`
- `placeholder-image`, `code-to-image` (own small syntax highlighter for ~10 languages), `text-favicon`, `favicon-generator` (ICO writer + PNG sizes + manifest snippet, ZIP), `image-to-ico`, `app-icon-generator` (iOS/Android sizes, ZIP), `sprite-sheet-generator` (PNG + CSS + JSON)
- `background-generator`, `pattern-generator`, `noise-texture-generator` (PNG out, sizes)
- SVG: `svg-tools` (viewer: zoom, background, size, source), `svg-optimizer` (own safe optimiser: comments, metadata, editor attributes, whitespace, number precision), `svg-inspector` (viewBox, elements, scripts/external refs flagged), `svg-to-png` (scale, background; via `blobImage`)
- Backgrounds: `remove-background` (solid colour flood with tolerance + feather), `remove-white-background`, `green-screen-remover` (chroma key + spill), `signature-extractor` (category `business`: threshold + transparent PNG)
- GIF (`gifenc`; decode with `ImageDecoder` where available, else an own LZW decoder): `gif-maker` (images → animated GIF, delay, loop, size) → `gif-maker-media` (category `video`), `gif-frames` (split into PNGs, ZIP)

## B13 PDF: organise, stamp, protect (category `pdf`; `@cantoo/pdf-lib`, thumbnails via pdf.js)
- Pages: `pdf-merge`, `pdf-split` (ranges, every N, each page; ZIP), `pdf-extract`, `pdf-delete-pages`, `pdf-reorder`, `pdf-rotate`, `pdf-duplicate`, `pdf-reverse`, `pdf-organizer` (thumbnail grid: drag, rotate, delete, duplicate, insert blank), `pdf-extract-odd-even`, `pdf-interleave` (front/back scans), `pdf-delete-blank` (remove pages by range list)
- Stamps: `pdf-watermark`, `pdf-page-numbers`, `pdf-header-footer`, `pdf-add-date`, `pdf-bates`
- Layout: `pdf-n-up`, `pdf-booklet`, `pdf-crop` (margins; auto-trim via rendered whitespace), `pdf-resize` (A4/Letter/A3/A5/Legal), `pdf-margins`, `pdf-flatten` (forms)
- Metadata and security: `pdf-inspector` (view/edit title, author, subject, keywords, dates), `pdf-remove-metadata` (category `security` too via keywords), `pdf-unlock`, `pdf-protect` (AES-256), `pdf-change-password`, `pdf-restrict`
- Create: `images-to-pdf` (page size, fit, margins, order), `text-to-pdf` (font size, margins, page size; standard fonts; wrap)

## B14 PDF: render, read, inspect, convert (category `pdf`; `pdfjs-dist`)
- `pdf-viewer` (zoom, search, thumbnails, keyboard), `pdf-presentation` (full screen slides)
- `pdf-to-images` (engine: DPI, format, page range, ZIP) → `pdf-to-jpg`, `pdf-to-png`, `pdf-to-webp`; `pdf-screenshot` (select region)
- `pdf-to-text`, `pdf-to-html` (semantic HTML from text layer, sanitised), `pdf-word-counter`, `pdf-images` (extract embedded images) → also listed under images
- Inspect: `pdf-structure`, `pdf-page-counter`, `pdf-page-dimensions`, `pdf-version`, `pdf-fonts`, `pdf-attachments`, `pdf-color-space`, `pdf-size-analyzer`
- `pdf-compare` (side by side, overlay, pixel difference score per page)
- `pdf-compress` (re-save with object streams; optional "rasterise pages at DPI/quality" mode with a clear warning that text becomes images)
- `pdf-redact` (secure: draw boxes, pages are rasterised so the hidden text is gone; say so)
- Convert to PDF: `markdown-to-pdf`, `html-to-pdf` (sanitised HTML/Markdown laid out by us with pdf-lib text drawing, or rendered and rasterised; no `window.print` dependency for the test), `docx-to-pdf` (`mammoth` → sanitised HTML → PDF)

## B15 PDF: editor, annotate, sign (category `pdf`)
- `pdf-studio` (engine-ish workspace: organise + annotate + sign + watermark), `pdf-editor` (add text, images, shapes, whiteout, fill form fields, page ops), `pdf-annotate` (highlight, underline, strike, freehand, notes), `pdf-sign` (draw/type/upload signature, place, resize; flatten into page)

## B16 Files (category `files`)
- `file-inspector` (type by signature/magic bytes, size, dates, hashes, hex head) → `file-type-detector`
- `zip-tool` (open ZIP, tree, extract selected/all), `zip-browser` (preset: browse and preview text/images inside), `zip-create` (files and folders via `webkitdirectory`, compression level)
- `hex-viewer` (virtualised hex + ASCII, offsets, inspector for selected bytes: ints/floats LE/BE)
- `file-compare` (byte-for-byte, first difference offset, hashes), `duplicate-files` (by size then SHA-256), `file-size-analyzer` and `folder-inspector` (folder picker: sizes by type/extension, largest files, treemap), `batch-rename` (pattern with tokens `{name}`, `{n}`, `{ext}`, `{date}`, find/replace, case; download ZIP of renamed copies)

## B17 Business: documents and marketing maths (categories `business`, `finance`)
- `invoice-generator` (engine: seller/buyer, line items, tax, discounts, notes, logo image, currency from settings, live preview, PDF via pdf-lib; saved via toolState) → `receipt-generator`, `quote-generator`, `bill-generator`, `proforma-invoice`, `credit-note`, `purchase-order`, `packing-slip` (no prices), `invoice-hours` (hours × rate), `expense-report`
- Calculators (`finance` or `business`): `profit-margin`, `markup-calculator`, `break-even-calculator`, `revenue-calculator` (growth projection), `commission-calculator` (flat/tiered), `roas-calculator`, `conversion-rate`, `ctr-calculator`, `cpm-calculator`, `cpc-calculator`

## B18 Audio files (category `audio`)
- `audio-editor` (engine: decode with Web Audio `decodeAudioData`, waveform, play/selection, WAV out) → `audio-trimmer`, `audio-volume` (gain dB), `audio-fade` (in/out curves), `reverse-audio`, `normalize-audio` (peak/RMS), `remove-silence` (threshold/min length), `stereo-to-mono` (mix/left/right/swap), `audio-speed` (resample: pitch follows)
- `audio-tempo` and `audio-pitch` (own WSOLA / phase-vocoder time-stretch in a worker)
- `audio-inspector` (format, duration, sample rate, channels, peak/RMS/LUFS-approx, waveform), `audio-waveform` (PNG/SVG out with colours), `audio-spectrogram` (STFT in a worker, colour maps, PNG out), `audio-converter` (anything the browser decodes → WAV 16/24-bit/32f), `audio-joiner` (order, gaps, crossfade)
- Generators: `frequency-sweep` (linear/log, WAV out), `binaural-beats` (headphones note), `dtmf-generator` (keypad, sequence, WAV out); follow the v1 audio safety rules (gain caps)

## B19 Video and recording (category `video`)
- Native APIs only (`HTMLVideoElement` + canvas + `MediaRecorder` for re-encoding to WebM; `VideoEncoder`/`VideoDecoder` where useful). Processing runs in real time or faster; show progress and a cancel button. No ffmpeg/wasm.
- `video-inspector` (duration, resolution, frame rate estimate, tracks, codecs where detectable, preview)
- `video-frames` (frame at time / every N seconds, PNG/JPEG, ZIP), `video-thumbnails` (contact grid PNG), `video-to-gif` (gifenc; size/fps/duration caps)
- `extract-audio` (decodeAudioData on the file → WAV)
- Re-encode to WebM via canvas + MediaRecorder: `video-trim`, `video-crop`, `video-resize`, `video-compress` (bitrate/resolution), `video-rotate` (90°/mirror), `video-speed` (0.25–4×, audio via `preservesPitch`), `mute-video`, `video-converter` (WebM out; MP4 out only where `MediaRecorder.isTypeSupported('video/mp4')`)
- Recorders (permission only after a click; tracks stopped on stop/pagehide/cleanup; recording never leaves the tab): `screen-recorder` (getDisplayMedia, optional mic), `webcam-recorder`, `voice-recorder` (WAV/WebM, level meter), `webcam-photo` (countdown, mirror, PNG/JPEG)

## B20 Photo editor (category `images`)
- `photo-editor`: crop/rotate/flip, adjustments (brightness, contrast, saturation, exposure, temperature, tint, highlights/shadows, vignette), filters (reuse B10's pixel ops by importing its logic), text and shapes, freehand draw, undo/redo, export PNG/JPEG/WebP. Layers optional: a simple stack (image + annotation layers) is enough.
