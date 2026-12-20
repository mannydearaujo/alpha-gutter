(() => {
  const id = name => document.getElementById(name);
  const sheet = id('rs');
  const rows = id('rs-rows');
  const attached = id('rs-attached');
  const status = id('rs-status');
  const manual = id('rs-manual');
  const quote = id('qform');
  const fields = ['town', 'size', 'finish', 'speed', 'needed', 'protection', 'downspouts', 'corners', 'hardware'];
  // Keep these optional controls in sync with the original quote fields in both directions.
  for (const key of fields) {
    const source = id('f-' + key);
    const label = document.createElement('label');
    label.textContent = source.labels[0].textContent;
    const input = source.cloneNode(true);
    input.id = 'rs-' + key;
    input.removeAttribute('name');
    input.value = source.value;
    input.addEventListener('input', () => {
      source.value = input.value;
      source.dispatchEvent(new Event('input', {bubbles: true}));
    });
    source.addEventListener('input', () => { input.value = source.value; clearMessage(); });
    label.append(input);
    id(['size', 'finish'].includes(key) ? 'rs-material' : 'rs-fields').append(label);
  }

  function clearMessage() {
    manual.hidden = true;
    status.textContent = '';
  }

  function addRow() {
    const row = id('rs-line').content.firstElementChild.cloneNode(true);
    rows.append(row);
    row.querySelector('button').onclick = () => {
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      if (!next) addRow();
      update();
      (next || rows.firstElementChild).querySelector('input').focus();
    };
    return row;
  }

  const measure = n => Math.floor(n / 12) + ' ft' + (n % 12 ? ' ' + n % 12 + ' in' : '');
  const example = id('rs-example').cloneNode(true);
  function diagram(runs, longest) {
    const box = id('rs-example');
    if (!runs.length) {
      box.replaceChildren(...example.cloneNode(true).childNodes);
      return;
    }
    const title = document.createElement('h3');
    title.textContent = 'Your cut list';
    const chart = document.createElement('div');
    chart.className = 'run-lengths';
    for (const {name, quantity, length} of runs) {
      const line = document.createElement('div');
      const bar = document.createElement('span');
      bar.style.width = length / longest * 100 + '%';
      line.append(name, bar, quantity + ' × ' + measure(length));
      chart.append(line);
    }
    const note = document.createElement('p');
    note.textContent = 'Your longest piece is ' + measure(longest) + '. Each line shows one piece at that length.';
    box.replaceChildren(title, chart, note);
  }

  function update() {
    clearMessage();
    let count = 0, total = 0, longest = 0, error;
    const runs = [];
    Array.from(rows.children).forEach((row, i) => {
      const [label, qty, ft, inch] = row.querySelectorAll('input');
      label.placeholder = ['Front', 'Back', 'Garage'][i] || 'Run ' + (i + 1);
      for (const el of row.children) {
        el.setAttribute('aria-label', el.getAttribute('aria-label').split(',')[0] + ', row ' + (i + 1));
        el.removeAttribute('aria-invalid');
      }
      const name = label.value.trim();
      if (!name && !ft.value && !inch.value && (!qty.value || qty.value === '1')) return;
      const length = Number(ft.value) * 12 + Number(inch.value);
      function invalid(input, message) {
        input.setAttribute('aria-invalid', 'true');
        if (!error) error = {input, message: 'Row ' + (i + 1) + '. ' + message};
      }
      if (!/^\d{1,4}$/.test(qty.value) || !Number(qty.value)) return invalid(qty, 'Enter a quantity from 1 to 9999.');
      if (!/^\d{0,5}$/.test(ft.value)) return invalid(ft, 'Use whole feet and enter inches separately.');
      if (!/^\d{0,2}$/.test(inch.value) || Number(inch.value) > 11) return invalid(inch, 'Enter 0 through 11 inches.');
      if (!length) return invalid(ft, 'Enter a length in feet or inches.');
      count += Number(qty.value);
      total += length * Number(qty.value);
      longest = Math.max(longest, length);
      runs.push({name: name || 'Run ' + (i + 1), quantity: Number(qty.value), length});
    });
    id('rs-pending').hidden = !attached.hidden || (!count && !error);
    id('rs-count').textContent = error ? '—' : count;
    id('rs-total').textContent = error ? '—' : measure(total);
    id('rs-long').textContent = error ? '—' : measure(longest);
    if (error) status.textContent = error.message;
    if (!count && !error) error = {input: rows.querySelectorAll('input')[2], message: 'Add at least one run length.'};
    diagram(error ? [] : runs, longest);
    const list = runs.map(run => run.name + ' — ' + run.quantity + ' × ' + measure(run.length));
    list.push(count + (count === 1 ? ' piece' : ' pieces') + ' · ' + measure(total) + ' total', 'Longest run — ' + measure(longest));
    const text = list.join('\n');
    attached.querySelector('pre').textContent = error ? error.message : text;
    return {text, error};
  }

  function validSheet() {
    const {text, error} = update();
    if (!error) return text;
    const runPanel = sheet.closest('[data-panel]');
    if (runPanel) runPanel.hidden = false;
    error.input.focus();
    status.textContent = error.message;
  }

  id('rs-add').onclick = () => {
    const row = addRow();
    update();
    row.querySelector('input').focus();
  };
  sheet.addEventListener('input', update);
  id('rs-quote').onclick = () => {
    if (!validSheet()) return;
    const panel = quote.closest('[data-panel]');
    if (panel) {
      panel.hidden = false;
      panel.opener = id('rs-quote');
    }
    attached.hidden = false;
    id('rs-pending').hidden = true;
    if (id('f-speed').value || fields.slice(5).some(key => id('f-' + key).value)) {
      quote.querySelector('.run-options').open = true;
    }
    window.alphaTrackLead?.('quote_request_click', 'run sheet');
    id('f-name').focus({preventScroll: true});
    quote.scrollIntoView({block: 'start'});
  };
  id('rs-remove').onclick = () => {
    attached.hidden = true;
    update();
    id('f-details').focus();
  };
  quote.addEventListener('submit', e => {
    if (!attached.hidden && !validSheet()) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  function shareText() {
    const text = validSheet();
    if (!text) return;
    const lines = ['Gutter quote', text];
    for (const key of fields) {
      const field = id('f-' + key);
      if (field.value.trim() && !(key === 'size' && !field.selectedIndex)) {
        lines.push(field.labels[0].textContent + ' — ' + field.value.trim());
      }
    }
    return lines.join('\n');
  }
  function showManual(text, message) {
    status.textContent = message;
    manual.value = text;
    manual.hidden = false;
    manual.focus();
    manual.select();
  }
  id('rs-copy').onclick = async () => {
    const text = shareText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Run sheet copied.';
    } catch {
      showManual(text, 'Select and copy your run sheet below.');
    }
  };
  id('rs-text').onclick = () => {
    const text = shareText();
    if (!text) return;
    const body = encodeURIComponent(text);
    if (body.length > 1600) return showManual(text, 'Long list. Copy it into a text to 508-496-5173 or add it to your quote.');
    window.alphaTrackLead?.('sms_tap', 'run sheet');
    window.location.href = 'sms:+15084965173?&body=' + body;
  };
  id('rs-print').onclick = () => {
    const text = shareText();
    if (!text) return;
    const page = document.createElement('div');
    page.id = 'rs-paper';
    page.textContent = 'Alpha Seamless Gutter   /   508-496-5173\n\n' + text;
    document.body.append(page);
    window.addEventListener('afterprint', () => page.remove(), {once: true});
    window.print();
  };

  addRow();
  addRow();
  update();
  document.querySelector('.run-sheet .example').hidden = true;
  sheet.hidden = false;
  if ('IntersectionObserver' in window) {
    const bar = document.querySelector('.mobile-bar');
    new IntersectionObserver(([entry]) => {
      bar.classList.toggle('using-sheet', entry.isIntersecting);
    }, {rootMargin: '-75px 0px -55px'}).observe(sheet);
  }
})();
