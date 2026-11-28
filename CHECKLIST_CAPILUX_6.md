# Capilux 6.0 — acompanhamento funcional

Base: main `352b5ee5070dfc19db07db15c6d285cc67c948a6`, preview original `6a2d1eb9d14a23b4098b0fe96942f8342e66bb82`. Auditoria persistida em `a7b5201`; implementação persistida em `ed8ad3c`. Nenhum reinício dos módulos 5.0.1. Os sete documentos e dez referências do pacote foram examinados.

- [x] 6.01 Auditoria remota, inventário de 29 rotas, baseline 227/227 Linux.
- [x] 6.02 Tokens semânticos, claro/escuro, Inter com fallback local, cartões e gráficos compartilhados. Contraste aprovado; sem dependências novas no aplicativo.
- [x] 6.03 Capilux, slogan, navegação, abertura/configurações e versão de construção. IDs internos, dados e nomes de serviço preservados.
- [x] 6.04 Dashboard real: quatro composições visuais, valores do período, categorias, metas, privacidade e estados vazios. Visão pessoal explícita; casal/família somente via modelo autorizado existente, com painel próprio.
- [x] 6.05 Telas financeiras, lançamentos, contas, cartões/faturas e orçamento usando componentes uniformes e ações anteriores. Contas ganha resumo de arquivos/movimentos; sem inventar saldo.
- [x] 6.06 Gráficos de receitas/despesas, categorias, patrimônio, investimentos, orçamento, metas e previsões. Seleção 6/12 meses/ano no comparativo, teclado, legendas, tabelas, unidades e cobertura. Evolução do patrimônio exige dois meses explicitamente registrados.
- [x] 6.07 Inteligência, previsões/simuladores, aprendizagem e 12 agentes: métricas reais, detalhes, busca e filtros de estado. Funções, autonomia e limites preservados.
- [x] 6.08 Jornada, Mundo dos Capis e conquistas existentes remodelados; nomes/presença e sprites originais preservados; sem pontuação ou saldo ilustrativo.
- [x] 6.09 Quatro ícones exportados com fonte preservada, PNG 192/512, maskable, favicon e Apple 180. Preferência opcional por identidade cifrada, padrão sem autenticação/logout, mesmo ID PWA e atualização SW v21.
- [x] 6.10 Revisão responsiva aprovada de todas as rotas em 320/390/430/768/1440, claro/escuro. Quatro perfis em cinco larguras e valores extremos já aprovados no teste específico.
- [x] 6.11 Rodada final completa de 13 rotinas UI aprovada, incluindo as últimas alterações de apresentação. Backend 232/232, contraste e regressão financeira aprovados.
- [x] 6.12 Documentação e versão 6.0.0 concluídas; main promovida para d60e8f76b151c7ab5e5cdb734c47cc35fba4122f após aceite. Este fechamento registra a versão para sua tag 6.0.0.

Os itens implementados são demonstrados por testes financeiros, identidade/offline, casal, jornada/mundo e interação; não foram marcados só pela presença de CSS. Evidências e limitações: RELATORIO_TESTES_CAPILUX_6.md. Android físico/Drive pessoal não foram executados neste ambiente.
