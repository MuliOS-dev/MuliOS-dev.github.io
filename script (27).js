/* MuliOS home page: theme toggle, screenshot plates, live GitHub data. */

const ORG = "MuliOS-dev";
const REPO = "MuliOS-Arch";
const TRACKED_REPOS = [
  { name: "MuliOS-Arch", label: "MuliOS Arch" },
  { name: "Mosaic", label: "Mosaic" },
  { name: "update", label: "MuliOS Profiles" }
];
const API = "https://api.github.com";
const REPO_URL = "https://github.com/" + ORG + "/" + REPO;
const RELEASES_URL = REPO_URL + "/releases";
const THEME_COLORS = { light: "#f3f4ef", dark: "#151920" };

/* Helpers ----------------------------------------------------------------- */

const formatDate = value => new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function arrow() {
  const span = element("span", "", "↗");
  span.setAttribute("aria-hidden", "true");
  return span;
}

function noteWithLink(text, href, linkText) {
  const note = element("p", "release-note", text + " ");
  const link = element("a", "", linkText);
  link.href = href;
  note.append(link, ".");
  return note;
}

async function github(path) {
  const response = await fetch(API + path, { headers: { Accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error("GitHub returned " + response.status);
  return response.json();
}

/* Theme ------------------------------------------------------------------- */

const root = document.documentElement;
const themeButton = document.querySelector("#themeToggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.dataset.theme = theme;
  const next = theme === "dark" ? "light" : "dark";
  if (themeButton) {
    themeButton.setAttribute("aria-label", "Switch to " + next + " theme");
    themeButton.title = "Switch to " + next + " theme";
  }
  if (themeMeta) themeMeta.content = THEME_COLORS[theme] || THEME_COLORS.light;
}

applyTheme(root.dataset.theme === "dark" ? "dark" : "light");

if (themeButton) {
  themeButton.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("mulios-theme", next); } catch (error) { /* storage can be blocked */ }
  });
}

/* Screenshot plates ------------------------------------------------------- */

const plateTabs = Array.from(document.querySelectorAll(".plate-tab"));
const plateTitle = document.querySelector("#plateTitle");
const plateNote = document.querySelector("#plateNote");

function selectPlate(index, animate) {
  plateTabs.forEach((tab, tabIndex) => {
    const selected = tabIndex === index;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    if (!panel) return;
    panel.hidden = !selected;
    panel.classList.remove("is-entering");
    if (selected && animate) {
      void panel.offsetWidth; /* restart the fade when switching plates */
      panel.classList.add("is-entering");
    }
  });
  const panel = document.getElementById(plateTabs[index].getAttribute("aria-controls"));
  if (panel && plateTitle && plateNote) {
    plateTitle.textContent = panel.dataset.title || "";
    plateNote.textContent = panel.dataset.note || "";
  }
}

plateTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectPlate(index, true));
  tab.addEventListener("keydown", event => {
    const last = plateTabs.length - 1;
    let next = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    selectPlate(next, true);
    plateTabs[next].focus();
  });
});

if (plateTabs.length) selectPlate(0, false);

/* Latest release and release history -------------------------------------- */

async function loadReleases() {
  const panel = document.querySelector("#latestRelease");
  const list = document.querySelector("#releaseList");
  if (!panel || !list) return;

  try {
    const releases = await github("/repos/" + ORG + "/" + REPO + "/releases?per_page=12");
    const stable = releases.find(release => !release.draft && !release.prerelease);
    const recent = releases.filter(release => !release.draft).slice(0, 5);
    if (!stable) throw new Error("No stable release found");

    const asset = stable.assets?.find(item => item.name.endsWith(".iso"));

    const live = element("p", "release-live");
    live.append(element("span", "status-dot"), document.createTextNode("Latest stable release on GitHub"));

    const facts = element("dl", "release-facts");
    const published = element("div");
    published.append(element("dt", "", "Published"), element("dd", "", formatDate(stable.published_at)));
    facts.append(published);
    if (asset) {
      const size = element("div");
      size.append(element("dt", "", "ISO size"), element("dd", "", (asset.size / 1e9).toFixed(2) + " GB"));
      facts.append(size);
    }

    const actions = element("div", "release-actions");
    if (asset) {
      const download = element("a", "btn btn-ink", "Download ISO");
      download.href = asset.browser_download_url;
      actions.append(download);
    }
    const notes = element("a", "btn btn-outline-ink", "Release notes");
    notes.href = stable.html_url;
    actions.append(notes);

    panel.replaceChildren(live, element("h3", "release-version", stable.name || stable.tag_name), facts, actions);
    panel.setAttribute("aria-busy", "false");

    list.replaceChildren();
    recent.forEach(release => {
      const row = element("a", "release-row");
      row.href = release.html_url;
      row.append(element("span", "release-row-name", release.name || release.tag_name));

      const meta = element("span", "release-row-meta");
      const time = element("time", "", formatDate(release.published_at));
      if (release.published_at) time.dateTime = release.published_at;
      meta.append(time);
      row.append(meta);

      const go = element("span", "release-row-go");
      go.append("View ", arrow());
      row.append(go);

      const item = element("li");
      item.append(row);
      list.append(item);
    });
    if (!recent.length) list.append(element("li", "release-note", "No published releases yet."));
  } catch (error) {
    panel.replaceChildren(noteWithLink("Could not load the latest release from GitHub.", RELEASES_URL, "Open the releases page"));
    panel.setAttribute("aria-busy", "false");
    const item = element("li");
    item.append(noteWithLink("Release history is on GitHub.", RELEASES_URL, "See all releases"));
    list.replaceChildren(item);
  }
}

/* Recent commits ---------------------------------------------------------- */

const commitDate = commit => new Date(commit.commit.committer?.date || commit.commit.author?.date);

function commitRow({ repo, commit }) {
  const item = element("li", "commit");
  item.append(element("span", "commit-repo", repo.label));

  const message = element("span", "commit-message", String(commit.commit.message).split("\n")[0]);
  message.title = commit.commit.message;
  item.append(message);

  const meta = element("div", "commit-meta");
  meta.append(element("span", "", formatDate(commitDate(commit))));
  const link = element("a", "commit-sha", commit.sha.slice(0, 7));
  link.href = commit.html_url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  meta.append(link);
  item.append(meta);

  return item;
}

async function loadCommits() {
  const container = document.querySelector("#commitList");
  if (!container) return;

  try {
    const results = await Promise.allSettled(TRACKED_REPOS.map(async repo => {
      const commits = await github("/repos/" + ORG + "/" + repo.name + "/commits?per_page=5");
      return commits.map(commit => ({ repo, commit }));
    }));
    const commits = results.flatMap(result => (result.status === "fulfilled" ? result.value : []));
    commits.sort((a, b) => commitDate(b.commit) - commitDate(a.commit));
    if (!commits.length) throw new Error("No public commits returned");
    container.replaceChildren(...commits.slice(0, 12).map(commitRow));
  } catch (error) {
    const item = element("li", "list-note");
    item.append("Could not load recent commits from GitHub. ");
    const link = element("a", "", "Browse the repositories");
    link.href = "https://github.com/orgs/" + ORG + "/repositories";
    item.append(link, ".");
    container.replaceChildren(item);
  }
}

/* Start ------------------------------------------------------------------- */

const yearNode = document.querySelector("#year");
if (yearNode) yearNode.textContent = new Date().getFullYear();

loadReleases();
loadCommits();
