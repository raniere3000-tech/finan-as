> Versão atual: **Capilux 6.0.0**. Dashboards e gráficos com dados registrados, quatro ícones por identidade e interface renovada dos 12 agentes. Validação: 232 testes backend (inclui os 227 anteriores) e 13 rotinas de interface. A execução em Linux não substitui a validação física no Android. Nenhuma integração real é ativada pela atualização.

# Capilux — inteligência que ilumina seu futuro

Interface fixa: https://raniere3000-tech.github.io/finan-as/

[Atualização segura no Termux, com backup e bloco único](docs/ATUALIZAR_CAPILUX_6.md) · [Estado atual](ESTADO_ATUAL.md) · [Checklist 6.0](CHECKLIST_CAPILUX_6.md) · [Evidências de testes](RELATORIO_TESTES_CAPILUX_6.md)

Os nomes técnicos `finan-as`, `FINAN_*`, chaves de armazenamento, cofres, SQLite/AES-GCM, identidades, grupos e serviços foram preservados. O app adota Capilux como marca de apresentação. A escolha de ícone é opcional e vinculada à identidade protegida; o launcher Android pode precisar de atualização ou reinstalação do atalho.

A versão 6 remodela início, finanças, contas/cartões/faturas, orçamento, investimentos/metas/relatórios, inteligência/simuladores, jornada/mundo e configurações. Gráficos mostram unidades, cobertura, dados ausentes, legenda interativa e tabela acessível. A visão conjunta consulta somente informações autorizadas do grupo. As 12 funções dos agentes e a segurança Termux 5.0.1 continuam disponíveis.

## Documentação anterior preservada


# Leitor de Faturas

Página única (HTML) que lê as faturas do cartão de crédito e os seus lançamentos de Pix e boletos, organiza tudo por categoria e mostra como você está no método 50/30/20.

O modo offline processa arquivos no navegador. O servidor local opcional guarda a cópia confirmada pelo usuário em cofre criptografado e executa agentes e automações. As integrações externas exigem configuração e consentimento.

## Como funciona

1. Abra o `index.html` no **Chrome ou Edge do computador** (ou pelo GitHub Pages, veja abaixo).
2. Na primeira tela, clique em **Conectar pasta** e escolha a pasta onde estão as faturas.
3. O leitor lê todos os arquivos da pasta (e das subpastas) e grava as suas alterações no arquivo **`leitor-faturas-dados.json` dentro dessa mesma pasta**.
4. Da próxima vez, é só abrir de novo e clicar em **Reconectar a pasta**. Faturas novas colocadas na pasta entram sozinhas.

Tudo o que você muda fica nesse JSON: categorias corrigidas, regras aprendidas, lançamentos manuais, datas de fechamento e vencimento dos cartões, subcategorias novas e metas.
Se a pasta estiver dentro do **Google Drive para computador** (ou OneDrive, Dropbox), o JSON sincroniza junto e você continua de outro computador.

## O que ele lê

- **CSV** de qualquer banco (reconhece o cabeçalho sozinho; testado com Nubank, C6 e Mercado Pago)
- **Excel** (`.xlsx`, `.xls`)
- **PDF** de fatura (Mercado Pago e layouts parecidos)
- Uma **planilha com a aba `Cadastros`** (opcional) para usar as suas próprias categorias e palavras-chave

## Recursos

- Resumo do mês com entradas, saídas, sobra e o painel **50/30/20**
- Fatura por cartão, respeitando o dia de fechamento e de vencimento
- Parcelas futuras projetadas nos meses seguintes
- Reclassificação que **aprende**: corrigiu uma loja uma vez, as próximas compras vêm certas
- Lançamentos manuais (Pix, boletos, salário) numa tabela de preencher
- Aba **Dados** para cartões, subcategorias (criar, renomear, mover, ocultar) e regras
- Layout para celular e computador

## Publicar no GitHub Pages

1. Crie um repositório e envie estes arquivos.
2. Em **Settings → Pages**, escolha a branch `main` e a pasta `/ (root)`.
3. Acesse o endereço gerado no Chrome ou Edge do computador.

