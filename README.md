# DUAT — Guerras Egípcias

Card game de tema egípcio no estilo Marvel Snap: 3 vias, 4 espaços por lado,
energia 1→6 em 6 rodadas, revelação simultânea por prioridade, vitória por
2 de 3 vias. Joga em **hotseat** (mesa compartilhada) ou **online** contra outro
jogador, com servidor autoritativo.

**Jogar:** https://brunoebaraujo.github.io/Guerras_Egipcias/

---

## Versão 2.2.0

- O menu se adapta à largura de tela. A mesa indica liderança por via, prioridade, energia após o posicionamento e efeitos de Selo e Maat visíveis. A prévia não resolve a rodada.
- No celular, selecione uma carta e escolha uma das três vias na barra inferior ou no tabuleiro. A lupa mostra a carta e os modificadores. A mão rola horizontalmente.
- Histórico mostra revelações, movimentos, invocações, destruições e placar de fim de rodada. Filtre uma rodada e expanda a linha da carta para consultar sua habilidade. Duat lista ocorrências de destruição, mesmo quando a carta retorna. Consumir uma carta não conta como destruição.
- O histórico dura uma partida. O registro detalhado para exportação fica disponível em partidas locais compartilhadas e após o duelo com o bot. No WebXR, o painel mostra o total de destruições e a última perda.
- No editor, pesquise pelo nome, tipo ou efeito. Os números na curva indicam quantas cartas de cada custo estão no deck selecionado. Toque no custo para filtrar e use No deck para revisar a seleção. A média considera as cartas escolhidas antes das outorgas.

## Versão 2.1.1

- Amon passa de 5 para 4 de Poder e mantém a aura de +1 para as demais cartas aliadas.
- Montu custa 4 de energia e mantém +2 para os Guerreiros.
- No primeiro Sinal, Moisés ganha +1 e compra a primeira carta que não seja Praga. Se só houver uma vaga, essa compra tem prioridade sobre a corrente.
- Nos Sinais seguintes, se o Poder estiver em zero ou abaixo, Moisés recupera para 1 antes de dobrar. O efeito de Maat continua valendo.

### Torneio de balanceamento

Para reproduzir os 10.080 duelos com os oito decks originais, execute `npm run arena -- 10080 5 5 duat21 arena-211.json`. Cada deck disputou 2.520 partidas, alternando os lados. Os resultados medem bots de nível 5.

| Deck | 2.1.0 | Moisés e Montu | 2.1.1 com Amon |
|---|---:|---:|---:|
| Padrão | 55,4% | 56,3% | 51,8% |
| Exército | 56,1% | 50,8% | 52,3% |
| Sacrifício | 45,8% | 45,7% | 48,5% |
| Controle | 46,3% | 46,1% | 46,0% |
| Bênção | 51,5% | 52,6% | 50,4% |
| Assassinos | 51,2% | 44,2% | 46,6% |
| Pragas | 40,5% | 50,4% | 51,5% |
| Animais | 51,1% | 51,5% | 50,2% |

## Versão 2.1.0

Em **Jogar contra Bot** escolha os dois decks e um nível de 1 a 8. O estilo muda a partir do nível 5. Em VR use o seletor antes de entrar ou o botão de nível à esquerda de Iniciar na mesa. Não há envio de jogadas a um serviço de IA. As ações são escolhidas antes do planejamento humano e aplicadas no fechamento.

- Níveis 1–4 usam sorteio, energia, Poder e comparação das vias.
- Nível 5 avalia habilidades, arquétipos e combinações. Nível 6 explora sequências com largura limitada e resolve as alternativas no motor.
- Níveis 7 e 8 usam respectivamente até 3 e 9 cenários de resposta. Projetam também uma rodada futura em parte das amostras. As respostas são hipóteses geradas com decks de fábrica e as cartas já públicas. Não representam probabilidades calibradas.
- A busca pesada usa um worker e um limite de tempo. Se não for possível carregar o worker, o nível 5 assume. A reprodução registra as ações efetivas, pois o tempo disponível pode variar por dispositivo.
- **Simulação** usa um worker separado sem limite de tempo por decisão, listas de fábrica, sorteios reproduzíveis e alternância de assentos. Salve o JSON antes de sair. A amostra permite navegar pela partida e pelo placar. O laboratório é local e não requer conta.
- Na raiz, execute `npm run arena -- 10080 5 5 duat21 arena.json` para reproduzir o torneio. Cada confronto usa os dois lados com a mesma semente. O relatório contém contagens de uso, Poder acumulado por rodada, pares em ordem de jogada, energia, ativações, movimentos, sobras de mão e amostras. Divida os totais pelo número de jogos do deck para obter médias.
- Para comparar níveis sem favorecer o primeiro deck use `node scripts/ladder.mjs 8 5 56`. Cada cenário é repetido com as mesmas compras e os níveis invertidos. Em laboratório, a comparação de níveis com decks distintos também reflete a diferença entre os decks.

