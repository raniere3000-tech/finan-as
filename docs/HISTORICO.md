# Histórico do projeto

Resumo das conversas que deram origem ao Leitor de Faturas, em ordem. Serve para entender **por que** as coisas são como são.

## Fase 1 — Planilha "Finanças" (Excel)

- Ponto de partida: uma planilha pessoal de controle financeiro, preenchida colando o CSV das faturas.
- Pedidos e decisões:
  - Respeitar o **dia de fechamento** de cada cartão: compra a partir do dia do fechamento vai para a fatura seguinte. O mês mostrado é o do **vencimento**.
  - A mesma regra vale para lançamentos manuais.
  - **Parcelas** entram como gasto nos meses seguintes (projeção).
  - Cartões cadastrados automaticamente pelo final (ex.: "C6 1234"), com **apelido**.
  - Leitor genérico de CSV de qualquer banco pelo cabeçalho (inclui CSV com datas em número serial do Excel e acentos quebrados "Ã§").
  - PDF do Mercado Pago.
  - Toda **saída é despesa e toda entrada é receita**, inclusive Pix (coluna Entrada/Saída nos lançamentos).
  - Planilha com o mínimo possível de fórmulas; foi remodelada com aba Faturas única, Painel e Ano.

## Fase 2 — HTML "Leitor de Faturas"

Em ordem de pedido:

1. HTML que lê as faturas de uma **pasta conectada**, incluindo a planilha (categorias, subcategorias e palavras-chave vêm da aba Cadastros) e grava um **JSON na mesma pasta**.
2. Ler **PDF**; permitir **adicionar e modificar** lançamentos, salvos no JSON.
3. Visual mais claro; ver **categoria → subcategoria** (ex.: Transporte → Uber/99); aba de **lançamento manual** (Pix, boletos) aberta depois de carregar as faturas; abas **Resumo**, **Análise** e **Cartões** (um cartão ou todos).
4. Layout **responsivo** e capa de entrada estilo vidro → depois o vidro passou a valer para tudo → depois **sem degradê** (fundo claro liso).
5. **Reclassificar** compras e o sistema **aprender** (regras por loja + palpite por lojas parecidas; filtro "A revisar"; ✓ para confirmar).
6. **Metas 50/30/20** no Resumo e na capa, com grupos clicáveis que abrem os gastos de cada grupo. "Ajustar metas" muda percentuais, renda base e o grupo de cada categoria/subcategoria.
7. Pesquisa de **subcategorias novas** (Aluguel, Óculos e Lentes, Cursos Online, Viagens, Eletrônicos, Softwares e IA etc.) e aba **Dados** para configurar: criar/renomear/mover/ocultar subcategorias, datas dos cartões com **alerta de preenchimento** (selo vermelho na aba e aviso amarelo).
8. Botão **+ Lançar** no centro da barra (círculo verde no celular); visual mais limpo; aba Pasta incorporada à aba Dados.
9. Conexão com Google Drive: o Drive (site/app) não executa HTML; precisa do **Google Drive para computador** + Chrome/Edge. Correções: reler a pasta sozinho (ao voltar para a janela e a cada minuto) e tirar da conta arquivos apagados.
10. **Primeira tela pede para conectar a pasta** e **tela de carregando** com progresso por arquivo.
11. Celular com botões embolados → **tabelas de preenchimento** estilo planilha (Lançamentos e Compras da fatura), descrição fixa à esquerda, rolagem lateral só dentro da tabela.
12. Versão limpa para o **GitHub** (sem dados pessoais, categorias genéricas, README, .gitignore). Repositório: este.
13. Compras **não pagas por mim**: coluna "Eu pago", valor editável ("sua parte") e "Quem paga" por cartão (outra pessoa → fora da conta).
14. Quando a fatura não traz o número do cartão: mostrar o **nome do arquivo** e permitir informar o final por arquivo (vira cartão separado). Selo de **versão** ao lado do título.
15. **Estornos** (v1.3): o leitor acha cada estorno/crédito e a compra que ele devolve e zera os dois, com aviso no topo e filtro "Estornos" na aba Cartões. Ex. real: as 12 parcelas da Myhub.Ia foram devolvidas por um "Crédito de confiança" de R$ 838,80.
16. **Gráficos no Resumo** (v1.4): rosca dos gastos do mês ao lado de "Para onde foi o dinheiro" (agora com as subcategorias abertas) e gráfico "Gastos mês a mês" com as parcelas já comprometidas até a última, linha da média de gastos e linha das entradas.
17. **Valores que não batiam** (v1.5): (a) o mês vinha do dia de fechamento digitado, e compras do começo da fatura caíam no mês anterior quando o fechamento estava errado → agora a data de vencimento no nome do arquivo manda; (b) o final do cartão informado por arquivo se perdia ao conectar a pasta pela primeira vez; (c) "Pix no Crédito … - 11/12" do Nubank não era lido como parcela.

