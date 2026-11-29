# Mundo Vivo dos Capis — implementação parcial, revisão em branch

Base: d94757452690fc53a2096b192a1c8a362032d2c8, Capilux 6.5.0. Branch: codex/capilux-mundo-vivo. Main preservada.

## Implementado nesta etapa
- Progresso versionado por cofre/estado, com XP inicial zero, histórico de concessões, fuso, limites e idempotência.
- Check-in explícito (+5/dia), registro conferido (+2, até cinco/dia), conferência de pendências (+10/dia), educação inédita (+15, até uma/dia), revisão semanal em três confirmações (+25/semana).
- Registro automático após transações do SQLite, mantendo gravação financeira e concessão de XP na mesma transação.
- Upload financeiro não substitui progresso confiável do servidor.
- Cliente local observa ações reais depois do build; dados de exemplo não geram XP.
- Níveis e progresso visual, check-in na aba existente, revisão semanal e acesso aos lançamentos.
- Motor de rotina, poses, caminhos em grade com obstáculos, escolha de personagem e interação por toque.
- Renderizador preparado para os oito PNGs já produzidos, com desligamento, pausa ao sair, movimento reduzido e descarte de listeners.
- Importador seguro do ZIP dos sprites ou do HTML interativo, sem modificar imagens.
- index.html atualizado e montagem build.py ligada aos módulos novos.
- Dez verificações focadas no domínio/rotina; workflow limitado a esses checks e ao build.

## Pendente — não declarar versão final
O ambiente de execução/arquivos está indisponível. A implementação foi feita via integração GitHub.
Node/build foram executados com sucesso no GitHub Actions (run 46318360193): onze testes focados, zero falhas, sintaxe e montagem aprovada. Código validado: 232abc786a2c498bef83b039e1628a65be686373. Falhas no processamento de XP preservam o progresso anterior e não bloqueiam a gravação financeira.

Não foi possível transferir os PNGs privados do pacote para assets/world-live. O importador está pronto; o renderizador preserva o cenário anterior e informa a ausência dos sprites, sem fingir que o mundo animado está concluído.

A memória de posições da rotina é efêmera por identidade/fonte; não há ainda snapshot persistente no cofre. As recompensas de nível são apresentadas como marcos; o catálogo de decoração adicional por nível ainda precisa da integração final. Rotina não tem todas as variações por período nem animações de banco/vista traseira. A cena interna é preliminar. Não foi feita validação visual no aplicativo completo nem em Android/Termux.

## Próxima ação exata
1. Em ambiente com os arquivos disponíveis, importar CAPILUX_SPRITES_MUNDO_VIVO.zip (Library libfile_4cf1a9f337f48191a4df9b51a0aa368a):
   python3 scripts/import-world-assets.py /caminho/CAPILUX_SPRITES_MUNDO_VIVO.zip
2. Conferir os oito PNGs importados, registrar seu manifesto e commit na mesma branch.
3. Executar node --test tests/world-live.cjs e python3 build.py. Conferir o workflow da PR.
4. Concluir persistência de continuidade e catálogo de recompensas, e revisar visualmente caminhos, poses, cenário interno e interação no celular.
5. Registrar resultados reais. Não executar suíte completa de regressão e não publicar na main sem autorização.

AGENTS.md não foi encontrado na árvore auditada. Preservar demais módulos, tutorial 6.5.0, identidade e cofres.
