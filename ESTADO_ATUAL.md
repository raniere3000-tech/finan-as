# Finan-as 5.0 — estado real

Versão de construção: **5.0.0-alpha.2**. Base preservada: main 600ea7df3b422fca8df71a5bb8779fa3e138cbbb (4.1.1).
**A versão 5.0 completa não está concluída.** Esta prévia não libera compartilhamento automático de dados entre pessoas.

## Checkpoint 5.01 — implementado e testado

Espera condicional A1 → A7 com prazo de 20 s; túnel com até 24 tentativas transitórias, progressão até 5 s, causas detalhadas, cancelamento e bloqueio financeiro durante validação; rotação de access.key e revogação observadas ao vivo. Chave do banco preservada. Testes sequenciais oficiais verificam OpenSSL CLI.

Arquivos: server/tunnel.cjs, server/tunnel-retry.cjs, server/session.cjs, server/security.cjs, server/http.cjs, scripts/termux.sh, tests/helpers.cjs, tests/run-sequential.cjs, tests/security-v5.cjs, tests/completion.cjs, package.json.
Testes: 31 focados e 171 sequenciais no primeiro checkpoint; a suíte ampliada agora tem 184 aprovados.

## Checkpoint 5.02–5.11 — jornada funcional, complementos pendentes

- Decisão sobre as cinco referências externas em AUDITORIA_SKILLS.md. Nenhum instalador ou dependência externa adicional.
- Quinze funções executáveis, permissões por agente e registro de utilização.
- 120 perguntas originais com metadados e distribuição exata; seleção inicial de 18 individuais ou 20 para casal/família, permitindo pular.
- Diálogos com os sprites fornecidos, alternância, expressões, digitação opcional, nomes, escolha dos personagens e presença reduzida/desativada.
- Entrevista com edição, exclusão, reversão, retomada, aproximação de valores, confirmação de dados conhecidos, resumo e plano inicial. Não bloqueia usuários existentes.
- Aprendizagem somente após consentimento; revogação remove conhecimentos derivados. Cada agente consulta seu contexto permitido. A1 prioriza metas; A5 preserva despesas declaradas importantes; A6 e A7 usam renda declarada autorizada como alternativa aos registros; A8 considera necessidade de liquidez e reação a perdas; A9 calcula o objetivo declarado. Ainda falta demonstrar todos os efeitos práticos dos doze agentes.
- Folhas originais e 35 recortes preservados. Franjas coloridas já presentes nos recortes fornecidos continuam exigindo revisão de qualidade. Não afirmar que toda a revisão visual do pacote terminou.

Arquivos: data/journey/questions.json, src/journey.js, src/journey-ui.js, src/journey.css, server/journey.cjs, server/knowledge.cjs, server/engine.cjs, server/forecast.cjs, server/insights.cjs, server/coordinator.cjs, server/skills.cjs, server/operations.cjs, server/http.cjs, build.py, assets/characters, assets/scenarios, assets/effects, tests/journey-v5.cjs, tests/journey-ui.cjs.
Testes: oito funcionais da jornada; entrevista completa no Playwright com cofre autenticado, nomes, retomada e dados preservados.

## Checkpoint 5.12 e 5.19 — backend de identidades e cofres, interface ainda restrita

Identidades independentes, senhas scrypt com salt, convites de uso único válidos por 24 h, revogação e sessões vinculadas ao usuário. Cofres por perfil no mesmo SQLite, AES-GCM com AAD separado; tabela original do proprietário preservada. Estado, memórias, conversas, relatórios, exportações, backups, OAuth e dispositivos usam o perfil autenticado. Credenciais de Drive globais não são disponibilizadas a integrantes. Motor compartilhado limita todos os perfis a duas tarefas simultâneas e mantém redução econômica.

**Atualizado na alpha.2:** cache AES-GCM separado por servidor/usuário, chave não exportável, migração local do proprietário, entrada por usuário/senha ou convite, gestão visual de identidades e revogação. Sair/revogar força recarga para eliminar estado e conversas de outra identidade. Cache ilegível é bloqueado para escrita e preservado antes de uma substituição confirmada pelo cofre. Funcionamento após recarga sem rede foi testado. Recuperação física de identidades disponível no Termux; senhas recuperadas ficam em arquivo privado, sem aparecer no log. A jornada continua privada; a central conjunta exige grupo e consentimentos próprios. Permanecem pendentes o backup global dos novos espaços e a conclusão das permissões/compartilhamentos adicionais por recurso.

