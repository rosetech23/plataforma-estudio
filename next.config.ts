import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // El diccionari valencià (hunspell en WASM i els fitxers .aff/.dic) es carrega des de node_modules en
  // temps d'execució: no s'empaqueta, i els fitxers del diccionari es copien a la imatge standalone.
  serverExternalPackages: ['hunspell-asm', 'dictionary-ca-valencia'],
  outputFileTracingIncludes: { '/**': ['./node_modules/dictionary-ca-valencia/index.aff', './node_modules/dictionary-ca-valencia/index.dic'] },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default withNextIntl(config);
