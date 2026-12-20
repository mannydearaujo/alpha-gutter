(() => {
  const field = document.getElementById('town-filter');
  const clear = document.getElementById('reset-filter');
  const job = document.getElementById('q-town');
  const status = document.getElementById('matches');
  const original = status.textContent;
  const blocks = [...document.querySelectorAll('#regions .region-block')];
  const normalize = text => text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const groups = blocks.map(block => {
    const nearby = block.querySelector('.coverage-list');
    const names = nearby ? nearby.textContent.split(':')[1].trim().replace(/\.$/, '').split(/, (?:and )?/) : [];
    return {block, nearby, names, cards: [...block.querySelectorAll('.town-card')]};
  });

  function filter() {
    const query = normalize(field.value.trim().replace(/,?\s+(MA|Massachusetts)$/i, ''));
    const listed = new Set();
    const confirmedOnly = new Set();
    for (const {block, cards, nearby, names} of groups) {
      let visible = false;
      for (const card of cards) {
        card.hidden = !normalize(card.textContent).includes(query);
        if (!card.hidden) {
          listed.add(card.textContent);
          visible = true;
        }
      }
      const matches = names.filter(name => normalize(name).includes(query));
      if (nearby) {
        nearby.hidden = !matches.length;
        if (matches.length) {
          nearby.lastChild.textContent = ' ' + matches.join(', ') + '.';
          matches.forEach(name => confirmedOnly.add(name));
        }
      }
      block.hidden = !visible && !matches.length;
    }
    clear.disabled = !field.value;
    if (!query) status.textContent = original;
    else if (/\d/.test(query)) status.textContent = 'Alpha checks ZIP codes against the truck schedule. Request a route check below.';
    else if (listed.size) status.textContent = listed.size + (listed.size === 1 ? ' town listed.' : ' towns listed.') + ' Select a town for details. Delivery times need confirmation.';
    else if (confirmedOnly.size) status.textContent = 'Nearby coverage needs confirmation. Send the job town and ZIP to check the route.';
    else status.textContent = 'Town missing? Send your town and ZIP so Alpha can check the route.';
  }

  function reset() {
    field.value = '';
    filter();
  }
  clear.addEventListener('click', () => { reset(); field.focus(); });
  field.addEventListener('input', filter);
  document.querySelector('.region-nav').addEventListener('click', event => {
    if (event.target.closest('a')) reset();
  });
  window.addEventListener('hashchange', () => {
    if (blocks.some(block => '#' + block.id === location.hash)) reset();
  });
  let lastPrefill = '';
  document.getElementById('ask-route').addEventListener('click', () => {
    if (!job.value || job.value === lastPrefill) {
      job.value = field.value.trim();
      lastPrefill = job.value;
    }
  });
  document.getElementById('filter-tools').hidden = false;
  window.addEventListener('pageshow', filter);
  filter();
})();