## Versão 2.0.0

O menu abre o modo WebXR em [vr/](https://brunoebaraujo.github.io/Guerras_Egipcias/vr/).
Os oito decks de fábrica ficam em `src/domain/presets.js`. As edições pessoais do navegador permanecem locais.
O comando `npm run build` confere artes e gera o mesmo motor para VR, desktop e celular.
A preparação também roda em `npm run dev` e `npm run test:vr`. Após edições no motor durante o desenvolvimento, execute `npm run vr:sync` e recarregue o VR.
O VR permite uma partida local contra o bot. O multiplayer web exige a atualização conjunta do servidor e cliente para o protocolo 3.
Quando mudar a lógica de resolução sem mudar os parâmetros das cartas, incremente RULESET_VERSION no motor.
A sala mantém um registro privado e temporário das ações aceitas, limitado a 2048 entradas. Registros truncados não permitem reprodução. Nenhum histórico de partidas é publicado ou salvo em banco.
Para reverter, restaure a mesma revisão no servidor e no site. Revisões anteriores à integração podem não conter a pasta VR.

## Rodar localmente

```bash
npm ci --legacy-peer-deps
npm run dev            # http://localhost:5173

# multiplayer local (opcional, em outro terminal)
npm ci --prefix server
node server/index.js   # porta 8080 (ou $PORT)
```

## Verificar antes de commitar

```bash
npm run lint           # eslint (no-undef pega variável fora de escopo)
npm run typecheck      # tsc --checkJs sobre o JSDoc
npm test               # 650+ testes, ~11s
npm run test:server    # integração real: sobe o servidor e abre WebSockets
npm run assets:conferir # derivadas de arte em dia
npm run build
```

O CI (`.github/workflows/deploy.yml`) roda tudo isso mais os fluxos E2E em
Chromium. Push na `main` publica o Pages e redeploya o servidor no Render
**apenas quando `domain/`, `match/` ou `server/` mudam** — deploy do frontend
não derruba partidas online em curso.

---

## Arquitetura

Três camadas, com fronteiras verificadas por `src/architecture.test.js`.

| onde | o quê |
|---|---|
| `src/domain/engine.js` | `CARDS`/`PRAGAS`/`TOKENS`, `power()`, `destroyList()`, resolvers |
| `src/domain/effects/` | registry de efeitos, um arquivo por família |
| `src/domain/events.js` | barramento de eventos, com trava de profundidade |
| `src/domain/rng.js` | PRNG semeado (mulberry32) e Fisher-Yates |
| `src/domain/rules.js` | `DECK_SIZE`, `MAX_ROUND`, `VIAS` — fonte única |
| `src/domain/cards/schema.js` | `validarColecao()`, roda no CI |
| `src/match/index.js` | `freshMatch`, `applyAction(state, action) -> { state, error? }` |
| `src/match/phases.js` | tabela de transições e invariantes de fase |
| `src/ui/` | React. Só lê do domínio; nunca muta estado |
| `src/net/filterState.js` | filtro do estado por assento (lista de permissão) |
| `src/storage/` | biblioteca de decks (localStorage) e migrações |
| `server/index.js` | transporte, lobby, relógio da revelação |

`src/domain/` e `src/match/` são **puros**: sem React, sem DOM, sem I/O.

**O servidor importa o mesmo `src/match/` do cliente.** Não há regra duplicada,
e por isso não há como cliente e servidor divergirem.

### Invariantes que o CI protege

- `domain/` e `match/` não importam React nem tocam `window`
- `ui/` não importa resolvers do motor
- `validarColecao()` retorna zero erros
- mesma seed + mesmas ações → estado idêntico byte a byte
- o estado enviado ao cliente passa por **lista de permissão**
  (`src/net/filterState.js`): campo novo é invisível por padrão, e não vaza
  jogada oculta do adversário por esquecimento

---

## Adicionar uma carta

Uma carta é **dado**, não código. Se ela usa um efeito que já existe:

1. Acrescente a definição em `src/domain/engine.js` (`CARDS`):

```js
{ key: "hathor", nome: "Hathor", tipo: "Divindade", custo: 2, poder: 3,
  arch: "buff", trigger: "entrar", arte: "hathor",
  texto: "Ao Entrar: dê +3 a um aliado aleatório na via.",
  lore: "...",
  efeitos: [{ id: "buffRandomAlly", value: 3 }] }
```

2. Gere a arte 1000×1000 em `public/cartas/hathor.webp` e rode
   `npm run assets:resolucoes` (cria as derivadas 256/512 usadas pelo `srcset`).
   Commite as derivadas **e** `public/cartas/resolucoes.json`.

3. `npm test`. Pronto.

**`efeitos[]` é a única fonte dos parâmetros.** Não existe flag paralela: editar
`efeitos[].value` muda o jogo de verdade. Um `id` que não esteja no registry é
erro de validação, não um efeito silenciosamente inerte.

### Adicionar um efeito novo

Registre em `src/domain/effects/`, e nada em `match/` precisa mudar:

```js
registrarEfeito("buffRandomAlly", {
  fase: "enter",
  resolver: ({ state, card, definition, rng }) => { /* ... */ },
});
```

Fases declaradas no registry: `enter`, `continuous` (contribui para `power`),
`death`, `reaction`, `activated`, `passive`. As de morte chegam pelos eventos
`beforeDeath` e `afterDeaths`, emitidos por `destroyList` — com ordem
determinística e trava de profundidade (`MAX_EVENT_DEPTH = 16`) contra cadeias
infinitas do tipo "ao morrer, destrua um aliado".

Vários efeitos registram um resolver nulo de propósito: existem para serem
DESCOBERTOS (`cartaTemEfeito`) e validados, enquanto o comportamento vive num
handler de evento ou numa contribuição de poder.

### Balanceamento

Mudança de balanceamento vai em **commit separado** de mudança estrutural, com
justificativa. Para checar que um refactor não alterou o jogo, compare partidas
semeadas: mesma seed deve produzir o mesmo trace.

---

## Determinismo

A aleatoriedade vive no estado (`state.random`), não em `Math.random`. Isso é o
que permite reproduzir bug a partir da seed, simular balanceamento em massa e,
no futuro, replay e espectador. `Math.random` direto em `domain/` ou `match/`
é bug — use `rng` injetado e `shuffleWithRng` (Fisher-Yates; `sort(() => rng()
- 0.5)` é enviesado).

## Arte

- Mestra 1000×1000 WebP em `public/cartas/<chave>.webp`
- Derivadas 256/512 geradas por `npm run assets:resolucoes` (nunca ampliam)
- Caminho de arte **só** por `src/ui/arte.js` — usa `srcset` e
  `import.meta.env.BASE_URL` (o Pages serve de subdiretório; caminho absoluto
  quebra)
- `arteFoco: "center 0%"` para cartas com coroa/asas altas
- A moldura é `public/moldura.png`; posições em `%` no objeto `POS` de
  `src/Carta.jsx`; geometria do tabuleiro no objeto `BOARD` de
  `src/ui/game/DesktopGameComponents.jsx`

Detalhes de direção de arte: skill `guerras-arte-standards`.

## Multiplayer

- Servidor Node + `ws` em `server/index.js`, Render (free tier: ~1min de
  cold start na primeira conexão)
- `CONTENT_SIG` (hash da coleção) é trocado no handshake; versão divergente
  bloqueia a sala em vez de deixar dois jogadores com regras diferentes
- O servidor valida deck com `deckValido` — a validação do cliente é conforto,
  não confiança
- O relógio da revelação e da exibição de Praga é do servidor: cliente não
  conduz ritmo, senão um jogador corta a apresentação do outro

## Stack

Vite + React + Tailwind. Três dependências de produção (`react`, `react-dom`,
`ws`). Sem biblioteca de estado, UI ou utilidade — de propósito.
