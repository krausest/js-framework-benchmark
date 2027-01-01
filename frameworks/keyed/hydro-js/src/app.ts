import { reactive, unset } from "hydro-js/reactivity";
import { keyedRecords } from "hydro-js/compiled";
import { Row, type RowData } from "./row";

const ADJECTIVES = [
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
const COLOURS = ["red", "yellow", "blue", "green", "pink", "brown", "purple", "brown", "white", "black", "orange"];
const NOUNS = [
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
const len_ADJECTIVES = ADJECTIVES.length;
const len_COLOURS = COLOURS.length;
const len_NOUNS = NOUNS.length;
let nextId = 1;

function buildData(count: number) {
  const data = new Array<RowData>(count);
  for (let index = 0; index < count; index++) {
    data[index] = {
      id: nextId++,
      label: ADJECTIVES[random(len_ADJECTIVES)] + " " + COLOURS[random(len_COLOURS)] + " " + NOUNS[random(len_NOUNS)],
    };
  }
  return data;
}

function random(max: number) {
  return (Math.random() * max) | 0;
}

const selected = reactive(-1);
const rows = keyedRecords<RowData, number>(document.querySelector("tbody")!, {
  key: (item) => item.id,
  selection: { value: selected, className: "danger" },
  render: (field, id) =>
    Row(
      field,
      id,
      () => selected(id),
      () => remove(id)
    ),
});

function remove(id: number) {
  rows.remove(id);
}

function clear() {
  selected(-1);
  rows.clear();
}

document.querySelector("#run")!.addEventListener("click", () => {
  clear();
  rows.append(buildData(1000));
});
document.querySelector("#runlots")!.addEventListener("click", () => {
  clear();
  rows.append(buildData(10000));
});
document.querySelector("#add")!.addEventListener("click", () => rows.append(buildData(1000)));
document.querySelector("#update")!.addEventListener("click", () => {
  for (let index = 0; index < rows.length; index += 10) {
    const row = rows.at(index);
    rows.replace(index, { ...row, label: row.label + " !!!" });
  }
});
document.querySelector("#clear")!.addEventListener("click", clear);
document.querySelector("#swaprows")!.addEventListener("click", () => {
  if (rows.length > 998) rows.swap(1, 998);
});
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    rows.dispose();
    unset(selected);
  }
});
