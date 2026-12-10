/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'Content-Security-Policy', value: `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}; connect-src 'self'${process.env.NODE_ENV === 'development' ? '' : '; upgrade-insecure-requests'}` },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' }
];

const desktopBuild = process.env.INTELLIGILE_DESKTOP_BUILD === '1';

const nextConfig = {
  ...(desktopBuild ? {
    // Tauri serves this static export from the app bundle; there is no Node server in the desktop app.
    output: 'export',
    distDir: '.next-desktop',
    images: { unoptimized: true },
    typescript: { tsconfigPath: 'tsconfig.desktop.json' }
  } : {}),
  poweredByHeader: false,
  reactStrictMode: true,
  turbopack: { root: process.cwd() },
  // Static exports can't set response headers; the desktop CSP lives in src-tauri/tauri.conf.json instead.
  ...(desktopBuild ? {} : { async headers() { return [{ source: '/(.*)', headers: securityHeaders }]; } })
};

export default nextConfig;
