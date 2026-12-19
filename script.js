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
            section.classList.remove('is-visible');
          } else if (entry.boundingClientRect.top < 0) {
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

const block3 = document.querySelector('.scroll-animation');

if (block3) {
  const mediaClip = block3.querySelector('.image-mask');
  const img = block3.querySelector('.main-image');
  const leftText = block3.querySelector('.text-left');
  const rightText = block3.querySelector('.text-right');

  if (mediaClip && img && leftText && rightText) {
    const IMAGE_ASPECT = 2400 / 3600;
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeInOutCubic = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    let layout = null;
    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = null;

    const computeLayout = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const isMobile = W <= 900;
      const headerH = Math.min(100, Math.round(H * 0.12));
      const availH = Math.max(H - headerH, 240);

      const side0 = W <= 768 ? 16 : 30;
      const top0 = headerH;
      const bottom0 = 0;
      const W0 = Math.max(W - side0 * 2, 100);
      const H0 = Math.max(H - top0 - bottom0, 100);

      let targetH;
      let targetW;
      let top1;

      if (isMobile) {
        targetH = Math.min(availH * 0.42, 380);
        targetW = Math.min(targetH * IMAGE_ASPECT, W * 0.62);
        targetH = targetW / IMAGE_ASPECT;
        top1 = headerH + (availH - targetH) * 0.52;
      } else {
        targetH = Math.min(availH * 0.72, 680);
        targetW = Math.min(targetH * IMAGE_ASPECT, W * 0.28);
        targetH = targetW / IMAGE_ASPECT;
        top1 = headerH + (availH - targetH) * 0.44;
      }

      const bottom1 = Math.max(H - top1 - targetH, 0);
      const side1 = Math.max((W - targetW) / 2, 0);

      const imgBaseW = W;
      const imgBaseH = W / IMAGE_ASPECT;
      const scale0 = Math.max(W0 / imgBaseW, H0 / imgBaseH) * 1.02;
      const scale1 = Math.max(targetW / imgBaseW, targetH / imgBaseH) * 1.14;

      block3.style.setProperty('--b3-portrait-w', `${targetW.toFixed(1)}px`);
      block3.style.setProperty('--b3-portrait-h', `${targetH.toFixed(1)}px`);
      block3.style.setProperty('--b3-portrait-top', `${top1.toFixed(1)}px`);
      block3.style.setProperty('--b3-portrait-bottom', `${bottom1.toFixed(1)}px`);

      layout = {
        W,
        H,
        isMobile,
        top0,
        side0,
        bottom0,
        top1,
        side1,
        bottom1,
        targetH,
        scale0,
        scale1,
      };
    };

    const getScrollProgress = () => {
      const rect = block3.getBoundingClientRect();
      const scrollable = block3.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return 0;
      return clamp01(-rect.top / scrollable);
    };

    const renderBlock3 = (p) => {
      if (!layout) computeLayout();
      const {
        H,
        isMobile,
        top0,
        side0,
        bottom0,
        top1,
        side1,
        bottom1,
        targetH,
        scale0,
        scale1,
      } = layout;

      const imgT = easeInOutCubic(clamp01((p - 0.06) / 0.44));
      const curTop = lerp(top0, top1, imgT);
      const curSide = lerp(side0, side1, imgT);
      const curBottom = lerp(bottom0, bottom1, imgT);
      const curScale = lerp(scale0, scale1, imgT);

      const leftT = easeOutCubic(clamp01((p - 0.36) / 0.24));
      const rightT = easeOutCubic(clamp01((p - 0.42) / 0.24));

      mediaClip.style.clipPath = `inset(${curTop.toFixed(2)}px ${curSide.toFixed(2)}px ${curBottom.toFixed(2)}px ${curSide.toFixed(2)}px)`;

      const clipCenterY = curTop + (H - curTop - curBottom) / 2;
      const framingOffsetY = lerp(0, targetH * 0.035, imgT);
      img.style.transform = `translate3d(-50%, calc(${(clipCenterY + framingOffsetY).toFixed(2)}px - 50%), 0) scale(${curScale.toFixed(5)})`;

      const revealOffset = isMobile ? 24 : 38;

      const leftY = (1 - leftT) * revealOffset;
      leftText.style.opacity = leftT.toFixed(4);
      leftText.style.transform = isMobile
        ? `translate3d(0, ${leftY.toFixed(2)}px, 0)`
        : `translate3d(0, calc(-50% + ${leftY.toFixed(2)}px), 0)`;
      leftText.classList.toggle('is-interactive', leftT > 0.25);

      const rightY = (1 - rightT) * revealOffset;
      rightText.style.opacity = rightT.toFixed(4);
      rightText.style.transform = `translate3d(0, ${rightY.toFixed(2)}px, 0)`;
      rightText.classList.toggle('is-interactive', rightT > 0.25);
    };

    const tick = () => {
      const diff = targetProgress - currentProgress;
      if (reducedMotionQuery.matches || Math.abs(diff) < 0.0004) {
        currentProgress = targetProgress;
        renderBlock3(currentProgress);
        rafId = null;
        return;
      }

      currentProgress += diff * 0.22;
      renderBlock3(currentProgress);
      rafId = requestAnimationFrame(tick);
    };

    const requestTick = () => {
      targetProgress = getScrollProgress();
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      computeLayout();
      targetProgress = getScrollProgress();
      currentProgress = targetProgress;
      renderBlock3(currentProgress);
    };

    computeLayout();
    targetProgress = getScrollProgress();
    currentProgress = targetProgress;
    renderBlock3(currentProgress);

    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
  }
}
