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