Arquivos: server/profiles.cjs, server/store.cjs, server/session.cjs, server/http.cjs, server/engine.cjs, server/drive.cjs, tests/profiles-v5.cjs.
Testes: três testes cobrindo identidade/convites, isolamento HTTP e após reinício, tentativa de restaurar backup alheio, dispositivos, revogação e limite global de tarefas.

## Checkpoint 5.16 — Mundo dos Capis inicial executável

Ativação opcional; casa e jardim; oito objetos com posicionamento; três cenários; duas atividades educativas; histórico e recompensas por eventos conferidos. Sem dinheiro real, competição ou punições. O backend rejeita conquistas forjadas no upload. Ainda faltam acessórios e eventos completos de reserva/quitação, missões e metas conjuntas e demais complementos do contrato.

Arquivos: src/capi-world.js, src/world-ui.js, src/journey.css, server/capi-world.cjs, server/operations.cjs, server/http.cjs, src/components.js, src/experience.js, build.py, tests/world-v5.cjs, tests/world-ui.cjs.
Testes: dois funcionais e Playwright de ativação, atividade, objeto, posição, retomada, cenário e desligamento.

## Publicação e próxima ação exata

A alpha.1 foi publicada no commit 7ecd76e59a132725cc1d210f4019d5820b919f44. A alpha.2 está em validação/publicação; seu identificador deve ser conferido no histórico Git e vinculado após a atualização da main.

## Checkpoint alpha.2 — cache privado e central conjunta

Arquivos novos: src/offline-profile.js, src/profiles-ui.js, src/family-ui.js, server/profile-recovery.cjs, server/family.cjs, tests/profiles-ui.cjs, tests/profile-recovery.cjs, tests/family-ui.cjs, tests/family-v5.cjs e tests/offline-v5.cjs. Integrações em server/http.cjs, server/store.cjs, server/profiles.cjs, server/engine.cjs, src/app.js, src/connection.js, src/intelligence.js, src/experience.js, src/journey-ui.js, src/sharing-ui.js, scripts/termux.sh, build.py, sw.js, package.json e .gitignore.

- Nossa Vida Financeira: grupos com ingresso autorizado por todos os integrantes atuais; nenhuma leitura de cofre privado alheio. Renda compartilhada explicitamente e revogável. A entrada de novos integrantes exige consentimento para os dados já compartilhados.
- Divisões iguais, proporcionais, percentuais e valores individuais reaproveitam o motor de centavos existente. A despesa só nasce após aprovação de todos os envolvidos. O cenário 6.000/4.000 e despesa 4.000 produz 2.400/1.600.
- Mudanças de valores/regras e cancelamentos futuros passam por aprovação conjunta e preservam meses anteriores.
- Conciliação por perspectiva de cada usuário, inclusive em famílias de três pessoas. Somente movimentações específicas autorizadas são vinculadas; nenhum extrato integral é compartilhado automaticamente. Recebimentos duplicados entre grupos são bloqueados. Parciais e reversões preservam auditoria. Vínculos corrigidos deixam recebimentos em conferência.
- A2 atualiza somente vínculos já autorizados após importar; reutiliza A3/A4 e a fila existente. Falha na atualização familiar não desfaz uma importação privada aprovada. Última importação é diferenciada da data de compartilhamento.
- Metas de reserva, viagens, imóvel, investimentos, dívida ou compra; prioridades individuais, contribuições declaradas e reversíveis. Divergências são mostradas para decisão conjunta. Visão conjunta mostra planejamento 50/30/20 e separa compromissos de pagamentos confirmados. Transferências/reembolsos não aumentam a renda declarada familiar.
- Demonstrativo CSV e lembrete copiado para envio manual; dados compartilhados podem ser consultados em cópia privada offline. Alterações conjuntas exigem reconexão.
- Service Worker v17 apaga somente caches antigos do Finan-as, preservando caches do EstúdioClip e de outros projetos. APIs privadas nunca são armazenadas no SW.

Testes desta árvore: 192 testes sequenciais de backend aprovados, incluindo os 184 anteriores; Playwright de cache/contas, casal, acesso remoto e regressão visual aprovados. Contraste aprovado. Os testes reais no Android/Drive continuam para depois.

## Próxima ação exata

Continuar a integração dos dados conjuntos autorizados com os agentes, chat, relatórios e previsões; completar compartilhamento de investimentos/patrimônio, caixa conjunto, backups dos novos espaços e demais lacunas 5.10/5.11 e 5.13–5.18. Depois revisar os sprites e concluir gamificação/presença dos personagens. Não publicar como 5.0.0 definitiva enquanto essas pendências existirem. A árvore alpha.2 deve ser publicada após confirmar os resultados e registrar o commit. Não refazer cache, troca de identidades ou conciliação já testados.
