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
