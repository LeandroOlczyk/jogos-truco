# Truco

Truco Paulista em React + JavaScript, feito como projeto de estudos.
Dá para jogar 1 contra 1 (você contra um bot) ou 2 contra 2 (você e um bot parceiro contra dois bots),
em três temas de mesa: Vegas Cassino, Rock Bar (com baralho preto e dourado) e Boteco do Zé
(com baralho espanhol: oros, copas, espadas e bastos).

Pedir truco é briga de bar: o jogador bate na mesa (2 murros no truco, 3 no seis e no nove,
4 no doze, com copos e fichas pulando), a mesa treme, aparece um balão com o grito e a voz do
navegador grita a fala. As falas ficam em `src/sound/falas.js`: é só acrescentar as suas.

A distribuição das cartas no começo de cada mão dura exatamente o tempo do som de embaralhar
(`public/sounds/card-shuffle.ogg`): trocando o arquivo, a animação acompanha a nova duração.

## Rodando

```bash
npm install
npm run dev    # abre em http://localhost:5173
npm test       # testes das regras (node:test)
```

## Estrutura

```
src/
├── engine/        regras puras, sem React (cartas, rodadas, duplas, truco, placar) + testes
├── bots/          decisões dos jogadores automáticos
├── components/    peças da tela (Menu, Seat, Table, Actions, Scoreboard, ThemePicker, Card)
├── sound/         sons do jogo (tocados a partir do log de eventos), falas e gritos de truco
├── themes/        temas: cores (themes.css) e desenhos SVG de cada tema
├── cardSets.js    baralhos: pasta das imagens e nome das cartas (Sota, Cavalo, Rei...)
├── animation.js   tempos das animações de distribuir e recolher as cartas
├── Game.jsx       uma partida: useReducer + bots + animação de fim de mão
└── App.jsx        alterna entre o menu e a partida
```

O motor (`engine/`) não sabe que o React existe. A tela só lê o estado e envia ações
(`PLAY_CARD`, `ASK_TRUCO`, `ACCEPT`, `RAISE`, `RUN`, `NEXT_HAND`, `NEW_GAME`).

## Regras implementadas

- Baralho de 40 cartas; força: 4 5 6 7 Q J K A 2 3. No baralho espanhol, Q, J e K são
  sota, cavalo e rei (10, 11 e 12).
- Manilha = carta seguinte à vira; entre manilhas: ♦ < ♠ < ♥ < ♣ (zap).
- 2 ou 4 jogadores. Com 4, os parceiros ficam frente a frente e jogam em dupla.
- Mão em melhor de 3 rodadas, com as regras de empate. Empate entre parceiros conta como vitória da dupla.
- Truco → seis → nove → doze; só a dupla adversária responde; quem corre entrega o valor já aceito.
- Correr também na sua vez, sem pedido de truco ("ir pro baralho"), quando a mão está ruim.
- Partida até 12 pontos.

## Ainda não implementado

- Mão de onze / mão de ferro
- Jogar carta coberta (encoberta)
- Sinais entre parceiros no 2 contra 2

## Créditos

- Cartas: "Vector Playing Cards", de Byron Knoll — domínio público (`public/cards/LICENSE.txt`).
  O baralho dourado do Rock Bar foi gerado a partir delas.
- Baralho espanhol do Boteco do Zé: "Baraja española completa", de Basquetteur (Wikimedia
  Commons) — CC BY-SA 3.0 (`public/cards/espanhol/LICENSE.txt`).
- Sons: "Casino Audio", de Kenney (kenney.nl) — CC0 (`public/sounds/LICENSE-kenney.txt`).
  Os murros na mesa foram mixados a partir de gravações CC0 de qubodup, Independent.nu
  Ljudbank e Vehicle (`public/sounds/LICENSE.txt`).
- Verso das cartas e todos os desenhos dos temas (copos, cinzeiros, fichas, caveira, manchas):
  desenhados para este projeto (SVG).
