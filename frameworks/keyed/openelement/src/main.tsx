import { signal } from '@openelement/element';
import { buildData, type Row } from './data.ts';

export const openElement = { tag: 'openelement-table', root: 'light' };

export default function OpenElementTable() {
  const selected = signal(0);
  const rows = signal<Row[]>([]);

  const run = () => {
    rows.value = buildData(1000);
  };

  const runLots = () => {
    rows.value = buildData(10000);
  };

  const add = () => {
    rows.value = rows.value.concat(buildData(1000));
  };

  const update = () => {
    const next = rows.value.slice();
    for (let i = 0; i < next.length; i += 10) {
      next[i] = { ...next[i], label: next[i].label + ' !!!' };
    }
    rows.value = next;
  };

  const clear = () => {
    rows.value = [];
  };

  const swapRows = () => {
    const current = rows.value;
    if (current.length <= 998) return;
    const next = current.slice();
    const tmp = next[1];
    next[1] = next[998];
    next[998] = tmp;
    rows.value = next;
  };

  const select = (id: number) => {
    selected.value = id;
  };

  const remove = (id: number) => {
    rows.value = rows.value.filter((row) => row.id !== id);
  };

  return (
    <div class='container'>
      <div class='jumbotron'>
        <div class='row'>
          <div class='col-md-6'>
            <h1>OpenElement keyed</h1>
          </div>
          <div class='col-md-6'>
            <div class='row'>
              <div class='col-sm-6 smallpad'>
                <button type='button' class='btn btn-primary btn-block' id='run' onClick={run}>
                  Create 1,000 rows
                </button>
              </div>
              <div class='col-sm-6 smallpad'>
                <button type='button' class='btn btn-primary btn-block' id='runlots' onClick={runLots}>
                  Create 10,000 rows
                </button>
              </div>
              <div class='col-sm-6 smallpad'>
                <button type='button' class='btn btn-primary btn-block' id='add' onClick={add}>
                  Append 1,000 rows
                </button>
              </div>
              <div class='col-sm-6 smallpad'>
                <button type='button' class='btn btn-primary btn-block' id='update' onClick={update}>
                  Update every 10th row
                </button>
              </div>
              <div class='col-sm-6 smallpad'>
                <button type='button' class='btn btn-primary btn-block' id='clear' onClick={clear}>
                  Clear
                </button>
              </div>
              <div class='col-sm-6 smallpad'>
                <button type='button' class='btn btn-primary btn-block' id='swaprows' onClick={swapRows}>
                  Swap Rows
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <table class='table table-hover table-striped test-data'>
        <tbody id='tbody'>
          {rows.value.map((row) => (
            <tr key={row.id} class={selected.value === row.id ? 'danger' : ''}>
              <td class='col-md-1'>{row.id}</td>
              <td class='col-md-4'>
                <a onClick={() => select(row.id)}>
                  {row.label}
                </a>
              </td>
              <td class='col-md-1'>
                <a onClick={() => remove(row.id)}>
                  <span class='glyphicon glyphicon-remove' aria-hidden='true'></span>
                </a>
              </td>
              <td class='col-md-6'></td>
            </tr>
          ))}
        </tbody>
      </table>
      <span class='preloadicon glyphicon glyphicon-remove' aria-hidden='true'></span>
    </div>
  );
}
