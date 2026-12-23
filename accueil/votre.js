// « Le vôtre » : un début de site au nom du visiteur. Tout reste dans la page, rien n'est envoyé ni enregistré.
const ACTIVITES = {
  gite: { menu: ['La maison', 'Les chambres', 'Venir'], phrase: 'Posez vos valises.', appel: 'Demander vos dates', photo: 'demos/gite/img/jardin-800.webp' },
  restaurant: { menu: ['La carte', 'Les horaires', 'Venir'], phrase: 'La table est prête.', appel: 'Réserver une table', photo: 'accueil/img/votre/restaurant.webp' },
  artisan: { menu: ['Services', 'Réalisations', 'Contact'], phrase: 'Parlons de vos travaux.', appel: 'Demander un devis', photo: 'accueil/img/votre/artisan.webp' },
  commerce: { menu: ['La boutique', 'Les horaires', 'Venir'], phrase: 'Passez nous voir.', appel: 'Voir les horaires', photo: 'accueil/img/votre/commerce.webp' },
  beaute: { menu: ['Les soins', 'Les tarifs', 'Venir'], phrase: 'Un moment pour vous.', appel: 'Prendre rendez-vous', photo: 'accueil/img/votre/beaute.webp' },
  autre: { menu: ['Services', 'À propos', 'Contact'], phrase: 'Dites-nous ce qu’il vous faut.', appel: 'Nous écrire' },
};

const ecran = document.querySelector('.ecran');
const ouvrir = document.getElementById('voir-votre');
const fiche = document.querySelector('.fiche');
const champ = document.getElementById('nom');
const laquelle = document.getElementById('laquelle'); // « Laquelle ? », pour l'activité « Autre ».
const page = document.querySelector('.site');
const [menu, enseigne, phrase, appel, photo, lettre, dos] = ['.menu', '.enseigne', '.phrase', '.appel', '.image img', '.image span', '.votre .dos span'].map((s) => document.querySelector(`.votre ${s.replace('.votre ', '')}`));
const calme = matchMedia('(prefers-reduced-motion: reduce)');

// Réduit le texte jusqu'à ce qu'il tienne. Un mot n'est coupé qu'à la plus petite taille.
const ajuster = (el, max, min, tient) => {
  let taille = max;
  el.style.overflowWrap = 'normal';
  el.style.fontSize = `${taille}px`;
  while (taille > min && !tient()) el.style.fontSize = `${--taille}px`;
  if (!tient()) el.style.overflowWrap = 'anywhere';
};
const mesurer = () => {
  ajuster(enseigne, Math.round(page.clientWidth * 0.19), Math.round(page.clientWidth * 0.07), () => enseigne.scrollWidth <= enseigne.clientWidth && enseigne.offsetHeight <= page.clientHeight * 0.38);
  ajuster(dos, Math.round(dos.parentElement.clientWidth * 0.56), 14, () => dos.scrollHeight <= dos.clientHeight);
};

const ecrire = () => {
  const nom = champ.value.trim().replace(/\s+/g, ' ');
  const activite = fiche.querySelector('[name="activite"]:checked');
  const choix = ACTIVITES[activite?.value];
  const autre = activite?.value === 'autre';
  const metier = autre && laquelle ? laquelle.value.trim() : '';
  if (laquelle) laquelle.parentElement.hidden = !autre;
  ecran.classList.toggle('sans-nom', !nom);
  enseigne.textContent = nom || 'Votre nom';
  dos.textContent = nom || 'Essayez le vôtre';
  lettre.textContent = autre ? [...(nom || 'V')][0].toUpperCase() : '';
  phrase.textContent = metier ? `${metier[0].toUpperCase()}${metier.slice(1)}. ${choix.phrase}` : choix?.phrase ?? (nom ? 'Et votre activité ?' : 'Écrivez-le, la page commence.');
  appel.textContent = choix?.appel ?? '';
  menu.replaceChildren(...(choix?.menu ?? []).map((m) => Object.assign(document.createElement('span'), { textContent: m })));
  page.setAttribute('aria-label', `Aperçu d’un début de site au nom de ${nom || 'votre entreprise'}`);
  fiche.classList.toggle('pret', Boolean(nom && choix));
  mesurer();
};

const habiller = async ({ target }) => {
  ecran.dataset.activite = target.value;
  const { photo: source } = ACTIVITES[target.value];
  ecrire();
  photo.hidden = !source;
  if (source) {
    photo.src = source;
    await photo.decode().catch(() => {});
    if (ecran.dataset.activite !== target.value) return; // un autre choix est arrivé entre-temps
  }
  photo.parentElement.animate(
    calme.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0)' }],
    { duration: calme.matches ? 200 : 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
  );
};

const annoncer = () => { if (fiche.classList.contains('pret')) fiche.querySelector('[role="status"]').textContent = `Aperçu prêt pour ${enseigne.textContent}.`; };

champ.addEventListener('input', ecrire);
laquelle?.addEventListener('input', ecrire);
fiche.addEventListener('change', (e) => { if (e.target.name === 'activite') habiller(e); annoncer(); });
fiche.addEventListener('submit', (e) => { e.preventDefault(); champ.blur(); }); // « Entrée » ferme le clavier du téléphone
fiche.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.type === 'text') e.target.blur(); }); // avec deux cases à écrire, « Entrée » ne valide plus

ouvrir.addEventListener('change', () => {
  for (const { photo: source } of Object.values(ACTIVITES)) if (source) new Image().src = source;
  // Sous l'étagère, la fiche peut être hors de l'écran : on l'amène, sans dépasser l'aperçu.
  if (getComputedStyle(fiche).zIndex === 'auto') fiche.scrollIntoView({ block: 'nearest', behavior: calme.matches ? 'auto' : 'smooth' });
});
// À la souris, on peut écrire tout de suite. Au doigt, le clavier cacherait l'aperçu : on attend.
ouvrir.addEventListener('click', (e) => { if (e.detail && matchMedia('(hover: hover) and (pointer: fine)').matches) champ.focus({ preventScroll: true }); });

ecrire();
new ResizeObserver(mesurer).observe(page);
document.fonts.addEventListener('loadingdone', mesurer);
