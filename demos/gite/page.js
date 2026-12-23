// Une vignette change la photo : la nouvelle s'ouvre par le milieu, comme deux volets.
const vues = [...document.querySelectorAll('.vue')];
const boutons = [...document.querySelectorAll('.vignettes button')];
const calme = matchMedia('(prefers-reduced-motion: reduce)');
let rang = 0;

boutons.forEach((bouton, i) => {
  const vue = vues[i];
  const charger = () => { vue.loading = 'eager'; };
  bouton.addEventListener('pointerenter', charger);
  bouton.addEventListener('focus', charger);
  bouton.addEventListener('click', async () => {
    if (bouton.getAttribute('aria-pressed') === 'true') return;
    boutons.forEach((b) => b.setAttribute('aria-pressed', b === bouton));
    const tour = ++rang;
    charger();
    await vue.decode().catch(() => {});
    if (tour !== rang) return; // une autre photo a été choisie entre-temps
    vues.forEach((v) => v.getAnimations().forEach((a) => a.finish())); // la photo d'avant reste entière dessous
    vue.style.zIndex = tour;
    vue.classList.add('ouverte');
    await vue.animate(
      calme.matches
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ clipPath: 'inset(0 50%)', transform: 'scale(1.07)' }, { clipPath: 'inset(0)', transform: 'none' }],
      { duration: calme.matches ? 200 : 700, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
    ).finished;
    if (tour === rang) vues.forEach((v) => v.classList.toggle('ouverte', v === vue));
  });
});

// Le menu du téléphone se referme quand on choisit une partie.
const menu = document.querySelector('#menu');
menu.addEventListener('click', (e) => {
  if (e.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover();
});

// Démo : la demande de dates montre le mail que le propriétaire recevrait, sans rien envoyer.
const form = document.querySelector('form');
const { arrivee, depart, adultes, enfants, nom, email, mot } = form.elements;
const lettre = document.querySelector('.lettre');
const message = document.querySelector('#message');
const objet = document.querySelector('#objet');
const jour = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const compter = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

const maintenant = new Date();
arrivee.min = depart.min = new Date(maintenant - maintenant.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const verifier = () => {
  depart.setCustomValidity(arrivee.value && depart.value && depart.value <= arrivee.value ? 'Le départ doit être après l’arrivée.' : '');
  enfants.setCustomValidity(+adultes.value + +enfants.value > 6 ? 'La maison a six places.' : '');
};
form.addEventListener('input', () => { verifier(); lettre.hidden = true; });

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const nuits = (depart.valueAsDate - arrivee.valueAsDate) / 86400000;
  const groupe = compter(+adultes.value, 'adulte') + (+enfants.value ? ` et ${compter(+enfants.value, 'enfant')}` : '');
  objet.textContent = `Séjour pour ${groupe}, ${compter(nuits, 'nuit')} dès le ${jour.format(arrivee.valueAsDate)}`;
  message.textContent = [
    'Bonjour,',
    `La Maison Contrevent est-elle libre du ${jour.format(arrivee.valueAsDate)} au ${jour.format(depart.valueAsDate)} (${compter(nuits, 'nuit')}), pour ${groupe} ?`,
    mot.value.trim(),
    `Merci,\n${nom.value.trim()}\n${email.value.trim()}`,
  ].filter(Boolean).join('\n\n');
  lettre.hidden = false;
  lettre.querySelector('h3').focus();
});
