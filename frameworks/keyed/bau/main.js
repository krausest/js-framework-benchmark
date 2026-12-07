import Bau from "@grucloud/bau";

const bau = Bau();

const { a, button, div, tr, td, table, tbody, h1, span } = bau.tags;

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
const C = [
  "red",
  "yellow",
  "blue",
  "green",
  "pink",
  "brown",
  "purple",
  "brown",
  "white",
  "black",
  "orange",
];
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

// Each row owns its label state: updating a label only touches its text node
const buildData = (count) => {
  const data = new Array(count);
  for (let i = 0; i < count; i++) {
    data[i] = {
      id: nextId++,
      label: bau.state(
        `${A[random(A.length)]} ${C[random(C.length)]} ${N[random(N.length)]}`
      ),
    };
  }
  return data;
};

const dataState = bau.state([]);
let selectedRow;
const unselect = () => {
  if (selectedRow) selectedRow.val = "";
  selectedRow = undefined;
};

const run = () => {
  dataState.val = buildData(1000);
  unselect();
};

const runLots = () => {
  dataState.val = buildData(10000);
  unselect();
};

const add = () => {
  dataState.val.push(...buildData(1000));
};

const update = () => {
  const data = dataState.val;
  for (let i = 0; i < data.length; i += 10) {
    const { label } = data[i];
    label.val = label.val + " !!!";
  }
};

// Keyed: the loop moves the two existing rows instead of rendering them again
const swapRows = () => {
  const data = dataState.val;
  if (data.length > 998) {
    const tmp = data[1];
    data[1] = data[998];
    data[998] = tmp;
  }
};

const clear = () => {
  dataState.val = [];
  unselect();
};

const remove = (id) => () => {
  const data = dataState.val;
  const idx = data.findIndex((d) => d.id === id);
  if (idx > -1) data.splice(idx, 1);
};

const select = (selected) => () => {
  unselect();
  selectedRow = selected;
  selected.val = "danger";
};

const Row = ({ id, label }) => {
  const selected = bau.state("");
  return tr(
    { class: selected },
    td({ class: "col-md-1" }, id),
    td({ class: "col-md-4" }, a({ onclick: select(selected) }, label)),
    td(
      { class: "col-md-1" },
      a(
        { onclick: remove(id) },
        span({ class: "glyphicon glyphicon-remove", "aria-hidden": true })
      )
    ),
    td({ class: "col-md-6" })
  );
};

const Button = ({ id, title, onclick }) =>
  div(
    { class: "col-sm-6 smallpad" },
    button(
      { type: "button", class: "btn btn-primary btn-block", id, onclick },
      title
    )
  );

const Jumbotron = () =>
  div(
    { class: "jumbotron" },
    div(
      { class: "row" },
      div({ class: "col-md-6" }, h1("Bau keyed")),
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
