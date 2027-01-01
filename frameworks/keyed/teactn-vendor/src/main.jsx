import * as Teact from '../vendor/telegram-tt/src/lib/teact/teact';
import TeactDOM from '../vendor/telegram-tt/src/lib/teact/teact-dom.optimized';
import { addUntypedActionHandler, getUntypedActions, setUntypedGlobal, withUntypedGlobal } from '../vendor/telegram-tt/src/lib/teact/teactn';
import { buildData, Button as BaseButton } from './shared';

setUntypedGlobal({ data: [], selected: 0 });
addUntypedActionHandler('run', () => ({ data: buildData(1000), selected: 0 }));
addUntypedActionHandler('runLots', () => ({ data: buildData(10000), selected: 0 }));
addUntypedActionHandler('add', ({ data, selected }) => ({
  data: data.concat(buildData(1000)), selected,
}));
addUntypedActionHandler('update', ({ data, selected }) => {
  const newData = data.slice();
  for (let i = 0; i < newData.length; i += 10) {
    const r = newData[i];
    newData[i] = { id: r.id, label: r.label + ' !!!' };
  }
  return { data: newData, selected };
});
addUntypedActionHandler('clear', () => ({ data: [], selected: 0 }));
addUntypedActionHandler('swap', ({ data, selected }) => {
  const newData = data.slice();
  if (data.length > 998) {
    const tmp = newData[1];
    newData[1] = newData[998];
    newData[998] = tmp;
  }
  return { data: newData, selected };
});
addUntypedActionHandler('select', ({ data }, _, id) => ({ data, selected: id }));
addUntypedActionHandler('remove', ({ data, selected }, _, item) => {
  const newData = data.slice();
  const index = data.indexOf(item);
  if (index >= 0) newData.splice(index, 1);
  return { data: newData, selected };
});

const actions = getUntypedActions();
const Button = Teact.memo(BaseButton);

// Keep each immutable item's element and handlers while its selection state is
// unchanged. Teact can then skip the entire mounted subtree on list updates.
const rowCache = new WeakMap();

function getRow(item, selected) {
  let entry = rowCache.get(item);
  if (!entry) {
    entry = {
      select: () => actions.select(item.id),
      remove: () => actions.remove(item),
    };
    rowCache.set(item, entry);
  }
  if (!entry.element || entry.selected !== selected) {
    entry.selected = selected;
    entry.element = (
      <tr key={item.id} className={selected ? 'danger' : ''}>
        <td className="col-md-1">{item.id}</td>
        <td className="col-md-4"><a onClick={entry.select}>{item.label}</a></td>
        <td className="col-md-1">
          <a onClick={entry.remove}><span className="glyphicon glyphicon-remove" aria-hidden="true" /></a>
        </td>
        <td className="col-md-6" />
      </tr>
    );
  }
  return entry.element;
}

const RowList = Teact.memo(withUntypedGlobal(({ data, selected }) => ({ data, selected }))(({ data, selected }) => (
  <tbody teactFastList>
    {data.map((item) => getRow(item, selected === item.id))}
  </tbody>
)));

const App = () => (
  <div className="container">
    <div className="jumbotron">
      <div className="row">
        <div className="col-md-6"><h1>Teact + TeactN vendor keyed</h1></div>
        <div className="col-md-6">
          <div className="row">
            <Button id="run" title="Create 1,000 rows" onClick={actions.run} />
            <Button id="runlots" title="Create 10,000 rows" onClick={actions.runLots} />
            <Button id="add" title="Append 1,000 rows" onClick={actions.add} />
            <Button id="update" title="Update every 10th row" onClick={actions.update} />
            <Button id="clear" title="Clear" onClick={actions.clear} />
            <Button id="swaprows" title="Swap Rows" onClick={actions.swap} />
          </div>
        </div>
      </div>
    </div>
    <table className="table table-hover table-striped test-data"><RowList /></table>
    <span className="preloadicon glyphicon glyphicon-remove" aria-hidden="true" />
  </div>
);

TeactDOM.render(Teact.createElement(App), document.getElementById('main'));

