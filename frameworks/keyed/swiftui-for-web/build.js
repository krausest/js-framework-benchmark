import { mkdirSync, writeFileSync } from 'node:fs';
import { getAnimationStyles } from './src/swiftui-for-web.js';

// Serve the framework's default stylesheet as a same-origin file under CSP.
mkdirSync('dist', { recursive: true });
writeFileSync('dist/animation.css', getAnimationStyles());
