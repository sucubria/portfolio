const etat = document.getElementById("etat");
const direEtat = () => { etat.textContent = etatDuService(...maintenantAParis()); };
direEtat();
setInterval(direEtat, 60000);

/* « La même chose que le voisin » : on touche une assiette, une copie vient se poser à notre place. */
const voisins = document.getElementById("voisins");
const assiette = document.getElementById("assiette");
const plat = document.getElementById("plat");
const calme = matchMedia("(prefers-reduced-motion: reduce)");

/* Le plat choisi se retrouve sur la carte, sur les deux tables de la maison et dans la demande de réservation. */
const repere = document.querySelector(".repere");
const meme = document.getElementById("meme");
function suivre(nom, plat) {
  document.querySelector(`#carte [data-plat="${nom}"]`).append(repere);
  document.querySelectorAll(".pareille").forEach((image) => { image.src = `img/${nom}-420.webp`; });
  meme.textContent = plat[0].toLowerCase() + plat.slice(1);
}

voisins.addEventListener("click", (e) => {
  const voisin = e.target.closest("button");
  if (!voisin || voisin.getAttribute("aria-pressed") === "true") return;
  voisins.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
  voisin.setAttribute("aria-pressed", "true");
  plat.innerHTML = `<span>${voisin.querySelector("b").innerHTML}</span> <strong>${voisin.querySelector("i").innerHTML}</strong>`;

  const ancienne = assiette.lastElementChild;
  const nouvelle = ancienne.cloneNode();
  const nom = voisin.className;
  suivre(nom, voisin.querySelector("b").textContent);
  nouvelle.src = `img/${nom}-720.webp`;
  nouvelle.srcset = `img/${nom}-720.webp 720w, img/${nom}-1100.webp 1100w`;
  nouvelle.alt = `Votre assiette : ${voisin.dataset.alt}.`;
  // La petite image, déjà chargée, évite un trou pendant que la grande arrive.
  nouvelle.style.background = `url(img/${nom}-420.webp) center / 100%`;
  nouvelle.decode().then(() => { nouvelle.style.background = ""; }, () => {});
  assiette.replaceChildren(ancienne, nouvelle);

  // Au clavier (detail vaut 0), le changement est immédiat.
  if (e.detail === 0) return ancienne.remove();
  if (calme.matches) {
    nouvelle.animate({ opacity: [0, 1] }, 200).finished.then(() => ancienne.remove(), () => {});
    return;
  }
  const de = voisin.firstElementChild.getBoundingClientRect(), a = assiette.getBoundingClientRect();
  const dx = de.left + de.width / 2 - a.left - a.width / 2, dy = de.top + de.height / 2 - a.top - a.height / 2;
  ancienne.animate({ transform: ["none", "translateY(115%) rotate(9deg)"] }, { duration: 380, easing: "cubic-bezier(0.77, 0, 0.175, 1)", fill: "forwards" })
    .finished.then(() => ancienne.remove(), () => {});
  nouvelle.animate(
    { transform: [`translate(${dx}px, ${dy}px) scale(${voisin.offsetWidth / a.width}) rotate(-24deg)`, "none"] },
    { duration: 620, delay: 90, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "backwards" });
});

// Le menu du téléphone se referme quand on choisit une partie.
const menu = document.getElementById("menu");
menu.addEventListener("click", (e) => {
  if (e.target.closest("a") && menu.matches(":popover-open")) menu.hidePopover();
});

/* Démo : la demande de table montre le mail que le restaurant recevrait, sans rien envoyer. Les jours et les heures viennent de horaires.js. */
const demande = document.getElementById("demande");
const { couverts, jour, heure: arrivee, nom, tel, meme: pareil } = demande.elements;
const refus = document.getElementById("refus");
const lettre = document.querySelector(".lettre");
const message = document.getElementById("message");
const objet = document.getElementById("objet");

jour.min = dateAParis();
jour.max = dateAParis(new Date(Date.now() + 90 * 86400000));


arrivee.append(...SERVICES.map((s) => {
  const service = document.createElement("optgroup");
  service.label = s.nom[0].toUpperCase() + s.nom.slice(1);
  service.append(...heuresDuService(s).map((m) => new Option(heure(m), m)));
  return service;
}));

function verifier() {
  const raison = jour.value ? refusDuJour(jour.value) : "";
  jour.setCustomValidity(raison);
  // Pendant qu'on tape l'année, la date passe par l'an 2 ou l'an 20 : on attend avant de le dire.
  refus.textContent = jour.value >= "2000" ? raison : "";
  const libres = jour.value ? heuresLibres(jour.value) : SERVICES.flatMap(heuresDuService);
  for (const o of arrivee.querySelectorAll("optgroup option")) o.disabled = !libres.includes(+o.value);
  if (arrivee.selectedOptions[0]?.disabled) arrivee.value = "";
  tel.setCustomValidity(tel.value && tel.value.replace(/\D/g, "").length < 10 ? "Il manque des chiffres à votre numéro." : "");
}
demande.addEventListener("input", () => { verifier(); lettre.hidden = true; });
// Une page restée ouverte peut proposer une heure passée : on revérifie juste avant l'envoi.
demande.querySelector("button").addEventListener("click", verifier);

demande.addEventListener("submit", (e) => {
  e.preventDefault();
  const n = +couverts.value;
  const quand = `${enToutesLettres(jour.value)} à ${heure(+arrivee.value)}`;
  objet.textContent = `Table pour ${n}, ${quand}`;
  message.textContent = [
    `Bonjour,\n\nUne table pour ${n} ${n > 1 ? "personnes" : "personne"}, le ${quand}, au nom de ${nom.value.trim()}, s’il vous plaît.`,
    pareil.checked && `Gardez-moi la même chose que le voisin : ${meme.textContent}.`,
    `Mon numéro : ${tel.value.trim()}\nMerci !`,
  ].filter(Boolean).join("\n\n");
  lettre.hidden = false;
  lettre.querySelector("h3").focus();
});
