# Relatório técnico Capilux 6.0.0

## Aceite técnico — 28/11/2026

Construção aprovada e promovida na main em d60e8f76b151c7ab5e5cdb734c47cc35fba4122f. Base oficial anterior 352b5ee (5.0.1), prévia original 6a2d1eb. Os registros de auditoria a7b5201 e implementação ed8ad3c foram publicados antes do fechamento.

| Verificação | Resultado |
| --- | --- |
| `python3 build.py` | index.html reconstruído oficialmente; build determinístico conferido |
| `npm test` | importações, lançamentos, parcelas, investimentos, nuvem/PIN e persistência aprovados em computador/celular |
| `npm run test:server` | 232 aprovados, zero falhas, Node 24.22.3/Linux; preserva os 227 originais e adiciona 5 Capilux |
| `npm run test:termux` | os mesmos 232 aprovados sequencialmente, 9,8 s, Linux; não é execução em Android físico |
| `npm run test:ui` | todas as 13 rotinas aprovadas na rodada final; nenhuma rotina omitida |
| `npm run test:contrast` | zero textos reprovados em claro/escuro; verificação também incluída na suíte completa |
| Visual de rotas | 29 rotas × 320/390/430/768/1440 px × claro/escuro; sem overflow ou perda do título |
| Perfis visuais | Capi, Capibella, casal, família × 320/360/390/430/1440 × dois temas; vazio, negativo, extremo, ocultação, teclado e movimento reduzido |
| Identidade/ícones | preferência do proprietário isolada do integrante; retorno padrão no logout; restauração no perfil correto; cache AES-GCM sem segredo no localStorage |
| PWA | atualização real v20→v21 em /finan-as/, ícones offline, cache de outro projeto e estado local preservados; APIs privadas excluídas |
| Agentes | 12 cartões reais, busca A12, filtro de pausados e retorno aos 12; detalhes, 20 competências de aprendizagem, tarefas e exportações preservados |
| Casal/família | dois cofres, convites, autorização, proporção 2400/1600, caixa, contribuições, patrimônio e relatórios sem mistura de dados privados |
| Segurança/regressão | SQLite/AES-GCM, backups, recuperação, concorrência e travas 5.0.1 preservados; nenhum arquivo do EstúdioClip alterado |
| Conferência estática | git diff --check, sintaxe JS/Python/Bash e igualdade dos originais aprovados |

Os testes utilizaram apenas dados e cofres sintéticos. Não foi produzido saldo bancário, rendimento ou crescimento fictício. Gráficos indicam cobertura, ausência de registros e unidades, e têm controles/tabelas acessíveis. Capturas de telas foram inspecionadas; fonte de ícones e sprites originais preservada.

A validação técnica foi realizada em Linux. Instalação/launcher Android, suspensão/retomada, bateria, Drive pessoal e coexistência física com EstúdioClip permanecem validações no aparelho, sem bloqueio técnico observado nos testes disponíveis. Nenhuma integração real foi ativada. A disponibilidade comercial da marca Capilux não foi verificada. Atualização segura com backup em docs/ATUALIZAR_CAPILUX_6.md.

## Histórico de construção e correções


## Baseline 28/11/2026

- `npm run test:termux`: 227/227 aprovados, zero falhas, Linux Node 24.22.3, 9,8 s. Nome do script não significa teste em Android físico.
- `CHROME_PATH=/usr/bin/chromium npm test`: build aprovado; smoke bloqueado por lançador Chromium sem binário. Instalação Playwright em andamento, ainda não aprovado.
- Imagens 01–10 examinadas; não copiar números ilustrativos.
- Main 352b5ee e preview 6a2d1eb comparadas: seis arquivos de apresentação previamente alterados; não reconstruir módulos financeiros.

## Construção 6.02–6.09 — em validação

- Componentes compartilhados e tokens claros/escuros; gráficos monetários com legenda interativa, teclado, tabela, cobertura e períodos ausentes explícitos.
- Dashboard individual/Capi/Capibella, ligações para casal/família; painel conjunto usa exclusivamente o modelo autorizado existente. Sem saldos fictícios.
- Quatro ícones Capilux derivados das artes aprovadas (rebranding de texto com image_gen); fontes preservadas em assets/brand, exportação reproduzível em scripts/build-icons.py. PNGs 32/180/192/512 e maskable separados.
- Preferência opcional por identidade no estado cifrado/cofre, padrão sem autenticação; manifest mantém id/start_url/scope. Atualização externa pelo navegador não é imediata.
- Service Worker v21-capilux-6; 20 ícones públicos na lista explícita do servidor. APIs privadas continuam fora do cache.
- `npm run test:server`: 232/232 aprovados, Linux Node 24.22.3 (227 originais + 5 Capilux).
- `npm run test:termux`: 232/232 aprovados em sequência, Linux, 9,8 s. Android físico não executado.
- Contraste: claro/escuro aprovado em 390 e 1280, 28 rotas. Corrigidos fundos explícitos de gradientes e navegação.
- Smoke financeiro: computador e celular aprovados na rodada intermediária. A suíte completa está sendo repetida após as últimas mudanças.
- PWA offline/autenticação e fluxos de simuladores, aprendizagem, assistente: aprovados na rodada de interface em andamento.

Próximo: concluir suíte de interface, verificar filtros dos agentes, isolamento dos ícones, atualização SW e responsividade; revisar as evidências antes da promoção main. Não declarar aceite técnico integral ainda.

## Complementos de validação

- Suíte de 12 rotinas de navegador concluída sem falhas na rodada intermediária (inclui regressão de importações/Pix, identidade/offline, casal, jornada, mundo, visual e contraste).
- Busca de agentes por nome/número e filtros por trabalhando/fila/pausado/erro adicionados, sem alterar funções ou automação.
- Novo teste PWA: atualização real v20→v21 em `/finan-as/`, preservação do cache de outro projeto e localStorage, quatro ícones disponíveis offline, padrão sem autenticação. A espera usa a ativação efetiva, e imagens lazy são conferidas após rolagem.
- Rodada final ampliada em andamento: 13 rotinas, visual de 29 rotas em 320/390/430/768/1440, dois temas; quatro perfis em 320/360/390/430/1440, valores negativos/extremos, ausência de dados, teclado e movimento reduzido.

Correção responsiva: teste de R$ 99.999.999,99 em 320 px identificou texto do `kOut` além do cartão; permitido wrap nos indicadores monetários legados, sem truncar valor. Regressão específica dos quatro perfis/extremos aprovada após a correção. A fonte original da prancha de ícones preserva SHA-256 fa6d4b11cb0d9bf9b34b3ac023d54a25e86efb77891f64c8a6bc1b22a6c3dfcb, idêntica ao pacote.

## Publicação e conferência final

Main promovida por fast-forward de 352b5ee para d60e8f76b151c7ab5e5cdb734c47cc35fba4122f após a aprovação. A árvore local aprovada foi comparada byte a byte por SHA de blobs/árvore com a árvore criada no GitHub. Nenhum force push. O fechamento documental e a cobertura adicional da rota Análises são posteriores à promoção, sem mudanças no código executável. Teste visual complementar: 29 rotas × cinco larguras × dois temas, zero overflow/erros; filtros, detalhes, agentes, exportações e persistência também aprovados.

A tag 6.0.0 deve apontar para o fechamento publicado; em retomada, conferir refs no Git remoto. A interface mantém https://raniere3000-tech.github.io/finan-as/ e o servidor mantém a porta padrão 8793.
