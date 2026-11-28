# Continuidade Capilux 6.0.0

Construção e testes concluídos. Main promovida em 28/11/2026 para d60e8f76b151c7ab5e5cdb734c47cc35fba4122f após 232 testes backend e 13 rotinas UI aprovados. O commit de fechamento contém a documentação final e o teste adicional da rota Análises, totalizando 29 rotas × cinco larguras × dois temas. Fonte executável preservada. Conferir refs remotas main, design/finan-as-6-preview e tag 6.0.0 antes de nova alteração.

Não refazer 6.01–6.12. Próxima ação: atualização e validação física no Termux conforme docs/ATUALIZAR_CAPILUX_6.md. Fazer backup global, preservar vault.key, atualizar por ff-only, usar os scripts existentes para parar/instalar/testar/iniciar e validar HTTP 8793 antes do túnel. Android real, Drive pessoal e recursos/bateria são verificações externas; não foram presumidas.

Auditoria publicada a7b5201; implementação ed8ad3c; aceite/publicação d60e8f76. Ler ESTADO_ATUAL.md, CHECKLIST_CAPILUX_6.md e RELATORIO_TESTES_CAPILUX_6.md. Se apenas a marcação da tag estiver ausente no remoto, concluí-la sobre o fechamento aprovado sem reexecutar a implementação. Não alterar dados reais ou EstúdioClip.

## Histórico preservado

# Continuidade Finan-as 5.0.1

Correção de manutenção sobre 5.0.0 concluída; ler primeiro o topo de ESTADO_ATUAL.md e o último registro de REGISTRO_DE_TESTES.md. Não reiniciar a implementação 5.0. Os 213 testes anteriores são preservados, com 14 casos adicionais de Termux/manutenção.

Próxima ação: validar no Android Node 26.3.1 a atualização, testes sequenciais, inicialização HTTP, encerramento e túnel após o servidor responder. Não usar ss para aferir disponibilidade. Uma trava abandonada válida é recuperada por node server/global-backup.cjs unlock --confirm. Travas incompletas e maintenance-unlock.lock interrompido exigem inspeção; não autorizar escritores ou apagar arquivos por tempo de existência.

Atualização somente com git pull --ff-only. Preservar cofres/vault.key e backup existente. Nenhuma integração financeira real ou modificação do EstúdioClip foi autorizada por esta correção.
