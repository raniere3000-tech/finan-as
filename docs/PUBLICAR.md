# Como publicar o Capilux e abrir em outros aparelhos

## Endereço do aplicativo

**https://raniere3000-tech.github.io/finan-as/**

Funciona em qualquer celular, tablet ou computador, no navegador (Chrome, Edge ou Safari).

## Como a publicação funciona

1. As mudanças são feitas em `src/` e o `python3 build.py` gera o `index.html`.
2. Ao enviar para o ramo `main` no GitHub, o GitHub Pages publica sozinho, em cerca de 1 minuto.
3. O selo ao lado do nome (ex.: **v6.6.0**) mostra a versão aberta. Se o celular mostrar a versão antiga, feche e abra o app de novo.

### Conferir se o GitHub Pages está ativo (só uma vez)

1. No GitHub, abra o repositório **finan-as** → **Settings** → **Pages**.
2. Em **Build and deployment**, confira:
   - **Source:** Deploy from a branch;
   - **Branch:** `main` e pasta `/ (root)`.
3. Clique em **Save** se mudou algo. No alto aparece "Your site is live at …".
4. Para acompanhar cada publicação: aba **Actions** → "pages build and deployment" (verde = publicado).

O repositório precisa ser **público** para o GitHub Pages gratuito. Isso não expõe seus dados: no repositório só existe o código. Faturas, valores e o arquivo de dados ficam no seu aparelho ou na sua pasta e são bloqueados pelo `.gitignore`.

## Pegar o link pelo próprio app

**Mais → Usar em outro aparelho** (ou **Servidor e conexão → Pegar o link**):

- **Link do Capilux:** "Copiar link" ou "Enviar" (WhatsApp, e-mail…) para o outro aparelho.
- **Link com o endereço do servidor** (aparece quando o servidor está configurado): o outro aparelho já abre com o endereço do túnel preenchido. O link **não leva senha, chave nem dados**; no outro aparelho você entra com usuário e senha (Mais → Servidor e conexão → "Já tenho usuário e senha"). Para outra pessoa, crie um convite em **Pessoas e privacidade**.
- **Instalar como aplicativo:** Android (Chrome) ⋮ → "Instalar app"; iPhone (Safari) Compartilhar → "Adicionar à Tela de Início"; computador: ícone de instalar na barra de endereço.

## Ligar o servidor e pegar o link (Termux)

```bash
termux-wake-lock; cd ~/finan-as && git fetch origin main && bash -c "$(git show origin/main:scripts/ligar.sh)"
```

Mantém o celular acordado, atualiza o cloudflared, para só o Capilux (o EstúdioClip fica ligado), baixa a versão nova se houver (com backup), liga o servidor e o túnel e mostra o endereço do servidor e o link pronto para os outros aparelhos.

## Os mesmos dados em todos os aparelhos

Sem servidor, cada aparelho guarda os próprios dados. Para ver tudo igual:

1. No celular com Termux: `bash scripts/termux.sh start` (liga o servidor).
2. `npm run tunnel:start` e depois `npm run tunnel:status` (mostra o endereço `https://…trycloudflare.com`).
3. No Capilux desse celular: **Mais → Servidor e conexão**, cole o endereço e conecte (primeira vez com a chave inicial do `access.key`).
4. **Mais → Usar em outro aparelho** → copie o "Link com o endereço do servidor" e abra no outro aparelho.

O túnel gratuito troca de endereço quando reinicia: gere o link de novo quando isso acontecer.
