import { cp, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const projects = [
  'alpine-laptop-tour', 'lantern-drift', 'screenshots', 'sites', 'still-object',
  'templates', 'tidelane-residences', 'draftroom.html', 'app.js', 'styles.css',
];

export default defineConfig({
  base: './',
  plugins: [{
    name: 'preserve-standalone-projects',
    apply: 'build',
    async writeBundle({ dir }) {
      const destination = resolve(root, dir);
      await mkdir(destination, { recursive: true });
      await Promise.all(projects.map(project =>
        cp(resolve(root, project), resolve(destination, project), { recursive: true }),
      ));
    },
  }],
});
