// Build-time renderers (plain JS, so the QA scripts can import them): offer.json validation, price card, JSON-LD.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- validation (v13 rules, run by index.astro at build time) ---------- */
export function validate(offer, chapters, company) {
  for (const k of ['launchPrice', 'regularPrice', 'slotsTotal', 'slotsLeft', 'carePrice', 'roundPrice']) {
    if (typeof offer[k] !== 'number') throw new Error(`offer.json: "${k}" must be a number`);
  }
  for (const k of ['heading', 'headingRegular', 'regularLabel', 'included', 'care', 'button', 'footnote']) {
    if (typeof offer.text?.[k] !== 'string') throw new Error(`offer.json: "text.${k}" must be a string`);
  }
  // availability sentence per free slot count: index 0 = one place left … slotsTotal - 1 = all free
  const avail = offer.text.availability;
  if (!Array.isArray(avail) || avail.length !== offer.slotsTotal || avail.some((s) => typeof s !== 'string')) throw new Error('offer.json: "text.availability" needs one sentence per slot (slotsTotal)');
  // UWG § 5: the higher price may only appear as the future regular price, never as a "was"-price
  if (/\b(statt|vorher|UVP)\b|%/i.test(Object.values(offer.text).flat().join(' '))) throw new Error('offer.json: no "statt"/"vorher"/"UVP"/percent wording');
  if (offer.slotsLeft < 0 || offer.slotsLeft > offer.slotsTotal) throw new Error('offer.json: slotsLeft out of range');
  for (const c of chapters.chapters) {
    if (!Array.isArray(c.beats) || c.beats.length < 1) throw new Error(`chapters.json: "${c.id}" needs a beats array`);
  }
  for (const k of ['name', 'legalName', 'url', 'logo', 'email', 'description']) {
    if (typeof company[k] !== 'string' || !company[k]) throw new Error(`site.ts company: "${k}" must be a non-empty string`);
  }
  for (const k of ['display', 'e164', 'international']) if (!company.phone?.[k]) throw new Error(`site.ts company: "phone.${k}" missing`);
  for (const k of ['streetAddress', 'postalCode', 'addressLocality', 'addressCountry']) if (!company.address?.[k]) throw new Error(`site.ts company: "address.${k}" missing`);
  if (!Array.isArray(company.founders) || !company.founders.length) throw new Error('site.ts company: founders missing');
  for (const f of company.founders) for (const k of ['id', 'name', 'givenName', 'familyName', 'image', 'description']) if (!f[k]) throw new Error(`site.ts company: founders[].${k} missing`);
  if (!Array.isArray(company.knowsAbout) || !company.knowsAbout.length) throw new Error('site.ts company: knowsAbout missing');
  if (!/^[^@\s]+@[^@\s]+\.[a-z]+$/i.test(company.email)) throw new Error('site.ts company: e-mail address malformed');
  if (!/^\+\d{8,15}$/.test(company.phone.e164)) throw new Error('site.ts company: phone.e164 must be +<digits>');
}

/* ---------- price card (v12 card in the logo palette: heading, price row, availability sentence, .facts, button;
   v13: asterisk on the website prices, footnote below the card, outside it). The struck regular price is never
   shown as "statt"/"vorher": it has not been charged yet (UWG § 5). slotsLeft 0 -> fixed-price heading, 1.990 € as
   the only price, no availability sentence. Same output as the former renderOffer() in shared.js. ---------- */
const fmt = (n) => n.toLocaleString('de-DE') + ' €';
// a .facts row: lead clause (up to the first comma, full stop or bracket) semibold, the rest regular
const fact = (text) => {
  const m = /^([^,.(]+[,.]?)(.*)$/.exec(text);
  return m ? `<li><strong>${esc(m[1])}</strong>${esc(m[2])}</li>` : `<li><strong>${esc(text)}</strong></li>`;
};
const star = '<sup class="price-star">*</sup>';
// mailto with subject and a prefilled body (one line per field, URL-encoded; CR LF line breaks for the mail clients)
export const mailto = (email, subject, body) => `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.join('\r\n'))}`;
export function renderOffer(o, company) {
  const t = o.text;
  const values = {launch: fmt(o.launchPrice), regular: fmt(o.regularPrice), care: fmt(o.carePrice), round: fmt(o.roundPrice)};
  const fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => values[k]);
  const launch = o.slotsLeft > 0;
  let h = `<div class="price" data-offer><h3 class="price-h">${esc(launch ? t.heading : t.headingRegular)}</h3><div class="price-row">`;
  h += `<p class="price-now">${fmt(launch ? o.launchPrice : o.regularPrice)}${star}</p>`;
  if (launch) h += `<p class="price-reg"><s>${fmt(o.regularPrice)}${star}</s><span>${esc(t.regularLabel)}</span></p>`;
  h += '</div>';
  if (launch && t.availability[o.slotsLeft - 1]) h += `<p class="price-avail">${esc(t.availability[o.slotsLeft - 1])}</p>`;
  h += `<ul class="facts">${fact(fill(t.included))}${fact(fill(t.care))}</ul>`;
  // v20 (audit M5): one "Nicht enthalten" line inside the card, in the footnote style (.price-note), label semibold
  if (t.excluded) { const i = t.excluded.indexOf(":"); h += `<p class="price-note"><strong>${esc(t.excluded.slice(0, i + 1))}</strong>${esc(fill(t.excluded.slice(i + 1)))}</p>`; }
  // v18 (audit M4): the button opens the mail client with subject and a short German template (site.ts), and the
  // address stands next to it as plain text with a copy button (shared.js); no form, no booking tool, no third party
  // v18.1: "opens elsewhere" icon on the button (it starts the mail program); no address line below, it stands in the
  // contact section with a copy icon
  h += `<a class="btn btn-primary btn-lg" href="${esc(mailto(company.email, company.mailto.subject, company.mailto.body))}">${esc(t.button)}<svg class="btn-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M19 14v3a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h3"/></svg></a>`;
  h += '</div>';
  h += `<p class="price-note">${esc(t.footnote)}</p>`;
  return h;
}

