# Verificações pontuais

Execução nesta conversa: runtime JavaScript de orquestração (V8), sem shell/Node/SQLite. Dez testes de lógica executados a partir de tests/world-live.cjs, com substituto mínimo para inicialização de journey e assert; todos aprovados. Não equivale à execução Node dos testes de integração ou do aplicativo.

- Aprovado: Check-in é único por data no fuso configurado
- Aprovado: Registros têm teto diário e não premiam recriação ou edição
- Aprovado: Registros antigos não geram experiência na migração
- Aprovado: Pendências importadas exigem conferência e revisão só conclui com evidência
- Aprovado: Lição não repete e revisão semanal exige as três confirmações
- Aprovado: Limiares dos níveis preservam XP acumulado
- Aprovado: Ações manuais reais e importações têm conferência distinguida
- Aprovado: Caminhos desviam de obstáculos e rejeitam destino ocupado
- Aprovado: Rotina tem poses, respeita pausa e não atualiza após descarte
- Aprovado: Um personagem sozinho não inicia encontro e acessibilidade evita deslocamento

Adicional: quatro verificações do domínio com dependências mínimas: check-in/lição idempotentes, preferências válidas, preservação do XP confiável após upload adulterado e exclusão de cofres não financeiros. Sintaxe de nove arquivos JS/CJS conferida por compilação Function. Não foi executada suíte completa de regressão.

Workflow da PR executa Node 24, somente tests/world-live.cjs, sintaxe e build com comparação de index.html. O resultado deverá ser registrado após retorno do GitHub Actions. Browser, importação de assets, SQLite real e Android ainda pendentes.

GitHub Actions — execução real concluída: run 46318216362, job 141519982189. Node 24: dez testes focados aprovados; sintaxe aprovada; python3 build.py aprovado e index.html idêntico ao resultado gerado. Nenhuma suíte completa de regressão foi executada. Isso valida o checkpoint 2bb6448791acb48520d0aec55f823393d0ee74bc; o próximo checkpoint acrescenta correção de fuso na primeira ativação e impede falhas de XP de bloquear gravações financeiras, com nova execução focada a conferir.

Último código validado: 232abc786a2c498bef83b039e1628a65be686373. GitHub Actions run 46318360193 / job 141520442977: 11 testes, 11 aprovados, zero falhas; sintaxe aprovada; build produziu index.html de 903.781 bytes, sem divergência do arquivo versionado. Esta atualização de registro é documental e não pede repetição dos checks.

## Conclusão da integração — 29/11/2026

Ambiente de arquivos recuperado. Clone da branch existente; os oito PNGs foram importados do ZIP aprovado sem editar pixels, com hashes e metadados registrados. A integração dos assets deixou de ser pendência.

Node 24.22.3/Linux: `node --test tests/world-live.cjs tests/world-live-api.cjs` — 16 testes aprovados, zero falhas (aproximadamente 0,5 s). O teste de API usa FINAN_HOME temporário e banco sintético: gravação financeira/XP, bloqueio de adulteração, deduplicação, snapshot, revisão antiga, upload preservando memória, reinício e desligamento. Nenhum dado real do usuário foi utilizado.

Conferência no navegador pelo preview do aplicativo completo: imagens carregadas, check-in único de 5 XP, rega/leitura, conversa local, casa/jardim e seleção apenas da Capibella pelo fluxo existente de personalização. Conferência em computador e quadro com viewport de 390 px; largura útil e rolagem horizontal equivalentes (375/375 px com barra de rolagem). Pausa/retomada e descarte são cobertos pelo motor. A travessia de ambos pela porta é coberta por teste determinístico com fila de reserva.

`python3 build.py`, compilação de sintaxe dos módulos e `git diff --check` aprovados. Não foi executada suíte completa de regressão. Não foi feita validação física de bateria, suspensão ou instalação no Android/Termux do usuário.


## Auditoria dos pedidos e complementos — 30/11/2026

`node --test tests/world-live.cjs tests/world-live-api.cjs`: 21 aprovados, zero falhas, Node 24.22.3/Linux (~0,7 s). Inclui declaração de compra adiada com teto diário, API real/SQLite e persistência após reinício, fuso IANA independente do XP, relógio real durante pausa, cenário automático, reflexo com destino alcançável, redefinição de decoração sem perda de dados e cancelamento de convite de porta.

`python3 build.py`: index.html 934364 bytes. `node --check` nos cinco módulos alterados e `git diff --check`: aprovados. Cache PWA atualizado para v30; expectativas dos testes antigos alinhadas sem executar regressão completa.

Conferência pelo navegador no aplicativo completo: XP 5→7 ao confirmar compra adiada, botão desabilitado após prêmio; seleção Automático; fuso Asia/Tokyo persistido sem mudar America/Sao_Paulo do XP; personagem observado junto à lagoa com reflexo e descrição de atividade; guardar decoração preservou XP. Não houve acesso a finanças reais. Não equivale à validação no Android físico.

## Revisão UX — 30/11/2026

Fluxos manuais e medidas de DOM em AVALIACAO_UX_MUNDO_VIVO.md. Conferidos 320/390/430/768 px, check-in, atividades, aprendizagem, ajustes, pausa, acompanhamento e decoração. Build final 945996 bytes, sintaxe dos módulos UI e diff aprovados. Cache PWA v31, expectativas antigas alinhadas; regressão completa não executada. Os 21 testes focados passaram durante a revisão (sem alterações em regras de XP). Android físico continua pendente.
