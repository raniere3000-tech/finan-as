# Capilux 6.6.0 — conferir o Mundo Vivo

A implementação está na branch codex/capilux-mundo-vivo e na PR #11. A main permanece na versão anterior. Os assets estão incluídos: não é mais necessário baixar/importar o ZIP para usar esta branch.

## Conferência rápida

1. Abra Mundo dos Capis e ative o ambiente, se ainda estiver desligado.
2. Em Ajustes, escolha “Neste dispositivo” para o progresso local, ou “Meu cofre privado” para dados do servidor autorizado. Os registros do navegador geram XP do cofre depois de salvos nele pelo fluxo existente.
3. Faça o check-in, veja os personagens e use Cumprimentar ou Conversar; abra Atividades para Regar, Ler e Descansar. Toque no personagem para selecionar e na grama para chamar. Use o seletor como alternativa por teclado.
4. Alterne para Minha casa e use Chamar para casa: os personagens se dirigem à porta e entram. Encontro exige os dois no mesmo ambiente.
5. Use Decorar ou abra “Decorar, objetos e objetivos”; use Posicionar em um item disponível e posicione pela grade visual ou pelos seletores Coluna/Linha. Saia do modo de decoração para retomar a rotina.
6. Abra Rotina e memória para ajustar movimentos/vento. Temas de conversa ficam desligados inicialmente. Apagar temas ou reiniciar rotina não apaga finanças ou XP.
7. Volte depois: a rotina começa em um ponto seguro salvo, sem reproduzir o tempo ausente. Não há penalidade por faltar um dia.

8. Abra “Minha jornada · missões e experiência”. Se você realmente adiou uma compra por impulso, use “Adiei uma compra por impulso”: +2 XP, uma vez ao dia. É uma declaração pessoal, sem lançamento ou saldo estimado.
9. Use “Olhar o reflexo” no jardim para ir até a lagoa. Em Ajustes → Iluminação do cenário, escolha Automático ou mantenha a opção manual; em Rotina e memória, configure um fuso IANA, como America/Sao_Paulo. O fuso das recompensas não muda.
10. “Guardar toda a decoração” libera as posições e mantém os objetos no inventário.

Os itens de nível são flores (2), arbusto (3), árvore (4) e lagoa (5). As conquistas antigas continuam válidas. Não há compras, ranking de renda ou gasto de XP.

## Desenvolvimento e validação pontual

```sh
node --test tests/world-live.cjs tests/world-live-api.cjs
python3 build.py
```

Não é exigida suíte completa de regressão. As verificações usam fixtures, não os dados do usuário. O build gera index.html; não editar só o HTML e esquecer os módulos-fonte.

## Git e dados

Antes de trocar de branch no aparelho, confira se há trabalho local não enviado. Use o backup global já existente antes de instalar mudanças no servidor. Não use reset --hard nem apague bancos, vault.key ou identidades para instalar esta atualização.

A reversão do Git restaura o código, não o banco financeiro. Os campos novos de mundo convivem com o esquema existente e não recriam os cofres. Main/publicação só após autorização.

## Android

A execução física ainda deve conferir: abrir no Chrome do celular, suspender/retomar, passar entre casa e jardim, funcionamento offline após uma primeira visita conectada, memória/bateria e coexistência com EstúdioClip. Não afirmar que Linux ou um iframe equivale ao aparelho real.

## Experiência revisada

O cenário vem antes dos painéis secundários; missões e ajustes não impedem observar as Capis. Em telas a partir de 700 px os controles ficam ao lado do cenário. Fonte e ativação ficam em Ajustes quando o mundo está ativo. Acompanhar personagem leva ao ambiente em que ele está; Chamar convida pela porta. Objetos ainda bloqueados ficam em Próximas decorações. Ver AVALIACAO_UX_MUNDO_VIVO.md.
