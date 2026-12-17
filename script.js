const state = { comics: [], currentIndex: 0 };

const elements = {
  archiveButton: document.querySelector("#archive-button"),
  archiveClose: document.querySelector("#archive-close"),
  archivePanel: document.querySelector("#archive-panel"),
  archiveList: document.querySelector("#archive-list"),
  authorNote: document.querySelector("#author-note"),
  authorNoteIntro: document.querySelector("#author-note-intro"),
  authorNoteCopy: document.querySelector("#author-note-copy"),
  comicNumber: document.querySelector("#comic-number"),
  comicDate: document.querySelector("#comic-date"),
  comicTitle: document.querySelector("#comic-title"),
  comicImage: document.querySelector("#comic-image"),
  comicCaption: document.querySelector("#comic-caption"),
  comicCaptionSecondary: document.querySelector("#comic-caption-secondary") || (() => {
    const paragraph = document.createElement("p");
    paragraph.className = "comic-caption comic-caption-secondary";
    paragraph.id = "comic-caption-secondary";
    paragraph.hidden = true;
    document.querySelector("#comic-caption").after(paragraph);
    return paragraph;
  })(),
  comicCaptionTertiary: document.querySelector("#comic-caption-tertiary") || (() => {
    const paragraph = document.createElement("p");
    paragraph.className = "comic-caption comic-caption-secondary";
    paragraph.id = "comic-caption-tertiary";
    paragraph.hidden = true;
    document.querySelector("#comic-caption-secondary").after(paragraph);
    return paragraph;
  })(),
  comicTranscript: document.querySelector("#comic-transcript"),
  comicTranscriptCopy: document.querySelector("#comic-transcript-copy"),
  comicPrevious: document.querySelector("#comic-previous"),
  comicNext: document.querySelector("#comic-next"),
  firstButton: document.querySelector("#first-button"),
  previousButton: document.querySelector("#previous-button"),
  nextButton: document.querySelector("#next-button"),
  latestButton: document.querySelector("#latest-button"),
  readerPosition: document.querySelector("#reader-position"),
  themeButton: document.querySelector("#theme-button"),
};

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("saj-theme", theme);
  elements.themeButton.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} theme`);
}

function toggleArchive(force) {
  const shouldOpen = force ?? !elements.archivePanel.classList.contains("open");
  elements.archivePanel.classList.toggle("open", shouldOpen);
  elements.archivePanel.setAttribute("aria-hidden", String(!shouldOpen));
  elements.archiveButton.setAttribute("aria-expanded", String(shouldOpen));
  document.body.style.overflow = shouldOpen ? "hidden" : "";
  if (shouldOpen) elements.archiveClose.focus();
}

function renderArchive() {
  if (!state.comics.length) {
    elements.archiveList.innerHTML = '<li class="archive-empty">The first comic will appear here when it arrives.</li>';
    return;
  }

  elements.archiveList.innerHTML = state.comics.map((comic, index) => `
    <li>
      <a href="/comics/${comic.slug}/" data-comic-index="${index}">
        <span>${String(index + 1).padStart(2, "0")}</span>
        <strong>${comic.title}</strong>
        <span>${comic.date}</span>
      </a>
    </li>
  `).join("");
}

function renderCaptionText(element, text = "") {
  element.replaceChildren();
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
  parts.forEach((part) => {
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (part.startsWith("**") && part.endsWith("**")) {
      const strong = document.createElement("strong");
      strong.textContent = part.slice(2, -2);
      element.append(strong);
    } else if (part.startsWith("*") && part.endsWith("*")) {
      const emphasis = document.createElement("em");
      emphasis.textContent = part.slice(1, -1);
      element.append(emphasis);
    } else if (link) {
      const anchor = document.createElement("a");
      anchor.href = link[2];
      anchor.textContent = link[1];
      element.append(anchor);
    } else {
      element.append(document.createTextNode(part));
    }
  });
}

function renderCaption(caption = "", secondary = "", source = null, tertiary = "") {
  renderCaptionText(elements.comicCaption, caption);
  elements.comicCaption.hidden = !caption;
  renderCaptionText(elements.comicCaptionSecondary, secondary);
  if (source?.url && source?.label) {
    elements.comicCaptionSecondary.append(document.createTextNode(" Source: "));
    const link = document.createElement("a");
    link.href = source.url;
    link.textContent = source.label;
    elements.comicCaptionSecondary.append(link, document.createTextNode("."));
  }
  elements.comicCaptionSecondary.hidden = !(secondary || source);
  renderCaptionText(elements.comicCaptionTertiary, tertiary);
  elements.comicCaptionTertiary.hidden = !tertiary;
}

function renderTranscript(lines = []) {
  elements.comicTranscriptCopy.replaceChildren();
  lines.forEach((line) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    elements.comicTranscriptCopy.append(paragraph);
  });
  elements.comicTranscript.hidden = !lines.length;
}

function renderAuthorNote(note) {
  document.querySelector("#author-note-graphic")?.remove();
  document.querySelector("#author-note-before-graphic")?.remove();
  if (!note) {
    elements.authorNote.hidden = true;
    elements.authorNoteIntro.textContent = "";
    elements.authorNoteCopy.replaceChildren();
    return;
  }
  elements.authorNoteIntro.textContent = note.intro;
  elements.authorNoteCopy.innerHTML = note.html;
  elements.authorNote.querySelector("details").open = true;
  if (note.image) {
    const beforeGraphic = document.createElement("div");
    beforeGraphic.className = "author-note-before-graphic";
    beforeGraphic.id = "author-note-before-graphic";
    beforeGraphic.innerHTML = note.beforeImageHtml || "";
    const figure = document.createElement("figure");
    figure.className = "author-note-graphic";
    figure.id = "author-note-graphic";
    const image = document.createElement("img");
    image.src = note.image;
    image.alt = note.imageAlt;
    figure.append(image);
    elements.authorNoteCopy.after(beforeGraphic);
    beforeGraphic.after(figure);
  }
  elements.authorNote.hidden = false;
}

function comicPath(comic) {
  return `/comics/${comic.slug}/`;
}

function comicSlugFromPath() {
  const match = location.pathname.match(/^\/comics\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : "";
}

function setMeta(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.setAttribute("content", value);
}

function updatePageMetadata(comic, isHome = false) {
  const title = isHome ? "Stealing Art Jobs — Independent Webcomic" : `${comic.title} — Stealing Art Jobs`;
  const description = isHome
    ? "Stealing Art Jobs is an independent webcomic about art, work, technology, and strange incentives."
    : comic.description;
  const socialTitle = isHome ? "Stealing Art Jobs" : (comic.socialTitle || title);
  const socialDescription = isHome
    ? "An independent webcomic about art, work, technology, and strange incentives."
    : (comic.socialDescription || comic.description);
  const url = `https://stealingartjobs.com${isHome ? "/" : comicPath(comic)}`;
  const imageUrl = new URL(comic.image, "https://stealingartjobs.com").href;
  document.title = title;
  document.querySelector('meta[name="description"]').setAttribute("content", description);
  document.querySelector('link[rel="canonical"]').setAttribute("href", url);
  setMeta('meta[property="og:title"]', socialTitle);
  setMeta('meta[property="og:description"]', socialDescription);
  setMeta('meta[property="og:image"]', imageUrl);
  setMeta('meta[property="og:url"]', url);
  setMeta('meta[name="twitter:title"]', socialTitle);
  setMeta('meta[name="twitter:description"]', socialDescription);
  setMeta('meta[name="twitter:image"]', imageUrl);
}