## Preferências do usuário (observadas)

- Usa muito no celular; quer tudo claro, limpo e sem botões amontoados.
- Prefere ver as mudanças publicadas e testadas, com explicação curta em português.
- Quer as alterações feitas direto no GitHub.

18. **Ajuda para preencher (v1.6)** — na aba + Lançar, um quadro que recolhe e expande mostra o que falta, a categoria que vai ser usada, avisa quando a data é de outro mês, sugere repetir o que foi lançado no mês anterior e completa tipo, categoria e meio quando a descrição já foi usada (com botão para lançar com o último valor). As descrições antigas aparecem como sugestão ao digitar.

19. **Cards do Resumo (v1.7)** — o quarto card deixou de ser "Comparado ao mês anterior" e virou "Orçamento comprometido": soma de todos os gastos já conhecidos dos meses seguintes (parcelas), até a última parcela. "Sobrou no mês" virou "Diferença".

20. **Subcategorias recolhidas (v1.8)** — em "Para onde foi o dinheiro" as subcategorias começam fechadas; tocar na categoria abre/fecha, "Abrir todas" abre tudo. Tocar numa subcategoria leva para a Análise.

21. **Revisão geral (v1.9)** — medido: o app redesenha qualquer aba em menos de 80 ms, então não havia lentidão real. Ajustes: linha de Entradas só nos meses com entrada (antes descia até zero); compras e estornos que se anularam ficam escondidos na lista "Todas" dos Cartões (linha "ver" leva ao filtro Estornos); explicação longa dos Cartões virou "Como corrigir e ensinar o leitor" recolhível; no celular, avisos mais compactos e nomes de categoria com mais espaço; barras da Análise mais finas; aviso quando o navegador não consegue salvar (memória cheia).

