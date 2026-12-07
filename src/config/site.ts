// Single source of truth for company data and navigation. Header, Footer, Kontakt, Impressum, JSON-LD and the
// mailto links read from here. Name, address and founders must match the trade registration (Impressum).
export const company = {
  name: 'Bartolucci Digital',
  legalName: 'Bartolucci Digital GbR',
  url: 'https://bartolucci-digital.de/',
  logo: 'https://bartolucci-digital.de/assets/logo.svg',
  image: 'https://bartolucci-digital.de/assets/og.png',
  description: 'Webdesign aus Hamburg: eigene Websites zum Festpreis für Läden und Betriebe, danach technische Betreuung. Gegründet und geführt von Luca-Kay Bartolucci und Cederic Langpaap.',
  email: 'info@bartolucci-digital.de',
  phone: {
    display: '0170 7240 195',
    e164: '+491707240195',
    international: '+49 170 7240195'
  },
  address: {
    streetAddress: 'Gardinger Weg 16',
    postalCode: '22609',
    addressLocality: 'Hamburg',
    addressCountry: 'DE'
  },
  founders: [
    {
      id: 'luca-kay-bartolucci',
      name: 'Luca-Kay Bartolucci',
      givenName: 'Luca-Kay',
      familyName: 'Bartolucci',
      image: 'https://bartolucci-digital.de/assets/team/luca.webp',
      roles: [
        'Konzept',
        'Texte',
        'Kundenkontakt'
      ],
      description: 'Mitgründer und Geschäftsführer von Bartolucci Digital. Zuständig für Konzept, Texte und Kundenkontakt: Gespräch, Angebot, Texte und Struktur der Website.'
    },
    {
      id: 'cederic-langpaap',
      name: 'Cederic Langpaap',
      givenName: 'Cederic',
      familyName: 'Langpaap',
      image: 'https://bartolucci-digital.de/assets/team/cederic.webp',
      roles: [
        'Technik',
        'Hosting',
        'Updates',
        'Compliance'
      ],
      description: 'Mitgründer und Geschäftsführer von Bartolucci Digital. Zuständig für Technik, Hosting, Updates und Compliance: schnelle Ladezeiten, Funktion auf jedem Gerät, Betrieb der Website.'
    }
  ],
  areaServed: 'Hamburg',
  mailto: {
    subject: 'Platz anfragen',
    body: [
      'Hallo Luca, hallo Cederic,',
      '',
      'ich interessiere mich für eine Website zum Festpreis.',
      '',
      'Betrieb: ',
      'Branche: ',
      'Stadtteil: ',
      'Wunschtermin für das 30-Minuten-Gespräch: ',
      '',
      'Viele Grüße'
    ]
  },
  knowsAbout: [
    'Webdesign',
    'Website-Erstellung',
    'Responsive Webdesign',
    'Webhosting',
    'Domain-Verwaltung',
    'Website-Wartung und Updates',
    'Datenschutzkonforme Websites ohne Cookies und Tracking',
    'Technische Suchmaschinenoptimierung',
    'Strukturierte Daten'
  ]
};

// Public profile URLs (Google, LinkedIn, ...); none yet. Filled entries appear as sameAs in the JSON-LD.
export const social: string[] = [];

// Liability insurance seal in the footer (image is local, see Datenschutz section 5)
export const haftpflicht = {
  url: 'https://www.exali.de/siegel/Bartolucci-Digital-GbR_2324',
  image: '/assets/exali-siegel.png',
};

// Jump links to sections of the start page, in page order. "Kontakt" is added by Header.astro.
export const nav = [
  {label: 'Beispiel', anchor: 'k-website'},
  {label: 'Betreuung', anchor: 'k-betreuung'},
  {label: 'Ablauf', anchor: 'ablauf'},
  {label: 'Preise', anchor: 'preise'},
  {label: 'Über uns', anchor: 'ueber-uns'},
];

// Header menu: the whole list on subpages; the start page shows its jump links above, then these without "Webdesign".
// One entry per page we offer; a new subpage only needs a line here to appear in the menu.
export const pages = [
  {label: 'Webdesign', href: '/'},
  {label: 'Stempelkarten', href: '/stempelkarten'},
  {label: 'FAQ', href: '/faq'},
];

export const footerNav = [
  {label: 'Häufige Fragen', href: '/faq'},
  {label: 'Impressum', href: '/impressum'},
  {label: 'Datenschutz', href: '/datenschutz'},
];
