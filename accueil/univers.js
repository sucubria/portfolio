// La page suit le livre ouvert. Les couleurs sont dans univers.css ; ici, seulement le passage de l'une à l'autre.
// votre.js, chargé avant, donne « ecran », « fiche », « ouvrir » et « calme ».
const racine = document.documentElement;
const scene = document.querySelector('.scene');
const choix = [...scene.querySelectorAll('[name="exemple"]')];
let auClavier = false; // au clavier, tout est immédiat
let depart = 0.8; // d'où part la couleur : l'endroit touché, en part de la largeur de l'écran

/* Le geste de chaque univers : combien de bandes, le temps de chacune, et l'attente d'une bande à l'autre (sinon, réglée pour finir en 560 ms).
   Peintre : cinq coups de rouleau, un sur deux vers le haut. Restaurant : la nappe descend d'un coup. Gîte : huit planches.
   Teinte : le rouleau de la démo du peintre, avec ses dix bandes au bord irrégulier et son rythme. */
const GESTES = {
  peintre: { n: 5, alterne: true }, restaurant: { n: 1, bande: 560, ecart: 0 }, gite: { n: 8 }, votre: { n: 5, alterne: true },
  teinte: { n: 10, alterne: true, bande: 480, ecart: 45, bord: [16, 4, 13, 0, 11, 3, 15, 7] },
};
// Avec « murs » (l'écran, et le fond à effacer) : la forme de ce qui reste de l'ancienne couleur, au même endroit de l'écran pour tous les fonds.
const passage = ({ n, alterne, bande = 340, ecart, bord = [0, 0] }, murs) => {
  const [e, f] = murs ?? [];
  const X = (part) => (murs ? `${e.left - f.left + e.width * part / 100}px` : `${part}%`);
  const Y = (part, px = 0) => (murs ? `${e.top - f.top + e.height * part / 100 + px}px` : `calc(${part}% + ${px}px)`);
  const loin = Math.max(depart, 1 - depart) * n;
  ecart ??= (560 - bande) / loin;
  const duration = bande + ecart * loin;
  const courbe = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
  const images = Array.from({ length: 29 }, (_, k) => {
    const aller = [], retour = [];
    for (let i = 0; i < n; i++) {
      const p = 100 * courbe(Math.min(1, Math.max(0, (k * duration / 28 - Math.abs(i + 0.5 - depart * n) * ecart) / bande)));
      const creux = Math.min(1, p / 10, (100 - p) / 10); // le bord est droit au départ et à l'arrivée
      const g = 100 * i / n, monte = alterne && i % 2;
      const fixe = Y(Boolean(monte) === Boolean(murs) ? 0 : 100);
      aller.push(`${X(g)} ${fixe}`, `${X(g + 100 / n)} ${fixe}`);
      retour.unshift(...bord.map((b, m) => `${X(g + 100 / n * (1 - m / (bord.length - 1)))} ${Y(monte ? 100 - p : p, (monte ? 1 : -1) * b * creux)}`));
    }
    return { clipPath: `polygon(${aller.concat(retour).join()})` };
  });
  return [images, { duration, pseudoElement: murs ? null : '::view-transition-new(root)' }];
};

/* startViewTransition photographie la page. Safari oublie les livres en 3D sur la photo, et ses barres restent claires autour.
   Elle sert donc seulement à la souris, hors Safari (« GestureEvent » n'existe que chez lui). Ailleurs : repeindre. */
const bandes = Boolean(document.startViewTransition) && !calme.matches && matchMedia('(hover: hover) and (pointer: fine)').matches && !('GestureEvent' in window);
racine.classList.toggle('bandes', bandes);

/* Le livre, la couleur et l'essai du visiteur suivent la page dans l'historique de cet onglet : un retour ou une actualisation les retrouve.
   Le script en haut de la page les relit avant le premier affichage. */
let sansCouleur = history.state?.sansCouleur; // la couleur choisie a été enlevée de la demande
const garder = (lien) => {
  const { univers, peinture, activite } = racine.dataset;
  try {
    sessionStorage.setItem('peinture', peinture); // partagée avec la démo du peintre
    history.replaceState({ univers, peinture, activite, sansCouleur, nom: champ.value, laquelle: laquelle.value, couleur: racine.style.getPropertyValue('--v-fond') }, '', lien);
  } catch { /* Safari refuse au-delà de 100 fois en 30 secondes : la page marche quand même */ }
};

