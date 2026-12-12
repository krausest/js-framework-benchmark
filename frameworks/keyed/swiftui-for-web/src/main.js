import {
  App, ForEach, State, effect, acquireElement, delegateEvent,
  registerRenderer, renderKeyedRows, createDescriptor,
} from './swiftui-for-web.js';

// Use the benchmark's vocabulary and sampling distribution, including both browns.
const adjectives = 'pretty large big small tall short long handsome plain quaint clean elegant easy angry crazy helpful mushy odd unsightly adorable important inexpensive cheap expensive fancy'.split(' ');
const colours = 'red yellow blue green pink brown purple brown white black orange'.split(' ');
const nouns = 'table chair house bbq desk car pony cookie sandwich burger pizza mouse keyboard'.split(' ');
const pick = words => words[Math.round(Math.random() * 1000) % words.length];
let nextId = 1;
function makeRows(count) {
  return Array.from({ length: count }, () => ({
    id: nextId++,
    label: new State([pick(adjectives), pick(colours), pick(nouns)].join(' ')),
  }));
}

const rows = new State([]);
const selected = new State(null);
const actions = {
  run() { rows.value = makeRows(1000); },
  runlots() { rows.value = makeRows(10000); },
  add() { rows.value = rows.value.concat(makeRows(1000)); },
  clear() { rows.value = []; },
  update() {
    const data = rows.value;
    for (let i = 0; i < data.length; i += 10) data[i].label.value += ' !!!';
  },
  swaprows() {
    if (rows.value.length <= 998) return;
    const next = rows.value.slice();
    [next[1], next[998]] = [next[998], next[1]];
    rows.value = next;
  },
};
for (const [id, action] of Object.entries(actions)) {
  document.getElementById(id).addEventListener('click', action);
}

// The benchmark requires native table cells. Only these tags are custom.
// ForEach owns all row creation, movement, removal and effect disposal.
function cell(width, content) {
  const td = acquireElement('td');
  td.className = 'col-md-' + width;
  if (content != null) td.append(content);
  return td;
}

registerRenderer('BenchmarkRow', ({ row }) => {
  const tr = acquireElement('tr');
  const label = acquireElement('a');
  const remove = acquireElement('a');
  const icon = acquireElement('span');
  icon.className = 'glyphicon glyphicon-remove';
  icon.setAttribute('aria-hidden', 'true');
  remove.append(icon);
  tr.append(cell(1, row.id), cell(4, label), cell(1, remove), cell(6));
  effect(() => { label.textContent = row.label.value; });
  effect(() => { tr.className = selected.value === row.id ? 'danger' : ''; });
  delegateEvent(label, 'click', () => { selected.value = row.id; });
  delegateEvent(remove, 'click', () => { rows.value = rows.value.filter(item => item !== row); });
  return tr;
});

registerRenderer('BenchmarkBody', props => renderKeyedRows(acquireElement('tbody'), props));
App(() => {
  const list = ForEach(rows, { id: 'id' }, row => createDescriptor('BenchmarkRow', { row }));
  return createDescriptor('BenchmarkBody', list.props);
}).mount('table');
