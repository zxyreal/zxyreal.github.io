(() => {
  const form = document.querySelector('.publication-search');
  if (!form) return;

  const input = form.querySelector('input');
  const clear = form.querySelector('.search-clear');
  const status = form.querySelector('[role="status"]');
  const results = form.querySelector('.publication-search-results');
  const list = results.querySelector('ul');
  const normalize = (text) => text.normalize('NFKD').toLowerCase()
    .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();

  // Index visible titles so newly added papers need no separate search index.
  const papers = Array.from(document.querySelectorAll('.publication-list > li[id]'), (element) => {
    const title = element.querySelector('.publication-title').textContent.trim();
    const venue = element.querySelector('.publication-venue').textContent.trim();
    const searchable = normalize(title);
    return { element, title, venue, searchable, words: new Set(searchable.split(' ')) };
  });
  let matches = [];
  let composing = false;

  function updateHighlight() {
    papers.forEach((paper) => {
      paper.element.classList.toggle('is-highlighted', `#${paper.element.id}` === window.location.hash);
    });
  }

  function hideResults() {
    results.hidden = true;
    status.textContent = '';
    list.replaceChildren();
  }

  function search() {
    const query = normalize(input.value);
    clear.hidden = !input.value;
    hideResults();
    matches = [];
    if (!query) return;

    const terms = query.split(' ');
    matches = papers.filter((paper) => terms.every((term) => term.length <= 2
      ? paper.words.has(term) : paper.searchable.includes(term)));
    status.textContent = matches.length
      ? `${matches.length} ${matches.length === 1 ? 'paper' : 'papers'} found. Select a result or press Enter to jump to the first match.`
      : 'No matching papers. Try another title or keyword.';
    results.hidden = matches.length === 0;

    matches.forEach((paper) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = `#${paper.element.id}`;
      link.textContent = paper.title;
      const venue = document.createElement('small');
      venue.textContent = paper.venue;
      link.append(venue);
      link.addEventListener('click', (event) => {
        // Keep modifier-clicks working as ordinary links.
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        jumpTo(paper);
      });
      item.append(link);
      list.append(item);
    });
  }

  function jumpTo(paper) {
    hideResults();
    window.location.hash = paper.element.id;
    updateHighlight();
    paper.element.focus({ preventScroll: true });
    paper.element.scrollIntoView({ block: 'start' });
  }

  input.addEventListener('input', search);
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; search(); });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (composing) return;
    search();
    if (matches.length) jumpTo(matches[0]);
  });
  form.addEventListener('reset', () => {
    matches = [];
    clear.hidden = true;
    hideResults();
    if (papers.some((paper) => `#${paper.element.id}` === window.location.hash)) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    updateHighlight();
    input.focus();
  });
  form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      form.reset();
    }
  });

  window.addEventListener('hashchange', updateHighlight);
  updateHighlight();
  form.hidden = false;
})();
