(() => {
  const button = document.querySelector('.shuffle');
  const die = button.querySelector('svg');
  const frame = document.querySelector('.artwork-frame');
  const lens = frame.querySelector('.magnifier');
  const caption = document.querySelector('#artwork figcaption a');
  const credit = document.querySelector('#artwork figcaption span');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let media = frame.querySelector('img');

  const opening = {
    src: media.src, alt: media.alt, title: caption.textContent,
    href: caption.href, credit: credit.textContent
  };

  // Add finished artwork here. Each entry has the same fields as opening.
  // For video, also set type to 'video' and optionally provide a poster.
  const additional = [];

  // While there is only one painting, explore details of its existing print.
  function detail(origin, zoom, alt) {
    return { ...opening, title: opening.title + ' (detail)', origin, zoom, alt };
  }
  const gallery = [opening, ...(additional.length ? additional : [
    detail('2% 88%', 2.3, 'Horses and a cannon climbing through the snow in the foreground.'),
    detail('100% 23%', 2.4, 'A lone rider looking toward the expedition winding over a snowy pass.'),
    detail('42% 7%', 2, 'Snowy Caucasus peaks and deep blue shadows above the column of riders.')
  ])];
  let current = opening;
  let remaining = gallery.slice(1);
  let face = 5;

  function showFace() {
    for (const pip of die.querySelectorAll('circle')) {
      pip.style.display = pip.dataset.faces.includes(face) ? '' : 'none';
    }
  }

  function roll() {
    face = (face + Math.floor(Math.random() * 5)) % 6 + 1;
    showFace();
    if (!reducedMotion.matches) {
      die.animate([
        { transform: 'rotate(-10deg)' },
        { transform: 'translateY(-3px) rotate(150deg)', offset: .45 },
        { transform: 'rotate(350deg)' }
      ], { duration: 340, easing: 'ease-out' });
    }
  }

  async function prepare(item) {
    if (item.type === 'video') {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.controls = true;
      video.playsInline = true;
      video.muted = true;
      video.setAttribute('aria-label', item.alt);
      if (item.poster) video.poster = item.poster;
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = reject;
        video.src = item.src;
      });
      return video;
    }

    const image = new Image();
    image.alt = item.alt;
    image.src = item.src;
    if (item.zoom) {
      image.style.transformOrigin = item.origin;
      image.style.transform = 'scale(' + item.zoom + ')';
    }
    await image.decode();
    return image;
  }

  async function shuffle() {
    if (button.ariaBusy === 'true') return;
    button.ariaBusy = 'true';
    roll();
    if (!remaining.some(item => item !== current)) remaining = gallery.slice();
    const choices = remaining.filter(item => item !== current);
    const next = choices[Math.floor(Math.random() * choices.length)];
    remaining.splice(remaining.indexOf(next), 1);

    try {
      const replacement = await prepare(next);
      lens.hidden = true;
      if (media instanceof HTMLVideoElement) media.pause();
      media.replaceWith(replacement);
      media = replacement;
      current = next;
      caption.textContent = next.title;
      if (next.href) caption.href = next.href;
      else caption.removeAttribute('href');
      credit.textContent = next.credit;
    } catch {
      // Leave the current artwork and attribution intact on a failed load.
      console.warn('Could not load artwork:', next.src);
    } finally {
      button.ariaBusy = 'false';
    }
  }

  function hideLens() {
    lens.hidden = true;
  }

  // Measure the painted pixels, excluding any margins from object-fit: contain.
  // The image rectangle includes the scale and origin of a detail view.
  function magnify(event) {
    if (event.pointerType === 'touch' || !(media instanceof HTMLImageElement) || !media.naturalWidth) return hideLens();
    const box = media.getBoundingClientRect();
    const bounds = frame.getBoundingClientRect();
    const scale = Math.min(box.width / media.naturalWidth, box.height / media.naturalHeight);
    const width = media.naturalWidth * scale;
    const height = media.naturalHeight * scale;
    const x = event.clientX - box.left - (box.width - width) / 2;
    const y = event.clientY - box.top - (box.height - height) / 2;
    if (x < 0 || y < 0 || x > width || y > height) return hideLens();

    if (lens.hidden) {
      lens.style.backgroundImage = `url("${media.currentSrc}")`;
      lens.hidden = false;
    }
    const zoom = 2.25;
    const radius = lens.offsetWidth / 2;
    const px = event.clientX - bounds.left;
    const py = event.clientY - bounds.top;
    const left = Math.max(0, Math.min(px - radius, bounds.width - 2 * radius));
    const top = Math.max(0, Math.min(py - radius, bounds.height - 2 * radius));
    lens.style.transform = `translate(${left}px, ${top}px)`;
    lens.style.backgroundSize = `${width * zoom}px ${height * zoom}px`;
    lens.style.backgroundPosition = `${px - left - x * zoom}px ${py - top - y * zoom}px`;
  }

  showFace();
  button.hidden = false;
  button.addEventListener('click', shuffle);
  frame.addEventListener('pointermove', magnify);
  frame.addEventListener('pointerleave', hideLens);
  frame.addEventListener('pointercancel', hideLens);
  window.addEventListener('scroll', hideLens, { passive: true });
  window.addEventListener('resize', hideLens);
})();
