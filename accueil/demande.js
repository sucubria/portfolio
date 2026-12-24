// La demande part à Simon par envoyer.php, sans quitter la page.
// votre.js et univers.js, chargés avant, donnent « champ », « laquelle », « fiche », « perso », « calme », « garder » et « sansCouleur ».
{
  const partie = document.querySelector('.ecrire');
  const titre = partie.querySelector('h2');
  const formulaire = partie.querySelector('.message');
  const { nom, activite, autre, site, email, ajout, telephone, sujet } = formulaire.elements;
  const bouton = formulaire.querySelector('[type="submit"]');
  const couleur = formulaire.querySelector('.choisie');
  const echec = partie.querySelector('.echec');
  const lettre = partie.querySelector('.lettre');

  const montrerAutre = () => {
    const visible = activite.value === 'autre';
    autre.parentElement.hidden = !visible;
    autre.required = visible;
  };
  activite.addEventListener('change', montrerAutre);

  /* « Essayez le vôtre » remplit la phrase, mais jamais avec du vide, et jamais par-dessus une réponse écrite ici. */
  const poses = new Map(); // ce que la fiche a écrit dans chaque case
  const poser = (reponse, valeur) => {
    if (!valeur || (reponse.value && reponse.value !== poses.get(reponse))) return;
    reponse.value = valeur;
    poses.set(reponse, valeur);
  };
  formulaire.addEventListener('input', ({ target }) => poses.delete(target)); // touchée par le visiteur : elle est à lui
  const dansLaFiche = () => [[nom, champ.value.trim()], [activite, fiche.querySelector('[name="activite"]:checked')?.value], [autre, laquelle.value.trim()]];
  const reprendre = () => {
    for (const [reponse, valeur] of dansLaFiche()) poser(reponse, valeur);
    montrerAutre();
  };
  fiche.addEventListener('change', reprendre);

  /* La couleur touchée dans la fiche. */
  const montrerCouleur = () => {
    const touche = fiche.querySelector('[name="couleur"]:checked') ?? fiche.querySelector('.pris input');
    couleur.hidden = !touche || Boolean(sansCouleur);
    if (couleur.hidden) return;
    couleur.dataset.hex = touche.value;
    couleur.querySelector('i').style.setProperty('--ton', touche.value);
    couleur.querySelector('.ton').textContent = touche === perso ? touche.value : touche.getAttribute('aria-label');
  };
  fiche.addEventListener('input', ({ target }) => { if (target === perso || target.name === 'couleur') { sansCouleur = false; montrerCouleur(); } });
  couleur.querySelector('button').addEventListener('click', (e) => {
    sansCouleur = true;
    montrerCouleur();
    garder();
    if (!e.detail) site.focus(); // au clavier, on reste au même endroit
  });

  // Après un retour ou une actualisation, le navigateur a déjà remis les réponses : ce qui vient de la fiche peut encore la suivre.
  addEventListener('pageshow', () => {
    for (const [reponse, valeur] of dansLaFiche()) if (valeur && reponse.value === valeur) poses.set(reponse, valeur);
    reprendre();
    montrerCouleur();
  });

  /* Un seul bouton, puis « C'est envoyé » ou l'échec. */
  const montrer = (etat) => {
    titre.hidden = formulaire.hidden = etat === 'envoye';
    lettre.hidden = etat !== 'envoye';
    echec.hidden = etat !== 'echec';
    bouton.disabled = etat === 'envoi';
    bouton.textContent = etat === 'envoi' ? 'Envoi en cours…' : 'Envoyer ma demande';
  };
  fiche.querySelector('.bouton').addEventListener('click', () => { reprendre(); if (!lettre.hidden) montrer('debut'); });

  formulaire.addEventListener('submit', async (e) => {
    e.preventDefault();
    const teinte = couleur.hidden ? '' : couleur.querySelector('.ton').textContent;
    const { hex } = couleur.dataset;
    const demande = {
      nom: nom.value.trim(),
      activite: activite.value === 'autre' ? autre.value.trim() : activite.selectedOptions[0].textContent,
      site: site.value,
      couleur: teinte && teinte !== hex ? `${teinte} (${hex})` : teinte,
      email: email.value.trim(),
      ajout: ajout.value.trim(),
      telephone: telephone.value.trim(),
      sujet: sujet.value,
      duree: Math.round(performance.now()),
    };
    montrer('envoi');
    let parti = false;
    try {
      const reponse = await fetch('envoyer.php', { method: 'POST', body: new URLSearchParams(demande), signal: AbortSignal.timeout(20000) });
      parti = (await reponse.json()).ok === true;
    } catch { /* hors ligne, fichier absent ou réponse illisible : c'est un échec */ }

    montrer(parti ? 'envoye' : 'echec');
    if (parti) {
      const rappel = [['Entreprise', demande.nom], ['Activité', demande.activite], ['Site', demande.site], ['Couleur', teinte], ['Ma réponse arrivera à', demande.email], ['Votre numéro', demande.telephone], ['Votre message', demande.ajout]];
      lettre.querySelector('dl').replaceChildren(...rappel.filter(([, valeur]) => valeur).map(([mot, valeur]) => {
        const ligne = document.createElement('div');
        ligne.append(Object.assign(document.createElement('dt'), { textContent: mot }), Object.assign(document.createElement('dd'), { textContent: valeur }));
        return ligne;
      }));
    }
    (parti ? lettre.querySelector('h2') : bouton).focus({ preventScroll: true });
    (parti ? partie : echec).scrollIntoView({ block: parti ? 'start' : 'nearest', behavior: calme.matches ? 'auto' : 'smooth' });
  });

  // Le formulaire a gardé les réponses : il suffit de le remontrer.
  lettre.querySelector('.corriger button').addEventListener('click', (e) => {
    montrer('debut');
    if (!e.detail) nom.focus({ preventScroll: true }); // au doigt, le clavier cacherait la phrase
    partie.scrollIntoView({ behavior: calme.matches ? 'auto' : 'smooth' });
  });

  /* « Copier l'adresse » */
  for (const copier of partie.querySelectorAll('.copier')) {
    copier.addEventListener('click', async () => {
      let copiee = true;
      try { await navigator.clipboard.writeText('contact@simonvallee.fr'); } catch {
        // Le presse-papiers demande https : ailleurs, on sélectionne l'adresse, puis on copie à l'ancienne.
        getSelection().selectAllChildren(copier.previousElementSibling);
        copiee = document.execCommand('copy');
      }
      copier.textContent = copiee ? 'Adresse copiée' : 'Copiez l’adresse sélectionnée';
      setTimeout(() => { copier.textContent = 'Copier l’adresse'; }, 4000);
    });
  }
}
