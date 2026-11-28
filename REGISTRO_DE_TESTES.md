# Registro de testes — Finan-as 5.0 alpha.1

Dados exclusivamente sintéticos, em cofres temporários.

| Comando / conjunto | Resultado |
|---|---|
| node --test tests/security-v5.cjs tests/remote.cjs tests/tunnel.cjs tests/completion.cjs | 31 aprovados, zero falhas |
| npm run test:termux após 5.01 | 171 aprovados, zero falhas; OpenSSL CLI conferido |
| tests/journey-v5.cjs | 8 aprovados: 120 perguntas, 15 funções, consentimento, permissões, reversão, centavos, fluxo e check-in |
| tests/profiles-v5.cjs | 3 aprovados: identidades/convites, isolamento HTTP e backups, limite global de duas tarefas |
| tests/world-v5.cjs | 2 aprovados: eventos, atividades, posições, desligamento e proteção de conquistas |
| npm run test:termux com os módulos adicionais | 184 aprovados, zero falhas |
| tests/journey-ui.cjs, Playwright | Aprovado: entrevista com 20 respostas, nomes, retomada, 390/1280 px, upload autenticado e dados anteriores preservados |
| tests/world-ui.cjs, Playwright | Aprovado: ativação, atividade, objeto, posicionamento, cenário, retomada e desligamento em 390/1280 px |
| tests/visual.cjs, Playwright | Aprovado: páginas anteriores em 390/768/1440 px e dois temas; filtros, dados, agentes, exportações e dispositivos preservados |
| tests/contrast.cjs, Playwright, incluindo journey/world | Aprovado: nenhum texto detectado abaixo do mínimo de contraste nos dois temas |
| CHROME_PATH configurado, npm test | Aprovado: smoke financeiro, importação, persistência, PIN e interfaces em celular/computador |

Problemas corrigidos durante a construção: espera fixa de A1/A7; propagação DNS curta; revogações não observadas imediatamente; isolamento de AAD dos backups; campo HTML checked=false era interpretado como marcado; teste de concorrência precisava solicitar explicitamente modo de duas tarefas, mantendo o padrão econômico em uma tarefa.

Uma primeira execução do smoke não iniciou por ausência do navegador padrão do Playwright no ambiente. Foi repetida com CHROME_PATH apontando ao Chromium disponível e aprovada. O primeiro teste visual do mundo detectou o problema do atributo checked; a execução após a correção passou. Não foram removidas as verificações.

Na alpha.1 ainda faltavam os testes de troca de identidade/cache e da central conjunta. Esses fluxos foram ampliados e testados na alpha.2, conforme o registro abaixo. A rodada final integral da versão 5.0 só será apresentada depois de completar o contrato.

Validação posterior no ambiente real: Google Drive pessoal, túnel/DNS móvel, suspensão do Android, instalação Termux, desempenho e coexistência com EstúdioClip. Nenhum desses testes foi declarado realizado.

Capturas locais produzidas pelos testes: v5-welcome-mobile.png, v5-welcome-desktop.png, v5-world-mobile.png e v5-world-desktop.png; as capturas de regressão ficam fora do repositório, junto aos artefatos temporários de teste.


## Alpha.2 — continuação a partir de 7ecd76e

