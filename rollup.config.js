/* eslint-env node */

import svelte from 'rollup-plugin-svelte';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import livereload from 'rollup-plugin-livereload';
import terser from '@rollup/plugin-terser';
import css from 'rollup-plugin-css-only';
import copy from 'rollup-plugin-copy';
import opener from 'opener';

import child_process from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function vendorSourcemaps() {
  return {
    name: 'vendor-sourcemaps',
    async transform(code, id) {
      // Strip query strings and null bytes added by other plugins
      const cleanId = id.split('?')[0].replace(/\0/g, '');
      
      if (cleanId.endsWith('vendor/main.js')) {
        const mapPath = cleanId + '.map';
        if (fs.existsSync(mapPath)) {
          const map = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));

          // Embed source content for each source file
          map.sourcesContent = await Promise.all(
            map.sources.map(async (source) => {
              try {
                if (source.startsWith('https://')) {
                  const res = await fetch(source);
                  if (res.ok) return await res.text();
                } else if (source.startsWith('file://')) {
                  const filePath = source.replace('file://', '');
                  if (fs.existsSync(filePath)) {
                    return fs.readFileSync(filePath, 'utf-8');
                  }
                } else if (fs.existsSync(source)) {
                  return fs.readFileSync(source, 'utf-8');
                }
              } catch (e) {
                console.warn(`Could not load source: ${source}`);
              }
              return null;
            })
          );

          return { code, map };
        }
      }
      return null;
    }
  };
}

const production = !process.env.ROLLUP_WATCH;

export default [
  {
    input: 'src/main.js',
    output: {
      sourcemap: !production,
      format: 'iife',
      name: 'app',
      file: 'public/bundle.js'
    },
    watch: {
      include: ['src/**', 'vendor/**']
    },
    plugins: [
      vendorSourcemaps(),

      svelte({
        compilerOptions: {

          // enable run-time checks when not in production
          dev: !production
        }
      }),

      // we'll extract any component CSS out into
      // a separate file - better for performance
      css({ output: 'bundle.css' }),

      copy({
        targets: [
          { src: 'src/*.{html,css,png,svg,json}', dest: 'public' }
        ]
      }),

      resolve({
        browser: true,
        dedupe: ['svelte', '@codemirror/state']
      }),
      commonjs(),

      // In dev mode, call `npm run start` once
      // the bundle has been generated
      !production && serve(),

      // Watch the `public` directory and refresh the
      // browser on changes when not in production
      !production && livereload('public'),

      // If we're building for production (npm run build
      // instead of npm run dev), minify
      production && terser(),

      // In dev mode, open browser once
      // the bundle has been generated
      !production && open()
    ]
  },
  {
    input: 'src/service-worker.js',
    output: {
      sourcemap: !production,
      format: 'iife',
      name: 'appWorker',
      file: 'public/service-worker.js'
    },
    plugins: [
      production && terser()
    ]
  }
];

function serve() {
  let server;

  function toExit() {
    if (server) server.kill(0);
  }

  return {
    writeBundle() {
      if (server) return;
      server = child_process.spawn('npm', ['run', 'start', '--', '--dev'], {
        stdio: ['ignore', 'inherit', 'inherit'],
        shell: true
      });

      process.on('SIGTERM', toExit);
      process.on('exit', toExit);
    }
  };
}

function open() {
  let opened;

  return {
    writeBundle() {
      if (opened) return;

      opened = opener('http://localhost:8080');
    }
  };
}
