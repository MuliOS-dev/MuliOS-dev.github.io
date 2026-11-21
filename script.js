const ORG = "MuliOS-dev";
const TRACKED_REPOS = [
  { name: "MuliOS-Arch", label: "MuliOS Arch", url: "https://github.com/MuliOS-dev/MuliOS-Arch" },
  { name: "Mosaic", label: "Mosaic", url: "https://github.com/MuliOS-dev/Mosaic" },
  { name: "update", label: "MuliOS Profiles", url: "https://github.com/MuliOS-dev/update" }
];
const API = "https://api.github.com";

const formatDate = value => new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
const escapeText = value => String(value ?? "");
const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
async function github(path) {
  const response = await fetch(API + path, { headers: { Accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error("GitHub returned " + response.status);
  return response.json();
}

async function loadReleases() {
  const panel = document.querySelector("#latestRelease");
  const list = document.querySelector("#releaseList");
  try {
    const releases = await github("/repos/" + ORG + "/MuliOS-Arch/releases?per_page=12");
    const stable = releases.find(release => !release.draft && !release.prerelease);
    const latest = releases.filter(release => !release.draft).slice(0, 5);
    if (!stable) throw new Error("No stable release found");

    const asset = stable.assets?.find(item => item.name.endsWith(".iso"));
    panel.replaceChildren();
    const top = element("div", "panel-top");
    top.append(element("span", "panel-label", "LATEST STABLE"));
    top.append(element("span", "live-label", "● LIVE FROM GITHUB"));
    const version = element("h3", "release-version", stable.name || stable.tag_name);
    const details = element("div", "release-details");
    details.append(element("span", "", "Published " + formatDate(stable.published_at)));
    if (asset) details.append(element("span", "", (asset.size / 1e9).toFixed(2) + " GB ISO"));
    const actions = element("div", "release-actions");
    if (asset) {
      const download = element("a", "", "Download ISO ↗");
      download.href = asset.browser_download_url;
      actions.append(download);
    }
    const notes = element("a", "secondary", "Release notes ↗");
    notes.href = stable.html_url;
    actions.append(notes);
    panel.append(top, version, details, actions);

    list.replaceChildren();
    latest.forEach(release => {
      const row = element("div", "release-item");
      row.append(element("strong", "", release.name || release.tag_name));
      row.append(element("span", "", (release.prerelease ? "Canary" : "Stable") + " · " + formatDate(release.published_at)));
      const link = element("a", "", "View ↗");
      link.href = release.html_url;
      row.append(link);
      list.append(row);
    });
    if (!latest.length) list.append(element("p", "muted", "No published releases yet."));
  } catch (error) {
    panel.replaceChildren(element("p", "muted", "Release information is temporarily unavailable."));
    list.replaceChildren(element("p", "muted", "Visit the MuliOS-Arch releases page for the latest builds."));
  }
}

async function loadCommits() {
  const container = document.querySelector("#commitList");
  try {
    const results = await Promise.allSettled(TRACKED_REPOS.map(async repo => {
      const commits = await github("/repos/" + ORG + "/" + repo.name + "/commits?per_page=5");
      return commits.map(commit => ({ repo, commit }));
    }));
    const commits = results.flatMap(result => result.status === "fulfilled" ? result.value : []);
    commits.sort((a, b) => new Date(b.commit.committer?.date || b.commit.author?.date) - new Date(a.commit.committer?.date || a.commit.author?.date));
    container.replaceChildren();
    commits.slice(0, 12).forEach(({ repo, commit }) => {
      const row = element("article", "commit-item");
      row.append(element("span", "repo-label", repo.label));
      const message = element("span", "commit-message", escapeText(commit.commit.message.split("\n")[0]));
      message.title = commit.commit.message;
      row.append(message);
      const meta = element("div", "commit-meta");
      meta.append(element("span", "", formatDate(commit.commit.committer?.date || commit.commit.author?.date)));
      const link = element("a", "", commit.sha.slice(0, 7));
      link.href = commit.html_url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      meta.append(link);
      row.append(meta);
      container.append(row);
    });
    if (!commits.length) throw new Error("No public commits returned");
  } catch (error) {
    container.replaceChildren(element("p", "muted", "Recent activity is temporarily unavailable. Browse the repositories on GitHub."));
  }
}

const root = document.documentElement;
const themeButton = document.querySelector("#themeToggle");
const savedTheme = localStorage.getItem("mulios-theme");
if (savedTheme === "dark") root.dataset.theme = "dark";
themeButton.textContent = root.dataset.theme === "dark" ? "Light mode" : "Dark mode";
themeButton.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("mulios-theme", root.dataset.theme);
  themeButton.textContent = root.dataset.theme === "dark" ? "Light mode" : "Dark mode";
});
document.querySelector("#year").textContent = new Date().getFullYear();
loadReleases();
loadCommits();
