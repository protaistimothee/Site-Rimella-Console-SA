(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Menu mobile */
  const burger = $('.burger');
  const menu = $('#menu');
  if (burger && menu) {
    const basculer = (ouvert) => {
      burger.setAttribute('aria-expanded', String(ouvert));
      menu.classList.toggle('ouvert', ouvert);
    };
    burger.addEventListener('click', () => basculer(burger.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('ouvert')) {
        basculer(false);
        burger.focus();
      }
    });
  }

  /* Statut d'ouverture (lundi-vendredi 7h30-12h00 / 13h30-17h00, heure de Zurich) */
  const statuts = $$('.statut-horaire');
  if (statuts.length) {
    const maj = () => {
      const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-US', {
          timeZone: 'Europe/Zurich', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
        }).formatToParts(new Date()).map((p) => [p.type, p.value])
      );
      const min = parseInt(parts.hour, 10) * 60 + parseInt(parts.minute, 10);
      const semaine = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(parts.weekday);
      const ouvert = semaine && ((min >= 450 && min < 720) || (min >= 810 && min < 1020));
      statuts.forEach((el) => {
        el.classList.toggle('ouvert', ouvert);
        el.classList.toggle('ferme', !ouvert);
        el.textContent = ouvert ? 'Ouvert actuellement (horaires habituels)' : 'Fermé actuellement (horaires habituels)';
      });
    };
    maj();
    setInterval(maj, 60000);
  }

  /* Réalisations : filtres + visionneuse */
  const grille = $('#grille');
  if (grille) {
    const boutons = $$('.filtres button');
    const compte = $('#compte');
    const items = $$('li', grille);

    const filtrer = (cat) => {
      let n = 0;
      items.forEach((li) => {
        const visible = cat === 'tous' || li.dataset.cat === cat;
        li.hidden = !visible;
        if (visible) n++;
      });
      boutons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtre === cat)));
      compte.textContent = n + (n > 1 ? ' réalisations' : ' réalisation');
    };
    boutons.forEach((b) => b.addEventListener('click', () => filtrer(b.dataset.filtre)));
    filtrer('tous');

    const lb = $('#lb');
    const img = $('img', lb);
    const leg = $('.lb-legende', lb);
    let vis = [];
    let idx = 0;
    const afficher = () => {
      const b = vis[idx];
      img.src = b.dataset.src;
      img.alt = b.dataset.alt;
      leg.textContent = b.dataset.titre;
    };
    const aller = (d) => {
      idx = (idx + d + vis.length) % vis.length;
      afficher();
    };
    grille.addEventListener('click', (e) => {
      const b = e.target.closest('.carte');
      if (!b) return;
      vis = $$('li:not([hidden]) .carte', grille);
      idx = vis.indexOf(b);
      afficher();
      lb.showModal();
    });
    $('.fermer', lb).addEventListener('click', () => lb.close());
    $('.prec', lb).addEventListener('click', () => aller(-1));
    $('.suiv', lb).addEventListener('click', () => aller(1));
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') aller(-1);
      if (e.key === 'ArrowRight') aller(1);
    });
  }

  /* Formulaire de devis */
  const form = $('#form-devis');
  if (form) {
    const msg = $('#form-msg');
    const afficher = (texte, type) => {
      msg.textContent = texte;
      msg.className = 'msg ' + type;
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      if (form.elements['_gotcha'].value) return;
      const d = new FormData(form);

      // Tant que l'identifiant Formspree n'est pas renseigné : repli par e-mail.
      if (form.action.includes('VOTRE_ID')) {
        const lignes = [
          'Nom : ' + d.get('nom'),
          'Téléphone : ' + (d.get('telephone') || '-'),
          'E-mail : ' + d.get('email'),
          'Type de projet : ' + d.get('projet'),
          'Délai souhaité : ' + d.get('delai'),
          'Budget approximatif : ' + (d.get('budget') || '-'),
          '',
          d.get('message')
        ];
        window.location.href = 'mailto:info@rimella-console.ch?subject=' +
          encodeURIComponent('Demande de devis - ' + d.get('projet')) +
          '&body=' + encodeURIComponent(lignes.join('\n'));
        afficher('Votre messagerie va s’ouvrir avec votre demande. Il ne reste qu’à l’envoyer.', 'ok');
        return;
      }

      const bouton = $('button[type="submit"]', form);
      bouton.disabled = true;
      try {
        const r = await fetch(form.action, { method: 'POST', body: d, headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error('http ' + r.status);
        form.reset();
        afficher('Merci, votre demande a bien été envoyée. Nous vous répondons dès que possible.', 'ok');
      } catch (err) {
        afficher('L’envoi a échoué. Réessayez ou appelez le 021 921 15 09, ou écrivez à info@rimella-console.ch.', 'err');
      } finally {
        bouton.disabled = false;
      }
    });
  }
})();
