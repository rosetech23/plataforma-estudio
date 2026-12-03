// La regla que acompanya cada exercici de gramàtica (la retroalimentació que veu l'alumnat en Aules).
// És un text fix i revisat, no el que escriu la IA: en la prova a cegues del 3-12-2026, dos dels 23
// exercicis lliurats donaven una regla mal escrita («-s» en compte de «vocal + s»), que ensenyaria a
// escriure malament plurals com «fàcils» o «exàmens». La professora el pot canviar en cada exercici.
import type { TipusGramatica } from './esquema.ts';

export const REGLA_GRAMATICA: Record<TipusGramatica, string> = {
  accentuacio:
    "Porten accent les paraules agudes acabades en vocal, en vocal seguida de -s o en -en o -in (sofà, cafés, entén, Berlín); les planes que no acaben així (fàcil, àlbum, exàmens), i totes les esdrúixoles (història, música). Algunes paraules d'una síl·laba porten accent per a distingir-se d'una altra que s'escriu igual: és/es, més/mes, té/te, sé/se, sí/si, són/son.",
  pronoms_febles:
    "Els pronoms febles van davant del verb o darrere, units amb un guionet o un apòstrof: «la compre», «vull comprar-la», «l'he comprada», «compra'l». Davant d'un verb que comença per vocal o h, en general s'apostrofen (m', t', s', l', n'); darrere d'un verb acabat en vocal, s'usen les formes reduïdes ('m, 't, 's, 'l, 'ns, 'ls, 'n), però «us» s'escriu amb guionet: «perdre-us». El pronom concorda en gènere i nombre amb el que substituïx.",
};
