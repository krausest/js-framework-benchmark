import { boot } from "@yukino.js/backbone";
import { App } from "./app";

boot({
  root: "main",
  defaultPath: "/",
  routes: {
    "/": { render: () => <App /> },
  },
});
