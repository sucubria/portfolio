/* La couleur est choisie par les boutons radio et par style.css : sans JavaScript, le mur change quand même.
   Ici, on ajoute seulement le rouleau : la nouvelle couche passe bande par bande, en partant de la touche choisie. */
const mur = document.querySelector(".mur");
const essais = document.querySelector(".essais");
const teinte = () => getComputedStyle(document.documentElement).getPropertyValue("--peinture").trim();
let actuelle = teinte(), auClavier = false;

addEventListener("pointerdown", () => { auClavier = false; });
addEventListener("keydown", () => { auClavier = true; });

essais.addEventListener("change", (e) => {
  const couches = mur.querySelectorAll(".couche"), ancienne = couches[couches.length - 1];
  const nouvelle = ancienne.cloneNode(true);
  ancienne.style.setProperty("--peinture", actuelle); // l'ancienne couleur reste dessous
  actuelle = teinte();
  suivre(e.target.value);

  nouvelle.removeAttribute("style");
  const cadre = mur.getBoundingClientRect(), touche = e.target.parentElement.getBoundingClientRect();
  const bandes = [...nouvelle.children], depart = (touche.left + touche.width / 2 - cadre.left) / cadre.width * bandes.length - 0.5;
  bandes.forEach((bande, i) => bande.style.setProperty("--rang", Math.abs(i - depart).toFixed(2)));
  nouvelle.classList.toggle("nette", auClavier); // au clavier, le changement est immédiat
  ancienne.after(nouvelle);

  Promise.all(nouvelle.getAnimations({ subtree: true }).map((a) => a.finished)).then(() => {
    while (nouvelle.previousElementSibling?.matches(".couche")) nouvelle.previousElementSibling.remove();
  }, () => {});
});

// Le menu du téléphone se referme quand on choisit une partie.
const menu = document.getElementById("menu");
menu.addEventListener("click", (e) => {
  if (e.target.closest("a") && menu.matches(":popover-open")) menu.hidePopover();
});

/* La couleur choisie suit le visiteur : la photo d'exemple de cette couleur s'ouvre, et la demande de devis la reprend.
   Dans l'autre sens, toucher une photo ou changer la couleur du devis repeint toute la page. */
const nuancier = document.querySelector(".nuancier");
const demande = document.getElementById("demande");
const { piece, surface, etat, couleur, commune, nom, tel } = demande.elements;
const lettre = document.querySelector(".lettre");

/* Téléphone : la photo choisie, en grand au-dessus des vignettes. La photo et sa légende forment un seul bloc, posé par-dessus le précédent :
   elles vont toujours ensemble, et la dernière touchée est toujours au-dessus. */
const grande = document.querySelector(".grande");
const calme = matchMedia("(prefers-reduced-motion: reduce)");
function agrandir(vignette, anime) {
  if (grande.lastElementChild.className === vignette.className) return;
  const vue = document.createElement("div");
  vue.className = vignette.className;
  vue.append(...vignette.cloneNode(true).children);
  // Déjà chargée pour la vignette : on la montre tout de suite. Sinon, elle attend d'approcher de l'écran.
  if (vignette.querySelector("img").complete) Object.assign(vue.querySelector("img"), { loading: "eager", decoding: "sync" });
  if (!anime) return grande.replaceChildren(vue);
  const fond = getComputedStyle(grande.lastElementChild.querySelector("span")).backgroundColor;
  const temps = { duration: calme.matches ? 200 : 500, easing: "ease" }; // celui de la page, quand elle change de couleur
  grande.append(vue);
  // Le nouveau texte est là tout de suite, blanc sur une couleur foncée : jamais deux légendes mélangées.
  const legende = vue.querySelector("span");
  legende.animate({ backgroundColor: [fond, getComputedStyle(legende).backgroundColor] }, temps);
  vue.querySelector("img").animate({ opacity: [0, 1] }, temps)
    .finished.then(() => { while (vue.previousElementSibling) vue.previousElementSibling.remove(); }, () => {});
}

function suivre(valeur, anime = !auClavier) {
  document.querySelector('meta[name="theme-color"]').content = actuelle;
  // Le site de Simon garde la couleur, par le lien de retour ou en revenant en arrière.
  const nom = essais.querySelector(":checked").id.slice(4);
  for (const lien of document.querySelectorAll('.bandeau a, .pied p a')) lien.hash = nom;
  try { sessionStorage.setItem("peinture", nom); } catch { /* stockage refusé */ }
  for (const photo of nuancier.children) photo.setAttribute("aria-pressed", photo.value === valeur);
  const vignette = nuancier.querySelector(`[value="${valeur}"]`);
  if (vignette) agrandir(vignette, anime);
  couleur.value = valeur;
  lettre.hidden = true; // l'aperçu ne montre jamais une ancienne demande
}
function peindre(valeur) {
  const touche = essais.querySelector(`[value="${valeur}"]`);
  if (!touche || touche.checked) return;
  touche.checked = true;
  touche.dispatchEvent(new Event("change", { bubbles: true }));
}
nuancier.addEventListener("click", (e) => { const photo = e.target.closest("button"); if (photo) peindre(photo.value); });
couleur.addEventListener("change", () => peindre(couleur.value));
suivre(essais.querySelector(":checked").value, false); // la couleur du lien, si la page s'ouvre déjà peinte

/* Démo : la demande montre le mail que le peintre recevrait, sans rien envoyer. */
demande.addEventListener("input", () => {
  tel.setCustomValidity(tel.value && tel.value.replace(/\D/g, "").length < 10 ? "Il manque des chiffres à votre numéro." : "");
  lettre.hidden = true;
});
demande.addEventListener("submit", (e) => {
  e.preventDefault();
  const min = (texte) => texte[0].toLowerCase() + texte.slice(1);
  const taille = surface.value === "Je ne sais pas" ? "surface à voir sur place" : `${min(surface.value)} au sol`;
  const ou = commune.value.trim();
  document.getElementById("objet").textContent = `Devis à ${ou} : ${min(piece.value)}`;
  document.getElementById("message").textContent = [
    `Bonjour,\n\nJe voudrais un devis pour peindre ${min(piece.value)} (${taille}).`,
    `Commune : ${ou}\nMes murs : ${min(etat.value)}\nMa couleur : ${min(couleur.value)}`,
    `Vous pouvez me rappeler pour venir voir les murs.\n${nom.value.trim()}, ${tel.value.trim()}`,
  ].join("\n\n");
  lettre.hidden = false;
  lettre.querySelector("h3").focus();
});
