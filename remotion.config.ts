import { Config } from '@remotion/cli/config';
import fs from 'fs';

// Path Chromium khusus mesin cloud; di Mac (path tidak ada) Remotion mengunduh/memakai browsernya sendiri.
const CLOUD_CHROME = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
if (fs.existsSync(CLOUD_CHROME)) {
  Config.setBrowserExecutable(CLOUD_CHROME);
  Config.setChromiumOpenGlRenderer('swangle');
}

// Mode objek 3D: OBJEK=3d npx remotion bundle ... / OBJEK=3d bash scripts/render_<kode>.sh
// Import '../shared/shapes' dan '../shared/library' di kode episode dialihkan ke src/shared3d saat bundling.
// Kode episode tidak berubah. Tanpa OBJEK=3d hasilnya tetap flat seperti biasa.
if (process.env.OBJEK === '3d') {
  const alih = {
    apply(compiler: any) {
      compiler.hooks.normalModuleFactory.tap('Objek3D', (nmf: any) => {
        nmf.hooks.beforeResolve.tap('Objek3D', (r: any) => {
          const m = /^\.\.\/shared\/(shapes|library)$/.exec(r.request);
          if (m && !/[\\/]src[\\/]shared/.test(r.context)) r.request = `../shared3d/${m[1]}`;
        });
      });
    },
  };
  Config.overrideWebpackConfig((c) => ({
    ...c,
    plugins: [...(c.plugins ?? []), alih],
    cache: c.cache && typeof c.cache === 'object' && c.cache.type === 'filesystem' ? { ...c.cache, name: `${c.cache.name ?? 'remotion'}-objek3d` } : c.cache,
  }));
}