function showComic(index, updateUrl = true, revealStart = updateUrl) {
  if (!state.comics.length) return;
  state.currentIndex = Math.max(0, Math.min(index, state.comics.length - 1));
  const comic = state.comics[state.currentIndex];
  elements.comicNumber.textContent = `Comic ${String(state.currentIndex + 1).padStart(2, "0")}`;
  elements.comicDate.textContent = comic.date;
  elements.comicTitle.textContent = comic.title;
  elements.comicImage.src = comic.image;
  elements.comicImage.alt = comic.alt;
  elements.comicImage.hidden = false;
  renderAuthorNote(comic.authorNote);
  renderCaption(comic.caption, comic.captionSecondary, comic.captionSource, comic.captionTertiary);
  renderTranscript(comic.transcript);
  elements.readerPosition.textContent = `${state.currentIndex + 1} / ${state.comics.length}`;
  elements.firstButton.disabled = state.currentIndex === 0;
  elements.previousButton.disabled = state.currentIndex === 0;
  elements.comicPrevious.disabled = state.currentIndex === 0;
  elements.nextButton.disabled = state.currentIndex === state.comics.length - 1;
  elements.comicNext.disabled = state.currentIndex === state.comics.length - 1;
  elements.latestButton.disabled = state.currentIndex === state.comics.length - 1;
  if (updateUrl) history.pushState({ comic: comic.slug }, "", comicPath(comic));
  updatePageMetadata(comic, location.pathname === "/");
  if (revealStart) {
    const start = comic.authorNote ? elements.authorNote : elements.comicTitle;
    requestAnimationFrame(() => start.scrollIntoView({ block: "start" }));
  }
}

