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

Ainda pendentes: testes completos da troca de identidade/cache offline e central conjunta, porque essas funcionalidades não estão concluídas. A rodada final integral da versão 5.0 só será apresentada depois de completar o contrato.

Validação posterior no ambiente real: Google Drive pessoal, túnel/DNS móvel, suspensão do Android, instalação Termux, desempenho e coexistência com EstúdioClip. Nenhum desses testes foi declarado realizado.

Capturas locais produzidas pelos testes: v5-welcome-mobile.png, v5-welcome-desktop.png, v5-world-mobile.png e v5-world-desktop.png; as capturas de regressão ficam fora do repositório, junto aos artefatos temporários de teste.
