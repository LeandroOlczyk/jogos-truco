# Conversor de voz

> Os gritos de seis, nove e doze foram retirados do jogo. O conversor fica aqui caso você queira
> gerar novos gritos (acrescente em `SOUNDS` e `VOICES`, em `src/sound/sounds.js`).

Os gritos de seis, nove e doze que já existiram saíram de uma gravação
falada quase sussurrando ("truco, seis, nove, doze"). Ela foi transformada num grito de
vocalista de rock: voz de tenor (~340 Hz), áspera e com presença. É só processamento de sinal: sem
inteligência artificial e sem gravações de outras pessoas. O passo a passo está nos comentários
de `voz.mjs`:

1. **PSOLA:** muda a altura da voz sem mudar as vogais (aqui: sobe para ~340 Hz), estica a
   vogal tônica e alterna levemente pulsos fortes e fracos (a "voz rachada" do grito).
   Opcional: uma camada uma oitava abaixo dá peito à voz (`octave`).
2. **STFT (espectro):** desloca os formantes (`alpha`) e equaliza cada
   palavra em direção a uma curva de voz gritada (`target`). É isso que tira o som de sussurro:
   a voz baixinha quase não tem energia entre 1,5 e 4 kHz. Depois mistura ruído (rouquidão).
3. **Acabamento:** saturação em paralelo, compressor, de-esser (abaixa os S depois da
   compressão), sala curta, limitador, volume igual ao do grito de truco e fades.

## Como refazer

Os scripts leem WAV mono de 44100 Hz. Converta os originais antes (pelo Audacity, por exemplo,
ou com `opusdec --rate 44100` e `oggdec`). `truco.wav` (o `voz-truco.ogg` convertido) serve de
referência de volume.

```bash
cd tools/voz
T="120:-10,200:-5,350:-1,600:1,1000:0,2000:1,3000:2,4000:-1,5500:-6,8000:-13,11000:-20"
C="src=fonte.wav ref=truco.wav target=$T eqmode=voiced drive=3 sat=0.3 comp=-12 limit=1 deess=8
   shimmer=0.2 jitter=0.03 rjit=0.04 rough=0.35 unv=0.5 eqmax=16 alpha=1.04 gamma=0.6 hp=120
   room=0.25"
node voz.mjs $C unv=0.3 out=voz-seis.wav from=2.64 to=3.36 f0=330 sa=2.83 sb=3.02 stretch=1.5 mark=3.04
node voz.mjs $C out=voz-nove.wav from=4.0 to=4.56 f0=345 sa=4.05 sb=4.25 stretch=1.6 boost=4.36:4.56:7 mark=4.37
node voz.mjs $C deess=3 out=voz-doze.wav from=5.5 to=5.96 f0=360 sa=5.55 sb=5.70 stretch=1.6 boost=5.72:5.96:7 mark=5.72
```

`from`/`to` marcam onde está a palavra na gravação. `node pitch.mjs fonte.wav` mostra a
energia e a altura a cada 10 ms, e ajuda a achar as palavras.

## Parâmetros

| parâmetro | o que faz |
|---|---|
| `f0` | altura do pico da voz, em Hz (mais baixo = mais grave) |
| `gamma` | quanto a melodia da fala original é mantida (1 = toda; 0 = nota fixa) |
| `sa`, `sb`, `stretch` | trecho da vogal a esticar e quanto |
| `octave` | volume (dB) da camada uma oitava abaixo; sem ele, não há camada |
| `alpha` | deslocamento de formantes (< 1 = voz "maior"; > 1 = "menor") |
| `shimmer`, `jitter` | rosnado / voz rachada: pulsos alternados mais fracos e deslocados |
| `rjit`, `rough` | rouquidão: irregularidade da altura e ruído misturado |
| `target` | curva de espectro desejada (`frequência:dB,...`); sem ela, copia o espectro de `ref` |
| `eqmode=voiced` | mede o espectro só nas vogais de cada palavra |
| `eqmax` | limite (dB) da equalização |
| `unv` | volume das consoantes surdas (S, T, C) antes do processamento |
| `drive`, `sat` | força da saturação e quanto dela é misturado (0 a 1) |
| `comp` | limiar (dB) do compressor |
| `deess` | quanto (dB) abaixar os S depois da compressão |
| `room` | quantidade de sala (reverb curto) |
| `limit` | limitador suave nos picos |
| `hp` | corte de graves (Hz) |
| `boost` | `início:fim:dB`, reforça uma sílaba fraca |
| `mark` | tempo na gravação original; mostra onde ele cai no arquivo final (vira o `beats` em `src/sound/sounds.js`) |

Depois converta para OGG (`oggenc -q 5`) e copie para `public/sounds/`.

Versões anteriores, caso queira voltar:
- grito agudo imitando o `voz-truco.ogg`: `f0` perto de 520 Hz, `alpha=1.12`, sem `target`
  (equalização copiada do TRUCO com `saveeq=`/`loadeq=`);
- voz grave com rosnado: `f0` 118–130, `alpha=0.88`, `octave=-9`, `shimmer=0.45`, `drive=4`,
  `sat=0.45`, `comp=-18`, `deess=9`, `room=0.2`, `hp=60`.
