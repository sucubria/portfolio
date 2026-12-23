/* Dit si le restaurant est ouvert, à l'heure de Paris, où que soit le visiteur.
   shortcut: ne connaît ni les congés ni les jours fériés, à ajouter pour un vrai client. */
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const SERVICES = [
  { nom: "midi", debut: 12 * 60, fin: 14 * 60 },
  { nom: "soir", debut: 19 * 60, fin: 21 * 60 + 30 },
];
const OUVERTS = [2, 3, 4, 5, 6]; // du mardi au samedi

const heure = (m) => `${Math.floor(m / 60)}\u00a0h${m % 60 ? "\u00a0" + String(m % 60).padStart(2, "0") : ""}`;

function etatDuService(jour, minutes) {
  const service = OUVERTS.includes(jour) && SERVICES.find((s) => minutes < s.fin);
  if (service) {
    return minutes >= service.debut
      ? `C’est ouvert, jusqu’à ${heure(service.fin)}.`
      : `Ouvert ce ${service.nom}, dès ${heure(service.debut)}.`;
  }
  let dans = 1;
  while (!OUVERTS.includes((jour + dans) % 7)) dans++;
  return `Fermé. On rouvre ${dans === 1 ? "demain" : JOURS[(jour + dans) % 7]} à ${heure(SERVICES[0].debut)}.`;
}

function maintenantAParis(date = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(date).map((x) => [x.type, x.value]));
  return [["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), +p.hour * 60 + +p.minute];
}

const dateAParis = (date = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(date);
const enToutesLettres = (date) => new Date(date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/* Les heures d'arrivée d'un service, une par quart d'heure. La dernière est 30 minutes avant la fin. */
const heuresDuService = ({ debut, fin }) => Array.from({ length: (fin - 30 - debut) / 15 + 1 }, (_, i) => debut + i * 15);

/* Celles où l'on peut encore venir ce jour-là : aucune un jour de fermeture ou un jour passé. */
function heuresLibres(date, maintenant = new Date()) {
  const aujourdhui = dateAParis(maintenant);
  if (date < aujourdhui || !OUVERTS.includes(new Date(date).getUTCDay())) return [];
  const passe = date === aujourdhui ? maintenantAParis(maintenant)[1] : -1;
  return SERVICES.flatMap(heuresDuService).filter((m) => m > passe);
}

/* Dit pourquoi on ne peut pas réserver ce jour-là, et quand revenir. Renvoie "" si le jour convient. */
function refusDuJour(date, maintenant = new Date()) {
  if (heuresLibres(date, maintenant).length) return "";
  const aujourdhui = dateAParis(maintenant), jour = new Date(date).getUTCDay();
  const raison = date < aujourdhui ? "Ce jour est déjà passé."
    : OUVERTS.includes(jour) ? "Le service d’aujourd’hui est fini."
    : `On est fermés le ${JOURS[jour]}.`;
  const prochain = new Date(date < aujourdhui ? aujourdhui : date);
  while (!heuresLibres(prochain.toISOString().slice(0, 10), maintenant).length) prochain.setUTCDate(prochain.getUTCDate() + 1);
  return `${raison} On vous attend dès le ${enToutesLettres(prochain)}.`;
}
