# Capilux 6.0.0 — publicado

28/11/2026. Main promovida por fast-forward de 352b5ee (5.0.1) para d60e8f76b151c7ab5e5cdb734c47cc35fba4122f. Branch de trabalho: design/finan-as-6-preview. Este commit de fechamento acrescenta o registro de publicação e inclui a cobertura visual adicional de Análises; o código executável validado é preservado.

As 12 microetapas estão concluídas. Marca, telas financeiras, dashboards pessoal/casal/família, gráficos acessíveis com dados registrados, jornada/mundo, quatro ícones por identidade e interface dos 12 agentes estão integrados. A visão conjunta usa exclusivamente o modelo autorizado. Namespace, SQLite/AES-GCM, cofres/chaves, identidades, grupos, cache privado e manutenção Termux 5.0.1 foram preservados.

Validação: 232/232 backend (227 anteriores + 5 Capilux), sequencial e concorrente em Linux Node 24.22.3; 13 rotinas UI aprovadas na rodada final. Complemento visual das 29 rotas em 320/390/430/768/1440 e dois temas aprovado, incluindo os filtros dos agentes; quatro perfis em cinco larguras, valores extremos, teclado, redução de movimento e privacidade aprovados. PWA v20→v21 com quatro ícones offline em /finan-as/, cache alheio e dados locais preservados.

Próxima ação operacional: seguir docs/ATUALIZAR_CAPILUX_6.md no Termux (bloco único com backup, ff-only, validação e reinício). Conferir instalação/atalho, suspensão/retomada, bateria, Drive pessoal e coexistência física com EstúdioClip no aparelho. Esses testes físicos não foram executados em Linux. Não recriar banco, chaves ou usuários. Nenhuma integração real foi ativada e a disponibilidade comercial da marca não foi verificada.

Registros: CHECKLIST_CAPILUX_6.md, RELATORIO_TESTES_CAPILUX_6.md e histórico abaixo. Confirmar main/tag 6.0.0 pelo Git remoto se retomar em outra sessão; não reiniciar a construção concluída.

## Histórico preservado

# Correção 5.0.1 — compatibilidade Termux

Base remota: 629172431d27663a6cee2c0285999985997d5107 (5.0.0). Correção específica; módulos financeiros e dados existentes preservados.

- Substituído o hard link obrigatório da manutenção por `openSync(..., "wx", 0o600)`. A exclusividade nasce na criação do arquivo; PID, nascimento do processo, modo, token aleatório e data são gravados e sincronizados. Avaliado mkdir: também seria atômico, mas wx mantém o formato das travas anteriores e evita migrar caminhos.
- Registro `server-active.lock` permanece durante toda a execução, sob a trava de inicialização. Restaurações globais, individuais e de identidade são bloqueadas mesmo se a enumeração de processos não identificar o servidor. Backup online continua permitido.
- Saída normal libera somente o próprio token. SIGKILL deixa trava recuperável por `node server/global-backup.cjs unlock --confirm`, após comprovar ausência do processo/PID reutilizado. PID vivo sem nascimento legível e EPERM não autorizam liberação.
- Recuperações concorrentes são serializadas por `maintenance-unlock.lock`. Registros incompletos, inválidos ou recuperação interrompida bloqueiam o acesso; não apagar travas sem inspeção e comprovação de ausência de escritores. Isso preserva a segurança quando não há identidade verificável.
- Auditoria: nenhuma outra chamada de criação de hard link em server/ ou scripts/. Chamadas unlinkSync removem arquivos e não criam hard links. Nenhum uso de ss foi introduzido.
- Túnel continua validando HTTP local, identidade, autenticação e CORS antes de chamar cloudflared. ECONNREFUSED agora explica que o servidor local precisa iniciar. Não foi validado um túnel público real nesta sessão.

Validação: 227 testes backend sequenciais aprovados (213 anteriores + 14 novos), zero falhas. Inclui EACCES/EPERM/ENOSYS/função linkSync ausente, 12 processos concorrentes, arquivos incompletos, falha de escrita, token, PID/permissões, HTTP 200 local, backup online, restauração bloqueada, SIGTERM, SIGKILL, recuperação CLI e reinício. Chave e banco comparados em fixtures sintéticas. Suíte também executada com Node 26.3.1: 227/227, zero falhas, 8,7 s. Ambas as rodadas ocorreram em Linux; Android deve ser confirmado no aparelho. Build aprovado. Smoke de navegador não executou: Chromium instalado como lançador, mas binário ausente; não conta como aprovação nova de interface. Interface não foi alterada.

