(() => {
  const button = document.querySelector('.shuffle');
  const die = button.querySelector('.die');
  const frame = document.querySelector('.artwork-surface');
  const lens = frame.querySelector('.magnifier');
  const caption = document.querySelector('#artwork figcaption a');
  const credit = document.querySelector('#artwork figcaption span');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let media = frame.querySelector('img');

  const opening = {
    src: media.src, alt: media.alt, title: caption.textContent,
    href: caption.href, credit: credit.textContent
  };

  // For a playable video, set type to 'video' and optionally provide a poster.
  const gallery = [
    opening,
    {
      src: 'assets/northern-lights.jpg',
      title: 'Northern Lights. Study from North Norway',
      credit: 'Anna Boberg',
      href: 'https://commons.wikimedia.org/wiki/File:Northern_Lights,_by_Anna_Boberg.jpg',
      alt: 'Blue and green curtains of northern lights above a snowy peak on the Norwegian coast.',
      print: true
    },
    {
      src: 'assets/tree-of-knowledge.jpg',
      title: 'Tree of Knowledge, No. 1',
      credit: 'Hilma af Klint, 1913',
      href: 'https://www.guggenheim.org/audio/track/tree-of-knowledge-no-1-1913-by-hilma-af-klint',
      alt: 'A symmetrical tree with looping branches, paired birds and a red and blue heart at its roots.',
      print: true
    },
    {
      src: 'assets/never-see-me-again.jpg',
      title: 'Never See Me Again',
      credit: 'Kanye West',
      href: 'https://www.youtube.com/watch?v=yauFhOqoXRc',
      alt: 'Two children playing on a grassy hillside below a house in a warm-toned photograph.',
      ratio: 1, // The square photograph has black bars on either side in the thumbnail.
      print: true
    },
    {
      src: 'assets/fireworks.png',
      title: 'Fireworks',
      credit: 'Animal Collective',
      href: 'https://www.youtube.com/watch?v=ztvr09J7KK4',
      alt: 'Close-up of crushed strawberries and green leaves in dark syrup on a patterned plate.',
      print: true
    },
    {
      src: 'assets/wo-zhi-zai-hu-ni.jpg',
      title: '我只在乎你',
      lang: 'zh-Hant',
      credit: 'Teresa Teng',
      href: 'https://www.youtube.com/watch?v=Wp4-MyCPmas',
      alt: 'Teresa Teng holding pink and yellow peacock feathers over half her face against a pink background.',
      print: true
    },
    {
      src: 'assets/anita-mui.png',
      title: '夕陽之歌',
      lang: 'zh-Hant',
      credit: 'Anita Mui',
      href: 'https://www.youtube.com/watch?v=BREipVINTYk',
      alt: 'Anita Mui in a white gown with red detailing, framed in gold against a deep blue album cover.',
      print: true
    }
  ];
  let current = opening;
  let remaining = gallery.slice(1);

  // Orient each face toward the viewer, then tilt the whole cube slightly.
  const orientations = [[0, 0], [0, -90], [0, 180], [0, 90], [-90, 0], [90, 0]];
  let face = 0;

  function pose(x, y, lift = 0) {
    return `translateY(${lift}px) rotateX(-18deg) rotateY(-24deg) rotateX(${x}deg) rotateY(${y}deg)`;
  }

  function roll() {
    const [x, y] = orientations[face];
    face = (face + 1 + Math.floor(Math.random() * 5)) % 6;
    const [nextX, nextY] = orientations[face];
    die.style.transform = pose(nextX, nextY);
    if (reducedMotion.matches) return;

    const endX = nextX + 360;
    const endY = nextY + 360;
    return die.animate([
      { transform: pose(x, y) },
      { transform: pose((x + endX) / 2, (y + endY) / 2, -5), offset: .4 },
      { transform: pose(endX + 5, endY - 3), offset: .85 },
      { transform: pose(endX, endY) }
    ], { duration: 540, easing: 'ease-out' }).finished;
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
    await image.decode();
    return image;
  }

  async function shuffle() {
    if (button.ariaBusy === 'true') return;
    button.ariaBusy = 'true';
    if (!remaining.some(item => item !== current)) remaining = gallery.slice();
    const choices = remaining.filter(item => item !== current);
    const next = choices[Math.floor(Math.random() * choices.length)];
    remaining.splice(remaining.indexOf(next), 1);

    try {
      // Load during the roll and reveal the new artwork only after landing.
      const [load, landing] = await Promise.allSettled([prepare(next), roll()]);
      if (load.status === 'rejected') throw load.reason;
      if (landing.status === 'rejected') throw landing.reason;
      const replacement = load.value;
      lens.hidden = true;
      if (media instanceof HTMLVideoElement) media.pause();
      media.replaceWith(replacement);
      media = replacement;
      const ratio = media instanceof HTMLVideoElement
        ? media.videoWidth / media.videoHeight
        : media.naturalWidth / media.naturalHeight;
      frame.style.setProperty('--ratio', next.ratio || ratio);
      frame.classList.toggle('print', !!next.print);
      current = next;
      caption.lang = next.lang || document.documentElement.lang;
      caption.textContent = next.title;
      if (next.href) caption.href = next.href;
      else caption.removeAttribute('href');
      credit.textContent = next.credit;
    } catch (error) {
      // Leave the current artwork and attribution intact on a failed load.
      console.warn('Could not show artwork:', next.src, error);
    } finally {
      button.ariaBusy = 'false';
    }
  }

  function hideLens() {
    lens.hidden = true;
  }

  // Account for a centered crop (such as a thumbnail's black side bars).
  function magnify(event) {
    if (event.pointerType === 'touch' || !(media instanceof HTMLImageElement) || !media.naturalWidth) return hideLens();
    const bounds = frame.getBoundingClientRect();
    const scale = Math.max(bounds.width / media.naturalWidth, bounds.height / media.naturalHeight);
    const width = media.naturalWidth * scale;
    const height = media.naturalHeight * scale;
    const px = event.clientX - bounds.left;
    const py = event.clientY - bounds.top;
    const x = px + (width - bounds.width) / 2;
    const y = py + (height - bounds.height) / 2;

    if (lens.hidden) {
      lens.style.backgroundImage = `url("${media.currentSrc}")`;
      lens.hidden = false;
    }
    const zoom = 2.25;
    const radius = lens.offsetWidth / 2;
    const left = Math.max(0, Math.min(px - radius, bounds.width - 2 * radius));
    const top = Math.max(0, Math.min(py - radius, bounds.height - 2 * radius));
    lens.style.transform = `translate(${left}px, ${top}px)`;
    lens.style.backgroundSize = `${width * zoom}px ${height * zoom}px`;
    lens.style.backgroundPosition = `${px - left - x * zoom}px ${py - top - y * zoom}px`;
  }

  die.style.transform = pose(...orientations[face]);
  button.hidden = false;
  button.addEventListener('click', shuffle);
  frame.addEventListener('pointermove', magnify);
  frame.addEventListener('pointerleave', hideLens);
  frame.addEventListener('pointercancel', hideLens);
  window.addEventListener('scroll', hideLens, { passive: true });
  window.addEventListener('resize', hideLens);
})();
