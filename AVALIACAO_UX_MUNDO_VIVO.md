# Experiência do Mundo dos Capis — 30/11/2026

Avaliação do aplicativo completo da PR #11, com dados locais fictícios, pelo navegador remoto. É uma avaliação heurística acompanhada de execução dos fluxos; não é pesquisa com usuários nem comprovação no Android físico.

## Problemas observados e correções

| Problema observado | Mudança feita |
| --- | --- |
| Em 390 px, a primeira tela mostrava fonte, ativação, XP e configurações; cenário abaixo da dobra | Fonte/ativação/iluminação/personalização em Ajustes; progresso compacto; cenário inicia perto de 371 px do viewport |
| Nove ações simultâneas sem hierarquia | Cumprimentar, Conversar e Atividades como entradas principais; ações específicas no painel expansível |
| Mensagens de resultado ficavam dentro do painel fechado de aprendizagem | Retorno geral visível e resposta educativa junto da atividade; check-in informa ganho de XP e estado concluído |
| Salvar preferência fechava painéis e perdia seleção/pausa | Preservação dos painéis abertos, foco, personagem, pausa e estado transitório da animação durante redesenho da mesma sessão |
| Mudança de ambiente parecia deixar o mundo vazio | Local do personagem descrito; Acompanhar e Chamar aparecem apenas quando necessários; ações incompatíveis indisponíveis |
| Decoração abria catálogo longo com itens bloqueados misturados | Itens disponíveis primeiro; próximos itens recolhidos; botão Posicionar leva ao cenário; sem item liberado há explicação, sem modo vazio |
| Controles de personagem apareciam durante decoração | Modo de decoração mostra controles de posicionamento, ocultando os controles de rotina |
| Prêmios de XP não apareciam no histórico antigo de objetos | Histórico inclui check-in, compra adiada, registros, revisões e lições, com XP e data |
| Assistente flutuante disputava espaço com os controles do mundo | Assistente geral oculto somente na rota do mundo; conversa com Capis continua na própria cena |
| Em tablet, controles ficavam abaixo do cenário alto | A partir de 700 px, controles ao lado do cenário, mantendo coordenadas corretas de toque |
| Carregamento dos PNGs podia mostrar simultaneamente o cenário legado e o novo | Espaço de carregamento único; cenário legado reaparece apenas se os assets falharem |

## Conferências executadas

- Larguras 320/390/430/768 px com wrappers contendo o aplicativo real. Em 390, largura útil 375 px e scrollWidth 375; cenário em y≈371 px, altura≈270 px; três ações principais. Em 430, largura útil e scrollWidth 415 px. Em 768, largura útil e scrollWidth 753 px, cenário y≈353..757 e ações y≈413..573, simultaneamente visíveis.
- Check-in: 7→12 XP, botão concluído; Atividades→Regar, conversa com resposta visível, Aprender→resposta incorreta/correta com painel preservado, 12→27 XP e objetos liberados.
- Ajustes: painel aberto e pausa manual mantidos ao salvar vento; troca para casa indica personagem no jardim, Acompanhar retorna ao jardim.
- Decoração: objetos disponíveis, posicionamento por coluna/linha, retorno de confirmação e painel conservado; objetos futuros separados. Não se utilizou cofre real.
- Logs de erro da origem local: nenhum erro do aplicativo na última conferência; erros de extensões não foram tratados como falha do produto.
- Sintaxe de world-ui/world-live, build e diff aprovados. Os 21 testes focados de domínio/API passaram durante esta revisão; sem regressão completa.

## Limites

O fluxo ficou mais coerente com observar/interagir primeiro. Isso não substitui observar o uso pela pessoa no seu próprio aparelho. Android/Termux físico, bateria, suspensão, leitor de tela real e avaliação participativa permanecem pendentes. Demais módulos financeiros não foram redesenhados nesta revisão. Main e publicação preservadas.
