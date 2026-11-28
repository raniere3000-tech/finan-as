# Finan-as 5.0 — estado real

Versão de construção: **5.0.0-alpha.1**. Base preservada: main 600ea7df3b422fca8df71a5bb8779fa3e138cbbb (4.1.1).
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

**Ainda não há troca de contas liberada na interface. Falta particionar e criptografar o cache financeiro offline por identidade, limpar estado e caches de telas ao trocar contas, completar a gestão visual dos convites e a recuperação das identidades.** Não adicionar formulário de login de integrantes contornando essa pendência. A jornada em modo casal continua sendo um perfil privado.

Arquivos: server/profiles.cjs, server/store.cjs, server/session.cjs, server/http.cjs, server/engine.cjs, server/drive.cjs, tests/profiles-v5.cjs.
Testes: três testes cobrindo identidade/convites, isolamento HTTP e após reinício, tentativa de restaurar backup alheio, dispositivos, revogação e limite global de tarefas.

## Checkpoint 5.16 — Mundo dos Capis inicial executável

Ativação opcional; casa e jardim; oito objetos com posicionamento; três cenários; duas atividades educativas; histórico e recompensas por eventos conferidos. Sem dinheiro real, competição ou punições. O backend rejeita conquistas forjadas no upload. Ainda faltam acessórios e eventos completos de reserva/quitação, missões e metas conjuntas e demais complementos do contrato.

Arquivos: src/capi-world.js, src/world-ui.js, src/journey.css, server/capi-world.cjs, server/operations.cjs, server/http.cjs, src/components.js, src/experience.js, build.py, tests/world-v5.cjs, tests/world-ui.cjs.
Testes: dois funcionais e Playwright de ativação, atividade, objeto, posição, retomada, cenário e desligamento.

## Publicação e próxima ação exata

O commit correspondente a estes checkpoints será vinculado no registro após a publicação desta árvore testada. Consultar o histórico Git da versão 5.0.0-alpha.1.

Próxima ação: concluir o cache offline privado e a troca segura de identidade antes de expor o login de integrantes. Depois integrar Nossa Vida Financeira e recursos explicitamente compartilhados aos cofres separados, reutilizando o livro de compartilhamentos. Continuar 5.10/5.11, 5.13–5.18 e completar a revisão dos sprites. Não reiniciar a base já testada.