async function loadComics() {
  try {
    const response = await fetch("/comics.json");
    if (!response.ok) throw new Error("Could not load comic archive");
    state.comics = await response.json();
    renderArchive();
    if (!state.comics.length) return;
    const slugAliases = { "angry-moderator": "automoderation" };
    const fragmentSlug = location.hash.startsWith("#comic-") ? location.hash.replace("#comic-", "") : "";
    const requestedSlug = comicSlugFromPath() || fragmentSlug;
    const slug = slugAliases[requestedSlug] || requestedSlug;
    const requestedIndex = state.comics.findIndex((comic) => comic.slug === slug);
    const initialIndex = requestedIndex >= 0 ? requestedIndex : state.comics.length - 1;
    showComic(initialIndex, false);
    if (fragmentSlug || slugAliases[requestedSlug]) {
      history.replaceState({ comic: state.comics[initialIndex].slug }, "", comicPath(state.comics[initialIndex]));
      updatePageMetadata(state.comics[initialIndex]);
    }
  } catch {
    renderArchive();
  }
}

elements.archiveButton.addEventListener("click", () => toggleArchive());
elements.archiveClose.addEventListener("click", () => toggleArchive(false));
elements.archiveList.addEventListener("click", (event) => {
  const link = event.target.closest("[data-comic-index]");
  if (!link) return;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  showComic(Number(link.dataset.comicIndex));
  toggleArchive(false);
});
elements.firstButton.addEventListener("click", () => showComic(0));
elements.previousButton.addEventListener("click", () => showComic(state.currentIndex - 1));
elements.nextButton.addEventListener("click", () => showComic(state.currentIndex + 1));
elements.comicPrevious.addEventListener("click", () => showComic(state.currentIndex - 1));
elements.comicNext.addEventListener("click", () => showComic(state.currentIndex + 1));
elements.latestButton.addEventListener("click", () => showComic(state.comics.length - 1));
elements.themeButton.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
window.addEventListener("popstate", () => {
  const slug = comicSlugFromPath();
  const index = state.comics.findIndex((comic) => comic.slug === slug);
  showComic(index >= 0 ? index : state.comics.length - 1, false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") toggleArchive(false);
  if (!elements.archivePanel.classList.contains("open") && event.key === "ArrowLeft") showComic(state.currentIndex - 1);
  if (!elements.archivePanel.classList.contains("open") && event.key === "ArrowRight") showComic(state.currentIndex + 1);
});

const savedTheme = localStorage.getItem("saj-theme");
setTheme(savedTheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
loadComics();
