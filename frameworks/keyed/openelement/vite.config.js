import { element } from '@openelement/compiler/vite';

// One self-contained JFB entry: the Element compiler plugin lowers src/main.tsx
// and the browser entry lands as a single script (dist/main.js) that index.html
// loads. `base: './'` keeps every emitted URL relative, so the page works
// unchanged from the benchmark's server root.
export default {
  base: './',
  plugins: [
    element({
      generatedElementSite(moduleId) {
        return moduleId === 'src/main.tsx' ? { tag: 'openelement-table', root: 'light' } : null;
      },
    }),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: true,
    rolldownOptions: {
      input: 'src/register.ts',
      output: { entryFileNames: 'main.js' },
    },
  },
};
