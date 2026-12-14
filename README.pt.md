# YouTube Plus

<!-- yp:readme -->
<p align="center">

<img src="https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/site/src/assets/favicon.svg" width="72" height="72" alt="YouTube Plus">

</p>

<p align="center">

[![CI](https://github.com/NemoKing1210/youtube-plus/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-plus/actions/workflows/ci.yml)
[![Site](https://img.shields.io/badge/website-nemoking1210.github.io-1f6feb?style=for-the-badge&labelColor=0d1117)](https://nemoking1210.github.io/youtube-plus/)
[![Instalar userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js)
[![Licença: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-plus/blob/main/LICENSE)
[![Versão](https://img.shields.io/badge/version-0.69.0-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-plus/blob/main/CHANGELOG.md)

</p>

<p align="center">

[English](https://github.com/NemoKing1210/youtube-plus/blob/main/README.md) · [Русский](https://github.com/NemoKing1210/youtube-plus/blob/main/README.ru.md) · [中文](https://github.com/NemoKing1210/youtube-plus/blob/main/README.zh.md) · [Español](https://github.com/NemoKing1210/youtube-plus/blob/main/README.es.md) · **Português** · [Deutsch](https://github.com/NemoKing1210/youtube-plus/blob/main/README.de.md) · [Français](https://github.com/NemoKing1210/youtube-plus/blob/main/README.fr.md) · [日本語](https://github.com/NemoKing1210/youtube-plus/blob/main/README.ja.md)

</p>
<!-- /yp:readme -->

Um userscript para o [YouTube](https://www.youtube.com) que remove a desordem da
interface e adiciona algumas melhorias ao player — configurado num painel de
configurações que se encaixa à direita e mostra cada alteração na página enquanto
você a faz.

> **Status:** `0.69.0`. Limpeza da interface com pré-visualização ao vivo e uma
> miniatura da página por grupo, controles de grade e de cartões de vídeo,
> Aparência que repinta o próprio YouTube, ferramentas e atalhos do player,
> rolagem automática dos Shorts, estimativas de não gostei, um painel de
> comentários com filtro de spam e tradução, oito idiomas de interface e um
> registro de diagnóstico com migalhas de pão que dura só a sessão.

> O `@updateURL` / `@downloadURL` do script apontam para o `main` do GitHub — a
> URL bruta de instalação abaixo é sempre a compilação mais recente.

## Instalação rápida

1. Instale um gerenciador de userscripts ([Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) ou
   [ScriptCat](https://scriptcat.org/) recomendados).
2. Instale pelo GitHub (URL bruta abaixo).

**URL de instalação (GitHub — a mais recente):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js
```

[![Instalar](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js)

### Instalar a partir de URL (painel)

| Gerenciador | Caminho |
|-------------|---------|
| Tampermonkey | Painel → **Utilitários** → **Instalar a partir de URL** |
| Violentmonkey | Painel → **+** → **Instalar a partir de URL** |
| ScriptCat | **Instalar a partir de URL** com a URL bruta |

### Instalação manual

1. Abra o [`youtube-plus.user.js`](https://github.com/NemoKing1210/youtube-plus/blob/main/youtube-plus.user.js) compilado neste repositório (ou execute `npm run build` após clonar).
2. Copie todo o conteúdo do arquivo.
3. No seu gerenciador de userscripts, crie um novo script e cole o código.
4. Salve e ative o script.

Abra as configurações pela engrenagem **YouTube Plus** no cabeçalho, pela linha
**YouTube Plus** no menu lateral do YouTube, pelo comando de menu do gerenciador
ou com `Ctrl+M`.

## Atualizações

Os gerenciadores de userscripts compatíveis atualizam o script automaticamente a
partir do arquivo bruto do GitHub por meio dos metadados `@updateURL` /
`@downloadURL` — não há nada a reinstalar. Cada versão e sua data ficam registradas
no [CHANGELOG.md](CHANGELOG.md), e a aba **Atualizações** das configurações lista
os destaques de cada versão.

Passos de release para mantenedores: veja [AGENTS.md § Releases](AGENTS.md#releases).

## Capturas de tela

O userscript real em páginas reais do YouTube.

![Painel de configurações com a página Interface aberta](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/settings-panel.png)

**Configurações** — uma única barra encaixada para todas as opções, com pré-visualização de cada alteração na página enquanto você a faz.

| | |
|---|---|
| ![Uma página de vídeo repintada num tema de aparência verde](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/watch-page.png)<br>**Página de vídeo** — Aparência repinta o próprio YouTube com seu tema, cor de destaque e fundo; aqui a página inteira roda num tema verde | ![Uma grade de canal com selos de assistido e datas](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/cards.png)<br>**Cartões de vídeo** — suas próprias colunas de grade e um selo de verificação com a data em cada vídeo terminado |
| ![Painel de comentários com busca, filtros e marcas de tempo](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/comments.png)<br>**Comentários** — carregue até 1.000 comentários e depois busque, filtre, pule por marca de tempo e traduza no local | ![A contagem de não gostei e a barra de avaliação sob um vídeo](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/dislikes.png)<br>**Não gostei** — uma estimativa opcional do Return YouTube Dislike, exibida ao lado da contagem de curtidas com uma barra de proporção |

## Recursos

### Notificações

Em **Geral → Notificações**, escolha esquerda, centro ou direita ao longo da
borda superior ou inferior. O padrão é **Centro inferior**. Cada notificação tem
um ícone de status, título, mensagem e botão de fechar. Defina a duração como
`0` para manter as notificações visíveis até serem fechadas. As animações seguem
a preferência de movimento reduzido do sistema.

### Interface

Abra um grupo em **Configurações → Interface** para escolher quais elementos
ocultar. As alterações são pré-visualizadas na página enquanto você as faz;
**Salvar** as mantém e **Cancelar** restaura as configurações salvas.

- **Cabeçalho**: a barra superior de todas as páginas. Ocultar o botão de menu,
  o logotipo do YouTube, o código do país, a caixa de busca, a busca por voz, o
  botão do assistente de IA, Criar, notificações ou sua foto de perfil. O lado
  esquerdo, a área de busca e o lado direito têm cada um um interruptor mestre
  que oculta o bloco inteiro.
- **Barra lateral**: o guia na ordem real — **Topo do guia** (Início, Shorts,
  Inscrições), **Você** (Histórico, Playlists, Assistir mais tarde, Vídeos
  curtidos, Downloads), **Explorar**, **Mais do YouTube** (YouTube Premium,
  YouTube Music, YouTube Kids, Loja) e **Rodapé**. Cada grupo tem um interruptor
  mestre que oculta o bloco inteiro, e cada entrada mantém o seu. A linha do
  YouTube Plus no guia tem seu próprio interruptor.
- **Início**: prateleiras de Shorts e cartões de Shorts (ativados por padrão; a
  regra é global, então também oculta resultados de Shorts na busca), posts, ao
  vivo, próximos, vídeos assistidos, mixes e chips de filtro.
- **Inscrições**: a prateleira “Mais relevantes” (experimental), vídeos
  assistidos, ao vivo, próximos e mixes.
- **Busca**: prateleiras, vídeos assistidos, ao vivo e resultados próximos.
- **Página de vídeo**: vídeos relacionados, comentários, chat ao vivo,
  mercadorias e produtos, o painel da playlist, descrição, ações, transcrição,
  sugestões de tela final, cartões informativos e a sobreposição de pausa.
- **Colunas da página de vídeo**: coloca a coluna secundária (sugestões, chat,
  playlist) antes do player e dos comentários. Desativado por padrão.
- **Alternadores rápidos na página de vídeo** (opcionais): botões junto aos
  botões de Gostei, ou abaixo do título do vídeo, que mostram ou ocultam os
  comentários e a coluna de sugestões sem abrir as configurações. Desativados
  por padrão.
- **Não carregar o que está oculto**: enquanto um bloco está oculto, o marcador
  de continuação do YouTube também é ocultado, então a rolagem não pede a
  próxima página. Medido na página de vídeo, ocultar os dois blocos removeu
  todas as requisições `/next`; a primeira página de sugestões vem dentro do
  documento do vídeo e não pode ser economizada.
- **Página de canal**: a aba Shorts (experimental), posts, o trailer e itens ao
  vivo ou próximos.

Passe o cursor sobre um interruptor para isolar seu efeito: a regra é suspensa e
seus alvos são contornados na página. Com a pré-visualização ao vivo, cada
edição já está visível. Cada grupo também abre com uma miniatura da parte da
página que ele muda: os elementos ocultos por uma regra ativa ficam apagados, e
passar o cursor sobre um interruptor os contorna no exemplo. A miniatura fica
fixa no topo do grupo enquanto seus interruptores rolam, e os grupos recolhíveis
animam ao abrir e fechar, com a abertura de um fechando o que estava aberto; o
grupo expandido é marcado por um contorno de destaque enquanto seu fundo
permanece o mesmo (movimento reduzido desativa a animação). Cada regra de
ocultação traz uma descrição de uma linha, e cada grupo da barra lateral pode ser
ocultado de uma vez ou entrada por entrada.

#### Layout

- **Colunas por página** para Início, Inscrições e Canal: `auto`, ou de 1 a 8
  colunas fixas. `auto` escolhe de 1 a 8 colunas a partir da largura disponível e
  acompanha redimensionamentos da janela. Defina o número de colunas no grupo de
  cada página.
- **Largura da miniatura** para o modo `auto` (160–640 px, padrão 320 px), o
  **espaçamento** da grade (0–64 px) e o **intervalo entre itens** (0–32 px).
  `auto` ajusta os cartões a essa largura em vez de esticá-los pela linha toda.

Use **Interface → Layout** para a grade compartilhada. O layout tem seu próprio
interruptor, independente do interruptor de ocultação de elementos.

#### Cartões de vídeo

Use **Interface → Cartão de vídeo** para a aparência de todos os cartões de
vídeo, onde quer que apareçam (Início, busca, inscrições, a barra lateral do
vídeo). Ele tem seu próprio interruptor, então funciona com a grade ligada ou
desligada:

- **Ocultar os avatares de canal**, ocultar os **metadados** de visualizações/data
  ou mostrar os **títulos completos** dos vídeos em vez de truncá-los.
- **Pré-visualização ao passar o cursor**: **Permitir** mantém a
  pré-visualização do YouTube como está, **Reproduzir sem som** mantém a
  pré-visualização em movimento mas a silencia (o player principal nunca é
  tocado), e **Ocultar** a remove enquanto a miniatura continua clicável.
- **Elementos da miniatura** (seu próprio grupo): ocultar o **botão “…”**,
  ocultar os **botões ao passar o cursor** (Assistir mais tarde, Adicionar à
  fila), usar **cantos retos**, **desfocar cada miniatura** de 0 a 20 px e
  substituir **miniaturas animadas** pela imagem estática (experimental — o
  YouTube troca a origem no local, e o interruptor reage a essa troca).
- **Vídeos assistidos**: o marcador de retomada do YouTube (um vídeo parcialmente
  reproduzido) recebe um **selo** de verificação, uma miniatura **escurecida**, um
  cartão **esmaecido**, um cartão **preto e branco**, uma miniatura
  **desfocada** com seu próprio raio (1–24 px), ou o cartão **é recolhido numa
  faixa rotulada** ou **ocultado** por completo. O escurecimento e o esmaecimento
  usam uma intensidade de 15% a 90%; passar o cursor e o foco do teclado
  restauram o cartão, incluindo o desfoque e a faixa. Ocultar usa
  `display: none`, então na grade do Início o espaço recolhido fica vazio; a
  faixa é a opção recomendada para um feed mais organizado. Vídeos não assistidos
  nunca são marcados, porque o YouTube não expõe um indicador confiável de
  “assistido por completo”.
- **Lembrar vídeos concluídos** (opcional): o YouTube só marca um vídeo que você
  parou no meio, então um vídeo assistido até o fim nunca é marcado. Com isso
  ativado, o script mantém uma lista de vídeos concluídos neste dispositivo —
  gravada quando um vídeo termina ou chega a 90% — e os mesmos estilos de
  selo/escurecimento/esmaecimento/preto e branco/desfoque/recolhimento/ocultação
  e as regras **Ocultar assistidos** se aplicam a ele. **Mostrar quando foi
  assistido** adiciona a data salva à miniatura. A aba **Cache** mostra quantos
  vídeos são lembrados e limpa o histórico; as entradas expiram após 180 dias, a
  lista é limitada a 5000 ids e permanece neste dispositivo (não faz parte de um
  backup das configurações).
- **Marcar visto à mão** (opcional): um botão de marca nos cartões e nas linhas
  das listas marca ou desmarca um vídeo sem o reproduzir. Escreve o mesmo
  histórico local, por isso os estilos de visto, a regra **Ocultar vistos** e o
  filtro das listas reagem de imediato; funciona com **Guardar vídeos
  terminados** desligado e não aparece em anúncios, Shorts nem diretos.

O bloco abre com uma miniatura que acompanha suas edições, e passar o cursor
sobre um interruptor contorna no exemplo a parte que ele muda.

#### Aparência

**Configurações → Aparência** estiliza o próprio YouTube Plus e repinta o próprio
YouTube com a mesma paleta — não há um interruptor separado para o site. A seção
tem seu próprio interruptor e abre com uma miniatura ao vivo de um painel de
configurações:

- **Tema**: **Auto** segue o tema claro ou escuro do YouTube, ou fixa a interface
  do script em **Claro** ou **Escuro**.
- **Cor de destaque**: nove predefinições — vermelho, laranja, amarelo, verde,
  azul-petróleo, azul, violeta, rosa e ardósia — ou qualquer cor pelo seletor ou
  por um valor hexadecimal. O destaque rege botões, campos, a barra lateral de
  configurações, menus suspensos, interruptores e realces, e os controles ganham
  seus tons e bordas suaves em vez de um banho plano; a pílula de busca do
  cabeçalho o recebe como um único contorno, e focá-la clareia a borda com um
  anel suave. O padrão mantém o vermelho do YouTube.
- **Fundo**: manter a superfície do tema, **tingi-la** com o destaque, ou
  escolher uma cor **personalizada**.
- **Fonte**: a pilha padrão, a fonte de interface do sistema, uma pilha com
  serifa ou monoespaçada, ou uma família de fontes personalizada. **Usar também
  no YouTube** a aplica à página, e aparece quando uma fonte diferente da padrão
  é escolhida.
- **Efeitos**: **Vidro** desfoca o painel, as notificações e as caixas de diálogo
  atrás de uma superfície translúcida; **Reduzir movimento** remove as animações
  do script e a rolagem suave.
- **Noite**: escurece a página inteira (0–80%) e adiciona um **filtro de luz
  azul** quente (0–80%). Ambos são sobreposições de clique atravessável, então o
  cabeçalho, o player e o painel continuam funcionando; aplique-os sempre,
  **quando a página estiver escura**, ou **num horário** entre dois horários (uma
  janela como 22:00 a 07:00 atravessa a meia-noite). A sobreposição é verificada
  novamente a cada minuto e quando você retorna à aba, e o interruptor a desliga
  por completo.

Com Aparência ativada, as superfícies, o texto, os ícones e as cores de chamada
para ação do YouTube seguem o tema, o destaque e o fundo escolhidos, e seu guia,
menus suspensos, botões e campos ganham tons de destaque. Desativar a seção
restaura o YouTube como estava.

O texto, as bordas e os controles são derivados da superfície real, então um fundo
claro personalizado continua legível e os controles nativos seguem seu esquema de
cores. Cada opção tem uma descrição de uma linha, e passar o cursor sobre ela
destaca a parte da miniatura que ela muda.

### Feed

Reordena os cartões já carregados em Início, Inscrições e na aba Vídeos de um
canal — mais longos, mais curtos ou mais vistos primeiro — pelo seletor acima
da grade ou em **Configurações → Interface → Feed**. Anúncios, cartões fixados
e novos lotes mantêm o lugar; nada é baixado e a ordem do YouTube volta assim
que a ordenação é desativada.

Os filtros sobre a mesma grelha ocultam ou esbatem Shorts, diretos e próximos
cartões, cartões num intervalo de duração escolhido ou cartões sem duração, e
também se aplicam aos resultados de pesquisa.

As ferramentas do feed estão desativadas por predefinição: ativa **Ferramentas
do feed** em **Configurações → Interface → Feed** para usar a ordenação e os
filtros.

### Listas de reprodução

Uma barra de filtros sobre qualquer lista — incluindo Ver mais tarde — e sobre
a fila da página de reprodução restringe os itens já carregados por título,
estado de visualização e duração, com um contador «N de M visíveis». Vídeos
vistos em parte contam como não vistos; só a marca de 90 % ou o histórico local
contam como terminados. Nada é reordenado, removido ou escrito de volta, e as
misturas não têm barra.

A barra também pode mostrar o número de itens carregados e a duração total, e
um botão opcional remove os itens terminados através do menu do YouTube após
uma confirmação que indica a quantidade exata.

Uma seleção múltipla opcional adiciona uma caixa a cada linha e uma barra fixa
com a quantidade, a duração total, Limpar, Inverter, Remover e Adicionar à fila.
Shift+clique seleciona um intervalo, Espaço alterna a caixa em foco e Escape
limpa. As duas ações clicam, por vez, o menu próprio do YouTube de cada linha; a
remoção é confirmada com a quantidade, e uma navegação, uma mudança de
configurações ou uma linha com falha param a execução e informam o resultado
parcial. Misturas não têm caixas.

### Pastas de playlists

As pastas no guia à esquerda agrupam suas playlists sem alterá-las: crie,
renomeie e exclua pastas em **Configurações → Grupos** e depois escolha uma pasta
para cada playlist que o guia ou a página de playlists mostrar. A pasta abre em
links normais, lembra o estado recolhido e aparece mesmo com uma única playlist.
Um interruptor opcional marca as linhas nativas que pertencem a uma pasta e as
oculta com CSS, então as linhas continuam na página; uma playlist que o YouTube
não retorna mais é rotulada como **Indisponível** até você removê-la.

### Canais

Em **youtube.com/feed/channels**, uma barra acima da lista exporta os canais em
que você está inscrito — nome, handle, URL, id do canal e número de inscritos —
como um arquivo CSV ou JSON. **Exportar** clica na continuação do próprio
YouTube até a lista ficar completa, mostra a quantidade carregada e um botão
Parar, e para no limite escolhido (100–5000, 5000 por padrão) em
**Configurações → Backup**. O arquivo é gravado localmente; nada é enviado e
nenhuma inscrição é alterada.

**Atividade dos canais** (desativada por padrão) marca cada cartão como
**ativo**, **inativo** ou **desconhecido** a partir do RSS público do canal e
permite filtrar a lista por esse estado. O limite padrão é de 180 dias.
**Cancelar inscrição nos inativos** age apenas em canais inativos com id
conhecido, confirma a quantidade e clica no menu de cada cartão; canais
desconhecidos nunca são tocados. Os pedidos são anónimos e levam apenas ids ou
handles públicos.

**Notificações de novas publicações** (desativadas por padrão) verificam os
canais escolhidos a cada 15–120 minutos enquanto um separador do YouTube está
aberto e visível, guardam o vídeo mais recente de cada canal e mostram uma
notificação de ambiente por publicação nova. A primeira verificação apenas
memoriza os vídeos atuais, as horas de silêncio escondem a mensagem sem perder o
estado e o limite por verificação deixa o resto para depois. Acrescenta a
permissão `GM_notification`; sem ela, a mensagem aparece como aviso na página.
Os pedidos são as mesmas chamadas RSS anónimas.

### Grupos de inscrições

**Configurações → Grupos** organiza os canais em que você está inscrito em
grupos com nome e cor; um canal pode estar em vários. Em
**youtube.com/feed/subscriptions**, um seletor acima do feed deixa apenas os
cartões do grupo escolhido, informa quantos estão visíveis e avisa quando o grupo
não tem envios carregados; **Todos** restaura o feed. Um botão de grade em cada
cartão abre os mesmos grupos, então você pode atribuir um canal sem sair da
página. Os grupos ficam neste dispositivo, vão no backup das configurações e
nunca saem dele.

**Feed de grupos** (desativado por padrão) carrega os envios públicos mais
recentes dos canais de um grupo pelo RSS do YouTube em **Configurações →
Organizar**, um grupo por vez. É preciso clicar, as requisições são anônimas e
levam apenas ids ou nomes públicos de canais, e os resultados ficam em cache pelo
tempo configurado. O RSS retorna os últimos 15 envios por canal e não inclui
visualizações.

### Player

- **Qualidade preferida** até 4320p (8K), limitada pelo que o YouTube oferece;
  aplicada uma vez, verificada uma vez, repetida no máximo uma vez
- **Volume**: um volume-alvo opcional. Com **Lembrar volume** ativado, o último
  volume que você definiu manualmente é restaurado; até então (e sempre com a
  memória desligada) a porcentagem configurada é aplicada
- **Repetir** o vídeo atual
- **Velocidade padrão** (0,25×–2×) aplicada quando um vídeo começa
- **Lembrar posição** (opcional): retoma de onde você parou, de 10 a 15 s antes do
  fim
- **Botão de imagem em imagem** nos controles do player
- **Botão de captura**: captura o quadro atual como PNG com o nome do vídeo e sua
  posição (`youtube-<id>-0105.png`). Salve-o num arquivo ou copie-o para a área
  de transferência; nada é enviado. A captura é local, então um quadro que o
  navegador se recusa a ler (um anúncio, um fluxo de outra origem) mostra uma
  notificação e deixa o player funcionando
- **Botões extras do player**: voltar ou avançar 10 segundos, mudar a velocidade
  em passos de 0,25×, copiar o link no segundo atual ou apenas o ID do vídeo e —
  desativado por padrão — copiar a transcrição (Shift-clique baixa o mesmo TXT
  que o Comment Kit exporta). Cada botão tem seu próprio interruptor.
  **Estatísticas para curiosos** é experimental e vem desativado: abre o próprio
  item de menu do YouTube quando o player tem um e se oculta quando não tem
- **Filtro de imagem**: predefinições (**Vívido**, **Cinema**, **Quente**,
  **Frio**) ou **Personalizado** com controles de brilho, contraste, saturação e
  matiz. O filtro alcança apenas o vídeo em reprodução, então miniaturas,
  pré-visualizações, legendas e controles mantêm suas próprias cores, e um
  anúncio nunca é tingido
- **Modo cinema em todo vídeo** (opcional): abre cada vídeo no modo cinema
  exatamente uma vez. Sair do modo cinema por conta própria é respeitado nesse
  vídeo
- **Escurecimento de cinema** (opcional): esmaece os vídeos relacionados e os
  comentários ao redor do player, opcionalmente só enquanto o vídeo está
  reproduzindo. A tela cheia sempre vence, e páginas que não são de vídeo nunca
  são esmaecidas
- **Botão de preencher a janela**: estica o player sobre a janela do navegador
  sem a tela cheia do navegador. Pressione de novo, saia da página ou entre na
  tela cheia e o layout normal volta
- **Atalhos de teclado**: vincule qualquer ação do player — reproduzir/pausar,
  pular, velocidade, volume, vídeo anterior/seguinte, tela cheia, cinema, PiP,
  repetir, legendas, curtir/não gostei, copiar o link ou o ID do vídeo e
  capturas — às suas próprias teclas. Os padrões fornecidos mantêm `Alt+P` para
  PiP e `[` / `]` para velocidade; todo o resto começa sem vínculo para não
  tomar nenhum atalho nativo do YouTube. Clique num campo e pressione uma tecla
  para vinculá-la, Backspace para desvincular, e use **Restaurar padrões** para
  voltar ao mapa fornecido. Um acorde compartilhado é indicado sob a lista, e as
  combinações Ctrl/⌘ pertencem ao navegador, então são rejeitadas em vez de não
  fazer nada em silêncio.

A velocidade é aplicada uma vez por vídeo: uma velocidade escolhida manualmente
não é sobrescrita até o próximo vídeo. A aba Player abre com um exemplo ao vivo
do player que acompanha os valores escolhidos; cada opção tem uma descrição de
uma linha, e passar o cursor sobre ela destaca a parte do exemplo que ela muda.

### Shorts

Ative o recurso em **Configurações → Interface → Shorts** para avançar para o
próximo Short automaticamente.
**Rolagem automática** pausa um Short terminado e mostra um anel de contagem
regressiva vermelho ao redor do botão de repetir. Pressione o botão para começar
de novo, ou espere pelo próximo Short.
**Pular vídeos longos** avança quando o Short atual ultrapassa a duração
configurada. Ambos os interruptores compartilham um atraso de 0 a 10 segundos,
com padrão de 5 segundos. Um atraso de 0 avança imediatamente. O recurso começa
desativado.

### Não gostei

Ative **Não gostei** nas Configurações para exibir estimativas do [Return
YouTube Dislike](https://returnyoutubedislike.com) nas páginas de vídeo e nos
Shorts. Você pode escolher um formato numérico e personalizar a barra de
proporção e a dica de ferramenta nas páginas de vídeo.
Nos Shorts, a estimativa aparece sob o controle nativo de não gostei. Quando esse
controle está ausente, um ícone somente leitura e uma contagem ocupam seu próprio
espaço abaixo de Curtir e herdam a aparência dos controles adjacentes dos Shorts.
O recurso começa desativado. Quando ativado, ele envia o ID do vídeo atual para
`returnyoutubedislikeapi.com` e armazena os resultados em cache para a sessão
atual.
A aba Não gostei abre com um exemplo ao vivo da linha de avaliação e da dica de
ferramenta; cada opção tem uma descrição de uma linha, e passar o cursor sobre ela
destaca a parte que ela muda.

### Comentários

Ative **Comentários** nas Configurações e depois abra o painel pelo botão ao lado
do controle de ordenação de comentários do YouTube quando o cabeçalho estiver
disponível.
Use **Buscar** para filtrar e ordenar os comentários carregados. **Resultados por página** em **Configurações → Comentários** define quantas linhas Buscar, Linha do tempo e Transcrição mostram de uma vez; 0, o padrão, mantém a lista inteira em uma página. A caixa de busca considera o texto do comentário e o apelido do autor. Numa página de
vídeo, **Linha do tempo** agrupa os comentários por marca de tempo. Selecione uma
marca de tempo para pular até ela, ou use **Rolagem automática** para seguir a
reprodução. A rolagem manual ou a paginação pausam o acompanhamento até você
reativar a rolagem automática. Por padrão, um comentário da linha do tempo abre
quando a reprodução alcança sua marca de tempo. Selecione **Mostrar comentário**
para revelá-lo antes, ou desative esse comportamento em **Configurações →
Comentários**. A busca coloca **Filtros** e **Ações** sob o campo de busca.
Filtros, Ações, Baixar e o botão de três pontos abrem menus sobre a lista. A busca
e a linha do tempo mostram o avatar do autor no YouTube quando disponível. Comentários com uma imagem ou GIF anexado mostram uma miniatura sob o texto;
selecione-a para abrir a imagem completa. As marcas de tempo de um comentário ficam destacadas e clicáveis: selecione uma para pular o player até ela ou mantenha pressionada para pré-visualizar a partir desse momento até soltar o mouse.
Use a contagem de respostas sob um comentário para expandir sua discussão e
carregar mais respostas. Enquanto as respostas carregam, a discussão mostra uma
linha de marcador cintilante por resposta a caminho (até oito), e quando uma
discussão está totalmente carregada a contagem corresponde às respostas que ela
realmente mostra.
O cabeçalho mostra a contagem de comentários carregados e oferece controles de
atualização e configurações. **Carregar mais** pede mais comentários ao YouTube.
**Configurações → Comentários → Origem dos comentários** escolhe de onde eles vêm:
**Automático** usa a API de comentários do YouTube e recorre à lista da página se
falhar; **Lista da página** rola e lê a página como antes; **API do YouTube** usa
sempre a API.

O painel segue a altura do player por padrão. Arraste sua alça de redimensionamento
ou escolha uma altura em **Configurações → Comentários**. Dê um duplo clique na
alça ou pressione Enter enquanto ela está focada para voltar ao tamanho automático.
O botão de fixação no canto inferior direito trava o painel na altura do player e
oculta a alça de redimensionamento; desafixe para restaurar o comportamento
anterior de altura. O estado fixado é lembrado. As mesmas configurações permitem
escolher a aba de abertura e **Abrir por padrão**, que vem ativado numa instalação
nova. Fechar o painel desativa essa opção, abri-lo a reativa, e a escolha é
lembrada.
O painel de comentários tem seu próprio ajuste de **Tema**: **Igual ao YouTube** segue a página, enquanto **Claro** ou **Escuro** repinta o painel, os cartões do player e as prévias da barra de progresso mesmo quando o YouTube usa o outro tema. **Esc** fecha o painel.
O painel e seu botão de abertura ficam fora da tela cheia, incluindo a tela cheia
da janela com F11, e voltam quando ela termina.

Ao abrir, o painel carrega comentários em lotes até chegar a 1.000 ou até o
YouTube não ter mais a oferecer. O carregamento mantém a página e o painel no
lugar.
Enquanto um lote está a caminho, a lista mostra linhas de marcador cintilantes;
comentários novos aparecem com um fade, e as linhas já na tela mantêm seu lugar em
vez de serem renderizadas de novo.
Você pode parar o carregamento pelo painel e mudar o alvo nas configurações.
Defina-o como 0 para carregamento manual. O painel mantém seu estado aberto ou
fechado ao mudar para outro vídeo e ao recarregar a página. O botão Comentários é
um abridor da página de vídeo; páginas de canal nunca o mostram, e transmissões ao
vivo mantêm tanto o botão quanto o painel fora da página porque sua conversa vive
no chat.

Em **Configurações → Comentários → Comentários no player**, ative ou desative os
cartões automáticos de comentários ou defina sua posição, duração de exibição,
número máximo, opacidade e animação. Os cartões aparecem quando a reprodução
alcança a marca de tempo de um comentário e mostram o avatar do autor e a contagem
de curtidas do YouTube. Por padrão, até dois cartões podem aparecer no canto
superior direito, cada um por cinco segundos de tempo de vídeo. Um interruptor
controla os cartões tanto na janela quanto na tela cheia; **Ocultar cartões na
tela cheia** os desativa apenas lá e vem desativado por padrão. A opacidade se
aplica enquanto você não aponta para os cartões; passar o cursor ou focar um
cartão o torna totalmente opaco. **Manter cartões ao passar o cursor** deixa um
cartão na tela enquanto o ponteiro ou o foco do teclado repousa sobre ele, mesmo
depois de seu tempo ter passado, para que você termine de ler.
**Mínimo de curtidas nos cartões** oculta os cartões de comentários abaixo da
contagem de curtidas escolhida apenas na sobreposição do player; 0 mantém todos os
comentários. **Comentários por marca de tempo** limita quantos comentários da mesma marca de
tempo aparecem na Linha do tempo, nos cartões do player e nas prévias da barra;
**Ordem dentro de uma marca de tempo** escolhe a ordem. Por padrão ficam dois
comentários, os mais curtidos primeiro, e 0 mostra todos.

**Destacar curtidas populares** tinge a contagem de curtidas de um comentário com
a cor de destaque em proporção à sua popularidade entre os comentários carregados,
para que os comentários mais curtidos se destaquem de relance. O destaque aparece
nos resultados de busca, na linha do tempo, nas linhas de resposta, na
pré-visualização da barra de progresso e nos cartões do player.

Cada controle da aba Comentários traz uma descrição de uma linha do seu efeito.
Uma pré-visualização ao vivo no topo da aba mostra o painel e os cartões do player
como eles ficarão; passar o cursor ou focar uma configuração destaca a parte da
pré-visualização que ela muda, e a pré-visualização acompanha cada valor enquanto
você o edita.

O mapa de calor da barra de progresso é opcional. Seus marcadores ficam na barra
de progresso do vídeo. **Máximo de marcadores na barra de progresso** limita
quantos aparecem e funde comentários próximos nos marcadores restantes; 0 os
ajusta à largura da barra. Passe o cursor sobre um marcador ou foque-o com o
teclado para pré-visualizar os comentários. Selecione-o para pular até sua
primeira marca de tempo.
A aba **Transcrição** funciona com o conteúdo que o YouTube carregou na página.
Exporte os resultados disponíveis como CSV, JSON ou TXT. Importe CSV como UTF-8
com separador de vírgula no Excel ou LibreOffice.

O recurso Comentários começa desativado. Ele processa o conteúdo localmente e
mantém um cache opcional de curta duração dos comentários. Os controles de
respostas usam a própria paginação do YouTube. O YouTube decide quais transcrições
e comentários estão disponíveis ao painel.

### Filtro de comentários

Ative **Filtro de comentários** nas Configurações para ocultar, desfocar ou
marcar comentários que parecem spam. O recurso começa desativado, e nada é ocultado
até você ativá-lo.

As regras integradas pontuam o nome de exibição do comentarista — apelidos que
parecem domínios, palavras de spam transliteradas, sufixos numéricos e sinais
semelhantes — e, opcionalmente, o texto do comentário. Cada regra tem um peso e
seu próprio interruptor. Os pesos das regras correspondentes se somam, e um
comentário só é filtrado a partir do **Limite de pontuação** (4 por padrão), então
uma única regra correspondente de baixo peso — por exemplo, um apelido com três
sublinhados — nunca oculta um usuário normal. As regras de texto vêm desativadas
por padrão.

Adicione suas próprias regras em **Regras personalizadas**: corresponder ao autor,
ao texto ou a ambos, por substring, palavra inteira, valor exato ou expressão
regular, com um nome e um peso opcionais. Padrões inválidos, vazios e complexos
demais são marcados no local e nunca executados. Autores listados em **Autores
permitidos**, um por linha, nunca são filtrados, qualquer que seja a pontuação; a
correspondência ignora diferenças de maiúsculas, espaços extras e um `@` inicial.

Uma ação se aplica às duas superfícies. **Ocultar** remove o comentário e oferece
**Mostrar**, além de um interruptor **Mostrar filtrados** e uma contagem de
filtrados no painel.
**Desfocar** mantém o comentário no lugar e o revela ao passar o cursor ou ao
focar com o teclado.
**Marcar** o mantém com um selo de porcentagem no YouTube e um chip no painel.
Cada linha filtrada do painel oferece **Permitir autor**, e um comentário nativo
oculto oferece **Permitir este autor**; uma permissão feita com as configurações
abertas é mantida ao salvar. O proprietário do vídeo e autores verificados são
isentos por padrão, e **Mostrar o selo de pontuação** adiciona a porcentagem
também aos avisos nativos de Ocultar e Desfocar; o chip de pontuação de uma linha
do painel é sempre exibido.

**Testar uma regra** avalia as configurações de rascunho enquanto você digita um
nome de autor e texto de comentário, com uma opção para tratar o autor como
proprietário do canal ou verificado. Ele mostra a pontuação, o limite, cada regra
correspondente com seu peso e qualquer isenção, e funciona enquanto o filtro está
desligado.

O filtro se aplica à própria seção de comentários do YouTube, incluindo os
comentários dos posts de canal, e dentro da Busca e da Linha do tempo do painel de
comentários; cada superfície tem seu próprio interruptor. Um comentário principal
oculto leva suas respostas consigo, e respostas filtradas sob um principal visível
são contadas na discussão. A filtragem do painel acontece na renderização, então
edições de regras se aplicam aos comentários já carregados e nunca reescrevem o
cache local.

### Tradução

Ative **Tradução** nas Configurações para ter um botão **Traduzir** na descrição
do vídeo, nos comentários do YouTube e nas linhas do painel de comentários. No
YouTube o botão fica no canto superior direito de um comentário, ao lado do menu
de três pontos, e sob a descrição ao lado dos próprios controles do YouTube; no
painel de comentários cada linha o mostra na extremidade direita, ao lado do menu
da linha. O controle de tradução do YouTube fica oculto enquanto o nosso está
disponível. O recurso começa ativado e usa o Google Translate, que não precisa de
conta nem chave.

Um clique mostra a tradução sob o texto original. Pressione o botão de novo para
ocultá-la, use o ícone de copiar para copiar o resultado, ou **Tentar de novo**
quando o provedor falha. Escolha **Em vez do original** em **Mostrar tradução**
para ocultar o texto de origem enquanto a tradução está aberta — ele só é oculto,
nunca removido, e volta quando você fecha a tradução. Com **Quando traduzir →
Automaticamente**, comentários visíveis e a descrição são traduzidos sem um
clique, duas solicitações por vez, e uma solicitação automática falha é repetida
depois de um minuto.

**Traduzir para** segue o idioma da interface por padrão e se aplica a todas as
superfícies. **Traduzir apenas estes idiomas** e **Nunca traduzir estes idiomas**
pulam o trabalho pelo idioma detectado pelo provedor; um comentário que já está
no idioma de destino fica como está e não ganha tradução. Um comentário num idioma
ignorado mostra um breve aviso em vez de uma tradução. **Ocultar mensagens de
erro** mantém as falhas do provedor em silêncio; o botão Traduzir continua
disponível para nova tentativa.

As traduções são armazenadas em cache por 24 horas por padrão, então voltar a um
vídeo ou rolar de volta até um comentário é instantâneo. A aba **Cache** mostra
quanto espaço o cache de traduções usa ao lado do histórico de vídeos assistidos,
e limpa qualquer um deles separadamente ou ambos juntos; 0 horas desliga o cache.
O Google Translate é usado sem chave; DeepL, Microsoft Translator, OpenAI, Yandex
Translate e um LibreTranslate auto-hospedado estão disponíveis com suas próprias
credenciais, que ficam neste navegador. O texto é enviado ao provedor selecionado
apenas quando você traduz ou o modo automático roda; configurações, o cache e os
filtros de idioma ficam locais.

### Seletores CSS personalizados

Adicione seus próprios seletores CSS na aba Interface para ocultar elementos
extras. Cada entrada se torna `selector { display: none !important }` na folha de
estilos gerada. Para evitar que um seletor colado escape dessa regra, a entrada é
limitada a 300 caracteres e 50 entradas; seletores contendo `{`, `}`, `;`, `@`, uma
quebra de linha, uma barra invertida ou um delimitador de comentário CSS (`/*`,
`*/`) são rejeitados, assim como entradas vazias e duplicadas.

### Registro

A aba **Registro** das Configurações é um diário de diagnóstico só da sessão
atual: níveis de captura de **Desativado** a **Depuração** (padrão
**Avisos**), uma lista ao vivo com filtros por nível e área, busca, pausa,
contadores por nível, detalhes e pilha expansíveis, cópia do que está filtrado
ou de tudo, download como texto ou JSON e limpeza. O buffer guarda 1000 entradas
por padrão (100–5000), não sobrevive a uma recarga e não sai deste navegador:
corpos de requisição, cabeçalhos, cookies, texto de comentários e nomes de
autores não são registrados. As migalhas de pão cobrem a inicialização, a
navegação, mudanças de configurações, o início das funções, requisições HTTP, o
tema e ações da interface, e cada entrada traz uma área (`core`, `interface`,
`http`, `commentKit`, …) e o código `YP-####` nos erros.

## Configurações

Guardadas pelo gerenciador de userscripts (armazenamento GM) sob `yp_settings_v1`;
cada opção abaixo vive no esquema do recurso, então um blob de configurações
antigo é migrado e normalizado ao carregar.

- Abra as configurações pela engrenagem no cabeçalho, pela linha **YouTube Plus**
  na barra lateral expandida, pelo menu do gerenciador de userscripts, ou com
  `Ctrl+M`. A engrenagem, a linha do guia e o atalho alternam o painel.
- O painel se encaixa à direita e empurra a página para o lado em vez de cobri-la,
  então cada alteração é visível enquanto você a faz. A página continua rolando e
  utilizável; o painel não é modal.
- Cada edição é pré-visualizada na página imediatamente. **Salvar** persiste e
  fecha; **Cancelar**, o botão de fechar, `Escape`, a engrenagem, a linha do guia
  e `Ctrl+M` restauram as configurações salvas. **Redefinir** pré-visualiza os
  padrões sem salvá-los.
- Arraste a borda esquerda do painel, ou foque-a e use
  Esquerda/Direita/Início/Fim, para redimensioná-lo entre 340 e 800 px. Ele abre
  em 640 px, e a largura é lembrada entre sessões. Abaixo de 400 px a barra de
  abas se recolhe em ícones. Numa janela da largura de um telemóvel (abaixo de
  720 px) o painel ocupa toda a largura, e a largura lembrada volta quando a
  janela cresce.
- O painel reabre na aba que você usou por último, mesmo depois de recarregar.
  Abri-lo pelo painel de comentários ainda vai direto para a aba Comentários.
- Estilizado para combinar com o YouTube nos temas claro e escuro, com uma barra
  de abas vertical e um marcador ativo deslizante. Navegue pelas abas com as
  setas ou foque a busca com `/`. Cada linha de configuração se ilumina com um
  banho suave de destaque ao passar o cursor, em todas as abas.
- Busque em todas as configurações e descrições de cartões, incluindo abas que
  você ainda não abriu; um resultado vazio mostra uma dica e um **Limpar busca**
  de um clique
- A aba Geral abre com um exemplo ao vivo da entrada de configurações, a dica de
  `Ctrl+M` e uma notificação no canto escolhido. Ela também mostra o idioma em
  rascunho, para você ver o idioma da interface antes de salvar.
- **Canais → Aba inicial** abre um link de canal na aba que você escolher —
  Vídeos, Shorts, Playlists, Ao vivo, Comunidade ou Sobre — em vez do Início do
  YouTube. Todas as raízes de canal funcionam (`/@handle`, `/channel/ID`,
  `/c/name`, `/user/name`, incluindo um `/featured` final), e a consulta e o hash
  são mantidos. O redirecionamento usa `replace`, então o Voltar não rebate
  através dele; abas, páginas ao vivo, vídeos e busca não são tocados.
  **Padrão** mantém o comportamento do YouTube.
- A aba Aparência estiliza o painel e a página inteira: tema, destaque, fundo,
  fonte e efeitos, pré-visualizados numa miniatura enquanto você edita.
- A aba Tradução define o provedor, o idioma de destino, a tradução manual ou
  automática, onde o resultado aparece e quais superfícies recebem um botão; ela
  também pré-visualiza um comentário traduzido.
- A aba Cache reúne o que o script mantém neste dispositivo: o cache de traduções
  e o histórico de vídeos assistidos compartilham um medidor, com uma cor e um
  valor para cada entidade, e podem ser configurados, limpos um de cada vez ou
  limpos juntos.
- Aba Backup: um resumo do que uma cópia contém, baixe ou copie as configurações
  **salvas** como JSON — nunca o rascunho pré-visualizado — e depois restaure a
  partir de um arquivo arrastado ou texto colado, que é validado antes de
  qualquer coisa ser aplicada; uma redefinição protegida restaura todos os padrões
- A aba Registro é um log de diagnóstico só da sessão: escolha o nível de
  captura, acompanhe a lista ao vivo com filtros por nível e área e busca, abra
  uma entrada para ver detalhes e pilha, copie o que está filtrado ou o log
  inteiro, baixe como texto ou JSON e limpe. O buffer guarda 1000 entradas e
  fica vazio após recarregar.
- Aba Atualizações: os destaques de cada versão, os mais recentes primeiro, com o
  registro completo a um clique. Um ponto na aba marca uma versão que você ainda
  não abriu
- Aba Sobre: uma introdução guiada — versão, autor e links do repositório, as seis
  áreas de recursos, licença, idiomas da interface, uma nota de privacidade e o
  registro de alterações completo
- Inglês, russo, chinês, espanhol, português, alemão, francês e japonês

## Desenvolvimento

```bash
npm install
npm test             # testes unitários do node:test
npm run build        # pacote de produção → dist/ + copiado para a raiz do repositório
npm run ci           # verificação de i18n + build + verificação dos artefatos
```

Arquitetura e receitas de recursos: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Ciclo de desenvolvimento e verificação de seletores:
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Contribuição

Contribuições são bem-vindas. Leia o [CONTRIBUTING.md](CONTRIBUTING.md) para
configuração, convenções e a lista de verificação de pull requests; a lista de
tarefas está em [TODO.md](TODO.md).

## Segurança

Relate vulnerabilidades de forma privada — veja [SECURITY.md](SECURITY.md). Não
abra uma issue pública para um problema de segurança.

## Mais scripts Plus

A mesma abordagem — um painel de ajustes, a mesma aparência — para outros sites.

| Script | O que faz | Instalar |
| --- | --- | --- |
| [Steam Plus](https://github.com/NemoKing1210/steam-plus) | Tradução e um painel de ajustes para a loja e a comunidade do Steam. | [Instalar](https://raw.githubusercontent.com/NemoKing1210/steam-plus/main/steam-plus.user.js) |
| [X Plus](https://github.com/NemoKing1210/x-plus) | Tradução, download de mídia e limpeza da interface para o X. | [Instalar](https://raw.githubusercontent.com/NemoKing1210/x-plus/main/x-plus.user.js) |
| [GitHub Plus](https://github.com/NemoKing1210/github-plus) | Um painel de ajustes e uma galeria em tela cheia para imagens em Markdown renderizado. | [Instalar](https://raw.githubusercontent.com/NemoKing1210/github-plus/main/github-plus.user.js) |
| [Letterboxd Plus](https://github.com/NemoKing1210/letterboxd-plus) | Avaliações externas de filmes e melhorias de interface. | [Instalar](https://raw.githubusercontent.com/NemoKing1210/letterboxd-plus/main/letterboxd-plus.user.js) |
| [Backloggd Plus](https://github.com/NemoKing1210/backloggd-plus) | Informações extras de jogos e uma interface mais rica. | [Instalar](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js) |

## Licença

[MIT](LICENSE).

Um projeto independente, sem vínculo com o YouTube ou o Google.
