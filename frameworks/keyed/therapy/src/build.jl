# benchmarks/krausest_island.jl
#
# Reproducible Therapy.jl v0.4.0 implementation of the krausest/js-framework-benchmark
# keyed table workload. Compiles a single @island to WasmGC with:
#   - Keyed For(rows; key = r -> r.id) reconciler + static HTML <template> cloning
#   - O(1) create_selector + BindClass row selection
#   - Delegated item event handlers with direct row.id captures
#   - External .wasm asset loaded via WebAssembly.instantiateStreaming
#
# Usage:
#   julia --project=. benchmarks/krausest_island.jl [output_dir] [--no-batch] [--o3]

using Therapy

const ADJECTIVES = String[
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
]
const COLOURS = String[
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
]
const NOUNS = String[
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
]

struct BenchRow
    id::Int64
    label::String
end

mutable struct BenchState
    rng::UInt64
    next_id::Int64
end

const _BENCH_STATE = BenchState(UInt64(0x9e3779b97f4a7c15), Int64(1))

@inline function _next_rand(max::Int)::Int
    x = _BENCH_STATE.rng
    x = xor(x, x >> 12)
    x = xor(x, x << 25)
    x = xor(x, x >> 27)
    _BENCH_STATE.rng = x
    r = (x * UInt64(0x2545F4914F6CDD1D)) >> 32
    return Int(r % UInt64(max)) + 1
end

function build_rows(count::Int)::Vector{BenchRow}
    out = Vector{BenchRow}(undef, count)
    n_adj = length(ADJECTIVES)
    n_col = length(COLOURS)
    n_noun = length(NOUNS)
    id = _BENCH_STATE.next_id
    i = 1
    while i <= count
        a = ADJECTIVES[_next_rand(n_adj)]
        c = COLOURS[_next_rand(n_col)]
        n = NOUNS[_next_rand(n_noun)]
        out[i] = BenchRow(id, a * " " * c * " " * n)
        id += Int64(1)
        i += 1
    end
    _BENCH_STATE.next_id = id
    return out
end

@island hydrate = :eager function KrausestBench()
    rows, set_rows = create_signal(BenchRow[])
    selected, set_selected = create_signal(Int64(0))
    is_selected = create_selector(selected)

    run_1k = () -> set_rows(build_rows(1000))
    run_10k = () -> set_rows(build_rows(10000))

    add_1k = () -> begin
        cur = rows()
        extra = build_rows(1000)
        n1 = length(cur)
        n2 = length(extra)
        out = Vector{BenchRow}(undef, n1 + n2)
        i = 1
        while i <= n1
            out[i] = cur[i]
            i += 1
        end
        j = 1
        while j <= n2
            out[n1 + j] = extra[j]
            j += 1
        end
        set_rows(out)
    end

    update_10th = () -> begin
        cur = rows()
        n = length(cur)
        out = Vector{BenchRow}(undef, n)
        i = 1
        while i <= n
            out[i] = cur[i]
            i += 1
        end
        k = 1
        while k <= n
            r = out[k]
            out[k] = BenchRow(r.id, r.label * " !!!")
            k += 10
        end
        set_rows(out)
    end

    clear_rows = () -> begin
        set_rows(BenchRow[])
        set_selected(Int64(0))
    end

    swap_rows = () -> begin
        cur = rows()
        n = length(cur)
        if n > 998
            out = Vector{BenchRow}(undef, n)
            i = 1
            while i <= n
                out[i] = cur[i]
                i += 1
            end
            tmp = out[2]
            out[2] = out[999]
            out[999] = tmp
            set_rows(out)
        end
    end

    remove_row = (target_id::Int64) -> begin
        cur = rows()
        n = length(cur)
        pos = 0
        i = 1
        while i <= n
            if cur[i].id == target_id
                pos = i
                break
            end
            i += 1
        end
        if pos > 0
            out = Vector{BenchRow}(undef, n - 1)
            i = 1
            while i < pos
                out[i] = cur[i]
                i += 1
            end
            i = pos + 1
            while i <= n
                out[i - 1] = cur[i]
                i += 1
            end
            set_rows(out)
            if selected() == target_id
                set_selected(Int64(0))
            end
        end
    end

    return Div(
        :class => "container",
        Div(
            :class => "jumbotron",
            Div(
                :class => "row",
                Div(:class => "col-md-6", H1("Therapy.jl v0.5.0 (Keyed WasmGC)")),
                Div(
                    :class => "col-md-6",
                    Div(
                        :class => "row",
                        Div(
                            :class => "col-sm-6 smallpad",
                            Button(
                                :id => "run",
                                :type => "button",
                                :class => "btn btn-primary btn-block",
                                :on_click => run_1k,
                                "Create 1,000 rows",
                            ),
                        ),
                        Div(
                            :class => "col-sm-6 smallpad",
                            Button(
                                :id => "runlots",
                                :type => "button",
                                :class => "btn btn-primary btn-block",
                                :on_click => run_10k,
                                "Create 10,000 rows",
                            ),
                        ),
                        Div(
                            :class => "col-sm-6 smallpad",
                            Button(
                                :id => "add",
                                :type => "button",
                                :class => "btn btn-primary btn-block",
                                :on_click => add_1k,
                                "Append 1,000 rows",
                            ),
                        ),
                        Div(
                            :class => "col-sm-6 smallpad",
                            Button(
                                :id => "update",
                                :type => "button",
                                :class => "btn btn-primary btn-block",
                                :on_click => update_10th,
                                "Update every 10th row",
                            ),
                        ),
                        Div(
                            :class => "col-sm-6 smallpad",
                            Button(
                                :id => "clear",
                                :type => "button",
                                :class => "btn btn-primary btn-block",
                                :on_click => clear_rows,
                                "Clear",
                            ),
                        ),
                        Div(
                            :class => "col-sm-6 smallpad",
                            Button(
                                :id => "swaprows",
                                :type => "button",
                                :class => "btn btn-primary btn-block",
                                :on_click => swap_rows,
                                "Swap Rows",
                            ),
                        ),
                    ),
                ),
            ),
        ),
        Table(
            :class => "table table-hover table-striped test-data",
            Tbody(
                For(rows; key = r -> r.id) do row
                    Tr(
                        :class => BindClass(is_selected, row.id, "danger", ""),
                        Td(:class => "col-md-1", row.id),
                        Td(
                            :class => "col-md-4",
                            A(:on_click => () -> set_selected(row.id), row.label),
                        ),
                        Td(
                            :class => "col-md-1",
                            A(
                                :on_click => () -> remove_row(row.id),
                                Span(
                                    :class => "glyphicon glyphicon-remove",
                                    Symbol("aria-hidden") => "true",
                                ),
                            ),
                        ),
                        Td(:class => "col-md-6"),
                    )
                end,
            ),
        ),
        Span(
            :class => "preloadicon glyphicon glyphicon-remove",
            Symbol("aria-hidden") => "true",
        ),
    )
