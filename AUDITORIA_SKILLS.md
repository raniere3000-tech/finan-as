# Auditoria de skills — Finan-as 5.0

Inspeção em 27/11/2026: metadados públicos e arquivos de texto, sem executar instaladores ou conceder acesso ao cofre. Nenhuma dessas bibliotecas externas foi instalada. Não há nova dependência de produção.

| Referência | Disponibilidade e manutenção informada | Licença e dependências verificadas | Decisão |
|---|---|---|---|
| [personal-finance-skills](https://github.com/shashu10/personal-finance-skills) | Público, não arquivado; envio 28/09/2026 | MIT indicada; Python >=3.11; dependências principais vazias; ferramentas de desenvolvimento opcionais. README e finance-setup inspecionados. Integrações opcionais de trading/IA e referências a USD. | Manter cálculos locais brasileiros existentes. Não instalar outro runtime nem enviar registros financeiros a modelos. |
| [zeroes-ones/Skills](https://github.com/zeroes-ones/Skills) | Público, não arquivado; envio 15/10/2026 | GitHub não identificou licença; package.json declara MIT, mas não foi encontrado LICENSE na raiz consultada. Scripts de instalação/ativação e catálogo amplo de gestão empresarial. | Não incorporar código com licença incompletamente verificada; instaladores desnecessários para o motor financeiro. |
| [openaccountant/skills](https://github.com/openaccountant/skills) | Público, não arquivado; envio 09/04/2026 | MIT indicada; catálogo textual; Wilson CLI opcional; conteúdo tributário americano. README e personal/emergency-fund/SKILL.md inspecionados. | Reaproveitar orçamento, dívidas e reserva locais. Não aplicar regras fiscais americanas. |
| [agentskills.finance/docs](https://agentskills.finance/docs) | Documentação pública disponível; manutenção do catálogo sem data confirmada | Catálogo de prompts e integração opcional CaseMark/MCP. Licença de redistribuição não confirmada na documentação consultada. | Não copiar nem instalar. Funcionalidades próprias sem dependência do serviço externo. |
| [SkillMedev/skills](https://github.com/SkillMedev/skills) | Público, não arquivado; envio 13/10/2026 | MIT indicada; catálogo textual e instaladores opcionais. financial-planner inclui 401(k)/Roth e referências americanas. | Não instalar catálogo ou MCP redundantes. Implementações locais para planejamento e perfil, sem importar recomendações fiscais estrangeiras. |

Manutenção recente e licença declarada não equivalem a uma auditoria de segurança de todo o repositório. A inspeção foi suficiente para decidir não executar nem incorporar essas dependências.

## Equivalentes próprios executáveis

As quinze funções estão em src/journey.js e server/journey.cjs. O cadastro indica os agentes permitidos, a execução rejeita atribuições indevidas e a API exige autenticação e confirmação. Entradas, saídas, consentimento e registro de uso têm testes em tests/journey-v5.cjs.

financial-onboarding; adaptive-questionnaire; financial-personality-profile; household-profile-builder; financial-habit-analysis; financial-health-assessment; spending-trigger-detection; couple-budget-planner; proportional-expense-sharing; household-cash-flow; investment-suitability-profile; life-goal-discovery; shared-goal-planning; financial-journey-gamification; financial-check-in.

Planejamento proporcional e metas conjuntas são cálculos executáveis; isso não significa que a central multiusuário e as decisões bilaterais estejam concluídas.

## Questionário original e condições de uso

As 120 perguntas foram redigidas para este projeto, sem reprodução de questionários, escores ou marcas de terceiros. Referências metodológicas consultadas:

- [BCB — Cidadania Financeira](https://www.bcb.gov.br/cidadaniafinanceira): organização financeira e planejamento.
- [CFPB — Financial Well-Being](https://www.consumerfinance.gov/consumer-tools/financial-well-being/about/) e [Your Money, Your Goals](https://www.consumerfinance.gov/consumer-tools/educator-tools/your-money-your-goals/): bem-estar, objetivos e diálogo financeiro. [Política do site](https://www.consumerfinance.gov/privacy/website-privacy-policy/); não foram incorporadas marcas ou escalas oficiais.
- [I-SFB/FEBRABAN — FAQ](https://indice.febraban.org.br/Faq): conteúdo sujeito a condições de uso e atribuição; não houve cópia nem cálculo de escore I-SFB.
- [Honeydue — escolhas de compartilhamento](https://support.honeydue.com/en/articles/3179542-will-my-partner-see-my-bank-account-balances-and-transactions): referência conceitual de controle de visibilidade, sem reutilizar conteúdo proprietário.
- [YNAB Together](https://www.ynab.com/terms/ynab-together): referência de organização conjunta. A política do Finan-as continua exigindo autorização para dados privados; não se presume acesso irrestrito do administrador.

O diagnóstico próprio é educativo, não é um instrumento validado CFPB/FEBRABAN, e não produz um perfil regulatório de investimento nem recomendações de produtos.

## Complemento alpha.3

Teste funcional demonstra aplicação das declarações pelos doze agentes: prioridade de metas (A1), ordenação de arquivos por bancos/formatos autorizados (A2), revisão de estabelecimentos/categorias de interesse (A3), prioridade de encargos (A4), proteção de despesas (A5), renda declarada no planejamento (A6), renda e compromissos nas previsões (A7), liquidez (A8), valores de metas (A9), produto planejado oferecido para confirmação antes da busca pública (A10), apresentação real de relatórios (A11) e periodicidade de check-in (A12). Revogar o consentimento interrompe essas aplicações. As análises conjuntas reutilizam o mesmo motor e não criam outros agentes ou processos. Nenhuma biblioteca adicional foi instalada. Isso não substitui a conferência das pendências restantes da 5.0.

## Complemento alpha.4

Caixa conjunto reutiliza os ciclos, divisões e auditoria do módulo anterior, com um adaptador de caixa e metadados derivados para os orçamentos individuais. Não cria agentes/processos/dependências. Os 35 sprites originais foram comparados byte a byte com o ZIP; hash agregado `1f00b67b0bfc6450a29d574d7d6ad13120fe58485322da301dbe75571fd5c334`. Dois corpos inteiros têm variantes separadas de bordas revisadas; escolha original/revisada é persistida no perfil. A revisão das demais expressões na escala de uso ainda precisa do fechamento visual.

Arquivos de imagem finais: `assets/characters/capi/corpo_inteiro-revisado.png` e `assets/characters/capibella/corpo_inteiro-revisado.png`. Revisão feita com edição de imagem a partir dos originais, transparência preservada e sem sobrescrever arquivos fornecidos. Instruções aplicadas: limpeza dos pixels/franjas externas, mantendo personagem, pose, roupa, cores, contorno, expressão e estilo pixel art; Capi mantém boné/mochila verde/dourada e Capibella mantém laço, camiseta rosa com coração branco e mochila roxa. Nenhuma informação financeira foi enviada nessa revisão.

## Fechamento 5.0.0

As 72 atribuições legadas continuam executáveis e cobertas pelo catálogo de testes. As quinze skills próprias permanecem adicionais, sem instalação de processos/bibliotecas. Os doze agentes usam contexto autorizado; perguntas específicas agora produzem decisões verificadas em A3/A4/A5/A9. Simulações familiares reutilizam A4/A6/A7/A8/A9, projeções, partilha e cálculos existentes; resultados são hipóteses, sem movimentar dinheiro. Consentimento revogado interrompe o uso dos conhecimentos.

Revisão visual concluída na escala de uso dos 35 sprites fornecidos e das folhas, sem substituição dos personagens. Expressões preservadas; limites CSS ocultam fragmentos externos em explicação/calendário da Capibella e investigação do Capi. As variantes maiores separadas continuam opcionais. Nenhuma nova chamada de imagem ou serviço de terceiros foi adicionada ao aplicativo. Nenhum nome de estabelecimento/dado financeiro foi enviado para obter imagens.

A referência nominal a 146 competências foi preservada como contexto histórico; não existe lista independente de 146 IDs para comprovar uma contagem adicional. Os testes avaliam execução e regras, não a presença de descrições.
