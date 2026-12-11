import { defineConfig } from 'vite';
import auwla from '@auwla/vite';

export default defineConfig({
  base: '/frameworks/keyed/auwla/dist/',
  plugins: [auwla({ clientEntry: 'src/main.ts' })],
});
