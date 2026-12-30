(() => {
  const shelf = document.querySelector('.live-shelf');
  const viewport = document.querySelector('.shelf-viewport');
  if (!shelf || !viewport) return;

  const books = [...shelf.querySelectorAll('.shelf-book')];
  const title = document.getElementById('selected-title');
  const author = document.getElementById('selected-author');
  const dateRead = document.getElementById('selected-date');
  const panel = document.getElementById('book-notes');
  const panelTitle = document.getElementById('notes-title');
  const panelAuthor = document.getElementById('notes-author');
  const panelDate = document.getElementById('notes-date');
  const comments = document.getElementById('selected-comments');
  const commentsByBook = JSON.parse(document.getElementById('book-comments').textContent);
  const draft = document.getElementById('book-draft');
  const status = document.getElementById('draft-status');
  const unsaved = new Map();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let selected = books.find(book => book.classList.contains('is-selected'));
  let scrollTimer;
  let hoverTimer;

  function updateCaption() {
    const notes = commentsByBook[selected.dataset.book];
    title.textContent = panelTitle.textContent = selected.dataset.title;
    author.textContent = panelAuthor.textContent = selected.dataset.author;
    dateRead.textContent = panelDate.textContent = notes?.dateRead || 'XX/XX/XXXX';
    comments.textContent = notes?.thoughts || '';
  }

  // Bind the editor to the book that opened it, independently of shelf hover.
  let draftKey;
  const localOnly = 'Drafts are saved only in this browser.';
  const temporary = 'Storage unavailable. Copy your draft before leaving this page.';

  function loadDraft() {
    clearTimeout(hoverTimer);
    draftKey = 'bookshelf:draft:' + selected.dataset.book;
    try {
      draft.value = unsaved.get(draftKey) ?? localStorage.getItem(draftKey) ?? '';
      status.textContent = unsaved.has(draftKey) ? temporary : localOnly;
    } catch {
      draft.value = unsaved.get(draftKey) ?? '';
      status.textContent = temporary;
    }
    draft.parentElement.hidden = false;
  }

  draft.addEventListener('input', () => {
    let message;
    try {
      if (draft.value) localStorage.setItem(draftKey, draft.value);
      else localStorage.removeItem(draftKey);
      unsaved.delete(draftKey);
      message = draft.value ? 'Draft saved in this browser.' : localOnly;
    } catch {
      unsaved.set(draftKey, draft.value);
      message = temporary;
    }
    if (status.textContent !== message) status.textContent = message;
  });

  const supportsPopover = 'showPopover' in panel;
  panel.addEventListener('beforetoggle', event => {
    if (event.newState === 'open') loadDraft();
  });

  function reveal(book) {
    const left = book.offsetLeft - shelf.offsetLeft;
    const right = left + book.offsetWidth;
    const visibleLeft = viewport.scrollLeft;
    const visibleRight = visibleLeft + viewport.clientWidth;
    const behavior = reducedMotion.matches ? 'instant' : 'smooth';
    if (left < visibleLeft + 10) viewport.scrollTo({ left: Math.max(0, left - 10), behavior });
    else if (right > visibleRight - 20) viewport.scrollTo({ left: right - viewport.clientWidth + 20, behavior });
  }

  function selectBook(book, shouldReveal = false) {
    clearTimeout(hoverTimer);
    if (selected !== book) {
      selected.classList.remove('is-selected');
      selected.setAttribute('aria-pressed', 'false');
      book.classList.add('is-selected');
      book.setAttribute('aria-pressed', 'true');
      selected = book;
      updateCaption();
      if (!supportsPopover) loadDraft();
    }
    clearTimeout(scrollTimer);
    if (shouldReveal) scrollTimer = setTimeout(() => reveal(book), reducedMotion.matches ? 0 : 380);
  }

  updateCaption();
  if (!supportsPopover) loadDraft();

  books.forEach((book, index) => {
    // Skip spines crossed in passing on the way to the notes button.
    book.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || book === selected) return;
      if (supportsPopover && panel.matches(':popover-open')) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => selectBook(book), 120);
    });
    book.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
    book.addEventListener('focus', () => selectBook(book, true));
    book.addEventListener('click', () => selectBook(book, true));
    book.addEventListener('keydown', event => {
      let target;
      if (event.key === 'ArrowRight') target = Math.min(index + 1, books.length - 1);
      else if (event.key === 'ArrowLeft') target = Math.max(index - 1, 0);
      else if (event.key === 'Home') target = 0;
      else if (event.key === 'End') target = books.length - 1;
      else return;
      event.preventDefault();
      books[target].focus({ preventScroll: true });
    });
  });
})();
