import Bau from "@grucloud/bau";
import templateFactory from "@grucloud/bau/template";

const bau = Bau({ templateFactory });

const { tags, template } = bau;
const { a, button, div, tr, td, table, tbody, h1, span } = tags;

const random = (max) => Math.round(Math.random() * 1000) % max;

const A = [
  "pretty",
  "large",
  "big",
  "small",
  "tall",
  "short",
  "long",
  "handsome",
  "plain",
  "quaint",
  "clean",
  "elegant",
  "easy",
  "angry",
  "crazy",
  "helpful",
  "mushy",
  "odd",
  "unsightly",
  "adorable",
  "important",
  "inexpensive",
  "cheap",
  "expensive",
  "fancy",
];
const C = ["red", "yellow", "blue", "green", "pink", "brown", "purple", "brown", "white", "black", "orange"];
const N = [
  "table",
  "chair",
  "house",
  "bbq",
  "desk",
  "car",
  "pony",
  "cookie",
  "sandwich",
  "burger",
  "pizza",
  "mouse",
  "keyboard",
];

let nextId = 1;

<<<<<<<< HEAD:retired/non-keyed/bau/main.js
const buildLabel = () => bau.state(`${A[random(A.length)]} ${C[random(C.length)]} ${N[random(N.length)]}`);

const buildData = (count) => {
========
const buildRows = (count) => {
>>>>>>>> 31d7b3b268eaa616a04bf784f4128d0032a1ea36:frameworks/keyed/bau/main.js
  const data = new Array(count);
  for (let i = 0; i < count; i++) {
    data[i] = {
      id: nextId++,
      label: `${A[random(A.length)]} ${C[random(C.length)]} ${N[random(N.length)]}`,
    };
  }
  return data;
};

const buildData = (count) =>
  buildRows(count).map(({ id, label }) => ({ id, label: bau.state(label) }));

const dataState = bau.state([]);
<<<<<<<< HEAD:retired/non-keyed/bau/main.js
let selectedRow = null;

const run = () => {
  dataState.val = buildData(1000);
  selectedRow = null;
========
let currentSelection;

const run = () => {
  dataState.val = buildData(1000);
>>>>>>>> 31d7b3b268eaa616a04bf784f4128d0032a1ea36:frameworks/keyed/bau/main.js
};

const runLots = () => {
  dataState.val = buildData(10000);
<<<<<<<< HEAD:retired/non-keyed/bau/main.js
  selectedRow = null;
========
>>>>>>>> 31d7b3b268eaa616a04bf784f4128d0032a1ea36:frameworks/keyed/bau/main.js
};

const add = () => {
  dataState.val.push(...buildData(1000));
};

const update = () => {
  const data = dataState.val;
  for (let i = 0; i < data.length; i += 10) {
    data[i].label.val += " !!!";
  }
};

const swapRows = () => {
  const data = dataState.val;
  if (data.length > 998) {
    const dataTmp = data[1];
    data[1] = data[998];
    data[998] = dataTmp;
  }
};

const clear = () => {
  dataState.val = [];
<<<<<<<< HEAD:retired/non-keyed/bau/main.js
  selectedRow = null;
};

const remove = (id) => () => {
  const idx = dataState.val.findIndex((d) => d.id === id);
  if (idx > -1) {
    dataState.val.splice(idx, 1);
  }
};

const selectRow = (event) => {
  if (selectedRow) {
    selectedRow.className = "";
  }
  selectedRow = event.target.parentNode.parentNode;
  selectedRow.className = "danger";
};

const Row = ({ id, label }) => {
  const tdIdEl = td({ class: "col-md-1" }, id);
  const aLabelEl = a({ onclick: selectRow }, label);
  const aRemove = a({ onclick: remove(id) }, span({ class: "glyphicon glyphicon-remove", "aria-hidden": true }));

  return tr(
    {
      bauUpdate: (element, data) => {
        tdIdEl.textContent = data.id;
        aLabelEl.replaceWith(a({ onclick: selectRow }, data.label));
        aRemove.onclick = remove(data.id);
      },
    },
    tdIdEl,
    td({ class: "col-md-4" }, aLabelEl),
    td({ class: "col-md-1" }, aRemove),
    td({ class: "col-md-6" })
  );
========
};

const remove = (id) => (event) => {
  event.preventDefault();
  const data = dataState.val;
  const idx = data.findIndex((d) => d.id === id);
  if (idx > -1) data.splice(idx, 1);
};

const select = (selected) => (event) => {
  event.preventDefault();
  if (selected === currentSelection) return;
  if (currentSelection) currentSelection.val = "";
  currentSelection = selected;
  selected.val = "danger";
};

const RowTemplate = template(({ text, prop }) => {
  // No href, as the other frameworks: a link with an href takes the focus
  // when clicked, painted again
  return tr(
    { class: prop(({ selected }) => selected) },
    td(
      { class: "col-md-1" },
      text(({ id }) => id)
    ),
    td(
      { class: "col-md-4" },
      a(
        { onclick: prop(({ selected }) => select(selected)) },
        text(({ label }) => label)
      )
    ),
    td(
      { class: "col-md-1" },
      a(
        { onclick: prop(({ id }) => remove(id)) },
        span({ class: "glyphicon glyphicon-remove", "aria-hidden": true })
      )
    ),
    td({ class: "col-md-6" })
  );
});

const Row = ({ id, label }) => {
  const selected = bau.state("");
  return RowTemplate({ id, label, selected });
>>>>>>>> 31d7b3b268eaa616a04bf784f4128d0032a1ea36:frameworks/keyed/bau/main.js
};

const Button = ({ id, title, onclick }) =>
  div(
    { class: "col-sm-6 smallpad" },
    button({ type: "button", class: "btn btn-primary btn-block", id, onclick }, title)
  );

const Jumbotron = () =>
  div(
    { class: "jumbotron" },
    div(
      { class: "row" },
<<<<<<<< HEAD:retired/non-keyed/bau/main.js
      div({ class: "col-md-6" }, h1("Bau Non-Keyed Benchmark")),
========
      div({ class: "col-md-6" }, h1("Bau keyed")),
>>>>>>>> 31d7b3b268eaa616a04bf784f4128d0032a1ea36:frameworks/keyed/bau/main.js
      div(
        { class: "col-md-6" },
        div(
          { class: "row" },
          Button({ id: "run", title: "Create 1,000 rows", onclick: run }),
          Button({
            id: "runlots",
            title: "Create 10,000 rows",
            onclick: runLots,
          }),
          Button({ id: "add", title: "Append 1,000 rows", onclick: add }),
          Button({
            id: "update",
            title: "Update every 10th row",
            onclick: update,
          }),
          Button({ id: "clear", title: "Clear", onclick: clear }),
          Button({ id: "swaprows", title: "Swap Rows", onclick: swapRows })
        )
      )
    )
  );

const Main = () =>
  div(
    { class: "container" },
    Jumbotron(),
    table(
      { class: "table table-hover table-striped test-data" },
      bau.loop(dataState, tbody(), Row, { key: (row) => row.id })
    ),
    span({
      class: "preloadicon glyphicon glyphicon-remove",
      "aria-hidden": true,
    })
  );

document.getElementById("app").replaceChildren(Main());
