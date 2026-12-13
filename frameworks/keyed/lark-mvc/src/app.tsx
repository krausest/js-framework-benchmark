import { computed, signal, type Child, type Signal } from "@yukino.js/backbone";
import { buildData } from "./data";

interface Row {
  readonly id: number;
  readonly label: Signal<string>;
  readonly selected: Signal<boolean>;
  element?: Node;
}

function createRows(count: number): Row[] {
  return buildData(count).map(({ id, label }) => ({
    id,
    label: signal(label),
    selected: signal(false),
  }));
}

export function App(): Child {
  const rows = signal<Row[]>([]);
  let selectedRow: Row | null = null;

  function selectRow(row: Row): void {
    if (selectedRow === row) return;
    if (selectedRow) selectedRow.selected.value = false;
    selectedRow = row;
    row.selected.value = true;
  }

  function removeRow(row: Row): void {
    if (selectedRow === row) selectedRow = null;
    rows.value = rows.value.filter((candidate) => candidate !== row);
  }

  function createRowElement(row: Row): Node {
    return (
      <tr key={row.id} class={computed(() => (row.selected.value ? "danger" : ""))}>
        <td class="col-md-1">{row.id}</td>
        <td class="col-md-4">
          <a onClick={() => selectRow(row)}>{row.label}</a>
        </td>
        <td class="col-md-1">
          <a class="remove" onClick={() => removeRow(row)}>
            <span class="glyphicon glyphicon-remove" aria-hidden="true"></span>
          </a>
        </td>
        <td class="col-md-6"></td>
      </tr>
    );
  }

  function rowElement(row: Row): Node {
    return (row.element ??= createRowElement(row));
  }

  const body = computed(() => rows.value.map(rowElement));

  function replaceRows(count: number): void {
    selectedRow = null;
    rows.value = createRows(count);
  }

  function appendRows(count: number): void {
    rows.value = rows.value.concat(createRows(count));
  }

  function updateRows(): void {
    const current = rows.value;
    for (let i = 0; i < current.length; i += 10) {
      current[i].label.value += " !!!";
    }
  }

  function swapRows(): void {
    const current = rows.value;
    if (current.length > 998) {
      const next = current.slice();
      const temporary = next[1];
      next[1] = next[998];
      next[998] = temporary;
      rows.value = next;
    }
  }

  function clearRows(): void {
    selectedRow = null;
    rows.value = [];
  }

  return (
    <div class="container">
      <div class="jumbotron">
        <div class="row">
          <div class="col-md-6">
            <h1>@yukino.js/backbone (keyed)</h1>
          </div>
          <div class="col-md-6">
            <div class="row">
              <div class="col-sm-6 smallpad">
                <button type="button" class="btn btn-primary btn-block" id="run" onClick={() => replaceRows(1000)}>
                  Create 1,000 rows
                </button>
              </div>
              <div class="col-sm-6 smallpad">
                <button type="button" class="btn btn-primary btn-block" id="runlots" onClick={() => replaceRows(10000)}>
                  Create 10,000 rows
                </button>
              </div>
              <div class="col-sm-6 smallpad">
                <button type="button" class="btn btn-primary btn-block" id="add" onClick={() => appendRows(1000)}>
                  Append 1,000 rows
                </button>
              </div>
              <div class="col-sm-6 smallpad">
                <button type="button" class="btn btn-primary btn-block" id="update" onClick={updateRows}>
                  Update every 10th row
                </button>
              </div>
              <div class="col-sm-6 smallpad">
                <button type="button" class="btn btn-primary btn-block" id="clear" onClick={clearRows}>
                  Clear
                </button>
              </div>
              <div class="col-sm-6 smallpad">
                <button type="button" class="btn btn-primary btn-block" id="swaprows" onClick={swapRows}>
                  Swap Rows
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <table class="table table-hover table-striped test-data">
        <tbody id="tbody">{body}</tbody>
      </table>
      <span class="preloadicon glyphicon glyphicon-remove" aria-hidden="true"></span>
    </div>
  );
}