- npm run test:termux: **192 aprovados, zero falhas**, incluindo os 184 anteriores.
- tests/profile-recovery.cjs: backup cifrado de identidades, recuperação física da senha sem segredo no log, revogação, restauração e recusa de arquivo inválido; chave do cofre preservada.
- tests/profiles-ui.cjs: migração sem perda, chave AES não exportável, cache por identidade, troca proprietário/integrante/proprietário, recarga totalmente offline, credenciais limpas, recusa de decifrar dados alheios e preservação de cache adulterado. Uma cópia de recuperação é mantida antes da substituição confirmada.
- tests/family-v5.cjs: cinco testes aprovados. Consentimento de ingresso; 2.400/1.600; aprovação bilateral; três integrantes; parciais e reversão; nomes bancários; ausência de confirmação por valor isolado; bloqueio de reutilização entre grupos; atualização de extrato corrigido; reajuste e cancelamento com história anterior preservada; A2 atualizando vínculos sem desfazer importação privada.
- tests/family-ui.cjs: duas contas independentes em 390/1280 px, ingresso, renda autorizada, acordo proporcional, aprovação, pagamento original e preservação dos lançamentos privados.
- tests/offline-v5.cjs: dois aprovados; SW não remove caches do EstúdioClip e não intercepta endpoints privados.
- tests/remote-ui.cjs: aprovado após adaptar a espera ao novo descarte obrigatório da página na revogação. Todas as verificações de autenticação, chave original ausente, sessão, reconexão e troca de túnel foram mantidas.
- tests/visual.cjs: regressão anterior aprovada em 390/768/1440 px e nos dois temas.
- tests/contrast.cjs: aprovado, incluindo a rota family.

Problemas corrigidos nesta etapa: evento de hidratação confundido com download do cofre; atributo aberto de formulário no teste; espera concorrente da recarga após revogação; referência de cobrança alterada pela perspectiva de um integrante; cache adulterado podendo ser substituído por estado vazio; memória de tela anterior no logout legado. Os testes mantiveram as verificações financeiras e de isolamento.

Capturas adicionais: v5-profile-private-mobile.png, v5-family-mobile.png e v5-family-desktop.png. Dados sintéticos apenas. Não declarar teste real no Termux, Drive pessoal ou coexistência no aparelho.

Commit de código alpha.2 publicado: ab8d628e59f86b9754d459ed4ef45910e739b9e3. Árvore verificada: f4f9613b9a4f6bb2c25269463b8fb0a7c7989892.

## Alpha.3 — backup, análise conjunta e aplicação do contexto

- `npm run test:termux`: **204 aprovados, zero falhas**, incluindo os 184 originais. OpenSSL CLI verificado. Não foram removidas verificações para obter aprovação.
- `tests/global-backup.cjs`: três testes; todos os espaços cifrados, integridade, cópia anterior, chave do banco preservada, autorização renovada, integrações desativadas, identidades revogadas preservadas, servidor manual ativo recusado e trava de manutenção segura após encerramento abrupto.
- `tests/auth-state.cjs`: três testes; arquivos antigos de dispositivos não desfazem revogação individual, rotação global ou alteração de credenciais. Pareamento iniciado antes da alteração não recebe a nova geração.
- `tests/family-v5.cjs`: oito testes. Além dos casos anteriores, valida posições explicitamente compartilhadas sem copiar metas privadas; ausência de rendimento/saldo inventado; relatório e orçamento autorizados; cancelamento respeitado pelo A7; recuperação individual separada da renda familiar; feedback individual reversível sem afetar o parceiro; Coordenador → A7 com escopo mantido no motor real; relatório arquivado somente no perfil solicitante.
- `tests/journey-v5.cjs`: dez testes. Comprova aplicação das respostas pelos 12 agentes e revogação; divergência de renda em três períodos encerrados exige confirmação e não repete evidência já decidida.
- `tests/world-v5.cjs`: três testes; acrescenta acessórios desbloqueados por evidência, reserva registrada, quitação declarada, eventos conjuntos, reinicialização e desligamento sem perder conquistas.
- Playwright aprovados: `tests/family-ui.cjs` (duas contas, 390/1280, proporção, fila A1 → A7, contexto do chat, HTML/CSV/XLSX); `tests/profiles-ui.cjs` (AES-GCM por perfil, migração, offline, troca de contas, chave não exportável e cache adulterado preservado); `tests/remote-ui.cjs` (Pages, reconexão, túnel, sessão e revogação); `tests/journey-ui.cjs` (entrevista, nomes, pergunta de divergência, manter declaração e presença contextual); `tests/world-ui.cjs`; `tests/server-ui.cjs`; `tests/completion-ui.cjs`; `tests/sharing-ui.cjs`.
- `tests/visual.cjs`: páginas em 390/768/1440 px, temas claro/escuro, navegação, filtros, detalhes e dados preservados. `tests/contrast.cjs`: zero textos abaixo do contraste verificado, nos dois temas. `tests/smoke.js`: aprovado, incluindo pasta simulada, edição, investimentos, parcelas, persistência e celular.
- Build regenerado; Service Worker `leitor-faturas-v18-5-alpha3`. Testes confirmam que caches de outros projetos são preservados e APIs privadas não são interceptadas.

