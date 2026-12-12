# SwiftUI-For-Web (keyed)

The browser loads native ES modules. Run `npm ci` and `npm run build-prod`
to emit the default animation stylesheet. The page links that file under
the runtime’s stylesheet ID so the framework can reuse it under the benchmark’s
content security policy. From the benchmark root with the server running,
run `npm run rebuild-ci keyed/swiftui-for-web`.

[src/main.js](src/main.js) stores the rows and the selected ID in `State`.
Each row has a reactive label. Custom renderers supply the required HTML
table elements. The framework's `ForEach` renderer reconciles rows by ID
inside the table body and disposes their effects when they leave the list.
Row events use the framework's event delegation.

## Runtime provenance

[src/swiftui-for-web.js](src/swiftui-for-web.js) is an MIT-licensed release
bundle of [SwiftUI-For-Web at f40241d](https://github.com/ShawnBaek/SwiftUI-For-Web/tree/f40241d8b10131aefc8f4236408f4dc4f9124b9c).
The framework is distributed on GitHub. The bundle contains the runtime
and the renderer hooks used by this example. The benchmark app stays in
`src/main.js`. No build step downloads or executes remote code.

To reproduce the runtime, run these commands from the framework root at
the linked revision with Node.js 26.0.0.

```sh
mkdir -p test-results/keyed-runtime
cat > test-results/keyed-runtime/index.html <<'HTML'
<script type="module" src="./runtime.js"></script>
HTML
cat > test-results/keyed-runtime/runtime.js <<'JS'
import { App, ForEach, State, effect } from '../../src/index.js';
export { App, ForEach, State, effect };
export { acquireElement } from '../../src/Core/ElementPool.js';
export { delegateEvent } from '../../src/Core/EventDelegate.js';
export { registerRenderer, renderKeyedRows } from '../../src/Core/Renderer.js';
export { createDescriptor } from '../../src/Core/ViewDescriptor.js';
export { getAnimationStyles } from '../../src/Animation/Animation.js';
JS
node scripts/build.js --entry test-results/keyed-runtime/index.html --bundle --out-dir dist/keyed-runtime
```

The resulting `dist/keyed-runtime/bundle.js` has SHA-256
`95bea35251fb9bd581f4a0571a593b6e5be2ac674f2f35031c0b4a5e7792f2cb`.
