# LinkedIn Viewers Export

![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)
![Chrome](https://img.shields.io/badge/Chrome-supported-brightgreen?logo=googlechrome&logoColor=white)
![Edge](https://img.shields.io/badge/Edge-supported-0078D7?logo=microsoftedge&logoColor=white)
![No dependencies](https://img.shields.io/badge/dependencies-none-lightgrey)

A tiny, local-only browser extension that exports **who viewed your LinkedIn
profile** to a CSV file — name, headline, company, connection status, and
profile link. No server, no tracking, no third-party API: everything runs
in your browser and reads only what LinkedIn already shows you.

🇫🇷 *Une version française de ce document est disponible [plus bas](#-français).*

---

## Table of contents

- [Features](#features)
- [Install](#install)
  - [Google Chrome](#google-chrome)
  - [Microsoft Edge](#microsoft-edge)
- [Usage](#usage)
- [How company detection works](#how-company-detection-works)
- [Good to know](#good-to-know)
- [Project structure](#project-structure)
- [🇫🇷 Français](#-français)

---

## Features

- 📄 **CSV export** — Name, Headline, Company, Connection status, Profile URL
- ♾️ **Full-list scrolling** — auto-scrolls the virtualized LinkedIn list so
  every visitor gets captured, not just the first few
- 🏢 **Company detection** — parsed instantly from the headline (`chez X`,
  `@ X`, `at X`), with an optional deeper pass that visits each remaining
  profile to read the company from the profile page itself
- 🔒 **100% local** — no network calls beyond the LinkedIn tabs you already
  have open; nothing is sent to any external server

## Install

This is an unpacked (developer-mode) extension — it isn't published on the
Chrome Web Store or Edge Add-ons store, so you load it manually.

### Google Chrome

1. Clone or download this repository.
2. Open `chrome://extensions/`.
3. Toggle **Developer mode** on (top-right corner).
4. Click **Load unpacked**.
5. Select this project's folder.
6. The extension icon appears in your toolbar — pin it for easy access.

### Microsoft Edge

1. Clone or download this repository.
2. Open `edge://extensions/`.
3. Toggle **Developer mode** on (bottom-left corner).
4. Click **Load unpacked**.
5. Select this project's folder.
6. The extension icon appears in your toolbar — pin it for easy access.

> Both browsers are Chromium-based, so the same Manifest V3 code works
> identically on either one.

## Usage

1. Sign in to LinkedIn.
2. Open the **"Who viewed your profile"** page:
   `https://www.linkedin.com/analytics/profile-views/`
   (or click **"Ouvrir la page des visiteurs"** in the popup to open it).
3. Click the extension icon, then **Exporter en CSV**.
4. The extension scrolls the page to load every visitor, then downloads
   `linkedin-visiteurs-YYYY-MM-DD.csv`.

The file opens directly in Excel / Google Sheets (UTF-8 encoded).

## How company detection works

| Mode | Button | Speed | Risk |
| --- | --- | --- | --- |
| From headline | **Exporter en CSV** | Instant | None |
| From profile page | **+ Compléter l'entreprise via les profils** | Slow (minutes) | LinkedIn may rate-limit the account |

1. **From the headline** — extracted instantly wherever the pattern exists
   (`chez X`, `@ X`, `at X`). Free and safe.
2. **From the profile page** (opt-in) — for profiles where the company isn't
   in the headline, the extension opens each remaining profile in a
   background tab, reads the company from the top card, then re-exports the
   completed CSV.

> ⚠️ Mode 2 visits profiles one by one (throttled). On a long list this can
> take **several minutes** — keep the popup open, and be aware that
> LinkedIn may flag an account that visits many profiles automatically.
> Use sparingly.

## Good to know

- **Personal use only** — the extension only reads data from *your own*
  visitors page, already rendered in your browser. Nothing is sent anywhere
  else; everything stays local.
- LinkedIn caps the visible visitor list based on your subscription (free
  accounts often only see the last few visitors; Premium shows the full
  list). The export reflects whatever LinkedIn shows you.
- Some visitors show up as **"Membre LinkedIn (anonyme)"** if they browsed
  privately — no usable name or link for those.
- LinkedIn frequently changes its page structure. If the export comes back
  empty or misparsed, the `parseCard` / `scrapeInto` functions in
  `popup.js` will need updating.

## Project structure

| File | Role |
| --- | --- |
| `manifest.json` | Extension manifest (Manifest V3) |
| `popup.html` | Popup UI (export buttons) |
| `popup.js` | Injects the scraper (scroll + extraction) and writes the CSV |

> All scraping code is **injected on demand** on every click via
> `chrome.scripting.executeScript`. There's no persistent content script, so
> the latest code always runs — reloading the extension is enough, no need
> to refresh the LinkedIn tab.

---

## 🇫🇷 Français

Une extension de navigateur légère et 100% locale qui exporte **les
personnes ayant consulté votre profil LinkedIn** vers un fichier CSV — nom,
titre, entreprise, statut de connexion et lien du profil. Aucun serveur,
aucun tracking, aucune API tierce : tout s'exécute dans votre navigateur et
ne lit que ce que LinkedIn vous affiche déjà.

### Fonctionnalités

- 📄 **Export CSV** — Nom, Rôle, Entreprise, Statut de connexion, Lien du profil
- ♾️ **Défilement complet** — fait défiler automatiquement la liste
  virtualisée de LinkedIn pour capturer tous les visiteurs, pas seulement
  les premiers
- 🏢 **Détection de l'entreprise** — extraite instantanément du titre
  (« chez X », « @ X », « at X »), avec un passage optionnel plus poussé qui
  visite chaque profil restant pour lire l'entreprise directement dessus
- 🔒 **100 % local** — aucun appel réseau en dehors des onglets LinkedIn déjà
  ouverts ; rien n'est envoyé vers un serveur externe

### Installation

Cette extension n'est pas publiée sur le Chrome Web Store ni l'Edge Add-ons
store : elle se charge manuellement, en mode développeur.

#### Google Chrome

1. Clonez ou téléchargez ce dépôt.
2. Ouvrez `chrome://extensions/`.
3. Activez le **Mode développeur** (en haut à droite).
4. Cliquez sur **Charger l'extension non empaquetée**.
5. Sélectionnez le dossier de ce projet.
6. L'icône de l'extension apparaît dans la barre d'outils — épinglez-la pour
   y accéder facilement.

#### Microsoft Edge

1. Clonez ou téléchargez ce dépôt.
2. Ouvrez `edge://extensions/`.
3. Activez le **Mode développeur** (en bas à gauche).
4. Cliquez sur **Charger l'extension non empaquetée**.
5. Sélectionnez le dossier de ce projet.
6. L'icône de l'extension apparaît dans la barre d'outils — épinglez-la pour
   y accéder facilement.

> Les deux navigateurs reposent sur Chromium : le même code Manifest V3
> fonctionne à l'identique sur l'un comme sur l'autre.

### Utilisation

1. Connectez-vous à LinkedIn.
2. Ouvrez la page **« Qui a consulté votre profil »** :
   `https://www.linkedin.com/analytics/profile-views/`
   (ou cliquez sur **« Ouvrir la page des visiteurs »** depuis le popup).
3. Cliquez sur l'icône de l'extension puis sur **Exporter en CSV**.
4. L'extension fait défiler la page pour tout charger, puis télécharge
   `linkedin-visiteurs-AAAA-MM-JJ.csv`.

Le fichier s'ouvre directement dans Excel / Google Sheets (encodage UTF-8).

### Détection de l'entreprise

| Mode | Bouton | Vitesse | Risque |
| --- | --- | --- | --- |
| Depuis le titre | **Exporter en CSV** | Instantané | Aucun |
| Depuis le profil | **+ Compléter l'entreprise via les profils** | Lent (minutes) | LinkedIn peut restreindre le compte |

1. **Depuis le titre** — extraite instantanément quand le motif existe
   (« chez X », « @ X », « at X »). Gratuit et sans risque.
2. **Depuis le profil** (opt-in) — pour les profils où l'entreprise n'est pas
   dans le titre, l'extension ouvre chaque profil restant dans un onglet en
   arrière-plan, lit l'entreprise sur la carte du haut, puis réexporte le
   CSV complété.

> ⚠️ Le mode 2 visite les profils un par un (throttlé). Sur une grande liste
> cela peut prendre **plusieurs minutes** — gardez le popup ouvert, et
> sachez que LinkedIn peut restreindre un compte qui consulte beaucoup de
> profils automatiquement. À utiliser avec parcimonie.

### Remarques

- **Usage personnel** — l'extension ne lit que les données de *votre propre*
  page de visiteurs, déjà affichées dans votre navigateur. Rien n'est envoyé
  ailleurs ; tout reste en local.
- LinkedIn limite la liste des visiteurs selon votre abonnement (les comptes
  gratuits ne voient souvent que les derniers visiteurs ; Premium affiche la
  liste complète). L'export reflète ce que LinkedIn vous montre.
- Certains visiteurs apparaissent en **« Membre LinkedIn (anonyme) »** s'ils
  ont activé la navigation privée — sans nom ni lien exploitable.
- LinkedIn change régulièrement la structure de ses pages : si l'export
  devient vide ou mal découpé, les fonctions `parseCard` / `scrapeInto` dans
  `popup.js` doivent être ajustées.

### Fichiers du projet

| Fichier | Rôle |
| --- | --- |
| `manifest.json` | Déclaration de l'extension (Manifest V3) |
| `popup.html` | Interface du popup (boutons d'export) |
| `popup.js` | Injecte le scraper (défilement + extraction) et écrit le CSV |

> Tout le code de scraping est **injecté à la volée** à chaque clic via
> `chrome.scripting.executeScript`. Il n'y a donc pas de content script
> persistant : la dernière version s'exécute toujours, et un simple
> rechargement de l'extension suffit (pas besoin de rafraîchir l'onglet
> LinkedIn).
