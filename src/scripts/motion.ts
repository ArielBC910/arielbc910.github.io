const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const revealTargets = document.querySelectorAll<HTMLElement>(
  '.portfolio-flow > .card:not(.hero, .profile, .projects), .project-list > .project-item:not(.featured)',
);

if ('IntersectionObserver' in window && 'animate' in Element.prototype) {
  const seen = new WeakSet<Element>();
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!seen.has(target)) {
        seen.add(target);
        if (isIntersecting) observer.unobserve(target);
        continue;
      }
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (reduceMotion.matches || target.matches(':focus-within')) continue;
      if (target instanceof HTMLElement) target.dataset.arrived = '';
      target.animate(
        [{ opacity: .46, translate: '0 19px' }, { opacity: 1, translate: '0 0' }],
        { duration: 600, easing: 'cubic-bezier(.21,.72,.26,1)' },
      );
    }
  }, { threshold: .12 });

  revealTargets.forEach(target => observer.observe(target));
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