// La peinture fraîche est plus foncée, puis elle sèche.
const secher = () => { for (const mur of [ecran, scene.querySelector('.peinture')]) mur.animate([{ opacity: 0.18 }, { opacity: 0 }], { duration: 700, delay: 420, easing: 'ease', fill: 'backwards', pseudoElement: '::before' }); };

/* Sans photo de la page : une copie de l'ancien fond est posée sur le nouveau, puis le rouleau l'efface. Entre deux métiers, un fondu.
   Jamais d'animation d'opacité sur un fond ici, donc pas de séchage non plus : Safari fait alors passer ce fond devant les textes. Le fondu passe par « --reste ». */
const repeindre = (geste, fin) => {
  document.querySelectorAll('.ancienne').forEach((c) => c.remove());
  const rouleau = geste === 'teinte' && !calme.matches;
  const copies = [ecran, geste === 'teinte' ? scene.querySelector('.peinture') : document.querySelector('.planche')].map((mur) => {
    const copie = Object.assign(document.createElement('span'), { className: 'ancienne' }), style = getComputedStyle(mur);
    for (const p of ['background-color', 'background-image', 'background-position', 'background-size', 'background-repeat', 'background-blend-mode']) copie.style.setProperty(p, style.getPropertyValue(p));
    copie.style.width = `${mur.offsetWidth}px`; copie.style.height = `${mur.offsetHeight}px`;
    mur.append(copie);
    return copie;
  });
  const e = ecran.getBoundingClientRect();
  const gestes = copies.map((c) => (rouleau ? passage(GESTES.teinte, [e, c.getBoundingClientRect()]) : [{ '--reste': [1, 0] }, { duration: 220 }]));
  fin();
  copies.forEach((c, i) => c.animate(gestes[i][0], { ...gestes[i][1], fill: 'forwards' }).finished.then(() => c.remove(), () => {}));
};

let enCours; // l'animation en cours
const changer = (geste, poser) => {
  const fin = () => { poser(); garder(`#${racine.dataset.univers === 'peintre' ? racine.dataset.peinture : racine.dataset.univers}`); document.querySelector('meta[name="theme-color"]').content = getComputedStyle(racine).getPropertyValue('--u').trim(); };
  if (auClavier || document.hidden) return fin();
  if (!bandes) return repeindre(geste, fin);
  racine.classList.toggle('repeint', geste === 'teinte');
  const passe = enCours = document.startViewTransition(fin);
  const finie = () => { if (enCours === passe) enCours = null; };
  passe.finished.then(finie, finie);
  passe.ready.then(() => {
    racine.animate(...passage(GESTES[geste]));
    if (geste === 'teinte') secher();
  }, () => {});
};
// La démo du peintre s'ouvre dans la couleur choisie ici.
const relier = () => { for (const lien of ecran.querySelectorAll('a[href*="demos/peintre"]')) lien.hash = racine.dataset.peinture; };
relier();
try { sessionStorage.setItem('peinture', racine.dataset.peinture); } catch { /* stockage refusé */ }
/* Les livres peuvent bouger seulement une fois la page affichée. */
const prete = () => requestAnimationFrame(() => requestAnimationFrame(() => racine.classList.add('prete')));
prete();
// Un retour en arrière montre la page telle qu'elle était : on y met la dernière couleur choisie dans la démo, sans animation.
addEventListener('pageshow', ({ persisted }) => {
  if (!persisted) return;
  let teinte; try { teinte = document.getElementById(`mur-${sessionStorage.getItem('peinture')}`); } catch { /* stockage refusé */ }
  if (!teinte || teinte.checked) return;
  racine.classList.remove('prete');
  teinte.checked = true;
  auClavier = true; changer('teinte', () => { racine.dataset.peinture = teinte.value; relier(); }); auClavier = false;
  prete();
});
scene.addEventListener('change', ({ target }) => {
  if (target.name === 'teinte') changer('teinte', () => { racine.dataset.peinture = target.value; relier(); });
  else changer(target.id.slice(5), () => { racine.dataset.univers = target.id.slice(5); });
});
// Le lien d'un e-mail, collé alors que la page est déjà ouverte.
addEventListener('hashchange', () => {
  const lien = location.hash.slice(1), mur = document.getElementById(`mur-${lien}`), livre = document.getElementById(mur ? 'voir-peintre' : `voir-${lien}`);
  garder(); // une adresse tapée, comme #prix, crée une nouvelle étape dans l'historique : elle garde aussi le livre et la couleur
  if (livre && !livre.checked) livre.click();
  if (mur && !mur.checked) mur.click();
});

