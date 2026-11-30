# Auditoria dos pedidos deste chat — 30/11/2026

Escopo: Mundo dos Capis e gamificação solicitados nesta conversa. Branch da PR #11 baseada em main d947574; a main não foi publicada. Esta auditoria verifica os módulos e registros reais, sem presumir que um checklist sozinho comprova comportamento. Os antigos módulos financeiros não foram reimplementados; CHECKLIST_CAPILUX_6.md registra o fechamento prévio do design 6.0, sem equivaler a nova validação física.

| Pedido | Situação e evidência |
| --- | --- |
| Aba para observar/interagir com Capis no mundo | Implementada em world-ui/world-live, com casa e jardim e personagens existentes |
| Caminhar, sentar, ler, descansar, acenar e cuidar do jardim | Sprites aprovados e rotina em world-routine, caminhos com obstáculos e reservas |
| Observar reflexo | Lacuna corrigida: atividade reflect, caminho à lagoa e reflexo sem alterar PNG original; teste e navegador |
| Rotina autônoma e interação entre personagens | Estados, variação por horário, encontros e travessia pela porta; respeita seleção solo |
| Árvores e cenário com movimento | Sete atlas e fundo, vento/arbustos/flores/lagoa/borboleta; pausa e movimento reduzido |
| Check-in diário e experiência | +5 XP/dia, eventos de registros/educação/revisão, deduplicação local e servidor |
| Resistir ao gasto, citado como +2 | Lacuna corrigida: declaração de adiar compra por impulso, +2 XP uma vez/dia. Não é evidência bancária e não estima economia |
| Evolução junto das ações | Missões abrem telas existentes; XP de registros depende de ação real salva; níveis liberam quatro objetos |
| Memória e retomada | Snapshot por identidade/fonte, temas opcionais, reiniciar rotina/apagar temas preservam finanças |
| Ajustar cenário ao horário e fuso | Complementado: opção Automático e fuso IANA da rotina; escolha manual prevalece; usa relógio real ao retomar |
| Redefinir decoração separadamente | Complementado: guarda todas as posições, conserva itens e progresso |
| HTML para interação real | index.html gerado com os módulos completos; o demo/ZIP antigo não é a implementação atual do aplicativo |
| Reusar os sprites deste chat | Oito PNGs em assets/world-live, manifestos/âncoras; sem pedir novo envio |
| Plano e registros de continuidade | Estado, checklist, inventário, testes, protocolo e guia operacional na PR |
| Sem regressão pesada | 21 testes focados e build, sem suíte completa de regressão |

## Ajuste adicional encontrado

Um convite de porta em espera podia reaparecer depois de outro comando. Novos comandos agora cancelam a intenção pendente; teste específico aprovado.

## O que continua pendente

- Android/Termux físico: suspensão, bateria, orientação e coexistência no aparelho. Não é possível comprovar isso com Linux/navegador remoto.
- Mescla/publicação na main: continua separada da autorização de construir, conforme combinado.
- Arte além do conjunto aprovado: sentar no banco, abraço e vista traseira não estão nos PNGs; nesta entrega sentar usa a pose de chão. Conversa livre por IA, áudio e editor 3D não foram implementados como parte desta entrega. As interações solicitadas funcionam com os recursos atuais, sem prometer esses extras.

Há 21 verificações focadas aprovadas localmente e conferência visual dos complementos. Detalhes em REGISTRO_TESTES_MUNDO_VIVO.md. Sem alegação de testes no aparelho nem de publicação já feita.
