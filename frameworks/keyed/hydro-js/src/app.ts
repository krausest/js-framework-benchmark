import { reactive, getValue, ternary, $, view, setReuseElements, unset, onCleanup, setGlobalSchedule } from "hydro-js";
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

setGlobalSchedule(false);
setReuseElements(false);
$("#run")!.addEventListener("click", run);
$("#runlots")!.addEventListener("click", runLots);
$("#add")!.addEventListener("click", add);
$("#update")!.addEventListener("click", update);
$("#clear")!.addEventListener("click", clear);
$("#swaprows")!.addEventListener("click", swapRows);

const data = reactive<RowData[]>([]);
const selected = reactive(-1);

view("tbody", data, (item, index) => {
  const className = ternary((val: number) => val === item.id, "danger", "", selected);
  const tr = Row({
    row: data[index],
    id: item.id,
    label: data[index].label,
    className,
    select: () => selected(item.id),
    remove: () => remove(item.id),
  });
  onCleanup(unset, tr, className);
  return tr;
});

function add() {
  data((prev: typeof data) => [...prev, ...buildData(1000)]);
}
function run() {
  selected(null);
  data(buildData(1000));
}
function runLots() {
  selected(null);
  data(buildData(10000));
}
function clear() {
  data([]);
  selected(null);
}
function update() {
  const rows = getValue(data);
  let index = 0;
  while (index < rows.length) {
    data[index].label.setter((label: string) => label + " !!!");
    index += 10;
  }
}
function swapRows() {
  data((prev: typeof data) => {
    if (prev.length > 998) {
      [prev[1], prev[998]] = [prev[998], prev[1]];
    }
  });
}
function remove(id: number) {
  const index = getValue(data).findIndex((row: RowData | null) => row?.id === id);
  data((curr: typeof data) => {
    curr[index] = null;
  });
}