/* Police lente : quand elle arrive, une ligne ou deux peuvent encore se couper autrement. La partie visée par un lien reste alors en place.
   Visée encore loin : le défilement en cours est corrigé. Déjà là : la page suit, sans mouvement visible. */
{
  let partie = document.getElementById(location.hash.slice(1)), place; // place : sa hauteur dans la page
  let retour = performance.getEntriesByType('navigation')[0]?.type !== 'navigate'; // actualisation : le visiteur était peut-être ailleurs, on ne l'emmène pas
  let defile = [0, 0]; // les deux derniers défilements : rapprochés, la page est en route
  addEventListener('scroll', () => { defile = [defile[1], performance.now()]; }, { passive: true });
  const situer = () => partie.getBoundingClientRect().top + scrollY;
  const veiller = new ResizeObserver(() => {
    if (!partie) return;
    const avant = place;
    place = situer();
    if (avant === undefined || Math.abs(place - avant) < 1) return;
    const loin = Math.abs(avant - scrollY);
    if (loin < (retour ? 60 : 2)) partie.scrollIntoView({ behavior: 'instant' });
    else if (!retour || performance.now() - defile[0] < 150) partie.scrollIntoView();
  });
  veiller.observe(document.body);
  /* Les liens de la page défilent d'ici, sans navigation : DuckDuckGo sur iPhone rechargeait toute la page. Sans ce script, le lien normal marche.
     Ce que le navigateur ne fait plus : l'étape dans l'historique, puis le focus dans la partie visée, pour le clavier et les lecteurs d'écran. */
  addEventListener('click', (e) => {
    const lien = e.target.closest?.('a[href^="#"]'), visee = lien && document.getElementById(lien.hash.slice(1));
    if (!visee || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    partie = visee; retour = false; place = situer();
    // Avant de défiler : l'étape quittée retient sa place, et « précédent » y revient, même sans animation.
    if (lien.hash !== location.hash) try { history.pushState(history.state, '', lien.hash); } catch { /* Safari, au-delà de 100 fois : l'adresse ne suit pas */ }
    garder();
    visee.tabIndex = -1;
    visee.addEventListener('blur', () => visee.removeAttribute('tabindex'), { once: true });
    visee.focus({ preventScroll: true });
    visee.scrollIntoView();
  });
  for (const geste of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(geste, () => { partie = null; }, { passive: true }); // le visiteur reprend la main
  Promise.allSettled(['450 1em Bricolage', '800 1em Titre'].map((police) => document.fonts.load(police))).then(() => setTimeout(() => { veiller.disconnect(); partie = null; }, 500));
}

/* Pendant l'animation, la page n'est qu'une image : Chrome donne chaque clic à <html>, Firefox au bloc qui tient les livres (.etal), et le choix se perdait.
   On arrête l'animation dès l'appui, puis on rend le clic à ce qui est sous le doigt. */
let appui; // un appui perdu pendant une animation

/* Un livre qui s'ouvre passe devant les autres. Un clic à ce moment vise donc le livre qui était rangé là avant le mouvement,
   et jamais celui qui passe : sinon sa démo s'ouvrait par erreur. */
let ranges = []; // les livres fermés, de gauche à droite, avant le mouvement
let vise; // undefined : rien ne bouge. null : aucun livre à cet endroit
const viser = ({ target, clientX: x, clientY: y }) => {
  const ouvert = choix.find((c) => c.checked).parentElement;
  if (!ouvert.getAnimations().some((a) => a.transitionProperty === 'transform')) { ranges = choix.filter((c) => !c.checked); return undefined; }
  if (target.closest('.teintes')) return undefined;
  const { left, right, top, bottom } = scene.getBoundingClientRect(), fermes = left + ouvert.offsetWidth;
  if (x < left || x > right || y < top || y > bottom) return undefined;
  return ranges[Math.floor((x - fermes) / (right - fermes) * ranges.length)] ?? null;
};
addEventListener('click', (e) => {
  if (vise === undefined || !e.isTrusted || !e.detail || e.target === vise || !(vise || e.target.closest('.livre'))) return;
  e.preventDefault(); e.stopPropagation();
  const livre = vise;
  setTimeout(() => livre?.click()); // après ce clic : l'annuler remet d'abord l'ancien choix
}, true);
addEventListener('pointerdown', (e) => {
  vise = viser(e);
  appui = enCours && e.target.matches('html, main, .etal') && e.isPrimary && e.button === 0 ? { passe: enCours, x: e.clientX, y: e.clientY, vise, doigt: e.pointerType === 'touch' } : null;
  enCours?.skipTransition();
}, true);
addEventListener('pointerup', async ({ clientX: x, clientY: y }) => {
  const a = appui;
  if (!a) return;
  if (Math.hypot(x - a.x, y - a.y) > 10) {
    const { top, bottom } = scene.getBoundingClientRect();
    if (a.doigt && a.y > top && a.y < bottom) glisser(a.x, x);
    return;
  }
  if (a.vise) return a.vise.click();
  const dessous = () => document.elementFromPoint(x, y)?.closest('a, button, label, input');
  let cible = dessous();
  if (!cible) { // l'image de l'animation n'est pas encore retirée
    await a.passe.finished.catch(() => {});
    if (appui !== a) return; // un autre appui est arrivé : c'est lui qui compte
    cible = dessous();
  }
  if (a.vise === null && cible?.closest('.livre')) return;
  if (cible?.type === 'text') cible.focus(); else cible?.click();
}, true);

/* « Le vôtre » : la couleur touchée, ou celle de l'activité tant qu'aucune n'est choisie. */
const eclat = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [eclat(a), eclat(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const surCouleur = (fond) => ['#ffffff', '#15181b', '#000000'].find((encre) => contraste(encre, fond) >= 4.5); // l'un des trois passe toujours
const perso = fiche.querySelector('[type="color"]');
const teindre = (hex) => { for (const e of [racine, ecran]) { e.style.setProperty('--v-fond', hex); e.style.setProperty('--v-texte', surCouleur(hex)); } };
fiche.addEventListener('change', ({ target }) => {
  if (target.name === 'activite') changer('votre', () => { racine.dataset.activite = target.value; });
  if (target.name === 'couleur') { perso.parentElement.classList.remove('pris'); changer('votre', () => teindre(target.value)); }
});
// La palette libre envoie une couleur à chaque mouvement : on suit sans animer.
perso.addEventListener('input', () => {
  fiche.querySelectorAll('[name="couleur"]').forEach((c) => { c.checked = false; });
  const i = perso.nextElementSibling; i.style.setProperty('--ton', perso.value); i.style.setProperty('--sur-ton', surCouleur(perso.value));
  perso.parentElement.classList.add('pris'); teindre(perso.value);
});
perso.addEventListener('change', () => garder());
let frappe; // une actualisation juste après la frappe, la case encore active, ne perd rien
for (const c of [champ, laquelle]) {
  c.addEventListener('input', () => { clearTimeout(frappe); frappe = setTimeout(garder, 400); });
  c.addEventListener('change', () => garder());
}

// Au retour ou après une actualisation, la fiche est remplie comme avant.
{
  const { nom = '', laquelle: precision = '', activite, couleur } = history.state ?? {};
  champ.value = nom;
  laquelle.value = precision;
  const metier = [...fiche.querySelectorAll('[name="activite"]')].find((c) => c.value === activite);
  if (metier) { metier.checked = true; racine.dataset.activite = activite; habiller({ target: metier }); }
  const touche = [...fiche.querySelectorAll('[name="couleur"]')].find((c) => c.value === couleur);
  if (touche) { touche.checked = true; teindre(couleur); } else if (couleur) { perso.value = couleur; perso.dispatchEvent(new Event('input')); }
  ecrire();
}

/* Une seule invitation, si le visiteur n'a encore rien touché. La couleur ne change jamais toute seule. */
let minuteur;
const arreter = () => { clearTimeout(minuteur); scene.classList.remove('invite'); };
addEventListener('keydown', () => { auClavier = true; arreter(); }, true);
addEventListener('pointerdown', (e) => { auClavier = false; depart = e.clientX / innerWidth; arreter(); }, true);
scene.addEventListener('pointerenter', arreter);
addEventListener('load', () => {
  scene.querySelectorAll('img[src]').forEach((i) => i.decode().catch(() => {})); // les images sont prêtes avant qu'un livre tourne
  if (!calme.matches && !racine.classList.contains('retour')) minuteur = setTimeout(() => { scene.classList.add('invite'); minuteur = setTimeout(arreter, 900); }, 2200);
});

// Au doigt : glisser vers la gauche ou la droite.
const glisser = (de, a) => { if (Math.abs(a - de) >= 40) choix[choix.findIndex((c) => c.checked) + (a < de ? 1 : -1)]?.click(); };
let doigt;
scene.addEventListener('pointerdown', (e) => { doigt = e.pointerType === 'touch' ? e.clientX : null; });
scene.addEventListener('pointerup', (e) => { if (doigt != null) glisser(doigt, e.clientX); });
