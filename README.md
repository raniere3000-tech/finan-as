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
Esse adaptador usa OAuth de conta de serviço com drive.readonly. OAuth
interativo drive.file e seleção de pasta ainda aguardam implementação.
A autorização e a revogação reais no Google Drive ainda precisam ser validadas.

O motor atual usa uma tarefa simultânea. A instalação no Termux, suspensão
Android, pressão de memória e coexistência com renderização do EstúdioClip
ainda precisam de validação no aparelho. O serviço escuta somente loopback.

A implementação está parcial. Os perfis de agentes possuem análises básicas.
Pesquisa pública de preços está indisponível. Ainda faltam o catálogo completo
de habilidades, agentes personalizados, calibração de previsões, integração
automática de todas as fontes da aprendizagem, navegação final de cinco áreas,
assistente em painel com histórico protegido e validação visual completa.
Open Finance e IA externa permanecem desativados.
