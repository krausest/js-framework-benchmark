# Therapy.jl (Keyed WasmGC)

Keyed `js-framework-benchmark` implementation for [Therapy.jl](https://github.com/GroupTherapyOrg/Therapy.jl), a pure-Julia full-stack web framework that compiles reactive `@island` components to WebAssembly Garbage Collection (WasmGC) with JS String Builtins via [WasmTarget.jl](https://github.com/GroupTherapyOrg/WasmTarget.jl).

## Rebuilding from Julia source

Because building requires Julia 1.12+, the compiled output (`index.html`, `runtime.js`, `island.js`, `island.wasm`) is committed in `bundled-dist/`, matching `leptos` and `netwasm-ui`.

To rebuild from `src/build.jl` with Julia 1.12+:

```bash
npm run build-prod-force
```
