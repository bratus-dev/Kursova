const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
const patisserieStackedQuery = window.matchMedia('(max-width: 959px), (max-height: 559px)');
const splitStackedQuery = window.matchMedia('(max-width: 799px), (max-height: 559px)');

const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const getViewportRevealProgress = (el) => {
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || 1;
  return clamp01((vh - rect.top) / (vh + rect.height));
};



function initHeader() {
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

    const logo = header.querySelector('.logo');
    if (logo) {
      let scrollTopRaf = null;

      const stopScrollToTop = () => {
        if (scrollTopRaf !== null) {
          cancelAnimationFrame(scrollTopRaf);
          scrollTopRaf = null;
        }
        window.removeEventListener('wheel', stopScrollToTop);
        window.removeEventListener('touchstart', stopScrollToTop);
        window.removeEventListener('mousedown', stopScrollToTop);
        window.removeEventListener('keydown', handleScrollInterruptKey);
      };

      const handleScrollInterruptKey = (event) => {
        if (
          event.key === 'ArrowUp' ||
          event.key === 'ArrowDown' ||
          event.key === 'PageUp' ||
          event.key === 'PageDown' ||
          event.key === 'Home' ||
          event.key === 'End' ||
          event.key === ' '
        ) {
          stopScrollToTop();
        }
      };

      logo.addEventListener('click', () => {
        const startY = window.scrollY;
        if (startY <= 0) return;

        stopScrollToTop();

        if (reducedMotionQuery.matches) {
          window.scrollTo(0, 0);
          return;
        }

        const duration = Math.min(
          1100,
          Math.max(500, Math.round((450 + startY * 0.045) / 100) * 100)
        );
        const startTime = performance.now();

        window.addEventListener('wheel', stopScrollToTop, { passive: true });
        window.addEventListener('touchstart', stopScrollToTop, { passive: true });
        window.addEventListener('mousedown', stopScrollToTop, { passive: true });
        window.addEventListener('keydown', handleScrollInterruptKey);

        const step = (now) => {
          const elapsed = now - startTime;
          const progress = clamp01(elapsed / duration);
          const nextY = startY * (1 - easeOutCubic(progress));

          window.scrollTo(0, nextY);

          if (progress < 1) {
            scrollTopRaf = requestAnimationFrame(step);
          } else {
            window.scrollTo(0, 0);
            stopScrollToTop();
          }
        };

        scrollTopRaf = requestAnimationFrame(step);
      });
    }

    const THEME_STORAGE_KEY = 'velluto-theme';
    const rootElement = document.documentElement;
    const themeToggle = header.querySelector('img[alt="Theme"]');

    const applyTheme = (theme) => {
      if (theme === 'dark') {
        rootElement.removeAttribute('data-theme');
      } else {
        rootElement.setAttribute('data-theme', 'light');
      }

      if (themeToggle) {
        themeToggle.setAttribute(
          'aria-pressed',
          theme === 'dark' ? 'true' : 'false'
        );
        themeToggle.title =
          theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme';
      }
    };

    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        applyTheme(savedTheme);
      } else {
        applyTheme('light');
      }
    } catch (e) {
      applyTheme(
        rootElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
      );
    }

    if (themeToggle) {
      themeToggle.setAttribute('role', 'button');
      themeToggle.setAttribute('tabindex', '0');

      const toggleTheme = () => {
        const isLight = rootElement.getAttribute('data-theme') === 'light';
        const nextTheme = isLight ? 'dark' : 'light';
        applyTheme(nextTheme);
        try {
          localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        } catch (e) {}
      };

      themeToggle.addEventListener('click', toggleTheme);
      themeToggle.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleTheme();
        }
      });
    }
  }
}



