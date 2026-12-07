# Truco

Truco Paulista em React + JavaScript, feito como projeto de estudos.
Dá para jogar 1 contra 1 (você contra um bot) ou 2 contra 2 (você e um bot parceiro contra dois bots),
em quatro temas de mesa: Vegas Cassino, Motorcycle Club (garagem de motoclube, com baralho preto e
dourado e verso de águia), Boteco do Zé
(com baralho espanhol: oros, copas, espadas e bastos) e Natal (veludo vermelho, borda de bengala
doce, neve caindo e um baralho natalino: Papai Noel, Mamãe Noel, quebra-nozes e árvore no verso).

Pedir truco é briga de bar: quando você pede, sai o grito "TRUCOOO!" (gravação); cada pedido bate na mesa (2 murros no
truco, 3 no seis e no nove, 4 no doze, com copos e fichas pulando), a mesa treme e aparece um
balão com a fala. As falas dos balões ficam em `src/sound/falas.js`: é só acrescentar as suas.
O grito gravado só toca no seu "Pedir Truco"; seis, nove, doze e os pedidos dos bots ficam
com os murros, a bagunça e o balão. Os murros caem nas sílabas do grito (`VOICES` em
`src/sound/sounds.js`, onde também dá para acrescentar gritos para os outros pedidos).

O jogo é uma melhor de 3: três partidas de 12 pontos, e quem ganhar duas é o campeão. No fim
de cada partida aparece um letreiro na mesa, os copos brindam ("tim-tim") e o placar volta a
zero. Abaixo do placar ficam 3 copos de cerveja, um por partida. Eles começam cheios e, quando
uma partida termina, o copo dela é bebido (fica vazio), com o nome de quem ganhou embaixo
(verde se foi você, vermelho se foi o rival).

No fim de cada mão aparece uma frase no meio da mesa por 2 segundos: comemoração quando você
(ou a sua dupla) ganha, zoeira quando perde. Depois as cartas são recolhidas e a próxima mão é
distribuída sozinha, sem botão. As frases ficam em `src/mensagens.js`: é só acrescentar as suas.

Os bots jogam com jeito de gente (`src/bots/simpleBot.js`): pedem truco com mão boa (2, 3,
manilhas e rodadas já ganhas contam como cartas fortes), mas também blefam sem ter nada, olham o
placar (perdendo, arriscam mais; se correr já entrega a partida, aceitam), lembram das cartas que
já saíram (sabem quando a carta deles virou a maior), empatam quando empatar resolve a mão e às
vezes guardam a carta mais forte para o fim, esperando você pedir truco para aumentar em cima.

Cada bot tem o seu perfil (`src/bots/perfis.js`, onde também fica o nome dele: criar, renomear
ou mudar um bot é mexer num lugar só): o quanto mente, o quanto arrisca, o quanto esconde o
jogo, se conta as cartas e o tempo que leva para jogar. O Armando Pinto truca até sem
nada, o Zé do Fusca corre de qualquer grito, o Akino Rego nunca blefa, o Tomaz Turbando aceita
tudo e o Zelador Osvaldo fica quieto com mão boa. Passe o mouse no nome do bot para ver o jeito
dele.