end

function build_krausest_bench(
    out_dir::AbstractString;
    batch_for::Bool = true,
    opt_level::Symbol = :Os,
)
    mkpath(out_dir)
    Therapy.clear_island_prop_variants!()
    t0 = time()
    ssr_html = render_to_string(KrausestBench())
    wasm_path = joinpath(out_dir, "island.wasm")
    compiled = compile_island(
        :KrausestBench;
        optimize_wasm = true,
        opt_level = opt_level,
        batch_for = batch_for,
        wasm_out_path = wasm_path,
        wasm_url = "island.wasm",
        hydrate = :eager,
    )
    t1 = time()
    rt_js = Therapy.therapy_wasm_runtime_js()
    write(joinpath(out_dir, "runtime.js"), rt_js)
    write(joinpath(out_dir, "island.js"), compiled.js)
    ver = pkgversion(Therapy)
    html = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>Therapy.jl v$(ver) (Keyed WasmGC)</title>
  <link href="/css/currentStyle.css" rel="stylesheet"/>
  <link rel="preload" href="island.wasm" as="fetch" type="application/wasm" crossorigin/>
</head>
<body>
<div id="main">
$ssr_html
</div>
<script src="runtime.js"></script>
<script src="island.js"></script>
</body>
</html>
"""
    write(joinpath(out_dir, "index.html"), html)
    println(
        "Built $(out_dir) in $(round(t1 - t0, digits = 2))s: " *
            "wasm=$(compiled.wasm_size) B, island.js=$(length(compiled.js)) B, " *
            "runtime.js=$(length(rt_js)) B",
    )
    return compiled
end

if abspath(PROGRAM_FILE) == @__FILE__
    let
        out_dir = joinpath(@__DIR__, "dist", "krausest")
        batch_for = true
        opt_level = :Os
        for arg in ARGS
            if arg == "--no-batch"
                batch_for = false
            elseif arg == "--o3"
                opt_level = :O3
            elseif arg == "--o2"
                opt_level = :O2
            elseif arg == "--oz"
                opt_level = :Oz
            elseif !startswith(arg, "--")
                out_dir = arg
            end
        end
        build_krausest_bench(out_dir; batch_for = batch_for, opt_level = opt_level)
    end
end
