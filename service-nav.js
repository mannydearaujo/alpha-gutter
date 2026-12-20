(() => {
  const button = document.getElementById('burger');
  const menu = document.getElementById('nav');
  const header = button.closest('header');
  function toggle(open) {
    menu.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  button.addEventListener('click', () => toggle(!menu.classList.contains('open')));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      toggle(false);
      button.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) toggle(false);
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target) && event.target !== button) toggle(false);
  });
  matchMedia('(max-width: 940px)').addEventListener('change', () => toggle(false));
  header.classList.add('collapsible');
})();