A tela se ajusta ao tamanho da janela: o tamanho das cartas sai da altura disponível
(variável `--card-w` em `src/styles.css`), então a mesa inteira cabe sem rolar a página.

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
├── components/    peças da tela (Menu, Seat, Table, Actions, Scoreboard, SeriesCounter,
│                  GameOverBanner, ThemePicker, Card)
├── sound/         sons do jogo (tocados a partir do log de eventos), falas e gritos de truco
├── themes/        temas: cores (themes.css) e desenhos SVG de cada tema
├── cardSets.js    baralhos: pasta das imagens e nome das cartas (Sota, Cavalo, Rei...)
├── animation.js   tempos das animações de distribuir e recolher as cartas
├── Game.jsx       uma partida: useReducer + bots + animação de fim de mão
└── App.jsx        alterna entre o menu e a partida
tools/voz/         conversor de voz (Node, sem dependências), para criar gritos a partir de uma gravação
tools/natal/       gera o baralho de Natal em SVG: node tools/natal/baralho.mjs
```

O motor (`engine/`) não sabe que o React existe. A tela só lê o estado e envia ações
(`PLAY_CARD`, `ASK_TRUCO`, `ACCEPT`, `RAISE`, `RUN`, `PLAY_ELEVEN`, `NEXT_HAND`, `NEXT_GAME`, `NEW_GAME`).

## Regras implementadas

- Baralho de 40 cartas; força: 4 5 6 7 Q J K A 2 3. No baralho espanhol, Q, J e K são
  sota, cavalo e rei (10, 11 e 12).
- Manilha = carta seguinte à vira; entre manilhas: ♦ < ♠ < ♥ < ♣ (zap).
- 2 ou 4 jogadores. Com 4, os parceiros ficam frente a frente e jogam em dupla.
- Mão em melhor de 3 rodadas, com as regras de empate. Empate entre parceiros conta como vitória da dupla.
- Truco → seis → nove → doze; só a dupla adversária responde; quem corre entrega o valor já aceito.
  Quem pediu (ou aumentou) por último não pode pedir de novo: se o bot aceitou o seu truco, só
  ele pode pedir seis. Depois disso, você pode pedir nove, e ele, doze.
- Correr também na sua vez, sem pedido de truco ("ir pro baralho"), quando a mão está ruim.
- Partida até 12 pontos, em melhor de 3 partidas (quem ganhar 2 leva). Quem começa a dar as
  cartas troca a cada partida.
- Mão de onze: quando só uma dupla está com 11, ela olha as cartas e decide, antes da primeira
  carta, se joga ou corre (`decidingTeam`). Jogando, a mão vale 3 para quem ganhar; correndo, o
  adversário ganha 1 e quem correu continua com 11 (e decide de novo na próxima mão). Só a dupla
  com 11 decide, e no 2 contra 2 ela vê as cartas do parceiro (os bots também: veja `decideEleven`
  em `src/bots/simpleBot.js`). Ninguém pode pedir truco na mão de onze (`isMaoDeOnze`): o botão
  fica bloqueado, então a punição de quem pede truco nessa mão nunca chega a acontecer.
- Escurinha (mão de ferro): no 11 a 11 todas as cartas vêm viradas, inclusive as suas, e os
  bots também jogam no escuro. Não tem truco nem correr: quem ganhar a mão leva a partida.
- Carta coberta: da 2ª rodada em diante dá para jogar a carta virada para baixo (botão "Jogar
  coberta" e depois a carta). Ela vale zero, perde até para o 4, e ninguém vê qual era. Se as
  duas duplas jogarem só cobertas, a rodada empata. Os bots cobrem a carta que vai para o
  descarte (quando não dá para ganhar a rodada, ou o parceiro já está ganhando). Na escurinha
  não tem coberta, porque as cartas já vêm viradas (`canCover` e `playStrength`).

## Ainda não implementado

- Sinais entre parceiros no 2 contra 2

## Créditos

- Cartas: "Vector Playing Cards", de Byron Knoll — domínio público (`public/cards/LICENSE.txt`).
  O baralho dourado do Motorcycle Club foi gerado a partir delas.
- Baralho espanhol do Boteco do Zé: recortado da foto "Spanish deck Fournier", de Cantabrucu
  (Wikimedia Commons) — CC0, domínio público (`public/cards/espanhol/LICENSE.txt`).
- Sons: "Casino Audio", de Kenney (kenney.nl) — CC0 (`public/sounds/LICENSE-kenney.txt`).
  Os murros na mesa foram mixados a partir de gravações CC0 de qubodup, Independent.nu
  Ljudbank e Vehicle (`public/sounds/LICENSE.txt`).
- Grito de truco: "TRUCOOOOOOOOOOOO", do Myinstants (enviado por iselect). Licença desconhecida:
  só para estudo, veja o aviso em `public/sounds/LICENSE.txt` antes de publicar.
- Verso das cartas, desenhos das mesas (águia, manchas), os copos de cerveja e o baralho de
  Natal inteiro: desenhados para este projeto (SVG).
