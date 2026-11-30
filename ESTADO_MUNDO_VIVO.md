# Capilux 6.6.0 — Mundo Vivo implementado em branch

Branch: codex/capilux-mundo-vivo. Base preservada: d94757452690fc53a2096b192a1c8a362032d2c8 (6.5.0). Main não foi alterada. PR #11 contém a implementação para revisão, sem publicação automática.

## Entrega

- Oito PNGs aprovados importados do pacote deste chat: sete atlas, 112 quadros e um fundo diurno. Manifesto, hashes e pontos de apoio em assets/world-live/.
- Capi, Capibella ou ambos, respeitando nomes e seleção existentes. Caminhada, olhar/piscar, sentar/levantar, regar, ler, descansar/cochilar, acenar e comemorar.
- Árvores, arbustos, grama, flores, lagoa, folha e borboleta animados. Casa e interior com os assets aprovados e composição 2D leve.
- Caminhos com obstáculos, reserva de destinos, travessia pela porta com fila e encontro dos personagens. Atividades variam por período do dia e pelas últimas escolhas.
- Controles por toque e teclado; conversas locais por temas, carinho, convites para atividades, pausa e redução de movimento. Não há dependência de IA externa nem áudio automático.
- Memória de posições por identidade/fonte, persistida no estado/cofre e guardada em checkpoints visuais. Troca de usuário descarta a sessão visual. A ausência não é simulada nem dá recompensas.
- Temas de conversa são opcionais, desligados por padrão, limitados a 20 identificadores sem valores financeiros; revogação e exclusão efetivas. Reiniciar a rotina preserva XP, objetos e conquistas.
- Compra por impulso adiada: declaração explícita, +2 XP uma vez/dia, sem alterar lançamentos ou supor dinheiro economizado.
- Observar o reflexo: caminho até a borda da lagoa, pose original de observação e reflexo desenhado na água; também participa da rotina diurna.
- Cenário Automático opcional pelo horário real e fuso IANA configurável para rotina; cenário manual prevalece, calendário do XP permanece separado.
- Guardar toda a decoração limpa só posições, preservando inventário, conquistas, acessórios, rotina e XP.
- Check-in explícito +5 XP/dia; registros conferidos +2 (até cinco/dia); revisão de pendências +10/dia; lição inédita +15 (uma premiada/dia); revisão semanal em três confirmações +25/semana.
- Ledger com limites e deduplicação, XP junto da transação SQLite, preservação do progresso contra upload adulterado. Falha de gamificação não bloqueia salvar dados financeiros.
- Missão principal contextual com acesso às telas reais, barra de nível, celebração única e quatro recompensas de decoração liberadas nos níveis 2–5. Os níveis seguintes continuam acumulando XP; este catálogo inicial não promete novos itens indefinidamente.
- Objetos, acessórios, metas individuais e metas conjuntas autorizadas anteriores preservados. Listas ficam recolhidas para destacar o cenário. Há modo de decoração por toque e alternativa de coluna/linha.
- Cofre offline mantém interação temporária em cópia privada, sem enfileirar alterações persistentes. Progresso local e do cofre não se misturam automaticamente. Ações do navegador geram XP do cofre quando salvas nele pelo fluxo existente.
- Build, HTML e PWA atualizados; recursos públicos dos sprites usam o cache existente após a primeira visita conectada ao mundo.

## Verificação

21 verificações focadas aprovadas em Node 24.22.3/Linux, incluindo API/SQLite com dados sintéticos, reinício, upload adulterado, revisão antiga, desligamento e preservação de memória. Sintaxe e build aprovados. Conferência manual no navegador do aplicativo completo, em largura de computador e iframe de 390 px: imagens carregadas, check-in, rega/leitura, navegação casa/jardim, conversas e escolha Capibella sozinha. Sem rolagem horizontal no quadro estreito. Nenhuma suíte completa de regressão foi executada.

## Limites reais

Não houve acesso ao aparelho Android/Termux do usuário: suspensão física, bateria e coexistência no telefone ainda precisam da conferência operacional após instalar a branch. O interior é uma composição 2D; não é um editor 3D. As poses de sentar são no chão; poses de banco, vista traseira e abraço não foram fornecidas e não são fingidas. As animações são estilizadas com poucos quadros, não interpolação de alta fluidez. Os troncos são registrados pela base, com pequenas variações ilustradas dos quadros.

## Auditoria de complementos — 30/11/2026

Pedidos deste chat rastreados em AUDITORIA_PEDIDOS_MUNDO_VIVO.md. Cinco lacunas resolvidas e um convite de porta pendente cancelado ao receber outro comando. Build e 21 testes focados aprovados; CI anterior de 16 testes passou no GitHub. Android físico permanece pendente.

## Revisão de experiência — 30/11/2026

Cenário na primeira tela móvel, três ações principais, ajustes/missões recolhidos, feedback educativo contextual, histórico de XP e preservação de foco/pausa/painéis. Objetos disponíveis primeiro e orientação entre ambientes. Conferidos 320/390/430/768 px; controles laterais em tablet. AVALIACAO_UX_MUNDO_VIVO.md registra problemas e evidências, sem alegar pesquisa com usuários ou Android físico.

## Próximo passo

Revisar a PR #11. Não executar git reset de dados nem recriar bancos/chaves. Publicar/mesclar na main somente quando o usuário autorizar. Seguir docs/MUNDO_VIVO_6_6.md para conferir a branch com dados de teste e depois realizar a validação operacional no aparelho. Os registros anteriores de bloqueio dos assets foram resolvidos: os PNGs agora fazem parte desta branch.