Correções encontradas durante a implementação: geração de autorização precisava resistir à regravação de arquivos antigos; restauração precisava bloquear inicialização concorrente; posições sem dados exigiam `null`, não saldo presumido; relatório conjunto não podia apresentar a diferença como saldo bancário; projeções não podiam repetir assinatura cancelada nem somar reembolsos à renda; consulta de feedback precisou aceitar ausência de cofre pessoal na fixture física de restauração. Tudo foi corrigido e retestado.

Arquivos alterados: módulos de segurança/armazenamento/recuperação; motor e HTTP; família/compartilhamentos/previsões/relatórios/chat; jornada/Drive/calendário; mundo/personagens/interfaces; build e SW; testes e os cinco registros obrigatórios. Dados sintéticos apenas. Não executados nesta máquina: Drive pessoal, instalação/desempenho/suspensão no Android ou coexistência física com EstúdioClip. Revisão dos recortes, caixa conjunto e cenários adicionais continuam pendências de código.

Commit de código alpha.3 publicado: 4ce1d311cb36f69d70ea055f2963214fe4d0ac2b. Árvore verificada idêntica ao código testado: eb0cc6ad89656fbc353b8ba6dac888efd7fea1e5.

## Alpha.4 — caixa, orçamento privado e apresentação

- `npm run test:termux`: **208 aprovados, zero falhas**; os 184 originais continuam na suíte.
- Família: dez testes; acordo/autoridade, contribuições pendentes e confirmadas, saldo insuficiente, pagamentos únicos, reversões, proporcional, reabertura do servidor e preservação dos extratos. Vínculos derivados levam 60/40 ao orçamento privado e não contam contribuições como receita. Extrato corrigido gera conferência e déficit conservador, sem fabricar renda.
- Autenticação: chamadas válidas não consomem o limite de provas inválidas; 600 chamadas por dispositivo e bloqueio após 120 provas inválidas continuam comprovados.
- Sprites: um teste verifica os 35 PNGs originais por hash agregado do ZIP fornecido, caminhos locais de todas as expressões, variantes separadas e suporte a alfa. Originais não foram sobrescritos.
- Playwright: família/caixa em 390/1280, proporção, aprovação, contribuição, confirmação e pagamento; jornada/boas-vindas, perguntas, nomes e chat; mundo; perfis/cache offline; acesso remoto; páginas em 390/768/1440 nos dois temas; contraste corrigido e aprovado; smoke financeiro aprovado. A entrevista verifica `naturalWidth`, impedindo considerar um ícone de imagem quebrada como sprite válido.
- Correções: atualização assíncrona podia fechar um formulário ou misturar resposta antiga de outro grupo; limite de falhas contava requisições válidas; novo arquivo de personagem faltava na lista pública; gradiente não tinha cor de fundo de contraste; rolagem suave deslocava alvo do botão da entrevista. Não foram removidas verificações de segurança ou financeiras.
- Build atualizado e SW `leitor-faturas-v19-5-alpha4`, preservando caches de outros projetos e excluindo APIs privadas.

Capturas: v5-cash-mobile.png, v5-cash-desktop.png, v5-welcome-mobile.png e v5-welcome-desktop.png; somente dados sintéticos. Testes reais pessoais continuam para o usuário no Termux. Ainda há pendências de código no checklist; esta publicação não é 5.0.0 definitiva.

Commit alpha.4 publicado: 815f6999bf38ea8d889a23a41e8cf492a325253f. Árvore idêntica ao código testado: 859fe61934e5541f3dee801b85972f6314aea196.