Próxima ação: atualizar no Termux com git pull --ff-only, recuperar apenas travas abandonadas válidas, executar npm run test:termux, iniciar e validar HTTP local, depois tunnel:check e tunnel:start. Não recriar banco, usuários, vault.key ou alterar EstúdioClip.

## Histórico anterior

# Finan-as 5.0.0 — construção consolidada

A construção funcional desta atualização foi concluída e aprovada nos testes automatizados disponíveis. A validação com Google Drive pessoal e no aparelho Termux continua reservada ao usuário; nenhuma integração real foi ativada nesta entrega. As anotações de pendências das prévias, preservadas no histórico abaixo, foram substituídas por este fechamento.

## Fechamento 5.05, 5.11, 5.15, 5.16 e 5.19

- Perguntas contextuais individuais a partir de recorrências, possíveis reembolsos, compras excepcionais e metas com prazo ultrapassado. Consentimento, evidência, validade, adiamento, exclusão, revisão e revogação são efetivos. A3 sinaliza vínculo necessário, A4 considera a exceção confirmada, A5 exige conferir a participação de assinatura compartilhada e A9 pausa sugestões da meta solicitada. Nenhuma resposta reclassifica ou movimenta dinheiro automaticamente.
- Cinco cenários conjuntos: fluxo de caixa/renda, compra à vista versus parcelas/custos iniciais, contribuição para metas, juros compostos e quitação de dívidas. Entradas em centavos, resultados dos agentes existentes, dados ausentes explícitos, hipóteses identificadas e nenhuma compra/aporte/pagamento executado pela simulação.
- Mundo dos Capis apresenta progresso individual e metas de grupos autorizados. Objetivos privados de outro cofre não são consultados. Acessórios, atividades, objetos, posições, cenários e conquistas persistem sem punições ou dinheiro real. O desligamento evita processamento de evidências. A cópia offline do mundo do servidor usa somente o cache cifrado da identidade e é somente leitura sem conexão.
- Revisados os 35 recortes na escala de uso e as folhas originais. Os PNGs fornecidos continuam intactos, comprovados por hash. Dois corpos maiores possuem variantes separadas com bordas revisadas; as expressões originais foram mantidas. Três recortes exibem limites CSS para ocultar fragmentos do sprite vizinho sem redesenhar o personagem. Carregamento sob demanda e escolha original/revisada preservados.
- Entrevista do perfil conectado inicia no cofre quando ainda não há respostas locais; fonte explicitamente escolhida e preferências são preservadas. Importação financeira concorrente não bloqueia uma entrevista cujo perfil não mudou. Cópia financeira antiga não apaga uma entrevista mais recente. Personalização dos nomes funciona também a partir das configurações e do mundo.
- Cache privado, troca segura de usuários, convites, dispositivos, revogações, backup global e restauração continuam testados. Conciliação, caixa conjunto, patrimônio autorizado, metas, orçamento, relatórios, previsões e chat reutilizam os módulos anteriores. Limite global de duas tarefas e redução econômica mantidos. EstúdioClip não foi modificado. Open Finance continua desativado.

Arquivos do fechamento: server/{context-questions,family-simulations,calendar,capi-world,engine,family,http,insights,journey,operations}.cjs; src/{family-simulations-ui,family-ui,intelligence,journey-ui,world-ui,experience,app}.js; src/journey.css; build.py; index.html; sw.js; package.json; tests/{run-ui,family-ui,family-v5,journey-ui,journey-v5,profiles-ui,visual,world-ui,world-v5,offline-v5}.cjs e os cinco registros obrigatórios.

Testes: 213 backend aprovados (incluem os 184 anteriores), zero falhas; 11 rotinas de interface aprovadas, incluindo regressão financeira, acesso remoto, perfis/cache, casal/caixa/simuladores, jornada, mundo, responsividade, contraste e smoke. Build 5.0.0; Service Worker leitor-faturas-v20-5-stable. O registro de publicação recebe o hash remoto após a atualização da main.

Próxima ação de validação: no Termux, atualizar somente o repositório Finan-as, executar os testes sequenciais e conferir com o usuário Drive real, suspensão/retomada Android, desempenho e coexistência física com EstúdioClip. Não repetir a construção dos módulos concluídos.

## Histórico das prévias — registros anteriores, não o estado atual