> No celular e no Safari/Firefox os navegadores não permitem conectar pastas. Nesses casos o leitor oferece **Escolher arquivos** e guarda os dados só naquele navegador (use **Salvar JSON** / **Abrir JSON** para levar de um lugar para outro).

## Privacidade

- Não coloque suas faturas nem o `leitor-faturas-dados.json` no repositório. O `.gitignore` já bloqueia CSV, PDF, Excel e o JSON de dados.
- A página carrega apenas bibliotecas públicas de CDN: [SheetJS](https://sheetjs.com) (Excel), [pdf.js](https://mozilla.github.io/pdf.js/) (PDF) e fontes do Google Fonts.

## Para desenvolver

O `index.html` é gerado; o código fica em `src/`.

```bash
python3 build.py      # gera o index.html a partir de src/ e data/defaults.json
npm install           # primeira vez (Playwright, SheetJS e pdf.js para o teste)
npm test              # build + teste no computador e no celular
```

Detalhes de arquitetura, regras do domínio e convenções: [CLAUDE.md](CLAUDE.md). Histórico das decisões: [docs/HISTORICO.md](docs/HISTORICO.md).

## Servidor local Finan-as 3.6.0

Requer Node.js 24 ou superior e Python 3 para montar a interface.

```sh
npm install
python3 build.py
npm run test:server
npm start
```

Abra http://127.0.0.1:8793. A chave de acesso fica em
`~/.finan-as/access.key` e é informada na área Inteligência. Ela é usada uma vez para autorizar a chave pública do dispositivo e não é
guardada no navegador. As solicitações seguintes usam provas da sessão. Para encerrar, use Ctrl+C no terminal do
servidor. A porta pode ser definida por `FINAN_PORT`.

O diretório privado pode ser definido por `FINAN_HOME`. O SQLite armazena um
payload protegido por AES-256-GCM, com chave separada em `vault.key`.
Os metadados do contêiner SQLite continuam visíveis. Guarde a chave separadamente
do backup exportado. Perder essa chave impede recuperar o conteúdo.

A cópia legada do navegador e os JSON exportados mantêm seu formato original
sem criptografia. A proteção criptográfica nova se aplica ao cofre do servidor.
A migração exige confirmação e verifica conflitos pela revisão do servidor.

Para monitorar uma pasta já sincronizada, inicie com
`FINAN_SYNC_DIR=/caminho/privado npm start`. Ative a sincronização na API
autenticada `POST /api/drive` com `{"enabled":true,"confirm":true}` e execute
o agente Importação. O intervalo inicial é de 15 minutos. Os originais
são lidos e preservados. Arquivos revisados ficam aguardando revisão.

Existe também um adaptador de conta de serviço dedicada, configurado por
`FINAN_DRIVE_CREDENTIALS` e `FINAN_DRIVE_FOLDER`, para uma pasta compartilhada
explicitamente com essa conta. As credenciais precisam ter permissão 600.
Esse adaptador usa OAuth de conta de serviço com drive.readonly.

A conexão interativa solicita apenas drive.file. Configure um cliente OAuth
do Google com retorno para `http://127.0.0.1:8793/oauth/callback` e habilite a
API do Drive no projeto correspondente. Use o retorno da porta configurada
quando `FINAN_PORT` for diferente. Guarde o JSON de credenciais fora do
repositório e proteja suas permissões.

```sh
chmod 600 /caminho/privado/google-oauth.json
FINAN_GOOGLE_OAUTH_CREDENTIALS=/caminho/privado/google-oauth.json npm start
```

Em Inteligência, conecte o servidor com a chave local e use Conectar Google
Drive. Após o retorno, informe novamente a chave local. A autenticação usa
PKCE, estado de uso único e cookie HttpOnly associado ao navegador.
Acesso e renovação ficam no cofre criptografado do servidor. O painel recebe
somente o estado da autorização.

Informe o ID da pasta existente no controle de seleção. O acesso à pasta
não garante acesso aos filhos com drive.file. Quando os arquivos não estiverem
autorizados ao aplicativo, utilize a pasta sincronizada localmente. O
aplicativo não solicita ampliação automática de escopo. O controle Desconectar
Google apaga os tokens locais e solicita revogação. Falhas de revogação são
informadas para conferência na conta Google.

O fluxo OAuth e a API do Drive foram testados com respostas sintéticas.
Consentimento, credenciais reais, escopo por arquivo e compatibilidade do
retorno OAuth no Android ainda precisam de validação com a conta do titular.

O modo econômico inicia com uma tarefa simultânea. A instalação no Termux, suspensão
Android, pressão de memória e coexistência com renderização do EstúdioClip
ainda precisam de validação no aparelho. O serviço escuta somente loopback.

O motor executa até duas tarefas simultâneas e limita a uma no modo econômico.
A leitura disponível de processos detecta FFmpeg ou Blender e reduz a fila.
Memória livre abaixo de 256 MiB adia importações e relatórios. A consolidação
diária da aprendizagem também é adiada durante renderização detectada ou
pressão de memória. A ausência de leitura dos processos limita essa detecção.
Temperatura não é inferida.
A área Inteligência permite cancelar tarefas, configurar frequências, criar
agentes personalizados com prévia sintética, revisar arquivos alterados e
consultar os resultados. Os agentes personalizados usam análises permitidas e
filtro de categoria. Nenhum código fornecido pelo usuário é executado.

A aprendizagem recebe eventos de importação, correções de regras, metas e
conversas autorizadas. As fontes e os modos imediato, diário e híbrido são
configuráveis. Previsões congeladas podem receber resultados de períodos
fechados e completos. A calibração usa no mínimo seis amostras (limite configurável), com quatro para ajuste
e duas posteriores para validação na configuração inicial, preservando o parâmetro anterior quando
a comparação não melhora. A aprovação de uma sugestão não registra economia
como comprovada.

O assistente possui painel de conversa e consultas locais. Guardar a conversa
no banco privado é opcional. O modo sem servidor mantém a conversa apenas
durante a sessão. Os dados financeiros permanecem nas funções locais quando
o servidor está desconectado.

A divisão de compras por categoria funciona no quadro de Cartões, com prévia
e confirmação. As partes conservam o valor total, o prazo das parcelas e a
distribuição proporcional de estornos parciais, incluindo arredondamentos.
As compras continuam inteiras na tabela de edição. Orçamento, análise,
relatórios e agentes usam as partes categorizadas. Alterar o valor exige
revisar uma divisão cuja soma deixou de coincidir. Estados antigos continuam
compatíveis. Clientes anteriores à versão 3.3 ignoram as divisões e apresentam
os totais originais por categoria.

Regras de categoria na aprendizagem podem ser aplicadas explicitamente após
prévia. A confirmação verifica a revisão do servidor e preserva correções
manuais dos lançamentos. A regra passa pelo categorizador já existente nas
importações seguintes. O assistente recupera conversas autorizadas do cofre e
oferece exclusão do histórico e das memórias derivadas correspondentes.
Backups anteriores conservam seu conteúdo até serem excluídos pelo titular.

Investimentos aceitam vencimento, prazo de liquidez e risco declarado pelo
usuário. O Secretário inclui os vencimentos informados nos alertas. O risco
permanece ausente até ser declarado.

A navegação móvel oferece Início, Finanças, + Lançar, Inteligência e Mais.
O desktop usa menu lateral. Inteligência organiza Visão geral, Agentes, Alertas e Aprendizagem em subabas. Lançamento por texto exige prévia e confirmação.
O assistente usa o avatar original da Capi. A opção de ocultar Capi também
oculta o avatar. Open Finance, voz e foto permanecem desativados. OpenAI e Gemini são opcionais, desligados inicialmente e dependem de consentimento e chave privada no cofre.

A pesquisa pública consulta somente o nome do produto no fornecedor Mercado
Livre. A disponibilidade depende da API pública, que pode recusar acesso.
Falhas são exibidas explicitamente e nenhum preço é simulado.

Comandos de operação do serviço independente

```sh
node server/manage.cjs start
node server/manage.cjs status
node server/manage.cjs backup /caminho/privado/backup.enc
node server/manage.cjs stop
node server/manage.cjs restore /caminho/privado/backup.enc --confirm
```

A execução dos comandos foi validada em Linux com dados sintéticos. Android,
suspensão, recuperação no aparelho e coexistência com o EstúdioClip continuam
dependendo de teste no Termux. O serviço usa diretório, porta, banco e chaves
próprios. Não altera processos ou arquivos do EstúdioClip.

Os 12 perfis compartilham um motor e funções executáveis para orquestração,
importação com mapeamento validado e preservação de correções, classificação
adaptativa, auditoria, economia, orçamento familiar e dívidas, fluxo de caixa,
investimentos, metas, preços, relatórios e calendário. As skills próprias são
atribuídas a essas funções; as referências externas foram substituídas pelo
reaproveitamento local. Não há instaladores remotos nem um processo por agente.

A previsão do A7 consulta o mesmo parâmetro calibrado das previsões congeladas.
Sazonalidade exige dois anos correspondentes. As projeções indicam cobertura,
cenários e encerramento de parcelas. Limites históricos e ajustes por resultados
são propostas para confirmação. Metas incluem prioridade, reserva, capacidade
mensal e antecipação. Preferências reconhecidas em conversas podem ser guardadas
após confirmação; o assistente combina análises e mantém contexto de período.

O Learning Engine implementa as 20 competências em funções compartilhadas e seis
tipos de memória, com fontes configuráveis, consolidação diária, escopo por agente,
confiança, evidências, validade, conflitos, versões e reversão. A exclusão remove
derivados e bloqueia reaprendizagem da chave por hash. Rejeições suprimem sugestões
no mesmo contexto por 30 dias; uma aprovação posterior substitui a rejeição.
Economia observada é comparada com a referência congelada e não prova causalidade.
Planos de redução usam o total real da categoria e permitem acompanhar o valor
pretendido sem gamificação. Conflitos de memória podem ser resolvidos explicitamente
e a preferência substituída continua disponível para reversão.

A IA externa recebe apenas palavras de intenção de uma lista permitida, nunca
valores, nomes, memória ou a pergunta integral. Ela pode selecionar análises
permitidas; cálculos e respostas financeiras continuam no motor local. Há limite
diário, tempo máximo, revogação e retorno ao modo local em falhas. As credenciais
ficam no payload criptografado e não são devolvidas ao painel.

Os simuladores incluem juros compostos, retorno nominal/real, inflação, comparação
com indicador informado, quitação por menor saldo ou maior taxa, compra à vista ou
parcelada, cortes de despesas, orçamento base zero e custo total com energia,
frete e taxas. Tributos estimados: IR regressivo e IOF para CDB/Tesouro, isenção
LCI/LCA de pessoa física residente e apuração mensal simplificada de ações,
ETFs de renda variável e FII domésticos. A regra verificada cobre 2026; outro ano
exige atualizar as regras. Sem ordens, DARF, exterior ou compensação cruzada.
Fontes e escopo acompanham cada cálculo em `server/investments.cjs`:
[Receita Federal](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026)
e [CVM](https://www.gov.br/investidor/pt-br/educacional/publicacoes-educacionais/livros-cvm/livro-top-planejamento-financeiro-pessoal/).

Pesquisa pública e ofertas informadas por diferentes lojas alimentam histórico,
monitoramento, reduções observadas e capacidade de compra calculada localmente.
Relatórios semanais, mensais, anuais e personalizados incluem comparação e evolução
patrimonial, HTML imprimível/PDF, CSV e XLSX, agendas e arquivo privado. Notificações
respeitam consentimento, horário e limite diário, com mensagem genérica no navegador.
Lembretes mensais vencidos continuam pendentes até confirmação de conclusão.

Continuam para validação real: permissões, escopo e revogação do Google, instalação,
criptografia e recuperação no Android, suspensão e coexistência com o EstúdioClip.
Os adaptadores foram testados com dados sintéticos; isso não aprova uso de dados
pessoais. As APIs públicas de preço e provedores opcionais dependem da disponibilidade
e configuração de cada serviço. O navegador mantém o modo offline existente.

Testes

```sh
npm run test:server
CHROME_PATH=/caminho/do/chromium npm test
CHROME_PATH=/caminho/do/chromium node tests/features.cjs
CHROME_PATH=/caminho/do/chromium node tests/server-ui.cjs
CHROME_PATH=/caminho/do/chromium node tests/completion-ui.cjs
```

Os testes visuais e funcionais foram executados em 390 px e 1280 px com
Chromium Headless Shell compatível. A suíte preserva faturas, estornos,
parcelas, cartões, orçamento, investimentos, metas e PIN.

A versão 3.5 vincula as 72 atribuições (74 a partir da 6.9) do catálogo a implementações locais
executáveis, incluindo equivalentes das referências externas. A suíte de catálogo
executa cada atribuição sobre fixtures; a contagem do cadastro não é usada como
prova de funcionamento. As competências continuam agrupadas no motor existente.
A aprendizagem compartilha padrões mensais/anuais com as previsões, preserva
preferências explícitas e permite desligar compartilhamento e calibração automática.
Metas dividem a margem conhecida por prioridade; critérios públicos de compra
alteram a ordem das ofertas localmente. Comparações de serviços incluem custo
anual, cobertura e franquia declarados. Os relatórios comparam períodos equivalentes.

A interface inclui cenários de renda/compras/saldo, criação de agente por descrição
restrita, edição de agentes e lembretes, novas tentativas de leitura, restauração de
backup e exclusão das cópias importadas do Drive. A restauração exige cofre sem
jobs ativos, verifica autenticação criptográfica e estrutura, preserva a versão
anterior em `before-restore.enc` e desativa integrações externas para conferência.
A exclusão de cópias preserva os originais, regras e preferências; não remove
backups nem cópias em outros dispositivos.

Preparação no Termux (sem alterar o EstúdioClip nem atualizar seu runtime):

```sh
bash scripts/termux.sh check
bash scripts/termux.sh install
bash scripts/termux.sh start
bash scripts/termux.sh status
```

O script verifica Node.js 24+, SQLite e AES-GCM e instala apenas as dependências
da aplicação. Python 3 gera o HTML. Caso o runtime atual seja incompatível,
use um runtime separado para o Finan-as. Defina `FINAN_HOME` em diretório privado
e `FINAN_PORT` para uma porta livre distinta dos outros serviços. Validação
no aparelho, desempenho, suspensão e permissões Android permanecem obrigatórios.

## Acesso remoto seguro · 3.6.0

A interface fixa continua em https://raniere3000-tech.github.io/finan-as/.
Em Inteligência, informe o endereço HTTPS impresso pelo túnel do Finan-as,
um nome para o dispositivo e a chave de autorização inicial de `access.key`.
A chave original é apagada do campo e não é guardada em localStorage,
sessionStorage ou IndexedDB. Marque **Lembrar este dispositivo** para reconectar
após fechar o navegador. O endereço do túnel pode ser salvo e atualizado;
a atualização confere a identidade do mesmo servidor antes de reutilizar a sessão.
Não há serviço externo de descoberta nem compartilhamento com EstúdioClip.

Cada dispositivo gera uma chave ECDSA P-256 não exportável. Quando lembrado,
o navegador guarda a CryptoKey em IndexedDB e um identificador de sessão;
o identificador sozinho não autentica solicitações. Toda chamada assina método,
caminho, corpo, destino, época do servidor, horário e nonce de uso único.
As sessões lembradas duram até 30 dias, com sete dias de inatividade; as outras
duram até oito horas, com duas horas de inatividade, e não sobrevivem à recarga.
A lista de dispositivos permite consultar e revogar acessos. Sair revoga a sessão
e apaga a credencial local; se o servidor estiver offline, a interface informa
que a revogação ainda precisa ser feita por outro dispositivo autorizado.

O registro privado `device-auth.json` é independente do backup financeiro:
guarda hashes dos identificadores, chaves públicas dos dispositivos e a identidade
do servidor, com permissão 600. Restaurar um backup financeiro não ressuscita
sessões revogadas. Não compartilhe esse arquivo nem a pasta privada do serviço.
O navegador confia no código servido pela origem GitHub Pages; repositórios sob
o mesmo domínio de usuário compartilham essa origem. A não exportabilidade da
chave não protege contra scripts maliciosos executados nessa mesma origem.

No Termux, com o servidor atualizado em execução na porta 8793 e `cloudflared`
instalado, use somente os comandos independentes do Finan-as:

```sh
npm run tunnel:check
npm run tunnel:start
npm run tunnel:status
npm run tunnel:stop
```

Equivalente: `bash scripts/termux.sh tunnel start` (ou check/status/stop).
Nenhum comando usa `pkill`, encerra túneis de outro projeto ou altera EstúdioClip.
O processo tem configuração, estado e log próprios dentro de `FINAN_HOME`.
`start` retorna enquanto valida; `status` mostra a URL somente depois do sucesso.
Antes de iniciar, o comando verifica identidade, autenticação local, bloqueio
anônimo e CORS. Depois verifica o caminho HTTPS real, CORS e uma sessão temporária
assinada pelo túnel e a revoga. Falhas encerram o túnel e desativam o acesso remoto.
`stop` também reconhece e encerra um filho órfão identificado pela configuração
exclusiva, sem selecionar processos pelo nome global.

O backend permanece em loopback. O túnel encaminha a porta configurada com
Host local; requisições remotas exigem HTTPS, política ativa e prova da sessão.
CORS permite apenas https://raniere3000-tech.github.io e a própria interface local;
não permite cookies entre origens nem libera `*`. A chave original não é aceita
em endpoints privados através do túnel, somente na autorização inicial limitada.
Há limites de tentativas de autorização e de solicitações; provas repetidas,
alteradas, expiradas ou de outro destino são recusadas antes das operações.
Os endpoints de identidade e preflight são públicos e não devolvem dados financeiros.

Quick Tunnels mudam de endereço ao reiniciar e não têm garantia de disponibilidade;
o endereço fixo é o da interface. Atualize o endereço salvo quando necessário.
Referências: [Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)
e [parâmetros de origem](https://developers.cloudflare.com/tunnel/reference/origin-parameters/).
A primeira autorização do Google Drive deve ser feita pela interface local do
Termux, para que o retorno OAuth loopback ocorra no mesmo aparelho; a sessão remota
pode usar as integrações já autorizadas. Falhas de rede mantêm o modo offline e
acionam reconexão com espera progressiva, sem repetir alterações financeiras.

Validação automatizada: sessões, expiração, revogação, replay, corpo alterado,
reinício, limitação, CORS, proxy HTTPS sintético, chave não exportável, recarga,
reconexão e atualização de túnel com a origem GitHub Pages simulada. O teste do
comando usa processos fictícios para comprovar isolamento. A conexão real com
Cloudflare e o Android é conferida pelo comando ao iniciar no seu aparelho.

```sh
CHROME_PATH=/caminho/do/chromium node tests/remote-ui.cjs
```

## Finan-as 4.0.0 · Despesas e assinaturas compartilhadas

Em **Finanças → Compartilhamentos**, cadastre participantes e suas assinaturas,
compras parceladas ou despesas avulsas, inclusive a partir de lançamentos existentes.
Divida igualmente, por percentuais ou por valores individuais; configure o pagador
original e os vencimentos de cada pessoa. Parcelas podem ter valores diferentes.
Reajustes, trocas de participantes e cancelamentos têm vigência futura e preservam
as competências anteriores. Todos os cálculos de divisão usam centavos inteiros.

O painel distingue desembolso bruto, parte própria, recuperações confirmadas,
pendências, desembolso líquido e custo esperado. Reembolsos vinculados são
recuperações de despesas, sem inflar a renda do orçamento 50/30/20. Os movimentos
bancários originais são preservados. Previsões separam recuperações esperadas e
confirmadas; antecipações já recebidas não entram novamente no saldo futuro.

Importações OFX e CSV/XLSX bancários tipados (Data, Descrição, Valor, Tipo ou
Crédito/Débito; opcionais Pagador, Identificador, Conta e Banco) alimentam os agentes
existentes. O extrato deve conter apenas uma conta por arquivo. O A3 reconhece
nomes e aliases; o A4 sugere conciliações agrupadas, parciais e individuais.
A confirmação automática exige autorização explícita por participante, histórico
bancário confirmado, identidade, referência da despesa, identificador e ausência
de ambiguidade. Sem essas evidências a sugestão exige conferência humana.
Valor semelhante sozinho nunca confirma pagamento. Um recebimento pode ser
repartido, mas sua capacidade não pode ser consumida duas vezes. Correções,
estornos, dispensas, rejeições e reversões deixam trilha no histórico.

A página de cada pessoa oferece histórico mensal, demonstrativos HTML/PDF pela
impressão, CSV e XLSX. Lembretes são copiados para envio manual; não há cobranças
automáticas. Ícones de empresas são recursos locais. A Capi consulta os dados
reais de compartilhamento; os agentes de economia, planejamento, previsão,
relatórios e secretaria usam o mesmo motor e o conhecimento aprendido.

Há seleção explícita entre dados deste navegador e do servidor. Carregar o cofre
no navegador exige a confirmação existente; cópias offline divergentes não são
sobrescritas silenciosamente. Os compartilhamentos integram o JSON de recuperação
e o cofre criptografado existente. A data de atualização de extratos é exibida
para diferenciar atraso de pagamento de extratos ainda não atualizados.

Testes específicos: `node --test tests/sharing.cjs tests/sharing-api.cjs` e
`CHROME_PATH=/caminho/do/chromium node tests/sharing-ui.cjs`.
A validação com extratos pessoais, Drive real, Android/Termux e coexistência com
o EstúdioClip permanece para o aparelho do usuário; nenhum dado real é necessário
para executar os testes automatizados.

## Interface 4.1.0 · reformulação visual Finan-as 4.0

A interface usa componentes leves compartilhados, com tema claro, escuro ou
seguindo o aparelho, navegação inferior de cinco áreas e menu lateral recolhível.
A Central Finanças reúne movimentos, extratos, cartões, orçamento, investimentos,
metas, assinaturas, compartilhamentos, parcelas, previsões, simuladores e análises.
Inteligência, aprendizagem, pesquisa, relatórios, integrações, servidor, segurança
e personalização têm páginas próprias, reaproveitando os formulários existentes.

A biblioteca local `src/companies.js` reconhece marcas e aliases sem requisições
externas de imagens. Os identificadores gráficos são criações locais; não são
logotipos oficiais nem indicam vínculo com as marcas. Personalizações aceitam
PNG/JPEG/WebP locais de até 128 KiB. Correções sincronizadas alimentam o A3 e a
memória procedimental. Ícones personalizados e aliases acompanham o JSON e o
cofre. Imagens de produtos, quando fornecidas na pesquisa pública autorizada,
são identificadas separadamente e limitadas ao domínio do fornecedor.

Gráficos expõem dados reais e tabelas acessíveis; valores desconhecidos permanecem
não informados. A variação patrimonial não é apresentada como rentabilidade.
Os cartões distinguem limite declarado de disponibilidade bancária em tempo real.
Transferências manuais próprias são registradas em duas pontas, excluídas da
renda e despesa do orçamento. Os totais e a conciliação do módulo compartilhado
permanecem no motor existente. A Capi mantém os sprites originais e usa o mesmo
protocolo autenticado; nenhuma integração externa é ativada pela atualização.

Testes visuais e capturas sintéticas em 390, 768 e 1440 pixels, nos temas claro
e escuro:

```sh
CHROME_PATH=/caminho/do/chromium node tests/visual.cjs
```

As capturas são gravadas fora do código de produção, em `../visual-screenshots`
ou no diretório indicado por `FINAN_SCREENSHOTS`.

Atualização de uma instalação Termux gerenciada pelos comandos do projeto:

```sh
cd ~/finan-as
bash scripts/termux.sh stop
git pull --ff-only origin main
bash scripts/termux.sh install
bash scripts/termux.sh start
bash scripts/termux.sh status
```

Se o processo foi iniciado com `npm start`, encerre-o pelo terminal que o iniciou
antes de usar o gerenciamento acima. O túnel do Finan-as tem comandos separados;
os comandos deste repositório não encerram processos ou túneis do EstúdioClip.

## Finan-as 5.0.0-alpha.2 — construção em andamento

Esta prévia preserva a versão anterior e acrescenta contas independentes, cache financeiro cifrado por identidade e a central Nossa Vida Financeira. Ainda não é a versão definitiva 5.0.0; as pendências estão em ESTADO_ATUAL.md e CHECKLIST_FINAN_AS_5.md.

Em Servidor, conecte o proprietário com a chave inicial e abra Meu perfil e convites para definir usuário/senha e proteger o cache. Cada integrante aceita seu próprio convite. A troca de conta exige sair e recarregar a página. No modo de contas individuais, as pastas automáticas não são reutilizadas entre perfis; importe os arquivos para o cofre correspondente. O modo local anterior continua disponível antes dessa ativação.

Na central conjunta, todos autorizam a entrada de novas pessoas e as despesas propostas. Renda e movimentações específicas precisam de compartilhamento explícito. Registros privados não são compartilhados automaticamente. O caixa conjunto, os compartilhamentos adicionais de patrimônio e a integração completa dos agentes ainda estão em construção.

Recuperação de identidade, somente no Termux do proprietário:

```sh
npm run profiles:backup
bash scripts/termux.sh profiles reset-user SEU_USUARIO --confirm
bash scripts/termux.sh profiles restore CAMINHO_DO_BACKUP.enc --confirm
```

O reset grava a senha nova em arquivo privado indicado pelo comando; leia-o localmente e apague depois. A restauração revoga sessões e convites. Preserve a chave original vault.key: o backup de identidades é criptografado e não inclui a chave. O backup individual de finanças não é um backup global dos grupos; a conclusão desse fluxo está registrada como pendência.

Testes de backend: `npm run test:termux` (192 aprovados nesta prévia, incluindo os 184 anteriores; requer OpenSSL CLI). Foram usados dados sintéticos nos testes. Google Drive pessoal, instalação Android e coexistência real com EstúdioClip serão validados posteriormente.

## Finan-as 5.0.0-alpha.3 — construção em andamento

Proteções de recuperação/backup global e análises conjuntas ampliadas. Renda declarada não é saldo bancário; reembolsos internos não entram novamente na renda. Os agentes reutilizam o motor com limite global de duas tarefas. Contas, cache offline e históricos continuam separados por identidade. A versão definitiva ainda depende dos itens abertos do checklist.

Backup global é um comando físico do servidor, incluindo os cofres cifrados de todos os usuários; não fica disponível na interface remota. Não inclui a chave do banco: preserve `vault.key` separadamente em local privado. Arquivos de backup exigem caminhos novos.

```bash
# Backup consistente; não ativa integrações.
bash scripts/termux.sh global-backup backup /caminho/privado/finan-global.sqlite --confirm
# Para restaurar, encerre o servidor Finan-as antes.
bash scripts/termux.sh stop
bash scripts/termux.sh global-backup restore /caminho/privado/finan-global.sqlite --confirm
# Somente após um encerramento abrupto, liberar trava de manutenção órfã:
bash scripts/termux.sh global-backup unlock --confirm
```

A restauração verifica integridade e cifragem, preserva uma cópia anterior, revoga sessões e gira a autorização. Exige autorizar dispositivos novamente. Não encerra nem altera processos/túneis do EstúdioClip.

## Finan-as 5.0.0-alpha.4 — construção em andamento

Caixa conjunto com acordo dos integrantes, contribuições conferidas, pagamentos/reversões e divisão dos custos. Transferências do caixa não são renda adicional; o orçamento de cada pessoa recebe sua parcela da despesa, mantendo o extrato original. Fonte bancária corrigida exige conferência. Boas-vindas interativa remodelada; recortes maiores revisados são opcionais e os originais continuam disponíveis. Consulte o checklist antes de considerar 5.0.0 definitiva.

## Atualizar para Finan-as 5.0.0

A jornada de Capi/Capibella, cache privado por identidade, central conjunta/caixa/patrimônio, agentes e aprendizagem contextual, cinco simuladores e mundo opcional estão integrados. Preserve os dados e a chave privada. No diretório deste repositório:

```bash
bash scripts/termux.sh stop
git pull --ff-only
pkg install openssl-tool
bash scripts/termux.sh install
npm run test:termux
bash scripts/termux.sh start
bash scripts/termux.sh status
```

Se o servidor foi iniciado manualmente, encerre somente esse processo antes da atualização. Faça um backup pelo comando global já descrito antes de atualizar. Não use reset/clean nem apague o cofre. Para acesso remoto, o túnel continua independente: `npm run tunnel:start`, `npm run tunnel:status`, `npm run tunnel:stop`. Endereço fixo da interface: https://raniere3000-tech.github.io/finan-as/ . Porta padrão 8793. Não é necessário modificar o EstúdioClip ou seu túnel.
