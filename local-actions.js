(() => {
  if (!('IntersectionObserver' in window)) return;
  const bar = document.querySelector('.mobile-bar');
  const actions = document.querySelector('.order-actions');
  const observer = new IntersectionObserver(([entry]) => {
    bar.classList.toggle('hero-visible', entry.intersectionRatio >= 0.9);
  }, { threshold: [0, 0.9], rootMargin: '-72px 0px 0px' });
  observer.observe(actions);
})();
