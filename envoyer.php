<?php
/* Reçoit la demande du formulaire et l'envoie à Simon par e-mail. Aucun mot de passe ici, et aucune copie gardée sur le site. */
ini_set('display_errors', '0'); // un avertissement affiché rendrait la réponse illisible pour la page
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const ADRESSE = 'contact@simonvallee.fr'; // l'expéditeur doit être une adresse du domaine : OVH refuse les autres
const PAR_HEURE = 8; // OVH en accepte 10 par heure sur l'offre gratuite. Au-delà, il les retarde sans prévenir.

function finir(int $code, string $raison): void {
  http_response_code($code);
  echo json_encode(['ok' => $code === 200, 'raison' => $raison]);
  exit;
}

// Une réponse sur une ligne. Les retours à la ligne sont enlevés : impossible de glisser un destinataire de plus dans l'e-mail.
function ligne(string $champ, int $max, bool $obligatoire = true): string {
  $valeur = $_POST[$champ] ?? '';
  if (!is_string($valeur) || !mb_check_encoding($valeur, 'UTF-8')) finir(422, $champ);
  $valeur = trim(preg_replace('/[\p{Cc}\s]+/u', ' ', $valeur));
  if (($obligatoire && $valeur === '') || mb_strlen($valeur) > $max) finir(422, $champ);
  return $valeur;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') finir(405, 'methode');

// Seule une page du même site peut envoyer.
$origine = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);
if (!$origine || $origine !== parse_url('//' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST)) finir(403, 'origine');

// Contre les robots, sans rien demander au visiteur : une case invisible qui doit rester vide, et au moins 3 secondes sur la page.
if (($_POST['sujet'] ?? null) !== '' || (int) ($_POST['duree'] ?? 0) < 3000) finir(403, 'robot');

$nom = ligne('nom', 60);
$activite = ligne('activite', 60);
$site = ligne('site', 60);
$couleur = ligne('couleur', 60, false);
$telephone = ligne('telephone', 40, false);
$email = ligne('email', 254);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) finir(422, 'email');
$ajout = $_POST['ajout'] ?? '';
if (!is_string($ajout) || !mb_check_encoding($ajout, 'UTF-8') || mb_strlen($ajout) > 3000) finir(422, 'ajout');

// La limite par heure. Ce fichier ne contient que des heures d'envoi, et Apache ne montre jamais un nom qui commence par « .ht ».
$compteur = fopen(__DIR__ . '/.htenvois', 'c+');
if (!$compteur || !flock($compteur, LOCK_EX)) finir(500, 'compteur');
$recents = array_filter(explode(' ', stream_get_contents($compteur)), function ($heure) { return (int) $heure > time() - 3600; });
if (count($recents) >= PAR_HEURE) finir(429, 'limite');
$recents[] = time();
ftruncate($compteur, 0);
rewind($compteur);
fwrite($compteur, implode(' ', $recents));
fclose($compteur);

$corps = "Entreprise : $nom\nActivité : $activite\nSite : $site\n"
  . ($couleur !== '' ? "Couleur : $couleur\n" : '')
  . "E-mail : $email\n"
  . ($telephone !== '' ? "Téléphone, pour fixer un appel : $telephone\n" : '')
  . "\n"
  . (trim($ajout) !== '' ? trim($ajout) . "\n\n" : '')
  . "Envoyé depuis le formulaire du site. « Répondre » écrit directement au client.\n";

// « true » veut dire qu'OVH a pris le message, pas encore qu'il est arrivé.
$parti = mail(ADRESSE, mb_encode_mimeheader("Demande de site : $nom", 'UTF-8', 'B'), chunk_split(base64_encode($corps)), [
  'From' => 'Formulaire du site <' . ADRESSE . '>',
  'Reply-To' => $email,
  'MIME-Version' => '1.0',
  'Content-Type' => 'text/plain; charset=utf-8',
  'Content-Transfer-Encoding' => 'base64',
]);
finir($parti ? 200 : 500, $parti ? 'envoye' : 'envoi');
