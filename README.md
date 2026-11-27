# Leitor de Faturas

Página única (HTML) que lê as faturas do cartão de crédito e os seus lançamentos de Pix e boletos, organiza tudo por categoria e mostra como você está no método 50/30/20.

Roda inteira no navegador: os arquivos são lidos no seu computador e **nada é enviado para servidor nenhum**.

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

## Servidor local Finan-as 3.0 em desenvolvimento

Requer Node.js 24 ou superior e Python 3 para montar a interface.

```sh
npm install
python3 build.py
npm run test:server
npm start
```

Abra http://127.0.0.1:8793. A chave de acesso fica em
`~/.finan-as/access.key` e é informada na área Inteligência. Ela permanece
somente em memória na interface. Para encerrar, use Ctrl+C no terminal do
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
fechados e completos. A calibração usa seis amostras, com quatro para ajuste
e duas posteriores para validação, preservando o parâmetro anterior quando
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
oculta o avatar. Open Finance, IA externa, voz e foto permanecem desativados.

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

A entrega ainda exige complementos para cobrir todo o catálogo de habilidades.
Os simuladores incluem juros compostos, inflação, quitação por menor saldo
ou maior taxa, compra à vista/parcelada e cenário de orçamento base zero.
As taxas são hipóteses informadas pelo usuário. As análises acrescentam
distribuição patrimonial, variação, anomalias e possíveis transferências a
revisar. O calendário inclui vencimentos próximos, fechamento, limites,
atualização de extratos e lembretes pessoais. Nenhuma suspeita exclui dados.

Continuam pendentes a validação real de permissões e revogação do Google,
o aceite no Termux e a cobertura integral das competências, incluindo
regras tributárias brasileiras verificadas. A comparação de preços foi testada com
respostas sintéticas. A calibração depende de resultados completos confirmados
pelo usuário e permanece uma estimativa.

Testes

```sh
npm run test:server
CHROME_PATH=/caminho/do/chromium npm test
CHROME_PATH=/caminho/do/chromium node tests/features.cjs
CHROME_PATH=/caminho/do/chromium node tests/server-ui.cjs
```

Os testes visuais e funcionais foram executados em 390 px e 1280 px com
Chromium Headless Shell compatível. A suíte preserva faturas, estornos,
parcelas, cartões, orçamento, investimentos, metas e PIN.
