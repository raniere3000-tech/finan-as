# Retomada Capilux 6

Conferir origin/main e origin/design/finan-as-6-preview, ler CHECKLIST_CAPILUX_6.md e RELATORIO_TESTES_CAPILUX_6.md. 6.01 concluída; construção 6.02–6.09 implementada, com validação final pendente. Backend 232/232 e contraste aprovados. Próxima ação: executar npm run test:ui com Chromium/Playwright, resolver falhas reais sem reduzir cobertura, validar filtros dos 12 agentes e ícones no teste de identidade, depois revisar e publicar. Não refazer jornada 5 ou manutenção Termux. Continuar automaticamente após commits.

## Histórico preservado

# Continuidade Finan-as 5.0.1

Correção de manutenção sobre 5.0.0 concluída; ler primeiro o topo de ESTADO_ATUAL.md e o último registro de REGISTRO_DE_TESTES.md. Não reiniciar a implementação 5.0. Os 213 testes anteriores são preservados, com 14 casos adicionais de Termux/manutenção.

Próxima ação: validar no Android Node 26.3.1 a atualização, testes sequenciais, inicialização HTTP, encerramento e túnel após o servidor responder. Não usar ss para aferir disponibilidade. Uma trava abandonada válida é recuperada por node server/global-backup.cjs unlock --confirm. Travas incompletas e maintenance-unlock.lock interrompido exigem inspeção; não autorizar escritores ou apagar arquivos por tempo de existência.

Atualização somente com git pull --ff-only. Preservar cofres/vault.key e backup existente. Nenhuma integração financeira real ou modificação do EstúdioClip foi autorizada por esta correção.
