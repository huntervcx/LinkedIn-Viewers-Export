# LinkedIn Profile Viewers Export (extension Edge)

Exporte en CSV les personnes ayant consulté votre profil LinkedIn, avec :

- **Nom**
- **Rôle** (intitulé / headline)
- **Entreprise** (déduite du titre, ou récupérée sur le profil — voir plus bas)
- **Statut** (Connecté, En attente, Non connecté, Relation 2e/3e niveau…)
- **Lien** vers le profil

## Entreprise : deux modes

1. **Export simple** (bouton « Exporter en CSV ») : l'entreprise est extraite
   instantanément du titre quand c'est possible (« chez X », « @ X », « at X »).
   Rapide et sans risque.
2. **Complément via les profils** (bouton vert « + Compléter l'entreprise ») :
   pour les profils où l'entreprise n'est pas dans le titre, l'extension ouvre
   chaque profil dans un onglet en arrière-plan, lit l'entreprise sur la carte
   du haut, puis exporte le CSV complété.

> ⚠️ Le mode 2 visite les profils un par un (throttlé). Sur une grande liste
> cela prend **plusieurs minutes**, **gardez le popup ouvert**, et sachez que
> LinkedIn peut restreindre un compte qui consulte beaucoup de profils
> automatiquement. À utiliser avec parcimonie.

## Installation (mode développeur)

1. Ouvrez Edge et allez sur `edge://extensions/`.
2. Activez le **Mode développeur** (interrupteur en bas à gauche).
3. Cliquez sur **Charger l'extension non empaquetée**.
4. Sélectionnez ce dossier `linkedin-profile-viewers-export`.

## Utilisation

1. Connectez-vous à LinkedIn.
2. Ouvrez la page **« Qui a consulté votre profil »** :
   https://www.linkedin.com/analytics/profile-views/
   (ou cliquez sur « Ouvrir la page des visiteurs » depuis l'extension).
3. Cliquez sur l'icône de l'extension puis sur **Exporter en CSV**.
4. L'extension fait défiler la page pour tout charger, puis télécharge
   `linkedin-visiteurs-AAAA-MM-JJ.csv`.

Le fichier s'ouvre directement dans Excel / Google Sheets (encodage UTF-8).

## Remarques

- **Usage personnel** : l'extension ne lit que les données de *votre* page de
  visiteurs déjà affichées dans votre navigateur. Aucune donnée n'est envoyée
  ailleurs ; tout reste en local.
- LinkedIn limite la liste des visiteurs selon votre abonnement (les comptes
  gratuits ne voient souvent que les derniers visiteurs ; Premium affiche la
  liste complète). L'export reflète ce que LinkedIn vous montre.
- Certains visiteurs apparaissent en **« Membre LinkedIn (anonyme) »** s'ils
  ont activé la navigation privée — sans nom ni lien exploitable.
- LinkedIn change régulièrement la structure de ses pages : si l'export devient
  vide ou mal découpé, les fonctions `parseCard` / `scrapeInto` dans `popup.js`
  doivent être ajustées.

## Fichiers

| Fichier         | Rôle                                                          |
| --------------- | ------------------------------------------------------------ |
| `manifest.json` | Déclaration de l'extension (Manifest V3)                     |
| `popup.html`    | Interface du bouton d'export                                 |
| `popup.js`      | Injecte le scraper (défilement + extraction) et écrit le CSV |

> Tout le code de scraping est **injecté à la volée** à chaque clic via
> `chrome.scripting.executeScript`. Il n'y a donc pas de content script
> persistant : la dernière version s'exécute toujours, et un simple rechargement
> de l'extension suffit (pas besoin de rafraîchir l'onglet LinkedIn).
