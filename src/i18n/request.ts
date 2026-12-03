import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { esIdioma, GALETA_IDIOMA, IDIOMA_PER_DEFECTE } from './config';

// Sense rutes per idioma: l'idioma l'elegix cada usuari i es guarda en una galeta i en el seu perfil.
export default getRequestConfig(async () => {
  const valor = (await cookies()).get(GALETA_IDIOMA)?.value;
  const locale = esIdioma(valor) ? valor : IDIOMA_PER_DEFECTE;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
