/** @jsxImportSource @levia/dom */
import { List, useEffect, useList, useState, type Reactive } from "levia-js";
import { nextLabel } from "./data";

function Button(props: { id: string; title: string; onClick: () => void }) {
  return (
    <div className="col-sm-6 smallpad">
      <button id={props.id} className="btn btn-primary btn-block" type="button" onClick={props.onClick}>
        {props.title}
      </button>
    </div>
  );
}

function Row(props: {
  id: number;
  initialLabel: string;
  index: number;
  updateTick: Reactive<number>;
  selected: Reactive<number>;
  onSelect: (id: number) => void;
  onRemove: (id: number) => void;
}) {
  const [label, setLabel] = useState<string>(props.initialLabel);

  useEffect(() => {
    if (props.updateTick > 0 && props.index % 10 === 0) {
      setLabel(label + " !!!");
    }
  }, [props.updateTick]);

  return (
    <tr className={props.selected === props.id ? "danger" : ""}>
      <td className="col-md-1">{props.id}</td>
      <td className="col-md-4">
        <a onClick={() => props.onSelect(props.id)}>{label}</a>
      </td>
      <td className="col-md-1">
        <a onClick={() => props.onRemove(props.id)}>
          <span className="glyphicon glyphicon-remove" aria-hidden="true" />
        </a>
      </td>
      <td className="col-md-6" />
    </tr>
  );
}

export function App() {
  const rows = useList<{ label: string }>();
  const [selected, setSelected] = useState<number>(-1);
  const [updateTick, setUpdateTick] = useState<number>(0);

  const appendData = (count: number) => {
    for (let i = 0; i < count; i++) rows.add({ label: nextLabel() });
  };

  const run = () => { rows.clear(); setSelected(-1); appendData(1000); };
  const runLots = () => { rows.clear(); setSelected(-1); appendData(10000); };
  const add = () => appendData(1000);
  const clear = () => { rows.clear(); setSelected(-1); };
  const update = () => { setUpdateTick(updateTick + 1); };
  const swapRows = () => {
    if (rows.length > 998) rows.swap(rows.at(1)!.id, rows.at(998)!.id);
  };

  return (
    <div className="container">
      <div className="jumbotron">
        <div className="row">
          <div className="col-md-6"><h1>Levia</h1></div>
          <div className="col-md-6">
            <div className="row">
              <Button id="run" title="Create 1,000 rows" onClick={run} />
              <Button id="runlots" title="Create 10,000 rows" onClick={runLots} />
              <Button id="add" title="Append 1,000 rows" onClick={add} />
              <Button id="update" title="Update every 10th row" onClick={update} />
              <Button id="clear" title="Clear" onClick={clear} />
              <Button id="swaprows" title="Swap Rows" onClick={swapRows} />
            </div>
          </div>
        </div>
      </div>
      <table className="table table-hover table-striped test-data">
        <tbody>
          <List of={rows}>
            {(item, index) => (
              <Row
                id={item.id}
                initialLabel={item.label}
                index={index}
                updateTick={updateTick}
                selected={selected}
                onSelect={(id: number) => { setSelected(id); }}
                onRemove={rows.remove}
              />
            )}
          </List>
        </tbody>
      </table>
      <span className="preloadicon glyphicon glyphicon-remove" aria-hidden="true" />
    </div>
  );
}
