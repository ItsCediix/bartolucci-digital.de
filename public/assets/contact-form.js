// Kontaktformular: schickt per fetch an /api/kontakt und zeigt das Ergebnis direkt im Formular.
// Ohne JavaScript funktioniert das Formular trotzdem (normaler POST, Rückkehr nach /?kontakt=ok#kontakt).
(function () {
  var form = document.querySelector('[data-contact-form]');
  if (!form) return;
  var status = form.querySelector('.cf-status');
  var button = form.querySelector('button[type="submit"]');

  function show(msg, kind) {
    status.textContent = msg;
    status.setAttribute('data-kind', kind || '');
  }

  var q = new URLSearchParams(location.search).get('kontakt');
  if (q === 'ok') show('Danke! Deine Nachricht ist angekommen, wir melden uns.', 'ok');
  if (q === 'fehler') show('Das hat leider nicht geklappt. Schreib uns gern direkt an info@bartolucci-digital.de.', 'err');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    button.disabled = true;
    show('Wird gesendet …');
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) {
        return r.json().catch(function () {
          return { ok: false };
        });
      })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          show('Danke! Deine Nachricht ist angekommen, wir melden uns.', 'ok');
        } else {
          show(res.error || 'Das hat leider nicht geklappt. Schreib uns gern direkt an info@bartolucci-digital.de.', 'err');
        }
      })
      .catch(function () {
        show('Keine Verbindung. Schreib uns gern direkt an info@bartolucci-digital.de.', 'err');
      })
      .then(function () {
        button.disabled = false;
      });
  });
})();
