export function mountPhotoViewer(dialog: HTMLDialogElement) {
  if (typeof dialog.showModal !== 'function') return;
  const title = dialog.querySelector<HTMLElement>('#viewer-title');
  const stage = dialog.querySelector<HTMLElement>('.viewer-stage');
  const image = stage?.querySelector('img');
  const caption = dialog.querySelector<HTMLElement>('.viewer-caption');
  const controls = dialog.querySelector<HTMLElement>('.viewer-controls');
  const options = dialog.querySelector<HTMLElement>('.viewer-options');
  if (!title || !stage || !image || !caption || !controls || !options) return;

  let photos: { url: string; alt: string; label: string }[] = [];
  let opener: HTMLAnchorElement | undefined;
  let current = 0;
  let swipe: { x: number; y: number; id: number } | undefined;

  function show(index: number) {
    if (!photos.length) return;
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    image!.alt = photo.alt;
    image!.src = photo.url;
    caption!.textContent = photos.length > 1 ? `${photo.label} · ${current + 1} de ${photos.length}` : photo.label;
    Array.from(options!.children).forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
  }

  document.querySelectorAll<HTMLAnchorElement>('[data-view-image]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const gallery = link.closest<HTMLElement>('[data-project-gallery]');
      if (!gallery) return;
      event.preventDefault();
      opener = link;
      const links = Array.from(gallery.querySelectorAll<HTMLAnchorElement>('[data-view-image]'));
      photos = links.map(item => ({ url: item.href, alt: item.querySelector('img')?.alt ?? '', label: item.dataset.imageLabel ?? '' }));
      title.textContent = gallery.dataset.projectGallery ?? 'Imágenes del proyecto';
      controls.hidden = photos.length < 2;
      options.replaceChildren(...photos.map(({ label }, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.addEventListener('click', () => show(i));
        return button;
      }));
      show(links.indexOf(link));
      dialog.showModal();
    });
  });
  dialog.querySelector('.viewer-prev')?.addEventListener('click', () => show(current - 1));
  dialog.querySelector('.viewer-next')?.addEventListener('click', () => show(current + 1));
  dialog.addEventListener('keydown', event => {
    const offsets: Record<string, number> = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: photos.length - 1 };
    if (photos.length < 2 || !Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    show(offsets[event.key]);
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    opener?.focus({ preventScroll: true });
    image.removeAttribute('src');
  });
  stage.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || photos.length < 2 || !event.isPrimary) return;
    swipe = { x: event.clientX, y: event.clientY, id: event.pointerId };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointerup', event => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener('lostpointercapture', () => { swipe = undefined; });
}