function initHeroSection() {
  const heroSection = document.querySelector('.hero-section');
  const heroMedia = heroSection && heroSection.querySelector('.hero-media');
  const heroImg = heroMedia && heroMedia.querySelector('.hero-img');

  if (heroSection && heroMedia && heroImg) {
    const DESKTOP_SCALE = 1.16;
    const DESKTOP_MAX_OFFSET_RATIO = 0.075;
    const COMPACT_SCALE = 1.07;
    const COMPACT_MAX_OFFSET_RATIO = 0.035;

    let layout = null;
    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = null;

    const computeLayout = () => {
      const isCompact = splitStackedQuery.matches || coarsePointerQuery.matches;
      const scale = isCompact ? COMPACT_SCALE : DESKTOP_SCALE;
      const maxOffsetRatio = isCompact
        ? COMPACT_MAX_OFFSET_RATIO
        : DESKTOP_MAX_OFFSET_RATIO;
      const rect = heroSection.getBoundingClientRect();
      const heroHeight = heroMedia.offsetHeight;
      const heroTopDoc = rect.top + window.scrollY;
      const totalTravel = Math.max(heroTopDoc + heroHeight, 1);
      const maxOffset = heroHeight * maxOffsetRatio;

      layout = {
        totalTravel,
        maxOffset,
        scale,
      };
    };

    const getScrollProgress = () => {
      if (!layout) computeLayout();
      return clamp01(window.scrollY / layout.totalTravel);
    };

    const renderHero = (p) => {
      if (!layout) computeLayout();

      if (reducedMotionQuery.matches) {
        heroImg.style.transform = 'none';
        return;
      }

      const y = lerp(-layout.maxOffset, layout.maxOffset, p);
      heroImg.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${layout.scale})`;
    };

    const tick = () => {
      const diff = targetProgress - currentProgress;
      if (reducedMotionQuery.matches || Math.abs(diff) < 0.0004) {
        currentProgress = targetProgress;
        renderHero(currentProgress);
        rafId = null;
        return;
      }

      currentProgress += diff * 0.22;
      renderHero(currentProgress);
      rafId = requestAnimationFrame(tick);
    };

    const requestTick = () => {
      targetProgress = getScrollProgress();
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      computeLayout();
      targetProgress = getScrollProgress();
      currentProgress = targetProgress;
      renderHero(currentProgress);
    };

    computeLayout();
    targetProgress = getScrollProgress();
    currentProgress = targetProgress;
    renderHero(currentProgress);

    if (!heroImg.complete) {
      heroImg.addEventListener('load', handleResize, { once: true });
    }

    if (reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener('change', handleResize);
    }

    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
  }
}



function initTextRevealSections() {
  const animatedSections = document.querySelectorAll('.intro-section, .origin-section');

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

    animatedSections.forEach((section) => {
      if (reducedMotionQuery.matches) {
        section.classList.add('is-visible');
      }
      observer.observe(section);
    });
  }
}


function initGallery() {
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
}



function initPatisserieSection() {
  const block3 = document.querySelector('.patisserie-section');

  if (block3) {
    const mediaClip = block3.querySelector('.img-frame');
    const img = block3.querySelector('.banner-img');
    const leftText = block3.querySelector('.patisserie-text-left');
    const rightText = block3.querySelector('.patisserie-text-right');

    if (mediaClip && img && leftText && rightText) {
      const IMAGE_ASPECT = 2400 / 3600;

      let layout = null;
      let targetProgress = 0;
      let currentProgress = 0;
      let rafId = null;

      const clearDesktopStyles = () => {
        mediaClip.style.clipPath = '';
        img.style.transform = '';
        leftText.style.opacity = '';
        leftText.style.transform = '';
        rightText.style.opacity = '';
        rightText.style.transform = '';
        block3.style.removeProperty('--b3-portrait-w');
        block3.style.removeProperty('--b3-portrait-h');
        block3.style.removeProperty('--b3-portrait-top');
        block3.style.removeProperty('--b3-portrait-bottom');
      };

      const computeLayout = () => {
        const isStacked = patisserieStackedQuery.matches;

        if (isStacked) {
          clearDesktopStyles();
          leftText.classList.add('is-interactive');
          rightText.classList.add('is-interactive');
          layout = { isStacked: true };
          return;
        }

        const W = window.innerWidth;
        const H = window.innerHeight;
        const headerH = Math.min(100, Math.round(H * 0.12));
        const availH = Math.max(H - headerH, 240);

        const side0 = 0;
        const top0 = 0;
        const bottom0 = 0;
        const W0 = Math.max(W - side0 * 2, 100);
        const H0 = Math.max(H - top0 - bottom0, 100);

        let targetH = Math.min(availH * 0.72, 680);
        const targetW = Math.min(targetH * IMAGE_ASPECT, W * 0.28);
        targetH = targetW / IMAGE_ASPECT;
        const top1 = headerH + (availH - targetH) * 0.44;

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
          isStacked: false,
          H,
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
        if (layout && layout.isStacked) return 0;
        const rect = block3.getBoundingClientRect();
        const scrollable = block3.offsetHeight - window.innerHeight;
        if (scrollable <= 0) return 0;
        return clamp01(-rect.top / scrollable);
      };

      const renderBlock3 = (p) => {
        if (!layout) computeLayout();

        if (layout.isStacked) {
          if (reducedMotionQuery.matches) {
            img.style.transform = '';
            return;
          }
          const s = lerp(1.08, 1.0, easeOutCubic(getViewportRevealProgress(mediaClip)));
          img.style.transform = `scale(${s.toFixed(4)})`;
          return;
        }

        const effectiveP = reducedMotionQuery.matches ? 1 : p;
        const {
          H,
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

        const imgT = easeInOutCubic(clamp01((effectiveP - 0.06) / 0.44));
        const curTop = lerp(top0, top1, imgT);
        const curSide = lerp(side0, side1, imgT);
        const curBottom = lerp(bottom0, bottom1, imgT);
        const curScale = lerp(scale0, scale1, imgT);

        const leftT = easeOutCubic(clamp01((effectiveP - 0.36) / 0.24));
        const rightT = easeOutCubic(clamp01((effectiveP - 0.42) / 0.24));

        mediaClip.style.clipPath = `inset(${curTop.toFixed(2)}px ${curSide.toFixed(2)}px ${curBottom.toFixed(2)}px ${curSide.toFixed(2)}px)`;

        const clipCenterY = curTop + (H - curTop - curBottom) / 2;
        const framingOffsetY = lerp(0, targetH * 0.035, imgT);
        img.style.transform = `translate3d(-50%, calc(${(clipCenterY + framingOffsetY).toFixed(2)}px - 50%), 0) scale(${curScale.toFixed(5)})`;

        const revealOffset = 38;

        const leftY = (1 - leftT) * revealOffset;
        leftText.style.opacity = leftT.toFixed(4);
        leftText.style.transform = `translate3d(0, calc(-50% + ${leftY.toFixed(2)}px), 0)`;
        leftText.classList.toggle('is-interactive', leftT > 0.25);

        const rightY = (1 - rightT) * revealOffset;
        rightText.style.opacity = rightT.toFixed(4);
        rightText.style.transform = `translate3d(0, ${rightY.toFixed(2)}px, 0)`;
        rightText.classList.toggle('is-interactive', rightT > 0.25);
      };

      const tick = () => {
        if (layout && layout.isStacked) {
          renderBlock3(0);
          rafId = null;
          return;
        }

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
        if (layout && layout.isStacked) {
          if (rafId === null) {
            rafId = requestAnimationFrame(() => {
              rafId = null;
              renderBlock3(0);
            });
          }
          return;
        }

        targetProgress = getScrollProgress();
        if (rafId === null) {
          rafId = requestAnimationFrame(tick);
        }
      };

      const handleResize = () => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        computeLayout();
        targetProgress = getScrollProgress();
        currentProgress = targetProgress;
        renderBlock3(currentProgress);
      };

      computeLayout();
      targetProgress = getScrollProgress();
      currentProgress = targetProgress;
      renderBlock3(currentProgress);

      if (reducedMotionQuery.addEventListener) {
        reducedMotionQuery.addEventListener('change', handleResize);
      }

      window.addEventListener('scroll', requestTick, { passive: true });
      window.addEventListener('resize', handleResize, { passive: true });
    }
  }
}



function initBistrotSection() {
  const block4 = document.querySelector('.bistrot-section');

  if (block4) {
    const bannerStorefront = block4.querySelector('.storefront-banner');
    const bannerBistrot = block4.querySelector('.bistrot-banner');

    if (bannerStorefront && bannerBistrot) {
      const storefrontFrame = bannerStorefront.querySelector('.img-frame');
      const storefrontImg = bannerStorefront.querySelector('.banner-img');
      const bistrotFrame = bannerBistrot.querySelector('.img-frame');
      const bistrotImg = bannerBistrot.querySelector('.banner-img');
      const bistrotContent = bannerBistrot.querySelector('.banner-content');

      if (bistrotFrame && bistrotImg && bistrotContent) {
        let layout = null;
        let targetProgress = 0;
        let currentProgress = 0;
        let rafId = null;

        const clearDesktopStyles = () => {
          bannerStorefront.style.transform = '';
          bannerBistrot.style.transform = '';
          bistrotFrame.style.clipPath = '';
          bistrotImg.style.transform = '';
          if (storefrontImg) {
            storefrontImg.style.transform = '';
          }
          bistrotContent.style.opacity = '';
          block4.style.removeProperty('--b4-img-left');
          block4.style.removeProperty('--b4-img-top');
          block4.style.removeProperty('--b4-img-w');
          block4.style.removeProperty('--b4-img-h');
        };

        const computeLayout = () => {
          const isStacked = splitStackedQuery.matches || reducedMotionQuery.matches;

          if (isStacked) {
            clearDesktopStyles();
            bistrotContent.classList.add('is-interactive');
            layout = { isStacked: true };
            return;
          }

          if (storefrontImg) {
            storefrontImg.style.transform = '';
          }

          const W = window.innerWidth;
          const H = window.innerHeight;
          const imgLeft = 0;
          const imgTop = 0;
          const imgH = H;
          const imgW = Math.min(W * 0.45, H * 0.83);
          const compactW = imgW * 0.56;
          const compactH = imgH * 0.42;
          const compactLeft = imgLeft + (imgW - compactW) / 2;
          const exitDist = imgLeft + imgW + 40;
          const enterDist = W - compactLeft + 40;

          const compactInsetX = (imgW - compactW) / 2;
          const compactInsetY = (imgH - compactH) / 2;
          const compactImgScale = Math.max(compactW / imgW, compactH / imgH) + 0.08;

          block4.style.setProperty('--b4-img-left', `${imgLeft.toFixed(1)}px`);
          block4.style.setProperty('--b4-img-top', `${imgTop.toFixed(1)}px`);
          block4.style.setProperty('--b4-img-w', `${imgW.toFixed(1)}px`);
          block4.style.setProperty('--b4-img-h', `${imgH.toFixed(1)}px`);

          layout = {
            isStacked: false,
            compactInsetX,
            compactInsetY,
            compactImgScale,
            exitDist,
            enterDist,
          };
        };

        const getScrollProgress = () => {
          if (layout && layout.isStacked) return 0;
          const rect = block4.getBoundingClientRect();
          const scrollable = block4.offsetHeight - window.innerHeight;
          if (scrollable <= 0) return 0;
          return clamp01(-rect.top / scrollable);
        };

        const applyImageExpand = (frameEl, imgEl, expandT) => {
          const insetX = lerp(layout.compactInsetX, 0, expandT);
          const insetY = lerp(layout.compactInsetY, 0, expandT);
          const scale = lerp(layout.compactImgScale, 1, expandT);

          frameEl.style.clipPath = `inset(${insetY.toFixed(2)}px ${insetX.toFixed(2)}px ${insetY.toFixed(2)}px ${insetX.toFixed(2)}px)`;
          imgEl.style.transform = `scale(${scale.toFixed(5)})`;
        };

        const renderBlock4 = (p) => {
          if (!layout) computeLayout();

          if (layout.isStacked) {
            if (reducedMotionQuery.matches) {
              if (storefrontImg) storefrontImg.style.transform = '';
              bistrotImg.style.transform = '';
              return;
            }
            if (storefrontFrame && storefrontImg) {
              const s1 = lerp(
                1.08,
                1.0,
                easeOutCubic(getViewportRevealProgress(storefrontFrame))
              );
              storefrontImg.style.transform = `scale(${s1.toFixed(4)})`;
            }
            const s2 = lerp(
              1.08,
              1.0,
              easeOutCubic(getViewportRevealProgress(bistrotFrame))
            );
            bistrotImg.style.transform = `scale(${s2.toFixed(4)})`;
            return;
          }

          const timelineP = p * 0.75;
          const slide1T = easeInOutCubic(clamp01((timelineP - 0.04) / 0.22));
          const expand3T = easeInOutCubic(clamp01((timelineP - 0.26) / 0.19));
          const slide2T = easeInOutCubic(clamp01((timelineP - 0.53) / 0.22));

          const b2X = lerp(0, -layout.exitDist, slide1T);
          bannerStorefront.style.transform = `translate3d(${b2X.toFixed(2)}px, 0, 0)`;

          const b3X =
            lerp(layout.enterDist, 0, slide1T) +
            lerp(0, -layout.exitDist, slide2T);
          bannerBistrot.style.transform = `translate3d(${b3X.toFixed(2)}px, 0, 0)`;
          applyImageExpand(bistrotFrame, bistrotImg, expand3T);

          const bistrotIn = easeOutCubic(clamp01((slide1T - 0.15) / 0.65));
          const bistrotOut = 1 - easeOutCubic(clamp01(slide2T / 0.30));
          const bistrotOpacity = bistrotIn * bistrotOut;
          bistrotContent.style.opacity = bistrotOpacity.toFixed(4);
          bistrotContent.classList.toggle(
            'is-interactive',
            bistrotOpacity > 0.25 && slide2T < 0.15
          );
        };

        const tick = () => {
          if (layout && layout.isStacked) {
            renderBlock4(0);
            rafId = null;
            return;
          }

          const diff = targetProgress - currentProgress;
          if (reducedMotionQuery.matches || Math.abs(diff) < 0.0004) {
            currentProgress = targetProgress;
            renderBlock4(currentProgress);
            rafId = null;
            return;
          }

          currentProgress += diff * 0.22;
          renderBlock4(currentProgress);
          rafId = requestAnimationFrame(tick);
        };

        const requestTick = () => {
          if (layout && layout.isStacked) {
            if (rafId === null) {
              rafId = requestAnimationFrame(() => {
                rafId = null;
                renderBlock4(0);
              });
            }
            return;
          }

          targetProgress = getScrollProgress();
          if (rafId === null) {
            rafId = requestAnimationFrame(tick);
          }
        };

        const handleResize = () => {
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          computeLayout();
          targetProgress = getScrollProgress();
          currentProgress = targetProgress;
          renderBlock4(currentProgress);
        };

        computeLayout();
        targetProgress = getScrollProgress();
        currentProgress = targetProgress;
        renderBlock4(currentProgress);

        if (reducedMotionQuery.addEventListener) {
          reducedMotionQuery.addEventListener('change', handleResize);
        }

        window.addEventListener('scroll', requestTick, { passive: true });
        window.addEventListener('resize', handleResize, { passive: true });
      }
    }
  }
}



function initCocktailSection() {
  const block5 = document.querySelector('.cocktail-section');

  if (block5) {
    const bannerCocktail = block5.querySelector('.cocktail-banner');

    if (bannerCocktail) {
      const cocktailFrame = bannerCocktail.querySelector('.img-frame');
      const cocktailImg = bannerCocktail.querySelector('.banner-img');
      const cocktailContent = bannerCocktail.querySelector('.banner-content');

      if (cocktailFrame && cocktailImg && cocktailContent) {
        let layout = null;
        let targetProgress = 0;
        let currentProgress = 0;
        let rafId = null;

        const clearDesktopStyles = () => {
          bannerCocktail.style.transform = '';
          cocktailFrame.style.clipPath = '';
          cocktailImg.style.transform = '';
          cocktailContent.style.opacity = '';
          block5.style.removeProperty('--b5-img-left');
          block5.style.removeProperty('--b5-img-top');
          block5.style.removeProperty('--b5-img-w');
          block5.style.removeProperty('--b5-img-h');
        };

        const computeLayout = () => {
          const isStacked = splitStackedQuery.matches || reducedMotionQuery.matches;

          if (isStacked) {
            clearDesktopStyles();
            cocktailContent.classList.add('is-interactive');
            layout = { isStacked: true };
            return;
          }

          const W = window.innerWidth;
          const H = window.innerHeight;
          const imgLeft = 0;
          const imgTop = 0;
          const imgH = H;
          const imgW = Math.min(W * 0.45, H * 0.83);
          const compactW = imgW * 0.56;
          const compactH = imgH * 0.42;
          const compactLeft = imgLeft + (imgW - compactW) / 2;
          const enterDist = W - compactLeft + 40;

          const compactInsetX = (imgW - compactW) / 2;
          const compactInsetY = (imgH - compactH) / 2;
          const compactImgScale = Math.max(compactW / imgW, compactH / imgH) + 0.08;

          block5.style.setProperty('--b5-img-left', `${imgLeft.toFixed(1)}px`);
          block5.style.setProperty('--b5-img-top', `${imgTop.toFixed(1)}px`);
          block5.style.setProperty('--b5-img-w', `${imgW.toFixed(1)}px`);
          block5.style.setProperty('--b5-img-h', `${imgH.toFixed(1)}px`);

          layout = {
            isStacked: false,
            compactInsetX,
            compactInsetY,
            compactImgScale,
            enterDist,
          };
        };

        const getScrollProgress = () => {
          if (layout && layout.isStacked) return 0;
          const rect = block5.getBoundingClientRect();
          const scrollable = block5.offsetHeight - window.innerHeight;
          if (scrollable <= 0) return 0;
          return clamp01(-rect.top / scrollable);
        };

        const applyImageExpand = (frameEl, imgEl, expandT) => {
          const insetX = lerp(layout.compactInsetX, 0, expandT);
          const insetY = lerp(layout.compactInsetY, 0, expandT);
          const scale = lerp(layout.compactImgScale, 1, expandT);

          frameEl.style.clipPath = `inset(${insetY.toFixed(2)}px ${insetX.toFixed(2)}px ${insetY.toFixed(2)}px ${insetX.toFixed(2)}px)`;
          imgEl.style.transform = `scale(${scale.toFixed(5)})`;
        };

        const renderBlock5 = (p) => {
          if (!layout) computeLayout();

          if (layout.isStacked) {
            if (reducedMotionQuery.matches) {
              cocktailImg.style.transform = '';
              return;
            }
            const s = lerp(
              1.08,
              1.0,
              easeOutCubic(getViewportRevealProgress(cocktailFrame))
            );
            cocktailImg.style.transform = `scale(${s.toFixed(4)})`;
            return;
          }

          const timelineP = 0.53 + p * 0.47;
          const slide2T = easeInOutCubic(clamp01((timelineP - 0.53) / 0.22));
          const expand4T = easeInOutCubic(clamp01((timelineP - 0.75) / 0.19));

          const b4X = lerp(layout.enterDist, 0, slide2T);
          bannerCocktail.style.transform = `translate3d(${b4X.toFixed(2)}px, 0, 0)`;
          applyImageExpand(cocktailFrame, cocktailImg, expand4T);

          const cocktailOpacity = easeOutCubic(clamp01((slide2T - 0.15) / 0.65));
          cocktailContent.style.opacity = cocktailOpacity.toFixed(4);
          cocktailContent.classList.toggle('is-interactive', cocktailOpacity > 0.25);
        };

        const tick = () => {
          if (layout && layout.isStacked) {
            renderBlock5(0);
            rafId = null;
            return;
          }

          const diff = targetProgress - currentProgress;
          if (reducedMotionQuery.matches || Math.abs(diff) < 0.0004) {
            currentProgress = targetProgress;
            renderBlock5(currentProgress);
            rafId = null;
            return;
          }

          currentProgress += diff * 0.22;
          renderBlock5(currentProgress);
          rafId = requestAnimationFrame(tick);
        };

        const requestTick = () => {
          if (layout && layout.isStacked) {
            if (rafId === null) {
              rafId = requestAnimationFrame(() => {
                rafId = null;
                renderBlock5(0);
              });
            }
            return;
          }

          targetProgress = getScrollProgress();
          if (rafId === null) {
            rafId = requestAnimationFrame(tick);
          }
        };

        const handleResize = () => {
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          computeLayout();
          targetProgress = getScrollProgress();
          currentProgress = targetProgress;
          renderBlock5(currentProgress);
        };

        computeLayout();
        targetProgress = getScrollProgress();
        currentProgress = targetProgress;
        renderBlock5(currentProgress);

        if (reducedMotionQuery.addEventListener) {
          reducedMotionQuery.addEventListener('change', handleResize);
        }

        window.addEventListener('scroll', requestTick, { passive: true });
        window.addEventListener('resize', handleResize, { passive: true });
      }
    }
  }
}



function initFlorenceSection() {
  const block6 = document.querySelector('.florence-section');

  if (block6) {
    const frame = block6.querySelector('.img-frame');
    const img = block6.querySelector('.banner-img');
    const content = block6.querySelector('.banner-content');

    if (frame && img && content) {
      let layout = null;
      let targetProgress = 0;
      let currentProgress = 0;
      let rafId = null;

      const clearDesktopStyles = () => {
        frame.style.clipPath = '';
        img.style.transform = '';
        content.style.opacity = '';
        content.style.transform = '';
        block6.style.removeProperty('--b6-img-w');
        block6.style.removeProperty('--b6-img-h');
      };

      const computeLayout = () => {
        const isStacked = splitStackedQuery.matches;

        if (isStacked) {
          clearDesktopStyles();
          content.classList.add('is-interactive');
          layout = { isStacked: true };
          return;
        }

        const W = window.innerWidth;
        const H = window.innerHeight;
        const aspect =
          img.naturalWidth && img.naturalHeight
            ? img.naturalWidth / img.naturalHeight
            : 2 / 3;
        const imgBaseW = W;
        const imgBaseH = W / aspect;

        const startRightInset = 0;
        const W0 = Math.max(W - startRightInset, 100);
        const endW = Math.min(W * 0.46875, H * 0.835);
        const endRightInset = Math.max(W - endW, 0);
        const startBottomInset = 0;
        const endBottomInset = 0;
        const scale0 = Math.max(W0 / imgBaseW, H / imgBaseH) * 1.01;
        const x0 = 0;
        const y0 = -(imgBaseH * scale0 - H) * 0.44;
        const scale1 = Math.max((endW / 0.84) / imgBaseW, (H / 0.675) / imgBaseH);
        const x1 = -(imgBaseW * scale1 - endW) * 0.75;
        const y1 = -(imgBaseH * scale1 - H) * 0.51;

        block6.style.setProperty('--b6-img-w', `${endW.toFixed(1)}px`);
        block6.style.setProperty('--b6-img-h', `${H.toFixed(1)}px`);

        layout = {
          isStacked: false,
          startRightInset,
          endRightInset,
          startBottomInset,
          endBottomInset,
          scale0,
          scale1,
          x0,
          y0,
          x1,
          y1,
        };
      };

      const getScrollProgress = () => {
        if (layout && layout.isStacked) return 0;
        const rect = block6.getBoundingClientRect();
        const scrollable = block6.offsetHeight - window.innerHeight;
        if (scrollable <= 0) return 0;
        return clamp01(-rect.top / scrollable);
      };

      const renderBlock6 = (p) => {
        if (!layout) computeLayout();

        if (layout.isStacked) {
          if (reducedMotionQuery.matches) {
            img.style.transform = '';
            return;
          }
          const s = lerp(1.08, 1.0, easeOutCubic(getViewportRevealProgress(frame)));
          img.style.transform = `scale(${s.toFixed(4)})`;
          return;
        }

        const effectiveP = reducedMotionQuery.matches ? 1 : p;
        const resizeT = easeInOutCubic(clamp01((effectiveP - 0.05) / 0.55));
        const textT = easeOutCubic(clamp01((effectiveP - 0.46) / 0.32));

        const curRight = lerp(layout.startRightInset, layout.endRightInset, resizeT);
        const curBottom = lerp(layout.startBottomInset, layout.endBottomInset, resizeT);
        const curScale = lerp(layout.scale0, layout.scale1, resizeT);
        const curX = lerp(layout.x0, layout.x1, resizeT);
        const curY = lerp(layout.y0, layout.y1, resizeT);

        frame.style.clipPath = `inset(0px ${curRight.toFixed(2)}px ${curBottom.toFixed(2)}px 0px)`;
        img.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) scale(${curScale.toFixed(5)})`;

        content.style.opacity = textT.toFixed(4);
        content.style.transform = `translate3d(${((1 - textT) * 42).toFixed(2)}px, 0, 0)`;
        content.classList.toggle('is-interactive', textT > 0.25);
      };

      const tick = () => {
        if (layout && layout.isStacked) {
          renderBlock6(0);
          rafId = null;
          return;
        }

        const diff = targetProgress - currentProgress;
        if (reducedMotionQuery.matches || Math.abs(diff) < 0.0004) {
          currentProgress = targetProgress;
          renderBlock6(currentProgress);
          rafId = null;
          return;
        }

        currentProgress += diff * 0.22;
        renderBlock6(currentProgress);
        rafId = requestAnimationFrame(tick);
      };

      const requestTick = () => {
        if (layout && layout.isStacked) {
          if (rafId === null) {
            rafId = requestAnimationFrame(() => {
              rafId = null;
              renderBlock6(0);
            });
          }
          return;
        }

        targetProgress = getScrollProgress();
        if (rafId === null) {
          rafId = requestAnimationFrame(tick);
        }
      };

      const handleResize = () => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        computeLayout();
        targetProgress = getScrollProgress();
        currentProgress = targetProgress;
        renderBlock6(currentProgress);
      };

      computeLayout();
      targetProgress = getScrollProgress();
      currentProgress = targetProgress;
      renderBlock6(currentProgress);

      if (!img.complete) {
        img.addEventListener('load', handleResize, { once: true });
      }

      if (reducedMotionQuery.addEventListener) {
        reducedMotionQuery.addEventListener('change', handleResize);
      }

      window.addEventListener('scroll', requestTick, { passive: true });
      window.addEventListener('resize', handleResize, { passive: true });
    }
  }
}



initHeader();
initHeroSection();
initTextRevealSections();
initGallery();
initPatisserieSection();
initBistrotSection();
initCocktailSection();
initFlorenceSection();
