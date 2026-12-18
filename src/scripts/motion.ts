const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const revealTargets = document.querySelectorAll<HTMLElement>([
  '.portfolio-flow > .card:not(.hero, .projects, .certificates, .personal-pair)',
  '.personal-pair > section',
  '.projects > .card-heading',
  '.project-list > .project-item',
  '.projects > .repository-list',
  '.certificates > .card-heading',
  '.certificate-grid > li',
].join(', '));

if ('IntersectionObserver' in window && 'animate' in Element.prototype && !reduceMotion.matches) {
  const compact = matchMedia('(max-width: 700px)').matches;
  const pending = new Map<HTMLElement, Animation>();
  const running = new Map<HTMLElement, Animation>();
  let observer: IntersectionObserver;

  function showNow(card: HTMLElement) {
    observer.unobserve(card);
    const animation = pending.get(card) ?? running.get(card);
    pending.delete(card);
    running.delete(card);
    animation?.cancel();
  }

  observer = new IntersectionObserver(entries => {
    let order = 0;
    const entering = entries.filter(entry => entry.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top
        || a.boundingClientRect.left - b.boundingClientRect.left);

    for (const entry of entering) {
      const card = entry.target as HTMLElement;
      const animation = pending.get(card);
      if (!animation) continue;
      if (reduceMotion.matches || card.matches(':focus-within') || entry.boundingClientRect.bottom <= 0) {
        showNow(card);
        continue;
      }
      observer.unobserve(card);
      pending.delete(card);
      running.set(card, animation);
      // Keep the delay short even when fast scrolling reveals several cards.
      animation.effect?.updateTiming({ delay: compact ? 0 : Math.min(order++ * 65, 195) });
      card.dataset.arrived = '';
      animation.play();
    }
  }, { rootMargin: '0px 0px -14px 0px' });

  // Leave the first screen and deep-linked content readable on arrival.
  const belowViewport = Array.from(revealTargets)
    .filter(card => card.getBoundingClientRect().top > window.innerHeight);

  for (const card of belowViewport) {
    const animation = card.animate(
      [{ opacity: 0, translate: compact ? '0 22px' : '0 32px' }, { opacity: 1, translate: '0 0' }],
      { duration: compact ? 540 : 660, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' },
    );
    animation.pause();
    animation.currentTime = 0;
    animation.onfinish = () => {
      if (running.get(card) === animation) running.delete(card);
    };
    pending.set(card, animation);
    observer.observe(card);
  }

  // Keyboard navigation should never land on a card waiting to appear.
  document.addEventListener('focusin', event => {
    if (!(event.target instanceof Element)) return;
    for (const card of [...pending.keys(), ...running.keys()]) {
      if (card.contains(event.target)) showNow(card);
    }
  });
  reduceMotion.addEventListener('change', () => {
    if (!reduceMotion.matches) return;
    observer.disconnect();
    for (const card of [...pending.keys(), ...running.keys()]) showNow(card);
  });
}

document.querySelectorAll<HTMLElement>('.hero, .orbit-map').forEach(card => {
  let frame = 0;
  card.addEventListener('pointermove', event => {
    if (!finePointer.matches || reduceMotion.matches || event.pointerType === 'touch') return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      card.style.setProperty('--light-x', `${x * 100}%`);
      card.style.setProperty('--light-y', `${y * 100}%`);
      card.style.setProperty('--drift-x', `${(x - .5) * 18}px`);
      card.style.setProperty('--drift-y', `${(y - .5) * 12}px`);
      card.dataset.lit = '';
    });
  }, { passive: true });
  const reset = () => {
    cancelAnimationFrame(frame);
    delete card.dataset.lit;
    card.style.removeProperty('--drift-x');
    card.style.removeProperty('--drift-y');
  };
  card.addEventListener('pointerleave', reset);
  reduceMotion.addEventListener('change', reset);
});
