(function () {
  const rawPhotos = Array.isArray(window.ALBUM_PHOTOS)
    ? window.ALBUM_PHOTOS.filter((src) => typeof src === 'string' && !src.includes('TU_FOTO_'))
    : [];

  const items = rawPhotos.map((src) => {
    const hasThumbs = src.includes('/thumbs/');
    const thumb = hasThumbs
      ? src
      : (() => {
          const parts = src.split('/');
          const file = parts.pop();
          return `${parts.join('/')}/thumbs/${file}`;
        })();
    const full = hasThumbs ? src.replace('/thumbs/', '/') : src;
    return { full, thumb };
  });

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // --- Menú hamburguesa con animación de despliegue ---
  const menuToggle = document.getElementById('menu-toggle');
  const navDrawer = document.getElementById('nav-drawer');
  const navBackdrop = document.getElementById('nav-backdrop');

  function setMenuState(open) {
    if (!menuToggle || !navDrawer || !navBackdrop) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    navDrawer.classList.toggle('is-open', open);
    navDrawer.hidden = !open;
    navBackdrop.classList.toggle('is-open', open);
    navBackdrop.hidden = !open;
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuState(!isOpen);
    });
  }

  if (navBackdrop) {
    navBackdrop.addEventListener('click', () => setMenuState(false));
  }

  // --- Preloader HUD: mínimo 4s + espera de miniaturas iniciales (con tope) ---
  const preloader = document.getElementById('dabre-preloader');
  const skipBtn = document.getElementById('skip-preloader');
  const progressBar = document.querySelector('.hud-progress-bar');
  const progressFill = document.getElementById('hud-progress-fill');
  const pctEl = document.getElementById('hud-pct');
  const statusEl = document.getElementById('hud-status');
  const timecodeEl = document.getElementById('hud-timecode');

  const MIN_DURATION_MS = 4000;
  const MAX_WAIT_MS = 12000;

  const stages = [
    'Calibrando sensor y matriz RAW...',
    'Sincronizando columnas GSAP...',
    'Cargando perfiles rubí y oro DABRE...',
    'Listo para revelar galería.'
  ];

  let preloaderClosed = false;
  let preloaderInterval = null;
  let imagesReady = false;
  let maxWaitTimer = null;

  function preloadUrl(url) {
    return new Promise((resolve) => {
      if (!url) return resolve();
      const img = new Image();
      img.decoding = 'async';
      img.onload = resolve;
      img.onerror = resolve;
      img.src = url;
    });
  }

  function closePreloader() {
    if (!preloader || preloaderClosed) return;
    preloaderClosed = true;
    if (preloaderInterval) window.clearInterval(preloaderInterval);
    if (maxWaitTimer) window.clearTimeout(maxWaitTimer);

    if (progressFill) progressFill.style.width = '100%';
    if (progressBar) progressBar.setAttribute('aria-valuenow', '100');
    if (pctEl) pctEl.textContent = '100%';
    if (statusEl) statusEl.textContent = stages[stages.length - 1];

    preloader.classList.add('is-flashing');
    window.setTimeout(() => {
      preloader.classList.add('is-done');
      window.setTimeout(() => {
        preloader.hidden = true;
      }, 600);
    }, 180);
  }

  // --- Carrusel GSAP con mezcla aleatoria, thumbs y zoom cerrable ---
  let currentImg = undefined;
  const currentImgProps = { x: 0, y: 0 };
  let isZooming = false;
  let column = -1;
  let delayedPlay;

  function getBoxScale() {
    const w = document.querySelector('.main')?.clientWidth || window.innerWidth;
    if (w < 460) return 0.52;
    if (w < 768) return 0.72;
    return 0.95;
  }

  const carouselPool = shuffleArray(items);
  const $mainBoxes = $('.mainBoxes');

  if ($mainBoxes.length && typeof gsap !== 'undefined' && carouselPool.length) {
    for (let i = 0; i < 12; i++) {
      if (i % 4 === 0) column++;

      const b = document.createElement('div');
      const item = carouselPool[i % carouselPool.length];
      b.dataset.fullUrl = item.full;
      b.dataset.thumbUrl = item.thumb;
      $mainBoxes.append(b);

      gsap.set(b, {
        attr: { id: 'b' + i, class: 'photoBox pb-col' + column },
        backgroundImage: `url("${item.thumb}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        overflow: 'hidden',
        x: [0, 195, 390][column],
        width: 400,
        height: 640,
        borderRadius: 20,
        scale: 0.5,
        zIndex: 1
      });

      b.tl = gsap.timeline({ paused: true, repeat: -1 })
        .fromTo(
          b,
          { y: [-520, 680, 680][column], rotation: -0.05 },
          { duration: [40, 35, 26][column], y: [680, -520, -520][column], rotation: 0.05, ease: 'none' }
        )
        .progress((i % 4) / 4);
    }
  }

  if (preloader) {
    const startTime = Date.now();

    // Precarga las miniaturas del carrusel (12) + primeras 12 de la galería
    const thumbUrlsToWait = Array.from(
      new Set([
        ...carouselPool.slice(0, 12).map((x) => x.thumb),
        ...items.slice(0, 12).map((x) => x.thumb)
      ])
    );

    if (!thumbUrlsToWait.length) {
      imagesReady = true;
    } else {
      Promise.all(thumbUrlsToWait.map(preloadUrl)).then(() => {
        imagesReady = true;
      });
    }

    maxWaitTimer = window.setTimeout(() => {
      imagesReady = true;
      if (Date.now() - startTime >= MIN_DURATION_MS) {
        closePreloader();
      }
    }, MAX_WAIT_MS);

    preloaderInterval = window.setInterval(() => {
      if (preloaderClosed) return;
      const elapsed = Date.now() - startTime;
      const timePct = Math.min(100, (elapsed / MIN_DURATION_MS) * 100);
      // Si ya pasaron los 4s pero faltan fotos, no clava la barra en 100% hasta cerrar
      const pct = imagesReady ? Math.min(100, Math.round(timePct)) : Math.min(92, Math.round(timePct * 0.92));

      if (progressFill) progressFill.style.width = `${pct}%`;
      if (progressBar) progressBar.setAttribute('aria-valuenow', String(pct));
      if (pctEl) pctEl.textContent = `${pct}%`;

      if (statusEl) {
        if (elapsed >= MIN_DURATION_MS && !imagesReady) {
          statusEl.textContent = 'Finalizando carga de miniaturas...';
        } else {
          const stageIdx = Math.min(stages.length - 1, Math.floor((pct / 100) * stages.length));
          statusEl.textContent = stages[stageIdx];
        }
      }

      if (timecodeEl) {
        const cs = Math.floor((elapsed % 1000) / 10);
        const sec = Math.floor(elapsed / 1000);
        const mm = String(Math.floor(sec / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        timecodeEl.textContent = `00:${mm}:${ss}:${String(cs).padStart(2, '0')}`;
      }

      if (elapsed >= MIN_DURATION_MS && imagesReady) {
        closePreloader();
      }
    }, 50);
  }

  if (skipBtn) {
    skipBtn.addEventListener('click', closePreloader);
  }

  function pauseBoxes(boxEl) {
    let classStr = 'pb-col0';
    if ($(boxEl).hasClass('pb-col1')) classStr = 'pb-col1';
    if ($(boxEl).hasClass('pb-col2')) classStr = 'pb-col2';

    const children = $('.mainBoxes').children();
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if ($(child).hasClass(classStr)) {
        gsap.to(child.tl, { timeScale: 0, ease: 'sine' });
      }
    }
  }

  function playBoxes() {
    const children = $('.mainBoxes').children();
    for (let i = 0; i < children.length; i++) {
      const tl = children[i].tl;
      if (!tl) continue;
      tl.play();
      gsap.to(tl, { duration: 0.4, timeScale: 1, ease: 'sine.in', overwrite: true });
    }
  }

  function closeZoomedBox() {
    if (!currentImg || isZooming) return;
    isZooming = true;
    gsap.delayedCall(0.8, () => { isZooming = false; });

    const targetBox = currentImg;
    const thumbUrl = targetBox.dataset.thumbUrl;

    gsap.killTweensOf('.mainBoxes');
    gsap.set('.mainClose', { pointerEvents: 'none' });

    gsap.timeline({
      defaults: { ease: 'expo.inOut' },
      onComplete: () => {
        if (thumbUrl) gsap.set(targetBox, { backgroundImage: `url("${thumbUrl}")` });
        gsap.set(targetBox, { zIndex: 1, clearProps: 'top' });
        playBoxes();
      }
    })
      .to('.mainClose', { duration: 0.15, autoAlpha: 0, overwrite: true }, 0)
      .to('.mainBoxes', {
        duration: 0.5,
        scale: getBoxScale(),
        left: '50%',
        xPercent: -50,
        width: 820,
        rotationX: 12,
        rotationY: -10,
        rotationZ: 6,
        overwrite: true
      }, 0)
      .to('.photoBox', { duration: 0.6, opacity: 1, ease: 'power4.inOut' }, 0)
      .to(targetBox, {
        duration: 0.6,
        width: 400,
        height: 640,
        borderRadius: 20,
        x: currentImgProps.x,
        y: currentImgProps.y,
        scale: 0.5,
        rotation: 0
      }, 0);

    currentImg = undefined;
  }

  // --- Galería inferior (thumbs B&N -> Color en orden aleatorio) + Visor original ---
  const galleryEl = document.getElementById('album-gallery');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCaption = document.getElementById('lb-caption');
  const lbCounter = document.getElementById('lb-counter');
  const lbClose = document.getElementById('lb-close');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');
  const lbDownload = document.getElementById('lb-download');
  const lbShare = document.getElementById('lb-share');
  const shareWa = document.getElementById('share-wa');
  const shareFb = document.getElementById('share-fb');
  const shareTg = document.getElementById('share-tg');
  const shareX = document.getElementById('share-x');

  const albumSlug = document.body.dataset.album || 'zaira';
  const albumTitle = document.body.dataset.albumTitle || 'Álbum Fotográfico';
  const galleryItems = shuffleArray(items);
  let activeIndex = 0;

  function renderLightbox(index) {
    if (!galleryItems.length) return;
    activeIndex = (index + galleryItems.length) % galleryItems.length;
    const item = galleryItems[activeIndex];
    const absUrl = new URL(item.full, window.location.href).href;
    const fileName = item.full.split('/').pop() || `foto-${activeIndex + 1}.jpg`;
    const shareText = `${albumTitle} — Foto ${activeIndex + 1} por Daniel Videla (DABRE Digital)`;

    if (lbImg) {
      lbImg.src = item.full;
      lbImg.alt = `${albumTitle} — Foto ${activeIndex + 1}`;
    }
    if (lbCaption) {
      lbCaption.textContent = `${albumTitle} — DABRE Digital (Daniel Videla)`;
    }
    if (lbCounter) {
      lbCounter.textContent = `${activeIndex + 1} / ${galleryItems.length}`;
    }
    if (lbDownload) {
      lbDownload.href = item.full;
      lbDownload.setAttribute('download', fileName);
    }

    const encUrl = encodeURIComponent(absUrl);
    const encText = encodeURIComponent(shareText);

    if (shareWa) shareWa.href = `https://wa.me/?text=${encText}%20${encUrl}`;
    if (shareFb) shareFb.href = `https://www.facebook.com/sharer/sharer.php?u=${encUrl}`;
    if (shareTg) shareTg.href = `https://t.me/share/url?url=${encUrl}&text=${encText}`;
    if (shareX) shareX.href = `https://twitter.com/intent/tweet?url=${encUrl}&text=${encText}`;
  }

  function openLightbox(index) {
    if (!lightbox || !galleryItems.length) return;
    renderLightbox(index);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
  }

  if (galleryEl) {
    galleryEl.innerHTML = '';
    if (!galleryItems.length) {
      galleryEl.innerHTML = '<p style="color:rgba(255,255,255,0.7)">Agregá las rutas reales de tus fotos en <code>window.ALBUM_PHOTOS</code>.</p>';
    } else {
      galleryItems.forEach((item, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gallery-thumb';
        btn.setAttribute('aria-label', `Abrir foto ${idx + 1} de ${albumTitle}`);

        const img = document.createElement('img');
        img.src = item.thumb;
        img.alt = `${albumTitle} — Foto ${idx + 1} por Daniel Videla`;
        img.loading = 'lazy';
        img.onerror = function () {
          if (img.dataset.fallbackDone) return;
          img.dataset.fallbackDone = '1';
          img.src = item.full;
        };

        btn.appendChild(img);
        btn.addEventListener('click', () => openLightbox(idx));
        galleryEl.appendChild(btn);
      });
    }
  }

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => renderLightbox(activeIndex - 1));
  if (lbNext) lbNext.addEventListener('click', () => renderLightbox(activeIndex + 1));

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    let touchStartX = 0;
    lightbox.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });

    lightbox.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) {
        renderLightbox(dx < 0 ? activeIndex + 1 : activeIndex - 1);
      }
    }, { passive: true });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setMenuState(false);
      closeZoomedBox();
      if (lightbox && !lightbox.hidden) closeLightbox();
    }
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'ArrowLeft') renderLightbox(activeIndex - 1);
    if (e.key === 'ArrowRight') renderLightbox(activeIndex + 1);
  });

  // --- Compartir archivo original en Android/móviles + fallback ---
  async function shareCurrentPhoto() {
    if (!galleryItems.length) return;
    const item = galleryItems[activeIndex];
    const photoUrl = new URL(item.full, window.location.href).href;
    const title = `${albumTitle} — Foto ${activeIndex + 1}`;
    const text = `Foto ${activeIndex + 1} de ${albumTitle} — Fotografía por Daniel Videla (DABRE Digital).`;

    if (navigator.share) {
      try {
        const res = await fetch(photoUrl);
        if (res.ok) {
          const blob = await res.blob();
          const ext = blob.type.includes('png') ? 'png' : 'jpg';
          const file = new File([blob], `zaira-${albumSlug}-${activeIndex + 1}.${ext}`, { type: blob.type || 'image/jpeg' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title, text, files: [file] });
            return;
          }
        }
        await navigator.share({ title, text, url: photoUrl });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(photoUrl);
      window.alert('Enlace de la foto copiado al portapapeles.');
    } catch (_) {
      window.prompt('Copiá el enlace de la foto:', photoUrl);
    }
  }

  if (lbShare) {
    lbShare.addEventListener('click', shareCurrentPhoto);
  }

  // --- GSAP init ---
  function initCarouselGsap() {
    if (typeof gsap === 'undefined' || !$('.mainBoxes').length || !carouselPool.length) return;

    gsap.timeline({ onStart: playBoxes })
      .set('.main', { perspective: 800 })
      .set('.photoBox', { opacity: 1, cursor: 'pointer' })
      .set('.mainBoxes', {
        left: '50%',
        xPercent: -50,
        width: 820,
        scale: getBoxScale(),
        rotationX: 12,
        rotationY: -10,
        rotationZ: 6
      })
      .set('.mainClose', { autoAlpha: 0, width: 60, height: 60, left: 'auto', right: 16, top: 16, zIndex: 999, pointerEvents: 'none' })
      .fromTo('.main', { autoAlpha: 0 }, { duration: 0.6, ease: 'power2.inOut', autoAlpha: 1 }, 0.2);

    $('.mainClose').on('click', function (e) {
      e.stopPropagation();
      closeZoomedBox();
    });

    $('.photoBox').on('mouseenter', function (e) {
      if (currentImg) return;
      if (delayedPlay) delayedPlay.kill();
      pauseBoxes(e.currentTarget);
      const _t = e.currentTarget;
      gsap.to('.photoBox', { duration: 0.2, overwrite: 'auto', opacity: (i, t) => (t === _t ? 1 : 0.33) });
      gsap.fromTo(_t, { zIndex: 100 }, { duration: 0.2, scale: 0.62, overwrite: 'auto', ease: 'power3' });
    });

    $('.photoBox').on('mouseleave', function (e) {
      if (currentImg) return;
      const _t = e.currentTarget;
      if (gsap.getProperty(_t, 'scale') > 0.62) {
        delayedPlay = gsap.delayedCall(0.3, playBoxes);
      } else {
        playBoxes();
      }
      gsap.timeline()
        .set(_t, { zIndex: 1 })
        .to(_t, { duration: 0.3, scale: 0.5, overwrite: 'auto', ease: 'expo' }, 0)
        .to('.photoBox', { duration: 0.5, opacity: 1, ease: 'power2.inOut' }, 0);
    });

    $('.photoBox').on('click', function (e) {
      if (isZooming) return;
      isZooming = true;
      gsap.delayedCall(0.8, () => { isZooming = false; });

      if (currentImg) {
        closeZoomedBox();
      } else {
        pauseBoxes(e.currentTarget);
        currentImg = e.currentTarget;
        currentImgProps.x = gsap.getProperty(currentImg, 'x');
        currentImgProps.y = gsap.getProperty(currentImg, 'y');

        const fullUrl = currentImg.dataset.fullUrl;
        if (fullUrl) {
          gsap.set(currentImg, { backgroundImage: `url("${fullUrl}")` });
        }

        gsap.set('.mainClose', { zIndex: 999, pointerEvents: 'auto' });

        gsap.timeline({ defaults: { duration: 0.6, ease: 'expo.inOut' } })
          .set(currentImg, { zIndex: 100 })
          .fromTo('.mainClose', { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'power3.out' }, 0.1)
          .to('.photoBox', { opacity: 0 }, 0)
          .to(currentImg, { width: '100%', height: '100%', borderRadius: 0, x: 0, top: 0, y: 0, scale: 1, opacity: 1 }, 0)
          .to('.mainBoxes', { duration: 0.5, left: '50%', xPercent: -50, width: '100%', scale: 1, rotationX: 0, rotationY: 0, rotationZ: 0 }, 0.15)
          .to('.mainBoxes', { duration: 5, scale: 1.06, rotation: 0.05, ease: 'none' }, 0.65);
      }
    });

    window.addEventListener('resize', () => {
      if (!currentImg) {
        gsap.set('.mainBoxes', { scale: getBoxScale() });
      }
    });
  }

  if (document.readyState === 'complete') {
    initCarouselGsap();
  } else {
    window.addEventListener('load', initCarouselGsap, { once: true });
  }
})();
