# Os 12 agentes do Capilux — análise e novas skills (6.9.0)

Todos rodam no seu servidor (Termux), sem enviar dados financeiros para fora. A IA externa (OpenAI ou Gemini) é opcional e só recebe palavras genéricas para escolher qual agente responde.

| Agente | Função | Skills |
|---|---|---|
| A1 | Coordenador: resume o mês, planeja tarefas, memória e privacidade | 6 |
| A2 | Importação: Drive, faturas (CSV, Excel, PDF), normalização | 6 |
| A3 | Categorias: reconhece lojas, aprende categorias, detecta transferências | 6 |
| A4 | Auditoria: duplicados, anomalias, estornos, tarifas, fechamento do mês | 6 |
| A5 | Economia: assinaturas, pequenos gastos, aumentos, **aumento de assinatura (novo)** | 7 |
| A6 | Orçamento: 50/30/20, limite diário, dívidas, **ritmo do mês (novo)** | 7 |
| A7 | Previsão: parcelas, fluxo de caixa, sazonalidade, cenários | 6 |
| A8 | Investimentos: carteira, renda fixa, IR, juros compostos, risco | 7 |
| A9 | Metas: prioridade, progresso, reserva de emergência | 5 |
| A10 | Compras: preços, histórico, promoções, **posso comprar? (corrigido)** | 6 |
| A11 | Relatórios: semanal, mensal, anual, PDF e Excel | 6 |
| A12 | Alertas: calendário, contas recorrentes, lembretes | 6 |

## O que foi encontrado

- Os agentes fazem análises reais e próprias (por exemplo, o A4 procura duplicados pela data, descrição e valor, e anomalias acima de 3× a mediana da categoria).
- Três skills tinham o nome certo mas chamavam a função errada:
  - **posso comprar?** (A10) só registrava o preço pesquisado. Agora calcula se a parcela cabe na sobra média dos últimos 3 meses, já com as parcelas que continuam, e ainda registra o preço;
  - **detector de contas recorrentes** (A12) devolvia todos os lançamentos crus. Agora usa o detector de recorrências (frequência, média, variação e sazonalidade);
  - **conciliação de estornos** (A4) devolvia os lançamentos crus. Agora lista os estornos conciliados (total, parcial ou sem compra).

## Skills novas (inspiradas no que os apps de finanças de 2026 fazem de melhor)

- **subscription-price-hike (A5):** cobrança fixa da mesma loja (variação de até 10% nos meses anteriores) que ficou pelo menos 5% e R$ 1 mais cara. Mostra o antes, o depois e quanto custa a mais por ano.
- **spending-pace (A6):** compara o gasto variável do mês com a média dos 3 meses anteriores. A projeção é o que já foi gasto mais o resto do mês na média diária (não multiplica o começo do mês, que concentra contas grandes). Diz quanto dá para gastar por dia para ficar na média.
- **purchase-affordability (A10):** veredito "cabe", "cabe, mas aperta" (sobra menos de 10% da renda) ou "não cabe".

A lógica fica em `src/agent-skills.js`, o mesmo código no aparelho e no servidor (`server/agent-skills.cjs`). No Início aparecem **Avisos dos agentes** (só quando há algo a dizer) e **Posso comprar isso?**. Testes: `tests/agent-skills.cjs` e o catálogo (`tests/catalog.cjs`, 74 skills).

## Próximas ideias

- Aviso de conta para vencer nos próximos 3 dias no Início (o A12 já calcula).
- Meta automática de reserva de emergência pelo gasto médio essencial (A9).
- Comparação de tarifas de cartão e anuidade (A4 já identifica tarifas).