22. **Gráfico mês a mês (v2.0)** — vira "Entradas e gastos mês a mês": entradas em barra verde ao lado dos gastos, valores escritos em cima das barras (no celular só no mês escolhido quando não cabe), mês escolhido destacado, linha de média só com 2+ meses de fatura, e o detalhe ao tocar mostra a diferença.
23. **Cartão à mão e compras parceladas (v2.1)** — para cartão cuja fatura não dá para ler (ex.: PDF do Itaú). Em Cartões, quadro "+ Lançar compra no cartão": escolhe o cartão ou cria um novo (nome, final, fecha, vence), data, descrição, valor (total ou de cada parcela), parcelas e, para compra antiga, "parcela atual" (cai na fatura do mês escolhido e conta só as que faltam). Vira um lançamento manual com `meio` = chave do cartão; aparece em Cartões (fatura do mês, parcelas, próxima fatura), no Resumo e no orçamento comprometido. Dados › Cartões ganhou "+ Adicionar cartão à mão".
24. **Tab na aba + Lançar (v2.2)** — a linha nova não lança mais assim que tem descrição e valor: o Tab passa por todos os campos (data, tipo, categoria, pago com, parcelas) e ela vira lançamento ao sair da linha ou com Enter; depois o Tab segue para os lançamentos. Editar uma linha existente não perde mais o foco (redesenha ao sair da linha). Compra lançada com cartão continua visível em + Lançar no mês da compra (antes sumia porque contava no mês da fatura).
25. **Aplicativo instalável (v2.3)** — no GitHub Pages (https://raniere3000-tech.github.io/finan-as/) o Chrome/Edge mostra "Instalar app" (botão no topo ou ícone na barra de endereço). `app/manifest.webmanifest`, ícones e `sw.js` (abre sem internet; página busca versão nova quando há conexão). A pasta conectada continua lembrada (IndexedDB) e o app pede para o navegador não apagar os dados (`storage.persist`).
26. **Ícone e PIN (v2.4–2.5)** — ícone do app escolhido pelo Raniere: "Gráfico R$" (rosca colorida com R$, fundo claro). PIN de 4 a 8 números em Dados › Segurança: tela de bloqueio ao abrir, botão 🔒 Bloquear no topo, bloqueio automático depois de 1/5/15/30 min parado (ou só ao abrir). Fica só no aparelho (localStorage `lf-pin`, hash PBKDF2 com sal), não vai para o JSON da pasta. 5 erros = espera 30 s. "Esqueci o PIN" apaga a cópia do navegador (a pasta continua com tudo). É trava de tela, não criptografia dos arquivos.
27. **Olhinho e PIN na abertura (v2.6)** — botão de olho no topo (em todas as abas) esconde todos os valores em R$ ("R$ •••"; campos editáveis e gráfico ficam borrados). Com PIN: a tela inicial é o PIN e depois entra direto no Resumo (sem a capa). O tempo parado não tranca mais: liga o modo oculto, e para mostrar os valores de novo pede o PIN ("Continuar com os valores ocultos" fecha sem PIN).
28. **Painel lateral dos cards (v2.7)** — tocar em Entradas, Saídas, Diferença ou Orçamento comprometido abre um painel à direita (tela cheia no celular) com o que soma: categoria › subcategoria › cada lançamento (data, onde, parcela). No comprometido, uma linha por mês com o total e os itens (parcela n/N daquele mês). Fecha com ✕, Esc ou tocando fora; acompanha mês e modo oculto (`dwAbrir`).

## Ideias que ficaram em aberto

- Mover "Ajustar metas" do Resumo para a aba Dados (sugerido, sem resposta).
- Saber o que é a loja "Myhub" para fixar a categoria (perdeu urgência: as compras foram estornadas).


## 5.0.1 — 2026-11-28

Corrige EACCES em Android/Termux removendo hard links da trava de manutenção. Criação exclusiva wx, identificação PID/nascimento/token, recuperação conservadora e registro de servidor ativo impedem restauração simultânea. Backup online preservado. Túnel distingue servidor local indisponível. 227 testes backend aprovados, incluindo os 213 anteriores. Nenhuma migração de dados ou alteração de vault.key.

## 6.1.0 — 2026-11-29

Paleta revista a partir dos sprites ("tarde no capim"): verde-folha do moletom do Capi como cor principal, caramelo do pelo, amarelo da moeda e rosa da Capibella como cores de apoio. Os blocos verde-petróleo escuros (banner do Início, cartão de resultado, barra inferior do celular e botão do assistente) ficaram claros: banner como campo ensolarado, resultado em amarelo-moeda, receitas em verde-folha, despesas em rosa. Tema escuro aquecido no mesmo tom. Nova camada em `src/palette.css`, carregada por último no `build.py`. Contraste aprovado (`tests/contrast.cjs`) em 390px e 1280px nos dois temas.

## 6.2.0 — 2026-11-29

Tela **Servidor e conexão** refeita com linguagem simples (`src/server-ui.js`, estilos em `src/palette.css`): quadro "Situação agora" com cor (verde conectado, amarelo conectando, rosa com problema, cinza desconectado), endereço do túnel, nome do aparelho, por quanto tempo fica conectado e onde os dados estão; passo a passo numerado para ligar servidor e túnel no Termux; formulário de conexão com dicas em cada campo e botões em ordem de importância; comparação "sem servidor × com servidor"; aparelhos com acesso, desempenho e leitura de planilhas recolhidos; dúvidas comuns. Os IDs do formulário (`#finanConnect`, `#finanKey` etc.) foram mantidos.

## 6.2.1 — 2026-11-29

Fundo do aplicativo branco (#FFFFFF) no tema claro, a pedido do usuário. Barra do navegador e tela de abertura do app instalado também brancas. Tema escuro sem mudança.

## 6.2.2 — 2026-11-29

O app abre no tema claro (fundo branco) mesmo quando o celular está no modo escuro. Antes o padrão era "Automático" e seguia o aparelho. Quem quiser pode escolher Escuro ou Automático em Personalização; o seletor agora mostra a escolha atual.

## 6.3.0 — 2026-11-29

Introdução de 4 telas na primeira visita (o que é, privacidade, como funciona, como quer começar), curta e pulável, com os Capis. Quem volta vê "Entrar" como botão principal. "Mais" virou uma lista única com "Rever a introdução". Tirada a frase repetida no topo das telas e o aviso técnico do "Mais"; botão dos Capis menor no celular. Análise completa em `docs/ANALISE_UX.md`. O teste principal agora espera a introdução na primeira visita.

## 6.4.0 — 2026-11-29

A introdução começa pela pergunta "Para quem é o Capilux?" (Só eu, Nós dois, Nossa família) e depois "Você é…" (Homem, Mulher, Prefiro não dizer). Sozinho: homem vê o Capi, mulher vê a Capibella, "prefiro não dizer" vê os dois. Casal e família: os dois, e quem fala primeiro é o do mesmo sexo. Em seguida os personagens escolhidos se apresentam e "Vamos nos conhecer?" leva direto às perguntas da jornada (o modo já fica respondido). As escolhas vão para `state.journey` (modo e personagem); o sexo fica só no aparelho (`localStorage` `capilux-sexo`). `finanJourneyUI.begin(modo,{selected,ask})` liga a introdução à jornada.

## 6.5.0 — 2026-11-29

Tutoriais guiados (`src/tutorial.js`): um holofote escurece a tela e destaca o botão real, e o personagem escolhido explica como usar. Sete tutoriais: Primeiros passos (10 passos), Anotar gastos e receitas, Cartões e faturas, Orçamento, Investimentos e metas, Conversar com os Capis, Privacidade e segurança. Abrem pela introdução ("Ver o tutorial"), por Mais → Aprender a usar e pelo botão "Como usar esta tela" no Início, + Lançar, Cartões, Orçamento, Investimentos e Metas. Têm Voltar, Próximo, Sair, barra de progresso, setas do teclado e Esc; ao concluir, oferecem o próximo tutorial e marcam os feitos (`localStorage` `capilux-tutoriais`). Novo teste `tests/tutorial-ui.cjs` confere que todos os passos destacam um elemento visível em 390px e 1280px.

## 6.6.0 — 2026-11-30

"Usar em outro aparelho" (`src/share-link.js`), em Mais e em Servidor e conexão: link do app para copiar ou enviar (menu de compartilhar do celular), link com o endereço do servidor (`?servidor=`, sem senha, chave ou dados) e como instalar como aplicativo. Ao abrir um link com `?servidor=`, o endereço é validado pelas mesmas regras da conexão, salvo e retirado da barra de endereço; não substitui um servidor já conectado. Guia em `docs/PUBLICAR.md`. Novo teste `tests/share-link-ui.cjs`.

## 6.7.0 — 2026-11-30

Junção do Mundo Vivo (ramo `codex/capilux-mundo-vivo`: sprites animados, rotina, XP, check-in e recompensas) com as versões 6.1–6.6. Correção: a navegação agora avisa a troca de tela (`finan:route`); antes, depois de visitar o mundo, o botão dos Capis sumia das outras telas e a animação continuava rodando escondida. Testes do mundo e de perfis atualizados para a tela nova do Mundo Vivo (seções recolhidas, botão "Posicionar", cenário bloqueado na cópia somente leitura). Testes do Mundo Vivo entram no `test:termux`. Atualização em uma linha no Termux: `scripts/atualizar.sh`.

## 6.7.1 — 2026-12-05

Revisão e validação geral.
- Nova varredura `tests/ui-crawl.cjs`: abre 58 telas (390px e 1280px), clica em 131 botões seguros e confere erros de JavaScript, rolagem lateral, botões sem nome, imagens quebradas, alvos de toque e títulos das telas do menu.
- Mundo Vivo: imagens em WebP (11,5 MB → 2,3 MB, 81% menor, sem diferença visível); PNG originais ficam como reserva e o importador gera as duas.
- Segurança: o aviso do link `?servidor=` não monta mais HTML com o endereço recebido; o link espera a sessão lembrada carregar antes de decidir se troca o servidor.
- Servidor e conexão: o quadro mostra "Sem resposta", "Acesso expirado" ou "Muitas tentativas" também quando há sessão, em vez de "Conectado".
- Tutorial: tocar rápido em Próximo/Voltar não mostra mais o passo errado; o botão "Como usar esta tela" acompanha a navegação.
- Introdução: Esc fecha de vez.
- Dados: títulos das seções recolhíveis com 44px de altura para o toque.
- Termux: `ligar.sh` e `atualizar.sh` religam o servidor se algo falhar depois de desligá-lo; `ligar.sh` mostra na hora o motivo quando o túnel falha.

## 6.8.0 — 2026-12-05

Novo Início estilo app de banco (`src/home.js`, `src/home.css`), a pedido do usuário ("não está dinâmico").
- Topo: "Sobrou em <mês>" grande, com o número contando, selo de comparação com o mês anterior, barra de quanto do que entrou já foi gasto e os totais Entrou/Saiu.
- Atalhos: Gasto, Receita, Fatura e Metas.
- "Para onde foi": rosca animada com as maiores categorias e barras.
- Atalho "Onde dá para economizar?" que abre e roda o diagnóstico.
- Últimas movimentações, com "Ver todas".
- O Início antigo inteiro fica em "Ver análise completa"; os avisos (estornos, cartão sem datas) continuam visíveis.
- Lançamento rápido: o botão + (celular e computador) abre uma folha com valor grande, descrição com sugestões, categorias em botões (sugeridas pela descrição), forma de pagamento, parcelas no cartão, Hoje/Ontem e Desfazer. "Mais opções" leva à tela completa.
- Menu lateral do computador de 24 para 11 itens; os outros continuam em Finanças, Inteligência e Mais.
- Movimento: telas entram suavemente, botões respondem ao toque, listas e barras animam (respeita "reduzir movimento").
- Valores enormes não quebram a tela de 320px. Testes ajustados para a análise recolhida e o novo +; novo `tests/home-ui.cjs`.

## 6.9.0 — 2026-12-05

Agentes revisados (`docs/AGENTES.md`). Skills novas em `src/agent-skills.js`, código compartilhado entre o aparelho e o servidor: aumento de assinatura (A5), ritmo do mês (A6) e "posso comprar?" (A10), que antes só registrava o preço. Corrigidas as ligações de "contas recorrentes" (A12, agora usa o detector de recorrências) e "conciliação de estornos" (A4, agora lista os estornos). Catálogo com 74 skills. No Início: "Avisos dos agentes" e "Posso comprar isso?". Testes de família com relógio fixo em novembro de 2026 (falhavam quando o mês virou).

## 7.0.0 — 2026-12-05

Conversa e formulários redesenhados a partir de boas práticas pesquisadas (formulários móveis e interfaces de conversa).
- Conversa (`src/chat-ui.js`): tela cheia no celular, cabeçalho com avatar, "Responde na hora", Limpar e ✕; balões com rosto do personagem e hora; boas-vindas; sugestões que enviam com um toque; "digitando…"; caixa de escrever em pílula com botão redondo de enviar; opções (guardar no cofre, IA externa, atalhos) recolhidas. No modo local, respostas novas: economia (ritmo do mês, assinaturas que subiram, maiores categorias), posso comprar (preço e parcelas na frase), parcelas que terminam, para onde foi, receitas, sobra e gastos com comparação.
- Campos (`src/forms.css`): 48px de altura, letra de 16px (o celular não dá zoom), rótulo acima e legível, foco com anel verde, erro só depois de mexer no campo, seletor com seta própria, caixas de marcar maiores; mês vazio mostra "Escolher mês".
- Novo teste `tests/chat-ui.cjs`.
