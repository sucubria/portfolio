/* Commun aux trois démos. Les liens de la page défilent d'ici, sans navigation : DuckDuckGo sur iPhone rechargeait toute la page. Sans ce script, le lien normal marche.
   Même correction que dans accueil/univers.js. Le menu du téléphone est déjà refermé par page.js quand le clic arrive ici. */
addEventListener('click', (e) => {
  const lien = e.target.closest?.('a[href^="#"]'), visee = lien && document.getElementById(lien.hash.slice(1));
  if (!visee || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  // Avant de défiler : l'étape quittée retient sa place, et « précédent » y revient, même sans animation.
  if (lien.hash !== location.hash) try { history.pushState(history.state, '', lien.hash); } catch { /* Safari, au-delà de 100 fois : l'adresse ne suit pas */ }
  // Le focus va dans la partie visée, pour le clavier et les lecteurs d'écran, sans le contour ni les coins arrondis de :focus-visible.
  visee.tabIndex = -1;
  visee.style.cssText = 'outline: none; border-radius: 0';
  visee.addEventListener('blur', () => { visee.removeAttribute('tabindex'); visee.removeAttribute('style'); }, { once: true });
  visee.focus({ preventScroll: true });
  visee.scrollIntoView();
});
