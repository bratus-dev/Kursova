const header = document.querySelector('.header');

if (header) {
  const WINDOW_MS = 150;
  const FAST_DELTA_PX = 280;
  const FAST_VELOCITY_PX_PER_MS = 2.2;
  const COOLDOWN_MS = 450;

  let lastY = window.scrollY;
  let lastEventTime = performance.now();
  let lastDir = 0;
  let lastToggleTime = 0;
  let samples = [{ y: lastY, t: lastEventTime }];

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      const now = performance.now();
      const prevY = lastY;
      const delta = y - prevY;

      if (y <= 5) {
        if (header.classList.contains('header--hidden')) {
          header.classList.remove('header--hidden');
          lastToggleTime = now;
        }
        lastY = y;
        lastEventTime = now;
        lastDir = 0;
        samples = [{ y, t: now }];
        return;
      }

      if (delta === 0) return;

      const dir = delta > 0 ? 1 : -1;
      if (now - lastEventTime > WINDOW_MS || (lastDir !== 0 && dir !== lastDir)) {
        samples = [{ y: prevY, t: now }];
      }

      lastDir = dir;
      lastY = y;
      lastEventTime = now;

      samples.push({ y, t: now });
      while (samples.length > 2 && now - samples[0].t > WINDOW_MS) {
        samples.shift();
      }

      const oldest = samples[0];
      const windowDelta = y - oldest.y;
      const elapsed = Math.max(now - oldest.t, 100);
      const velocity = windowDelta / elapsed;

      if (now - lastToggleTime < COOLDOWN_MS) return;

      const isFastDown =
        windowDelta >= FAST_DELTA_PX && velocity >= FAST_VELOCITY_PX_PER_MS;
      const isFastUp =
        windowDelta <= -FAST_DELTA_PX && velocity <= -FAST_VELOCITY_PX_PER_MS;

      if (isFastDown && y > 100 && !header.classList.contains('header--hidden')) {
        header.classList.add('header--hidden');
        lastToggleTime = now;
      } else if (isFastUp && header.classList.contains('header--hidden')) {
        header.classList.remove('header--hidden');
        lastToggleTime = now;
      }
    },
    { passive: true }
  );
}

const animatedSections = document.querySelectorAll('.intro-section, .content-section');

if (animatedSections.length > 0) {
  let lastScrollY = window.scrollY;
  let isScrollingDown = true;

  window.addEventListener(
    'scroll',
    () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY !== lastScrollY) {
        isScrollingDown = currentScrollY > lastScrollY;
        lastScrollY = currentScrollY;
      }
    },
    { passive: true }
  );

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const section = entry.target;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.3) {
          if (isScrollingDown || entry.boundingClientRect.top > 0) {
            section.classList.add('is-visible');
          }
        } else if (!entry.isIntersecting) {
          if (entry.boundingClientRect.top > 0) {
            // Left viewport through the bottom edge (scrolled up towards top of page)
            section.classList.remove('is-visible');
          } else if (entry.boundingClientRect.top < 0) {
            // Left viewport through the top edge (scrolled down past section)
            section.classList.add('is-visible');
          }
        }
      });
    },
    { threshold: [0, 0.3] }
  );

  animatedSections.forEach((section) => observer.observe(section));
}

const galleryImages = document.querySelectorAll('.gallery-section .gallery-img');

if (galleryImages.length > 0) {
  const availableChocolates = [
    { src: 'assets/chocolate1.webp', alt: 'Chocolate 1' },
    { src: 'assets/chocolate2.webp', alt: 'Chocolate 2' },
    { src: 'assets/chocolate3.webp', alt: 'Chocolate 3' },
    { src: 'assets/chocolate4.webp', alt: 'Chocolate 4' },
    { src: 'assets/chocolate5.webp', alt: 'Chocolate 5' },
    { src: 'assets/chocolate6.webp', alt: 'Chocolate 6' },
  ];

  const requiredSources = new Set([
    'assets/chocolate1.webp',
    'assets/chocolate6.webp',
  ]);

  const shuffle = (items) => {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  };

  let selectedChocolates = [];
  do {
    shuffle(availableChocolates);
    selectedChocolates = availableChocolates.slice(0, galleryImages.length);
  } while (!selectedChocolates.some((item) => requiredSources.has(item.src)));

  galleryImages.forEach((img, index) => {
    const selected = selectedChocolates[index];
    if (selected) {
      img.src = selected.src;
      img.alt = selected.alt;
    }
  });
}
