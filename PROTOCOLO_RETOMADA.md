# Retomada Capilux 6

Ler ESTADO_ATUAL.md, CHECKLIST_CAPILUX_6.md e RELATORIO_TESTES_CAPILUX_6.md; conferir origin/main e origin/design/finan-as-6-preview antes de editar. Auditoria a7b5201 e implementação ed8ad3c publicadas. Microetapas 6.01–6.09 implementadas; fechar 6.10–6.12. Não refazer os módulos 5.0.1.

Próxima ação exata: conferir origin/main e origin/design/finan-as-6-preview; publicar a árvore aprovada por fast-forward na main e criar tag 6.0.0, registrando o hash remoto. Todas as 13 rotinas UI e os 232 backend foram aprovados. Não repetir a construção nem reiniciar 6.01–6.11. Scripts reais e bloco único para o Termux em docs/ATUALIZAR_CAPILUX_6.md. Android físico é validação separada.

Após aceite, atualizar evidências e README, reconstruir index.html, conferir main remota, publicar por fast-forward e criar tag 6.0.0 sem force push. Git de leitura funciona; envio autenticado nesta sessão é pela integração GitHub (blobs/árvore/commit/ref com expected_sha), preservando a árvore local testada. Continuar automaticamente entre commits.

## Histórico preservado

# Continuidade Finan-as 5.0.1

Correção de manutenção sobre 5.0.0 concluída; ler primeiro o topo de ESTADO_ATUAL.md e o último registro de REGISTRO_DE_TESTES.md. Não reiniciar a implementação 5.0. Os 213 testes anteriores são preservados, com 14 casos adicionais de Termux/manutenção.

Próxima ação: validar no Android Node 26.3.1 a atualização, testes sequenciais, inicialização HTTP, encerramento e túnel após o servidor responder. Não usar ss para aferir disponibilidade. Uma trava abandonada válida é recuperada por node server/global-backup.cjs unlock --confirm. Travas incompletas e maintenance-unlock.lock interrompido exigem inspeção; não autorizar escritores ou apagar arquivos por tempo de existência.

Atualização somente com git pull --ff-only. Preservar cofres/vault.key e backup existente. Nenhuma integração financeira real ou modificação do EstúdioClip foi autorizada por esta correção.
