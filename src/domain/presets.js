/* Nomes fixos no código — a fonte de verdade de CADA preset é a sobrescrita do
   jogador (ver `storage/presetLibrary.js`) quando ela existir; sem sobrescrita,
   cai aqui. Renomear ou remover uma chave de `DEFAULT_PRESETS` é seguro: uma
   sobrescrita órfã simplesmente para de aparecer (`effectivePresets`). */
export const DEFAULT_PRESETS = {
  "Padrão":     ["servo","arqueiro","escaravelho","heka","lanceiro","hathor","carruagem","enxame","guardareal","set","general","amon"],
  "Exército":   ["servo","arqueiro","escaravelho","lanceiro","carruagem","montu","guardareal","armadura","selo","heh","general","assassino-medjay"],
  "Sacrifício": ["servo","bennu","mumia","apep","hathor","sobek","escaravelho","sekhmet","osiris","guardareal","general","colosso"],
  "Controle":   ["apep","escaravelho","lanceiro","hathor","anubis","maat","selo","sekhmet","amon","guardareal","general","set"],
  "Bênção":     ["renenutet","hathor","heka","armadura","servo","arqueiro","lanceiro","hu","guardareal","escaravelho","nut","amon"],
  // Assassinos: envenena por marcas acumuladas; Semerj espalha e Seqer-Mau finaliza.
  "Assassinos": ["servo", "arqueiro", "sicario", "heka", "senti", "enxame", "hemsu", "montu", "semerj", "akhu", "general", "seqer-mau"],
  // Moisés traz +10 Pragas: 12 escolhidas viram 22 embaralhadas. As outras 11
  // vagas seguram as duas vias que o Moisés não ocupa.
  "Pragas":     ["moises","servo","arqueiro","lanceiro","carruagem","guardareal","general","colosso","apep","hathor","escaravelho","armadura"],
  // Ocupação: corpo barato nas três vias, Domador para somar e Ápis para fechar.
  "Animais":    ["cao", "cabra-nilo", "ganso", "gato", "macaco", "hiena", "garca", "rebanho", "domador", "apis", "amon", "escaravelho"],
};
