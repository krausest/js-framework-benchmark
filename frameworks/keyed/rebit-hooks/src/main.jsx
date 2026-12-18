import { memo, useCallback, useState } from "rebitjs";
import { createRoot } from "rebitjs/client";

const adjectives = [
  "pretty", "large", "big", "small", "tall", "short", "long", "handsome", "plain", "quaint", "clean",
  "elegant", "easy", "angry", "crazy", "helpful", "mushy", "odd", "unsightly", "adorable", "important",
  "inexpensive", "cheap", "expensive", "fancy",
];
const colors = ["red", "yellow", "blue", "green", "pink", "brown", "purple", "brown", "white", "black", "orange"];
const nouns = ["table", "chair", "house", "bbq", "desk", "car", "pony", "cookie", "sandwich", "burger", "pizza", "mouse", "keyboard"];

const pick = (words) => words[Math.round(Math.random() * 1000) % words.length];
let nextId = 1;

function buildData(count) {
  const rows = new Array(count);
  for (let i = 0; i < count; i++) {
    const label = `${pick(adjectives)} ${pick(colors)} ${pick(nouns)}`;
    rows[i] = { id: nextId++, label };
  }
  return rows;
}

function Button({ id, onClick, children }) {
  return (
    <div className="col-sm-6 smallpad">
      <button type="button" className="btn btn-primary btn-block" id={id} onClick={onClick}>
        {children}
      </button>
    </div>
  );
}

const Row = memo(({ row, selected, select, remove }) => (
  <tr className={selected ? "danger" : ""}>
    <td className="col-md-1">{row.id}</td>
    <td className="col-md-4">
      <a onClick={() => select(row.id)}>{row.label}</a>
    </td>
    <td className="col-md-1">
      <a onClick={() => remove(row.id)}>
        <span className="glyphicon glyphicon-remove" aria-hidden="true" />
      </a>
    </td>
    <td className="col-md-6" />
  </tr>
));

function App() {
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);

  function replace(count) {
    setRows(buildData(count));
    setSelected(null);
  }

  function add() {
    setRows(rows.concat(buildData(1000)));
  }

  function update() {
    const next = rows.slice();
    for (let i = 0; i < next.length; i += 10) {
      next[i] = { id: next[i].id, label: next[i].label + " !!!" };
    }
    setRows(next);
  }

  function swapRows() {
    if (rows.length <= 998) return;
    const next = rows.slice();
    [next[1], next[998]] = [next[998], next[1]];
    setRows(next);
  }

  const remove = useCallback((id) => {
    setRows((rows) => rows.filter((row) => row.id !== id));
    setSelected((selected) => selected === id ? null : selected);
  }, []);

  return (
    <div className="container">
      <div className="jumbotron">
        <div className="row">
          <div className="col-md-6">
            <h1>Rebit Hooks keyed</h1>
          </div>
          <div className="col-md-6">
            <div className="row">
              <Button id="run" onClick={() => replace(1000)}>Create 1,000 rows</Button>
              <Button id="runlots" onClick={() => replace(10000)}>Create 10,000 rows</Button>
              <Button id="add" onClick={add}>Append 1,000 rows</Button>
              <Button id="update" onClick={update}>Update every 10th row</Button>
              <Button id="clear" onClick={() => replace(0)}>Clear</Button>
              <Button id="swaprows" onClick={swapRows}>Swap Rows</Button>
            </div>
          </div>
        </div>
      </div>
      <table className="table table-hover table-striped test-data">
        <tbody>
          {rows.map((row) => (
            <Row key={row.id} row={row} selected={selected === row.id} select={setSelected} remove={remove} />
          ))}
        </tbody>
      </table>
      <span className="preloadicon glyphicon glyphicon-remove" aria-hidden="true" />
    </div>
  );
}

createRoot(document.getElementById("main")).render(<App />);
