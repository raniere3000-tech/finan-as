# Análise de experiência do usuário — Capilux 6.3

Data: 29/11/2026. Avaliação heurística (Nielsen), leis de UX e percurso de um usuário novo no celular (390px), com a pesquisa abaixo.

## O que a pesquisa diz

- **Introdução curta e que dá para pular.** No estudo da Nielsen Norman Group com 70 pessoas, quem pulou o tutorial teve o mesmo sucesso que quem leu (94% contra 91%). A recomendação é fazer a introdução curta, pulável, e ensinar o resto dentro da tela, na hora em que a pessoa precisa. A Apple orienta o mesmo. Fontes: [NN/g, mobile tutorials](https://www.nngroup.com/articles/mobile-tutorials/), [NN/g, onboarding](https://www.nngroup.com/articles/mobile-app-onboarding/), [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/onboarding).
- **Apps de finanças:** perguntar o objetivo logo no começo e levar a pessoa direto à primeira ação útil (Nubank, Ellevest, Albert); uma ação por tela; transmitir confiança e privacidade desde o primeiro toque. Fontes: [Appcues, fintech](https://appcues.com/blog/fintech-onboarding-examples), [Markswebb](https://markswebb.com/insights/onboarding-ux/), [UserGuiding](https://userguiding.com/blog/fintech-onboarding).

## Problemas encontrados (gravidade 0–4)

| # | Problema | Princípio | Grav. | Situação |
|---|---|---|---|---|
| 1 | Não havia introdução: a primeira tela já pedia "conecte a pasta" e dizia "Funciona no Chrome ou no Edge do computador", mesmo no celular | H2, H10, Jakob | 4 | **Resolvido**: introdução de 4 telas |
| 2 | Três botões competindo na abertura (Conectar pasta, Entrar sem conectar, Jornada) | Hick, hierarquia visual | 3 | **Resolvido**: na introdução, uma escolha por cartão; na volta, "Entrar" é o principal |
| 3 | Quem volta via sempre "Para começar, conecte a pasta" | Excise, H6 | 3 | **Resolvido**: "Que bom te ver de novo!" + Entrar |
| 4 | "Mais" com título repetido, botões duplicados (Drive e servidor / Servidor) e grupos com um item só | H8, Prägnanz | 2 | **Resolvido**: lista única e direta |
| 5 | Aviso técnico "Open Finance desativado. Voz e foto indisponíveis" | H8, H2 | 2 | **Resolvido**: removido |
| 6 | Frase em maiúsculas "Inteligência que ilumina seu futuro" no topo de todas as telas | H8, atenção seletiva | 1 | **Resolvido**: escondida |
| 7 | Botão "Capi e Capibella" cobria o conteúdo no celular | Fitts, H8 | 2 | **Resolvido**: virou botão redondo só com o avatar |
| 8 | Capi antigo (lenço verde) na abertura, diferente dos sprites atuais | H4 | 1 | **Resolvido** na volta; introdução usa os sprites atuais |
| 9 | Tela "+ Lançar" longa: 8 cartões, depois formulário e planilha | Hick, revelação progressiva | 2 | A fazer: mostrar primeiro só "Despesa" e "Receita" e recolher o resto |
| 10 | Seletor de mês mostra "November 2026" quando o navegador está em inglês | H2 | 1 | A fazer: rótulo próprio em português |
| 11 | Botão "Inteligência" no alto repete o item da barra de baixo | H4 | 1 | A fazer |

## O que mudou na 6.3

1. **Introdução** (`src/intro-ui.js`, estilos em `src/intro.css`), só na primeira visita:
   - "Suas finanças, sem complicação": o que o app faz.
   - "Seus dados ficam com você": privacidade.
   - "Como funciona": anotar, trazer faturas, ver o resumo.
   - "Como você quer começar?": anotar um gasto agora, trazer minhas faturas, conhecer os Capis ou só dar uma olhada.
   Tem "Próximo", "Voltar", pontos de progresso e "Pular introdução" em todas as telas. Fica salva em `localStorage` (`capilux-intro-vista`). Para rever: Mais → Rever a introdução.
2. **Volta rápida:** quem já viu a introdução encontra "Entrar" como botão principal.
3. **Mais** reorganizado em uma lista só, com "Dados e cadastros" e "Rever a introdução".
4. **Menos ruído** no topo das telas e no botão dos Capis.

## Atualização 6.4

A introdução passou a começar por **para quem é** (só eu, casal, família) e **você é…** (homem, mulher, prefiro não dizer), que definem quais Capis acompanham a pessoa. O último passo leva direto às perguntas da jornada, seguindo a recomendação de personalizar cedo e levar à primeira ação útil.
