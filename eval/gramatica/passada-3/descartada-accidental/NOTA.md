# Execució accidental de la passada 3 (descartada sense mirar-la)

A les 23:44:55 del 3-12-2026, en comprovar si `passada-3.mjs` es carregava, el vaig **executar** per
error (`node -e "import(...)"` executa el mòdul). Es van llançar els 6 casos en paral·lel. Un de sol,
2ESO, es va escriure a les 23:46:04. El procés va morir abans d'escriure els altres 5, perquè l'eixida
anava a una canonada tancada (EPIPE).

- La primera crida (23:44:55) és **posterior** a la primera versió de l'annex (efb0334, 23:44:38) i
  **anterior** a la versió definitiva (8894f66, 23:46:22). La versió definitiva afig la línia «"us"
  darrere del verb, amb guionet» que van demanar 8d i 83.
- Per això **no es puntua**: l'ordre «annex abans de la primera crida» no es complix amb la versió
  definitiva. Ningú no ha mirat el contingut del fitxer. Es guarda només perquè es puga auditar i
  perquè el seu cost compte.
- Cost: 0,047846 $ registrat (el fitxer), més una estimació a l'alça de 0,45 $ per als 5 casos perduts
  (`crides-perdudes.json`). Les dos coses compten en el límit de 2,60 $.
- La passada 3 que es puntua es genera de nou, sencera (6 casos), després de 8894f66.
