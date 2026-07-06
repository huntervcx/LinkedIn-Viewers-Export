const VIEWERS_URL = "https://www.linkedin.com/analytics/profile-views/";
const statusEl = document.getElementById("status");
const exportBtn = document.getElementById("export");
const enrichBtn = document.getElementById("enrich");

function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.className = isError ? "err" : "";
}

document.getElementById("open").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: VIEWERS_URL });
});

// Try to read the company directly from the headline / role text.
// Catches "chez X", "@ X", "at X" — instant, no profile visit needed.
function companyFromHeadline(role) {
  if (!role) return "";
  const r = role.replace(/\s+/g, " ").trim();
  const cut = (s) =>
    s
      .split(/[|•·\-–—,;()]/)[0]
      .replace(/\s+/g, " ")
      .trim();

  let m = r.match(/\bchez\s+(.+)/i);
  if (m) return cut(m[1]);
  m = r.match(/@\s*([A-Za-zÀ-ÿ0-9&.'’\- ]+)/);
  if (m && cut(m[1])) return cut(m[1]);
  m = r.match(/\bat\s+([A-Za-zÀ-ÿ0-9&.'’\- ]+)/);
  if (m && cut(m[1])) return cut(m[1]);
  return "";
}

// Build a CSV (RFC 4180) string from the viewer records.
function toCSV(rows) {
  const headers = ["Nom", "Rôle", "Entreprise", "Statut", "Lien"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(",")];
  for (const r of rows) {
    lines.push(
      [r.name, r.role, r.company || "", r.status, r.url].map(esc).join(",")
    );
  }
  // BOM so Excel opens UTF-8 (accents) correctly.
  return "﻿" + lines.join("\r\n");
}

function downloadCSV(csv) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `linkedin-visiteurs-${stamp}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------------------------------------------------------------------
// This whole function is INJECTED into the LinkedIn page on every click, so it
// always runs the latest code — no stale content script can interfere.
// It must be fully self-contained (no outside references).
// ---------------------------------------------------------------------------
async function scrapeProfileViewers() {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) => (s || "").replace(/\s+/g, " ").trim();

  if (!/profile-views/.test(location.href)) {
    return { ok: false, error: "NOT_ON_PAGE" };
  }

  function degreeToStatus(d) {
    d = (d || "").toLowerCase();
    if (d === "1er" || d === "1st") return "Connecté (1er)";
    if (d === "2e" || d === "2nd") return "Non connecté (2e)";
    if (d === "3e" || d === "3rd" || d === "3e+" || d === "3rd+")
      return "Non connecté (3e+)";
    return "Inconnu";
  }

  // Parse a card's glob text "Name • 2eRoleConsulté il y a …N relations en commun".
  function parseCard(rawText, fallbackName) {
    const text = clean(rawText);
    const m = text.match(
      /^(.+?)\s*•?\s*(1er|1st|2e|2nd|3e\+?|3rd\+?)(.*?)(?:Consult|$)/i
    );

    let name, role, status;
    if (m) {
      name = clean(m[1]);
      status = degreeToStatus(m[2]);
      role = clean(m[3]);
    } else {
      name = fallbackName || clean(text.split(/Consult/i)[0]);
      role = "";
      status = "Inconnu";
    }

    role = clean(
      role
        .replace(/Consult.*$/i, "")
        .replace(/\d+\s*relations?\s*en commun.*$/i, "")
        .replace(/\d+\s*mutual connections?.*$/i, "")
        .replace(/^[\s•·|–-]+/, "")
    );

    return { name, role, status };
  }

  function detectPending(card) {
    return [...card.querySelectorAll("button, a")].some((b) =>
      /pending|en attente/i.test(b.textContent || "")
    );
  }

  function scrapeInto(seen) {
    const anchors = [...document.querySelectorAll('a[href*="/in/"]')];
    for (const a of anchors) {
      const href = a.href.split("?")[0];
      if (!/\/in\//.test(href)) continue;

      const card =
        a.closest("li") ||
        a.closest("[componentkey]") ||
        a.closest("div.artdeco-card") ||
        a.parentElement;
      if (!card) continue;

      const altName = clean(card.querySelector("img[alt]")?.alt || "").replace(
        /^photo de(\s+profil de)?\s*/i,
        ""
      );

      const parsed = parseCard(card.textContent, altName);
      let { name, role } = parsed;
      let status = parsed.status;

      if (detectPending(card)) status = "En attente";

      if (!name || /linkedin member|membre linkedin/i.test(name)) {
        name = altName || "Membre LinkedIn (anonyme)";
      }

      const existing = seen.get(href);
      const record = { name, role, status, url: href };
      if (!existing) {
        seen.set(href, record);
      } else {
        if (record.role && !existing.role) existing.role = record.role;
        if (record.status !== "Inconnu" && existing.status === "Inconnu")
          existing.status = record.status;
        if (/anonyme/i.test(existing.name) && !/anonyme/i.test(record.name))
          existing.name = record.name;
      }
    }
  }

  function findScrollContainer() {
    let best = null;
    let bestH = 0;
    for (const el of document.querySelectorAll("div, main, section, ul")) {
      const oy = getComputedStyle(el).overflowY;
      if (/(auto|scroll)/.test(oy) && el.scrollHeight > el.clientHeight + 200) {
        if (el.scrollHeight > bestH) {
          best = el;
          bestH = el.scrollHeight;
        }
      }
    }
    return best;
  }

  function clickShowMore() {
    const btn = [...document.querySelectorAll("button")].find((b) => {
      const t = (b.textContent || "").toLowerCase();
      return (
        /show more|voir plus|afficher plus|load more|plus de résultats/.test(t) &&
        !b.disabled &&
        b.offsetParent !== null
      );
    });
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  }

  const seen = new Map();
  const container = findScrollContainer();
  // Scroll BOTH the detected inner container and the window each round, so it
  // works whichever one actually scrolls.
  const scroller =
    container || document.scrollingElement || document.documentElement;

  // Termination depends ONLY on "no new viewers appeared": robust and can't
  // loop forever. After `stallLimit` consecutive empty rounds we're done.
  const stallLimit = 6;
  let stall = 0;
  let lastSize = 0;

  for (let i = 0; i < 300; i++) {
    scrapeInto(seen);

    const step = Math.max(400, scroller.clientHeight * 0.85);
    scroller.scrollTop += step;
    window.scrollBy(0, step);

    const clicked = clickShowMore();
    await sleep(clicked ? 1400 : 800);

    scrapeInto(seen);

    if (seen.size === lastSize) {
      stall++;
      if (stall >= stallLimit) break; // nothing new for several rounds -> end
    } else {
      stall = 0;
    }
    lastSize = seen.size;
  }
  scrapeInto(seen);

  return { ok: true, viewers: [...seen.values()] };
}

exportBtn.addEventListener("click", async () => {
  exportBtn.disabled = true;
  setStatus("Récupération en cours… (défilement de toute la liste)");

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    if (!tab || !/linkedin\.com/.test(tab.url || "")) {
      setStatus(
        "Cet onglet n'est pas sur LinkedIn.\nOuvrez la page des visiteurs puis réessayez.",
        true
      );
      return;
    }

    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: scrapeProfileViewers,
    });

    if (!result || !result.ok) {
      if (result && result.error === "NOT_ON_PAGE") {
        setStatus(
          "Ouvrez d'abord la page « Qui a consulté votre profil » :\n" +
            VIEWERS_URL,
          true
        );
      } else {
        setStatus("Échec de la récupération.", true);
      }
      return;
    }

    if (!result.viewers.length) {
      setStatus(
        "Aucun visiteur trouvé. Êtes-vous bien sur la page des visiteurs ? (Premium peut être requis pour la liste complète)",
        true
      );
      return;
    }

    for (const v of result.viewers) v.company = companyFromHeadline(v.role);

    downloadCSV(toCSV(result.viewers));
    setStatus(`✓ ${result.viewers.length} visiteur(s) exporté(s).`);
  } catch (e) {
    setStatus(
      "Erreur : " + String(e) + "\nRechargez la page LinkedIn (F5) puis réessayez.",
      true
    );
  } finally {
    exportBtn.disabled = false;
  }
});

// ---------------------------------------------------------------------------
// Enrichment: visit each profile (only those without a company found in the
// headline) to read the current company from the profile's top card.
// Injected into each profile page; must be self-contained.
// ---------------------------------------------------------------------------
async function scrapeCompanyFromProfile() {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) => (s || "").replace(/\s+/g, " ").trim();

  function pick() {
    // The top-card "current company" is usually the first /company/ link with
    // real text and a logo near the name. Experience links come later in DOM.
    const anchors = [...document.querySelectorAll('a[href*="/company/"]')]
      .map((a) => ({ a, t: clean(a.textContent) }))
      .filter((x) => x.t && x.t.length <= 70 && !/voir|see|follow|suivre/i.test(x.t));

    if (anchors.length) {
      // Prefer one sitting in the top card (above the experience section).
      const exp = document.querySelector("#experience");
      const top = exp
        ? anchors.find(
            (x) => exp.compareDocumentPosition(x.a) & Node.DOCUMENT_POSITION_PRECEDING
          )
        : null;
      return (top || anchors[0]).t;
    }
    return "";
  }

  for (let i = 0; i < 24; i++) {
    const c = pick();
    if (c) return c;
    await sleep(500);
  }
  return "";
}

// Wait until a tab finishes loading (or times out).
function waitForTabComplete(tabId, timeout = 20000) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      chrome.tabs.onUpdated.removeListener(listener);
      clearTimeout(timer);
      resolve();
    };
    const listener = (id, info) => {
      if (id === tabId && info.status === "complete") finish();
    };
    chrome.tabs.onUpdated.addListener(listener);
    const timer = setTimeout(finish, timeout);
    // In case it's already complete.
    chrome.tabs.get(tabId, (t) => {
      if (!chrome.runtime.lastError && t && t.status === "complete") finish();
    });
  });
}

async function fetchCompanyForUrl(url) {
  const tab = await chrome.tabs.create({ url, active: false });
  try {
    await waitForTabComplete(tab.id);
    await new Promise((r) => setTimeout(r, 1500)); // let the SPA render
    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: scrapeCompanyFromProfile,
    });
    return result || "";
  } catch (_) {
    return "";
  } finally {
    try {
      await chrome.tabs.remove(tab.id);
    } catch (_) {}
  }
}

enrichBtn.addEventListener("click", async () => {
  exportBtn.disabled = true;
  enrichBtn.disabled = true;

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!tab || !/linkedin\.com/.test(tab.url || "")) {
      setStatus("Ouvrez la page des visiteurs LinkedIn d'abord.", true);
      return;
    }

    setStatus("Récupération de la liste…");
    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: scrapeProfileViewers,
    });
    if (!result || !result.ok || !result.viewers.length) {
      setStatus("Aucun visiteur trouvé sur cette page.", true);
      return;
    }

    const viewers = result.viewers;
    for (const v of viewers) v.company = companyFromHeadline(v.role);

    const todo = viewers.filter((v) => !v.company);
    if (!todo.length) {
      downloadCSV(toCSV(viewers));
      setStatus("✓ Entreprise déjà trouvée pour tous (via le titre). Export OK.");
      return;
    }

    setStatus(
      `${todo.length} profil(s) à visiter (sur ${viewers.length}).\n` +
        "⚠️ Gardez cette fenêtre OUVERTE. Cela peut prendre plusieurs minutes."
    );

    let i = 0;
    for (const v of todo) {
      i++;
      setStatus(`Profil ${i}/${todo.length} : ${v.name}…`);
      v.company = await fetchCompanyForUrl(v.url);
      // Throttle to limit the risk of LinkedIn rate-limiting the account.
      await new Promise((r) => setTimeout(r, 1500));
    }

    downloadCSV(toCSV(viewers));
    const filled = viewers.filter((v) => v.company).length;
    setStatus(`✓ Export terminé. Entreprise trouvée pour ${filled}/${viewers.length}.`);
  } catch (e) {
    setStatus("Erreur : " + String(e), true);
  } finally {
    exportBtn.disabled = false;
    enrichBtn.disabled = false;
  }
});