# Finan-as 5.0 — estado real

Versão de construção: **5.0.0-alpha.4**. Base preservada: main 600ea7df3b422fca8df71a5bb8779fa3e138cbbb (4.1.1).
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
- Aprendizagem somente após consentimento; revogação remove conhecimentos derivados. Cada agente consulta seu contexto permitido. A1 prioriza metas; A5 preserva despesas declaradas importantes; A6 e A7 usam renda declarada autorizada como alternativa aos registros; A8 considera necessidade de liquidez e reação a perdas; A9 calcula o objetivo declarado. A alpha.3 demonstra aplicação concreta pelos doze agentes em teste funcional, incluindo ordenação das importações, revisão prioritária, pesquisa planejada, apresentação dos relatórios e check-in.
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

A alpha.1 foi publicada no commit 7ecd76e59a132725cc1d210f4019d5820b919f44. A alpha.2 foi publicada na main no commit ab8d628e59f86b9754d459ed4ef45910e739b9e3; árvore f4f9613b9a4f6bb2c25269463b8fb0a7c7989892, idêntica ao código testado.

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

Continuar a integração dos dados conjuntos autorizados com os agentes, chat, relatórios e previsões; completar compartilhamento de investimentos/patrimônio, caixa conjunto, backups dos novos espaços e demais lacunas 5.10/5.11 e 5.13–5.18. Depois revisar os sprites e concluir gamificação/presença dos personagens. Não publicar como 5.0.0 definitiva enquanto essas pendências existirem. A alpha.2 já foi publicada e testada. Não refazer cache, troca de identidades ou conciliação já testados.

## Checkpoint alpha.3 — proteção e análises conjuntas

Microetapas complementadas: 5.08, 5.10–5.12, 5.14–5.19. A publicação permanece uma prévia; não é a versão definitiva.

- Backup global físico inclui cofres, identidades e grupos cifrados. Restauração valida todos os espaços, exige servidor parado, guarda a cópia anterior, gira autorização, revoga dispositivos e desativa integrações. O navegador continua acessando somente o backup individual.
- Trava de manutenção impede a corrida entre restauração e inicialização. Revogações usam gerações de autorização e marcadores independentes; regravar um arquivo antigo de dispositivos não recupera sessões revogadas. Recuperação de identidade observa as mesmas proteções.
- Investimentos podem ser explicitamente compartilhados/atualizados e revogados por quem os possui. Metas privadas não são copiadas. Sem aportes completos, não inferir rendimentos; sem posições, saldo permanece não informado.
- Agentes, chat e relatórios consultam uma visão derivada somente de dados autorizados. Renda declarada, compromissos e pagamentos ficam separados. A7 projeta compromissos conhecidos, respeita cancelamentos e mostra participações individuais separadas da renda familiar. A12 inclui pendências anteriores.
- Coordenador distribui tarefas do grupo pelo mesmo motor e limite de duas tarefas. A7 conclui com escopo mantido; relatório do grupo é arquivado apenas no perfil solicitante. A4 atualiza vínculos autorizados. Tarefas privadas e conjuntas não são deduplicadas entre si.
- Chat mantém contexto e histórico individual por grupo; interpretação externa é opcional e utiliza a minimização existente. Não altera valores financeiros por conversa.
- Recomendações recusadas não se repetem indiscriminadamente no mesmo período. A avaliação e sua reversão pertencem ao integrante que respondeu, sem impor preferências ao outro.
- Divergência de renda em três períodos encerrados gera pergunta individual; manter ou revisar exige decisão explícita, com evidência e sem sobrescrever preferências. A mesma evidência já decidida não repete a pergunta.
- Mundo dos Capis ganhou eventos de reserva, quitação declarada, metas conjuntas e dois acessórios simbólicos. Mantém originais, desligamento completo, histórico e ausência de punições/compras.
- Personagens aparecem nas explicações das páginas, com presença contextual/reduzida/desligada, nomes personalizados e notificações sem valores financeiros na tela bloqueada.

Arquivos principais: server/{auth-state,maintenance,global-backup,session,security,profile-recovery,store,manage,http,family,engine,coordinator,journey,drive,reports,sharing,calendar,domains,capi-world}.cjs; src/{family-ui,journey-ui,world-ui,journey,capi-world,intelligence,completion-ui,experience,app}.js; src/journey.css; scripts/termux.sh; package.json; sw.js; index.html; testes correspondentes.