## Fechamento 5.0.0 — 28/11/2026

Microetapas complementadas: 5.05, 5.11, 5.15, 5.16 e 5.19. As pendências de código anotadas nas prévias foram resolvidas neste fechamento.

- `npm run test:termux`: **213 aprovados, zero falhas**, incluindo os 184 testes originais. Casos novos cobrem aplicação/revogação das respostas contextuais, perfil versus importação concorrente, preservação da entrevista em upload antigo, cenários conjuntos e metas autorizadas no mundo.
- `CHROME_PATH=... npm run test:ui`: **11 rotinas aprovadas** (server-ui, completion-ui, sharing-ui, remote-ui, profiles-ui, family-ui, journey-ui, world-ui, visual, contrast e smoke). O comando interrompe ao detectar erro; não ignora falhas.
- Perfis: mundo do servidor salvo no cache cifrado, retomado sem rede e bloqueado para alteração offline; integrante não recebe o objetivo privado do proprietário. Cache adulterado continua preservado antes da recuperação explícita. Novo teste da versão estável do SW aprovado.
- Família: cinco formulários de simulação executados; valores reais da fixture, custos iniciais contados uma vez, arredondamento proporcional em centavos, taxa hipotética identificada, dívida calculada e nenhum lançamento criado pela simulação. Meta autorizada aparece no mundo e seu botão retorna ao grupo correto. Duas identidades e telas 390/768/1280 px verificadas.
- Jornada: pergunta contextual respondida na interface; agente utiliza revisão sem apagar a meta. Entrevista do proprietário é salva no servidor sem perder lançamentos locais. Configuração de nomes acessível fora da entrevista.
- Mundo: objetivo individual real, atividade educativa, acessório, posição, cenário, persistência e desligamento aprovados.
- Visual: 28 páginas em 390/768/1440 px, dois temas; sem overflow, filtros/gráficos/formulários/privacidade/dados preservados. Contraste: zero ocorrências abaixo do mínimo verificado. PNGs/folhas originais preservados; 35 expressões revisadas visualmente a 176/240 px.
- Build 5.0.0 regenerado; SW `leitor-faturas-v20-5-stable`. Fixture atualizada para exigir a exclusão da alpha.4 e preservação do cache estável e de outros projetos. A primeira execução após trocar o cache encontrou apenas essa expectativa antiga; a suíte completa passou depois da atualização explícita da expectativa, sem remover verificações.

Arquivos: módulos context-questions/family-simulations, família/mundo/jornada/agentes/calendário/HTTP/operações; interfaces correspondentes, CSS, app/build/SW, testes e cinco registros obrigatórios. Capturas contêm somente dados sintéticos. Não executados: Drive pessoal, instalação/desempenho/suspensão no Android e coexistência física com EstúdioClip.

Commit remoto e árvore: registrados após a publicação verificada.


## 5.0.1 — correção emergencial Android/Termux (2026-11-28)

Base 629172431d27663a6cee2c0285999985997d5107. `npm run test:termux`: 227/227, zero falhas, 9,3 s no executor Linux Node 24.22.3. Suíte anterior executada separadamente: 213/213. Os arquivos dos testes anteriores permanecem intactos. Quatorze novos testes em tests/maintenance-termux.cjs cobrem hard links bloqueados/ausentes, exclusão multiprocesso, registros incompletos, escrita falha, token, PID/permissões, backup/restauração/HTTP e recuperação CLI após SIGKILL, além do diagnóstico local do túnel. Testes usam exclusivamente cofres temporários.

Segunda rodada com Node 26.3.1 (mesma versão informada no Termux): 227/227 aprovados, zero falhas, 8,7 s, no Linux.

Build Python aprovado. Smoke não iniciou por ausência do binário Chromium; nenhuma aprovação de UI foi atribuída a esta rodada. Não há acesso ao Android físico ou a um túnel público real; executar a mesma suíte no Termux Node 26.3.1 após atualização. Dados pessoais, vault.key e EstúdioClip não foram acessados ou modificados.
