// Kontaktformular-Backend (Test). Alles außer POST /api/kontakt liefert weiter die statischen Dateien aus dist/.
// Versand über das Cloudflare-Binding KONTAKT_MAIL (send_email). Empfänger ist fest im Binding hinterlegt
// (verifizierte Zieladresse) – das Formular kann also nie an beliebige Adressen schicken.
// Lokal (wrangler dev) wird der Versand nur simuliert: Wrangler loggt die Mail und legt sie als Datei ab.

const LIMITS = { name: 120, firma: 120, email: 200, telefon: 60, nachricht: 4000 };
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/kontakt') {
      if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
      return handleKontakt(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

async function handleKontakt(request, env) {
  const wantsJson = (request.headers.get('Accept') || '').includes('application/json');
  const reply = (status, body) =>
    wantsJson
      ? Response.json(body, { status })
      : Response.redirect(new URL(`/?kontakt=${body.ok ? 'ok' : 'fehler'}#kontakt`, request.url).toString(), 303);

  // Nur Anfragen von der eigenen Seite annehmen
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403, { ok: false, error: 'Ungültige Herkunft.' });

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(400, { ok: false, error: 'Formular konnte nicht gelesen werden.' });
  }
  const get = (k) => String(form.get(k) ?? '').trim();

  // Honeypot: für Menschen unsichtbar, Bots füllen es aus. Nicht verwerfen (auch ein KI-Agent eines echten Kunden
  // könnte es ausfüllen), sondern normal prüfen und zustellen, aber als Spam-Verdacht markieren; Antwort bleibt „Erfolg“
  const honeypot = get('website');

  const data = {
    name: get('name'),
    firma: get('firma'),
    email: get('email'),
    telefon: get('telefon'),
    nachricht: get('nachricht'),
    datenschutz: form.get('datenschutz') === 'ja',
  };

  const errors = [];
  if (!data.name) errors.push('Bitte gib deinen Namen an.');
  if (!EMAIL_RE.test(data.email)) errors.push('Bitte gib eine gültige E-Mail-Adresse an.');
  if (!data.nachricht) errors.push('Bitte schreib uns kurz, worum es geht.');
  if (!data.datenschutz) errors.push('Bitte bestätige den Hinweis zum Datenschutz.');
  for (const [k, max] of Object.entries(LIMITS)) if (data[k].length > max) errors.push(`Feld „${k}“ ist zu lang.`);
  if (errors.length) return reply(400, { ok: false, error: errors.join(' ') });

  const oneLine = (s) => s.replace(/[\r\n]+/g, ' ');
  const text = [
    'Neue Anfrage über das Kontaktformular auf bartolucci-digital.de',
    ...(honeypot
      ? ['', `⚠ Spam-Verdacht: Das unsichtbare Feld „website“ war ausgefüllt (Inhalt: ${oneLine(honeypot).slice(0, 200)}). Wahrscheinlich ein Bot – bitte vor dem Antworten prüfen.`]
      : []),
    '',
    `Name:     ${oneLine(data.name)}`,
    `Firma:    ${oneLine(data.firma) || '–'}`,
    `E-Mail:   ${oneLine(data.email)}`,
    `Telefon:  ${oneLine(data.telefon) || '–'}`,
    '',
    'Nachricht:',
    data.nachricht,
    '',
    '—',
    `Datenschutzhinweis bestätigt: ja · gesendet ${new Date().toISOString()}`,
    'Auf diese Mail antworten = direkt an die anfragende Person.',
  ].join('\n');

  try {
    await env.KONTAKT_MAIL.send({
      from: { email: env.KONTAKT_FROM, name: 'Website-Kontaktformular' },
      to: env.KONTAKT_TO,
      replyTo: { email: oneLine(data.email), name: oneLine(data.name) },
      subject: `${honeypot ? '[Spam-Verdacht] ' : ''}Kontaktanfrage: ${oneLine(data.name)}${data.firma ? ` (${oneLine(data.firma)})` : ''}`.slice(0, 180),
      text,
    });
  } catch (e) {
    console.error('Versand fehlgeschlagen', e && (e.code || ''), e && e.message);
    return reply(502, { ok: false, error: 'Senden hat nicht geklappt. Bitte schreib uns direkt an info@bartolucci-digital.de.' });
  }
  return reply(200, { ok: true });
}
