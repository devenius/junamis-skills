# URL, SEO and RTL strategy

## Locale URL strategy

Choose one durable scheme and keep it for the life of the content:

| Scheme | Example | Strength | Cost |
|---|---|---|---|
| Path prefix | `example.com/fr/page` | One domain, easy to route, shared authority | Every link and redirect must preserve the prefix |
| Subdomain | `fr.example.com` | Clear separation, independent caching | DNS/TLS, cookie scope, cross-domain analytics |
| ccTLD | `example.fr` | Strong geo signal | Many domains, expensive, separate authority |
| Query parameter | `example.com/page?lang=fr` | Simple to add | Weak canonicalization, easy to lose, cache variation |
| Cookie/header only | no URL change | Good for signed-in apps | Not shareable or crawlable; first paint may be wrong |

Default for public content: one crawlable URL per locale. Do not auto-redirect by IP address or `Accept-Language`; Google recommends avoiding automatic redirection between language versions because it can prevent users and crawlers from seeing all versions. Offer a visible switcher and remember an explicit choice.

Slugs may be translated (`/fr/guides/`) or stable (`/fr/guide-id`). Translated slugs are friendlier but require redirects when they change and per-locale uniqueness. Whatever the choice, the content identity is the stable ID, not the slug.

## `lang`, `hreflang` and canonical

- `<html lang="fr">` must match the language of the served content. If the page is French with an English fallback section, mark the section `lang="en"`. Do not set `lang` to the user's preference if the content is not in that language.
- `hreflang` annotations are reciprocal: if page A lists B, B must list A. Each page lists itself and all alternates, with fully qualified URLs.
- Include `x-default` for the fallback or language-selector page.
- Use ISO 639-1 language codes and ISO 3166-1 Alpha 2 region codes as Google documents; script subtags from ISO 15924 are also supported. A region alone is invalid.
- Canonical is self-referencing for each locale. Pointing every translation's canonical at the source removes the translations from the index.
- If a page is only the source language served at a locale URL as fallback, decide deliberately whether it is `noindex`, canonical to the source, or a user-only page. Do not create duplicate indexed near-copies.
- Sitemaps can carry the same alternates; use one method consistently rather than three that disagree.
- `Content-Language` describes the intended audience; cache variation (`Vary`) matters when the response depends on a request header.

Verify with a crawler or the vendor's validator: fetch each URL, parse the alternate links, and check reciprocity, status code, canonical and `lang`.

## RTL

Right-to-left is a content and markup property, not a theme:

- Set `dir="rtl"` on the `html` element when the document's base direction is RTL, together with `lang`. The `dir` attribute is essential because the Unicode Bidirectional Algorithm uses the base direction to order runs and punctuation. Do not apply base direction with CSS alone.
- Use logical CSS properties (`margin-inline-start`, `padding-inline-end`, `text-align: start`) instead of left/right.
- Mirror directional icons (arrows, back/forward, progress) but not logos, clocks, media controls, or anything whose meaning is not directional.
- Isolate inserted text whose direction is unknown: `dir="auto"` for user-generated content, `<bdi>` for inline names and numbers. Isolates (LRI/RLI/FSI/PDI) prevent a run from affecting its surroundings; UAX #9 defines the algorithm.
- Numbers, phone numbers, URLs, code and file paths are usually LTR runs inside RTL text. Isolate them rather than reversing them.
- Punctuation at the boundary of mixed runs is where bugs appear. Test a Latin product name, an email address and a price inside an Arabic sentence.
- Tables, forms, date pickers, breadcrumbs, steppers and carousels all have direction. Test them, not just paragraphs.
- Fonts: choose fonts with the required script coverage and check shaping, line height and diacritics. RTL is not only Arabic; Hebrew, Persian, Urdu, Pashto, Sindhi and others differ.
- Test with real translated text, at the narrowest supported width and at 200% text resize. English text with `dir="rtl"` proves layout, not localization.

## Accessibility

- Language changes must update `lang` so screen readers switch pronunciation.
- Direction changes must update `dir` so reading order and punctuation are correct.
- The language switcher is a labeled control that exposes the current language; a flag icon alone is not enough.
- Translated alt text, captions, transcripts and error messages are part of the localization, not an afterthought.
- After switching locale, preserve focus and context, and announce the change if there is no navigation.

## Caching

Cache keys must include locale, content revision and any request-dependent negotiation. A CDN that serves the French page for an English URL, or a user's private locale preference to another user, is a correctness and privacy bug.
