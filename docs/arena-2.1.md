# Guerras Egípcias 2.1 · Torneio dos oito decks

Em 10.080 partidas de nível 5 contra nível 5, houve 53 empates e 5.067 vitórias do lado com prioridade inicial. Cada lista disputou 2.520 partidas, 360 contra cada adversário. A cada par de partidas os decks trocaram de assento sob a mesma semente. O bot usa a posição inicial da rodada. Os números não estimam o desempenho de jogadores humanos.

| Deck | Vitórias | Empates | Derrotas | Vitórias / partidas | Energia usada | Movimentos | Ativações |
|---|---:|---:|---:|---:|---:|---:|---:|
| Exército | 1414 | 18 | 1088 | 56,1% | 87,9% | 280 | 0 |
| Padrão | 1396 | 17 | 1107 | 55,4% | 87,6% | 217 | 0 |
| Bênção | 1299 | 14 | 1207 | 51,5% | 89,1% | 329 | 1650 |
| Assassinos | 1291 | 11 | 1218 | 51,2% | 88,4% | 0 | 0 |
| Animais | 1287 | 11 | 1222 | 51,1% | 87,1% | 327 | 0 |
| Controle | 1167 | 19 | 1334 | 46,3% | 87,8% | 236 | 0 |
| Sacrifício | 1153 | 9 | 1358 | 45,8% | 88,1% | 246 | 0 |
| Pragas | 1020 | 7 | 1493 | 40,5% | 91,0% | 250 | 0 |

**Principal risco.** Pragas venceu apenas 92 de 360 confrontos contra Controle e 107 contra Assassinos. Contra Animais, venceu 191 de 360. Investigar a sobrevivência de Moisés e o uso das bênçãos antes de modificar o texto de qualquer carta.

## Comparação de dificuldade

As compras iniciais e os decks permanecem iguais em cada par. Os bots alternam os lados. O laboratório não impõe o tempo máximo de busca da interface. Cada linha mostra o resultado do nível mais alto na comparação.

| Níveis | Jogos | Vitórias | Derrotas | Empates |
|---|---:|---:|---:|---:|
| 5 contra 1 | 560 | 448 | 110 | 2 |
| 6 contra 3 | 224 | 175 | 48 | 1 |
| 8 contra 5 | 112 | 80 | 32 | 0 |

## Confrontos

| Deck A × Deck B | Vitórias A | Vitórias B | Empates |
|---|---:|---:|---:|
| Padrão × Exército | 179 | 180 | 1 |
| Padrão × Sacrifício | 237 | 121 | 2 |
| Padrão × Controle | 236 | 119 | 5 |
| Padrão × Bênção | 172 | 185 | 3 |
| Padrão × Assassinos | 226 | 131 | 3 |
| Padrão × Pragas | 187 | 172 | 1 |
| Padrão × Animais | 159 | 199 | 2 |
| Exército × Sacrifício | 206 | 152 | 2 |
| Exército × Controle | 244 | 112 | 4 |
| Exército × Bênção | 203 | 154 | 3 |
| Exército × Assassinos | 200 | 156 | 4 |
| Exército × Pragas | 196 | 163 | 1 |
| Exército × Animais | 185 | 172 | 3 |
| Sacrifício × Controle | 198 | 161 | 1 |
| Sacrifício × Bênção | 152 | 208 | 0 |
| Sacrifício × Assassinos | 144 | 215 | 1 |
| Sacrifício × Pragas | 227 | 131 | 2 |
| Sacrifício × Animais | 159 | 200 | 1 |
| Controle × Bênção | 142 | 213 | 5 |
| Controle × Assassinos | 185 | 175 | 0 |
| Controle × Pragas | 266 | 92 | 2 |
| Controle × Animais | 182 | 176 | 2 |
| Bênção × Assassinos | 184 | 175 | 1 |
| Bênção × Pragas | 196 | 164 | 0 |
| Bênção × Animais | 159 | 199 | 2 |
| Assassinos × Pragas | 252 | 107 | 1 |
| Assassinos × Animais | 187 | 172 | 1 |
| Pragas × Animais | 191 | 169 | 0 |

## Reprodução local

~~~sh
node scripts/arena.mjs 10080 5 5 duat21 arena.json
node scripts/ladder.mjs 5 1 280
node scripts/ladder.mjs 6 3 112
node scripts/ladder.mjs 8 5 56
~~~