Testes e commit: consultar o último registro em REGISTRO_DE_TESTES.md; o hash publicado será registrado após a publicação. Os 184 testes originais permanecem na suíte ampliada. Validação pessoal no Google Drive e Android continua reservada ao usuário.

Próxima ação exata: implementar o caixa conjunto com contribuições, pagamentos, reversões e divisão sem duplicar renda/reembolsos; completar os cenários conjuntos e a revisão dos recortes/elementos do layout de referência; validar tudo antes de liberar 5.0.0 definitiva. Não refazer cache, contas, backup ou análises já testadas.

Alpha.3 publicada na main: 4ce1d311cb36f69d70ea055f2963214fe4d0ac2b; árvore eb0cc6ad89656fbc353b8ba6dac888efd7fea1e5. Suíte sequencial: 204 aprovados, zero falhas. Continuar pelo caixa conjunto e demais lacunas marcadas; não encerrar como 5.0.0 definitiva.

## Checkpoint alpha.4 — caixa conjunto e boas-vindas

- Caixa conjunto real integrado ao mecanismo anterior de despesas. Criação/troca de responsável/reversão de contribuição exigem acordo; contribuições aguardam conferência do responsável; pagamento exige saldo e autoridade. Há reversão de pagamento e cancelamento de contribuição pendente, histórico e persistência. Divisão do custo do caixa pode ser igual, proporcional, percentual ou individual, sem criar cobrança duplicada entre integrantes.
- Provas bancárias pertencem ao titular, exigem valor/direção conferidos e confirmação explícita. Um mesmo movimento não pode financiar registros duplicados entre grupos. Fonte alterada fica para conferência. Uma contribuição sem prova válida não aumenta o saldo disponível.
- Banco original é preservado. Vínculos derivados excluem transferências internas do orçamento; apenas a parcela pessoal de uma despesa paga aparece como custo individual. Não há receita familiar criada pelas contribuições. A revisão de uma entrada já identificada não a transforma silenciosamente em salário. Projeção do caixa separa contribuições/pagamentos confirmados de despesas esperadas e mostra déficit de financiamento.
- GETs de metadados, sincronização e motor atualizam somente o perfil atual. Metadados de caixa enviados pelo cliente não substituem os derivados confiáveis. Backup global valida também o caixa.
- Fila limitada, cofre, autenticação e Open Finance desativado preservados. Corrigida contagem indevida de chamadas autenticadas como falhas de autenticação; limites de 600 chamadas por dispositivo, 1.200 por IP e bloqueio de provas abusivas continuam ativos.
- Boas-vindas recebeu marca em barras, balões próprios, cartões de pessoas, chips funcionais, coração/moeda e composição conforme a referência, mantendo HTML/CSS/JS reais. Navegação do chat na entrevista não encobre os cartões. Corrigido deslocamento do alvo dos botões durante rolagem suave. Claro/escuro mantêm contraste.
- Os 35 PNGs fornecidos têm hash agregado conferido e continuam intactos. Dois recortes maiores ganharam variantes revisadas separadas; os originais continuam selecionáveis. Caminhos centralizados, carregamento sob demanda e SW preparados; testes do navegador conferem imagens carregadas, além de sua presença no arquivo.

Arquivos: server/family-cash.cjs, server/{family,core,engine,http,operations,reports,global-backup,session}.cjs; src/{characters,sharing,family-ui,intelligence,journey,journey-ui,world-ui,experience,components,app}.js; src/journey.css; assets/characters/*/corpo_inteiro-revisado.png; build.py; sw.js; package.json; testes correspondentes.

Testes: 208 backend aprovados; casos de caixa com dois usuários em Playwright, proporção 2.400/1.600, fluxo financeiro privado sem duplicação, revisão de extrato, patrimônio preservado; entrevista, imagens, chat, mundo, perfis, remoto, visual, contraste e smoke aprovados. Hash publicado será registrado após publicação.

Próxima ação exata: finalizar perguntas contextuais específicas, cenários/simuladores conjuntos e apresentação das metas no Mundo dos Capis; revisar as demais expressões na escala de uso. Depois realizar a rodada final completa e só então promover para 5.0.0. Não refazer caixa, cache ou módulos já aprovados.

Alpha.4 publicada na main: 815f6999bf38ea8d889a23a41e8cf492a325253f; árvore 859fe61934e5541f3dee801b85972f6314aea196. 208 testes backend aprovados; continuar pelos itens ainda abertos.
