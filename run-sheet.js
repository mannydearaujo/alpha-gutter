(() => {
  const id = name => document.getElementById(name);
  const sheet = id('rs');
  const rows = id('rs-rows');
  const attached = id('rs-attached');
  const status = id('rs-status');
  const manual = id('rs-manual');
  const quote = id('qform');
  const groups = {
    material: ['size'], custom: ['finish'], parts: ['downspouts23', 'downspouts34', 'elbows23', 'elbows34'],
    fields: ['corners', 'hardware'], delivery: ['speed', 'needed', 'details'],
    contact: ['name', 'phone', 'town'], extra: ['company', 'email', 'buyer', 'reply']
  };
  const fields = Object.values(groups).flat();
  for (const [group, keys] of Object.entries(groups)) {
    const container = id('rs-' + group);
    for (const key of keys) {
      const source = id('f-' + key);
      const input = source.cloneNode(true);
      input.id = 'rs-' + key;
      input.value = source.value;
      const title = key === 'details' ? 'Job notes' : source.labels[0].textContent;
      if (key === 'details') input.placeholder = 'Parking, truck access or mixed sizes';
      if (group === 'parts') {
        if (key.endsWith('23')) {
          const heading = document.createElement('strong');
          heading.textContent = key.startsWith('down') ? 'Downspouts (10 ft)' : 'Elbows';
          container.append(heading);
        }
        input.setAttribute('aria-label', title);
        input.placeholder = '0';
        container.append(input);
      } else {
        const label = document.createElement('label');
        label.append(title, input);
        container.append(label);
      }
      input.addEventListener('input', () => {
        source.value = input.value;
        source.dispatchEvent(new Event('input', {bubbles: true}));
      });
      source.addEventListener('input', () => {
        if (source.value !== input.value) input.value = source.value;
        if (key === 'size' || key === 'finish') renderChoices();
        clearMessage();
      });
    }
  }

  const choices = [];
  function choice(container, field, value, title, color) {
    const button = document.createElement('button');
    button.type = 'button';
    if (color) {
      const chip = document.createElement('span');
      chip.style.backgroundColor = color;
      button.append(chip);
    }
    button.append(title);
    button.onclick = () => {
      field.value = field.value === value ? (field === size ? size.options[0].value : '') : value;
      field.dispatchEvent(new Event('input', {bubbles: true}));
    };
    container.append(button);
    choices.push({button, field, value});
  }
  const size = id('rs-size'), finish = id('rs-finish');
  [...size.options].slice(1).forEach((o, i) => choice(id('rs-sizes'), size, o.value, ['5″ K-style','6″ K-style','Both'][i]));
  const samples = [...document.querySelectorAll('#colors .swatch')];
  const priority = ['White','Black','Almond','Charcoal','Musket Brown','Bronze'];
  const rank = el => priority.indexOf(el.textContent.trim()) < 0 ? 99 : priority.indexOf(el.textContent.trim());
  samples.sort((a,b) => rank(a) - rank(b)).forEach(el => {
    const name = el.textContent.trim();
    choice(id('rs-colors'), finish, name, name, el.firstElementChild.style.backgroundColor);
  });
  let expanded = false;
  function renderChoices() {
    let matched = false;
    for (const {button, field, value} of choices) {
      const active = field.value.trim().toLowerCase() === value.toLowerCase();
      button.setAttribute('aria-pressed', active);
      if (field === finish) {
        matched ||= active;
        button.hidden = !expanded && !active && !priority.includes(value);
      }
    }
    id('rs-custom').hidden = !expanded && (!finish.value || matched);
    id('rs-expand').textContent = expanded ? 'Show fewer' : 'All ' + samples.length + ' samples';
    id('rs-expand').setAttribute('aria-expanded', expanded);
  }
  id('rs-expand').onclick = () => { expanded = !expanded; renderChoices(); };
  renderChoices();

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

  const measure = n => n + ' ft';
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
      const [label, ft, qty] = row.querySelectorAll('input');
      label.placeholder = ['Front', 'Back', 'Garage'][i] || 'Run ' + (i + 1);
      for (const el of row.children) {
        el.setAttribute('aria-label', el.getAttribute('aria-label').split(',')[0] + ', row ' + (i + 1));
        el.removeAttribute('aria-invalid');
      }
      const name = label.value.trim();
      if (!name && !ft.value && (!qty.value || qty.value === '1')) return;
      const length = Number(ft.value);
      function invalid(input, message) {
        input.setAttribute('aria-invalid', 'true');
        if (!error) error = {input, message: 'Row ' + (i + 1) + '. ' + message};
      }
      if (!/^\d{1,4}$/.test(qty.value) || !Number(qty.value)) return invalid(qty, 'Enter a quantity from 1 to 9999.');
      if (!/^\d{1,5}$/.test(ft.value) || !length) return invalid(ft, 'Enter a positive length in whole feet.');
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
    if (!count && !error) error = {input: rows.querySelectorAll('input')[1], message: 'Add at least one run length.'};
    diagram(error ? [] : runs, longest);
    const list = runs.map(run => run.name + ' — ' + run.quantity + ' × ' + measure(run.length));
    list.push(count + (count === 1 ? ' piece' : ' pieces') + ' · ' + measure(total) + ' total', 'Longest run — ' + measure(longest));
    const text = list.join('\n');
    id('rs-review').textContent = text;
    const parts = [...groups.parts, ...groups.fields, ...groups.delivery].map(key => {
      const field = id('rs-' + key);
      const label = field.getAttribute('aria-label') || field.labels[0].firstChild.textContent;
      return field.value.trim() ? label + ' — ' + field.value.trim() : '';
    });
    id('rs-review-parts').textContent = parts.filter(Boolean).join('\n');
    id('rs-summary').textContent = list.at(-2);
    id('rs-selection').textContent = (size.selectedIndex ? size.value : 'Size undecided') + ' / ' + (finish.value || 'Color undecided');
    attached.querySelector('pre').textContent = error ? error.message : text;
    return {text, error};
  }

  function validSheet(checkParts = true) {
    const {text, error} = update();
    if (!error) {
      const invalidPart = id('rs-parts').querySelector('input:invalid');
      if (checkParts && invalidPart) {
        sheet.closest('[data-panel]').hidden = false;
        if (step !== 1) go(1);
        id('rs-options').open = true;
        invalidPart.reportValidity();
        return;
      }
      return text;
    }
    const runPanel = sheet.closest('[data-panel]');
    if (runPanel) runPanel.hidden = false;
    if (step !== 0) go(0);
    error.input.focus();
    status.textContent = error.message;
  }

  id('rs-add').onclick = () => {
    const row = addRow();
    update();
    row.querySelector('input').focus();
  };
  sheet.addEventListener('input', update);
  const tabs = [...sheet.querySelectorAll('.rs-tabs button')];
  const steps = [...sheet.querySelectorAll('.rs-step')];
  let step = 0;
  function go(next) {
    if (next > step && !validSheet(next === 2)) return;
    step = next;
    steps.forEach((panel, i) => {
      panel.hidden = i !== step;
      if (i === step) tabs[i].setAttribute('aria-current', 'step');
      else tabs[i].removeAttribute('aria-current');
    });
    id('rs-next').hidden = step === 2;
    id('rs-back').hidden = step !== 1;
    id('rs-next').textContent = step === 0 ? 'Next · Materials' : 'Next · Contact';
    id('rs-send').hidden = id('rs-text').hidden = step !== 2;
    if (step === 2) {
      attached.hidden = false;
      id('rs-pending').hidden = true;
      window.alphaTrackLead?.('quote_request_click', 'run sheet');
    }
    clearMessage();
    steps[step].querySelector('h3').focus({preventScroll:true});
    (step === 0 || window.innerWidth > 880 ? sheet.closest('[data-panel]') : sheet).scrollIntoView({block:'start'});
  }
  tabs.forEach((tab, i) => tab.onclick = () => go(i));
  id('rs-edit').onclick = id('rs-back').onclick = () => go(0);
  id('rs-next').onclick = () => go(step + 1);
  sheet.addEventListener('submit', event => {
    const advancing = step !== 2;
    if (advancing || !validSheet()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (advancing) go(step + 1);
    }
  }, true);
  id('rs-remove').onclick = () => {
    attached.hidden = true;
    update();
    id('f-details').focus();
  };
  quote.addEventListener('submit', e => {
    if (!attached.hidden && !validSheet(false)) {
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
        lines.push((key === 'details' ? 'Job notes' : field.labels[0].textContent.replace(' *', '')) + ' — ' + field.value.trim());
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
