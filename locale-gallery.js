(() => {
  const viewer = document.querySelector('.locale-viewer');
  const galleries = [...document.querySelectorAll('.locale-gallery')];
  if (!viewer || !galleries.length) return;

  const itemsIn = gallery => [...gallery.querySelectorAll('.gallery-thumb')].filter(item => item.querySelector('img'));
  const originalsIn = gallery => itemsIn(gallery).filter(item => !item.closest('figure[aria-hidden="true"]'));
  const photo = viewer.querySelector('.locale-viewer-photo');
  const caption = viewer.querySelector('.locale-viewer-caption');
  const count = viewer.querySelector('.locale-viewer-count');
  let activeItems = [];
  let current = 0;
  let trigger = null;
  let touchX = null;

  const show = index => {
    if (!activeItems.length) return;
    current = (index + activeItems.length) % activeItems.length;
    const item = activeItems[current];
    const image = item.querySelector('img');
    const src = item.dataset.full || image.currentSrc || image.getAttribute('src');
    if (src) photo.src = src;
    else photo.removeAttribute('src');
    photo.alt = image.alt;
    caption.textContent = item.dataset.caption || item.closest('figure')?.querySelector('figcaption')?.textContent?.trim() || image.alt;
    count.textContent = `${current + 1} / ${activeItems.length}`;
  };

  galleries.forEach(gallery => gallery.addEventListener('click', event => {
    const item = event.target.closest('.gallery-thumb');
    if (!item || !gallery.contains(item)) return;
    const index = itemsIn(gallery).indexOf(item);
    if (index < 0) return;
    activeItems = originalsIn(gallery);
    if (!activeItems.length) return;
    trigger = item;
    show(index);
    if (!viewer.open) viewer.showModal();
  }));

  viewer.querySelector('.locale-viewer-close').addEventListener('click', () => viewer.close());
  viewer.querySelector('.locale-viewer-prev').addEventListener('click', () => show(current - 1));
  viewer.querySelector('.locale-viewer-next').addEventListener('click', () => show(current + 1));

  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1); }
  });

  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });

  viewer.addEventListener('touchstart', event => {
    touchX = event.changedTouches[0].screenX;
  }, { passive: true });

  viewer.addEventListener('touchend', event => {
    if (touchX === null) return;
    const delta = event.changedTouches[0].screenX - touchX;
    if (Math.abs(delta) > 45) show(current + (delta < 0 ? 1 : -1));
    touchX = null;
  }, { passive: true });

  viewer.addEventListener('close', () => {
    photo.removeAttribute('src');
    trigger?.focus();
  });
})();