/* ---------- JSON-LD (ProfessionalService; audit M11): telephone, e-mail, postal address from the Impressum, the
   three offers (website at the launch price, care per month as a UnitPriceSpecification with billingDuration P1M,
   revision round), founders as Person entries, priceRange. sameAs comes from `social` in site.ts.
   Prices are end prices under § 19 UStG (no VAT added), as the page says.
   SEO/KEO (11/2026): an @graph with stable @ids that the subpages point at: the organisation (#organization), both
   founders as Person nodes with their roles from the team cards, and the WebSite (#website). No ratings or reviews. ---------- */
export const ORG_ID = 'https://bartolucci-digital.de/#organization';
export const SITE_ID = 'https://bartolucci-digital.de/#website';
export function renderJsonLd(company, offer, social = []) {
  const eur = (price) => ({'@type': 'PriceSpecification', price: String(price), priceCurrency: 'EUR'});
  const city = {'@type': 'City', name: company.areaServed};
  const personId = (f) => company.url + '#' + f.id;
  const data = {
    '@type': 'ProfessionalService',
    '@id': ORG_ID,
    name: company.name,
    legalName: company.legalName,
    url: company.url,
    logo: company.logo,
    image: company.image,
    description: company.description,
    email: company.email,
    telephone: company.phone.international,
    address: {'@type': 'PostalAddress', streetAddress: company.address.streetAddress, postalCode: company.address.postalCode, addressLocality: company.address.addressLocality, addressCountry: company.address.addressCountry},
    areaServed: city,
    knowsAbout: company.knowsAbout,
    ...(social.length ? {sameAs: social} : {}),
    founder: company.founders.map((f) => ({'@id': personId(f)})),
    priceRange: `${offer.launchPrice} € - ${offer.regularPrice} €`,
    makesOffer: [
      {
        '@type': 'Offer',
        name: 'Website zum Festpreis',
        description: `Gestaltung, Aufbau und Livegang einer eigenen Website. Sonderpreis für ${offer.slotsTotal} Websites, danach ${offer.regularPrice.toLocaleString('de-DE')} €. Endpreis, keine Umsatzsteuer (§ 19 UStG).`,
        price: String(offer.launchPrice),
        priceCurrency: 'EUR',
        priceSpecification: eur(offer.launchPrice),
        itemOffered: {'@type': 'Service', name: 'Webdesign und Website-Erstellung', serviceType: 'Webdesign', provider: {'@id': ORG_ID}, areaServed: city},
        availability: 'https://schema.org/InStock',
        url: company.url + '#preise',
      },
      {
        '@type': 'Offer',
        name: 'Technische Betreuung',
        description: 'Hosting, Domain, regelmäßige Updates und kleine Änderungen, monatlich. Endpreis, keine Umsatzsteuer (§ 19 UStG).',
        price: String(offer.carePrice),
        priceCurrency: 'EUR',
        priceSpecification: {'@type': 'UnitPriceSpecification', price: String(offer.carePrice), priceCurrency: 'EUR', billingDuration: 'P1M', unitCode: 'MON'},
        itemOffered: {'@type': 'Service', name: 'Technische Betreuung: Hosting, Domain, Updates, kleine Änderungen', serviceType: 'Website-Betreuung und Hosting', provider: {'@id': ORG_ID}, areaServed: city},
        url: company.url + '#k-betreuung',
      },
      {
        '@type': 'Offer',
        name: 'Korrekturrunde',
        description: 'Größere Änderung als Korrekturrunde, ab der dritten Runde. Endpreis, keine Umsatzsteuer (§ 19 UStG).',
        price: String(offer.roundPrice),
        priceCurrency: 'EUR',
        priceSpecification: eur(offer.roundPrice),
        itemOffered: {'@type': 'Service', name: 'Korrekturrunde an einer bestehenden Website', serviceType: 'Website-Änderung', provider: {'@id': ORG_ID}, areaServed: city},
        url: company.url + '#preise',
      },
    ],
  };
  const people = company.founders.map((f) => ({
    '@type': 'Person',
    '@id': personId(f),
    name: f.name,
    givenName: f.givenName,
    familyName: f.familyName,
    jobTitle: 'Geschäftsführer',
    description: f.description,
    knowsAbout: f.roles,
    image: f.image,
    worksFor: {'@id': ORG_ID},
  }));
  const site = {'@type': 'WebSite', '@id': SITE_ID, name: company.name, url: company.url, inLanguage: 'de-DE', publisher: {'@id': ORG_ID}};
  return {'@context': 'https://schema.org', '@graph': [data, ...people, site]};
}

/* ---------- FAQPage JSON-LD, used by /faq and /stempelkarten ---------- */
export const faqPage = (url, items) => ({
  url,
  inLanguage: 'de-DE',
  isPartOf: {'@id': SITE_ID},
  publisher: {'@id': ORG_ID},
  mainEntity: items.map((it) => ({'@type': 'Question', name: it.q, acceptedAnswer: {'@type': 'Answer', text: it.a.join(' ')}})),
});
