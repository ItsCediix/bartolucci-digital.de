# bartolucci-digital.de

Website von Bartolucci Digital (Hamburg), gebaut mit [Astro](https://astro.build) (statische Ausgabe, kein
Client-Framework, keine Anfragen an fremde Server). Cloudflare Worker `bartolucci-digital-de`: statische Dateien
aus `dist/`, dazu `POST /api/kontakt` für das Kontaktformular (`src/worker.js`).

## Wo ändere ich was?

Gemeinsame Teile gibt es nur einmal, jede Seite benutzt sie.

| Was | Datei |
| --- | --- |
| Firmenname, E-Mail, Telefon, Adresse, Gründer, Profile, Menüpunkte, Siegel-Link | `src/config/site.ts` |
| Header | `src/components/Header.astro` |
| Footer | `src/components/Footer.astro` |
| Haftpflicht-Siegel | `src/components/HaftpflichtBadge.astro` |
| Kontaktbereich mit Formular (Skyline: `skyline.html` daneben) | `src/components/Kontakt.astro` |
| `<head>`, Meta-Tags, Grundgerüst | `src/layouts/BaseLayout.astro` |
| Seiteninhalte | `src/pages/*.astro` |
| Preise | `public/data/offer.json` (bei `slotsLeft: 0` nur noch der reguläre Preis) |
| Fragen und Antworten | `public/data/faq.json`, `public/data/stempelkarten.json` |
| CSS/JS | `public/assets/` (`base.css` gilt für alle Seiten, `scenes`/`desktop`/`mobile` nur für die Startseite) |

E-Mail und Telefon stehen zusätzlich als Text in `public/llms.txt`, `public/data/faq.json`,
`public/assets/contact-form.js`, `src/worker.js` und `wrangler.jsonc`.

### Neue Unterseite

`src/pages/beispiel.astro` anlegen, daraus wird `/beispiel`:

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Kontakt from '../components/Kontakt.astro';
---
<BaseLayout path="/beispiel" title="Titel | Bartolucci Digital" description="…" breadcrumb="Beispiel" hasKontakt>
<main id="main">
  <section class="section"><div class="wrap"><h1 class="h-display">Überschrift</h1></div></section>
  <Kontakt />
</main>
</BaseLayout>
```

Ohne Kontaktbereich `<Kontakt />` und `hasKontakt` weglassen. Sitemap, Cache-Regeln und CSP entstehen beim Build.
Von Hand: Zeile in `public/llms.txt`; ins Menü der Unterseiten kommt die Seite mit einer Zeile in `pages`
(`src/config/site.ts`). Die Startseite behält ihre Sprunglinks aus `nav`.

## Befehle

```bash
npm install
npm run dev          # Vorschau mit Live-Reload, ohne Formular
npm run build        # fertige Seite nach dist/, mit Prüfungen (danach public/sitemap.xml mit committen)
npm run preview      # wie auf Cloudflare: Worker, Formular (Mail nur simuliert), Redirects
npm run images       # Teamfotos aus assets-src/ neu erzeugen
npm run qa:legal     # Impressum/Datenschutz gegen den Stand vor Astro vergleichen
```

Ein Push auf `main` geht live. `wrangler.jsonc` startet den Build selbst (`build.command`), im Cloudflare-Dashboard
ist dafür kein Build command nötig. Node-Version: `.node-version`.

## Funktionsweise

- **Desktop (≥ 768 px, feiner Zeiger):** linke Spalte Kapiteltexte, rechte Spalte ein sticky Handy-Rahmen. Darin liegt eine feste Bühne von 540 × 960 CSS-px (per `transform: scale()` eingepasst) mit sechs Szenen aus HTML/CSS/SVG. Pro Kapitel ein GSAP-ScrollTrigger-Timeline mit `scrub: 0.6`: erst der Wechsel von der vorigen Szene (Wisch), dann 3 Beats mit Pausen dazwischen. Die Textteile links tragen `data-beat="n"` und erscheinen im selben Timeline genau dann, wenn Beat n rechts startet. Animiert werden nur `transform`, `opacity`, `clip-path` und `stroke-dashoffset`.
- **Hook:** die vier Blasen federn beim Laden ein (keine Scroll-Bindung, oben gibt es nichts zu scrubben); beim Weiterscrollen wischen sie nach oben in den Laptop.
- **Mobil (grober Zeiger + Hochformat oder < 768 px):** eigener Body, jede Kapitelkarte hat ein kleines Handy mit ihrer Szene; die Szene spielt einmal (~2,5 s), wenn sie zur Hälfte im Bild ist, und bleibt stehen. `?mode=desktop|mobile` erzwingt einen Body (zum Testen).
- **Reduzierte Bewegung:** keine Timelines; die Szenen zeigen ihr Endbild (das CSS beschreibt den Endzustand), auf dem Desktop wechselt das Bild ohne Animation mit dem aktiven Kapitel.
- **Theme:** hell ist immer der Start, `prefers-color-scheme` wird ignoriert; dunkel per Schalter, gespeichert in `localStorage` (`bd-theme`).
- **Null Fremdanfragen:** erzwungen durch die CSP in `_headers` (`connect-src 'none'`, `default-src 'self'`). Die JSON-Daten werden beim Build in das HTML gerendert, zur Laufzeit wird nichts geladen.

## SEO / KEO

- JSON-LD der Startseite ist ein `@graph` (Organisation `#organization`, beide Gründer als Person, WebSite `#website`), Daten aus `src/config/site.ts`; FAQ und Unterseiten verweisen per `@id` darauf.
- `public/llms.txt` und `public/robots.txt` sind von Hand gepflegt; `build-seo.mjs` prüft, dass llms.txt die Preise aus `offer.json` nennt.
- IndexNow: `.github/workflows/indexnow.yml` meldet nach jedem Push auf `main` alle URLs aus `sitemap.xml` an api.indexnow.org (Schlüssel = Name der Datei `public/<32 hex>.txt`). Schlägt nie fehl.
