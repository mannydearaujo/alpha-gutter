// The editable quote fields are the single source for ordering and sharing.
(() => {
  const panel = document.querySelector('.order-options');
  const form = document.getElementById('qform') || document.querySelector('[data-quote-form]');
  const size = form.elements.gutter_size;
  const finish = form.elements.finish;
  const grid = panel.querySelector('.color-grid');
  const choices = [];

  function addChoice(container, field, value, color) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'choose-' + field.name;
    input.value = value;
    input.addEventListener('change', () => {
      field.value = value;
      field.dispatchEvent(new Event('input', {bubbles: true}));
    });
    label.append(input);
    if (color) {
      const sample = document.createElement('span');
      sample.style.backgroundColor = color;
      label.append(sample);
    }
    label.append(value);
    container.append(label);
    choices.push({field, input});
  }

  function group(container, name) {
    container.setAttribute('role', 'radiogroup');
    container.setAttribute('aria-label', name);
  }

  const sizes = panel.querySelector('.size-picks');
  group(sizes, 'Gutter size');
  for (const option of size.options) addChoice(sizes, size, option.value);
  if (grid) {
    group(grid, 'Gutter finish');
    const samples = Array.from(grid.children);
    grid.replaceChildren();
    for (const sample of samples) {
      addChoice(grid, finish, sample.textContent.trim(), sample.firstElementChild.style.backgroundColor);
    }
    grid.classList.add('interactive');
  }

  function render() {
    for (const {field, input} of choices) {
      input.checked = input.value.toLowerCase() === field.value.trim().toLowerCase();
    }
    const parts = [size.selectedIndex ? size.value : 'Size undecided'];
    if (grid) parts.push(finish.value.trim() || 'Color undecided');
    panel.querySelector('.selection').textContent = parts.join('  /  ');
  }

  for (const field of [size, finish]) field.addEventListener('input', render);
  window.addEventListener('pageshow', render);
  render();
  panel.querySelector('.order-next').hidden = false;
  panel.hidden = false;
})();
