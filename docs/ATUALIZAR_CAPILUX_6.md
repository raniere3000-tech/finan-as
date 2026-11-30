# Atualização do Capilux no Termux

## Em uma linha só (recomendado)

```bash
cd ~/finan-as && git fetch origin main && bash -c "$(git show origin/main:scripts/atualizar.sh)"
```

Faz backup de todos os cofres, para o servidor e o túnel, baixa a versão nova, instala, testa, liga tudo de novo e mostra o endereço do túnel. Para em qualquer falha sem apagar nada. O script fica em `scripts/atualizar.sh`.

## Passo a passo (o mesmo que a linha acima faz)

Depois que a versão nova estiver publicada na main, execute o bloco abaixo no Termux. Ele serve para qualquer atualização da série 6: faz backup, para o servidor, baixa a versão nova, instala, testa e liga de novo. O repositório continua sendo `finan-as`, a interface fixa continua em https://raniere3000-tech.github.io/finan-as/ e a porta local padrão continua 8793. Não renomeie pastas, bancos, chaves ou variáveis FINAN_*.

O backup global inclui todos os cofres e grupos cifrados; preserve `vault.key` no diretório privado existente. O bloco interrompe em falha, preserva alterações locais e exige encerramento do servidor antes de atualizar. Se você inicia o servidor manualmente, encerre esse processo primeiro. Não remova travas apenas por existirem: consulte a recuperação segura 5.0.1.

```bash
(
  set -eu
  cd "$HOME/finan-as"
  [ "$(git branch --show-current)" = main ] || {
    echo 'Entre na branch main preservando suas alterações antes de atualizar.' >&2
    exit 1
  }
  git diff --quiet && git diff --cached --quiet || {
    echo 'Há alterações locais. Preserve-as antes de atualizar.' >&2
    exit 1
  }
  bash scripts/termux.sh check
  capilux_backup_dir="${FINAN_HOME:-$HOME/.finan-as}/backups"
  mkdir -p "$capilux_backup_dir"
  chmod 700 "$capilux_backup_dir"
  capilux_backup_file="$capilux_backup_dir/pre-atualizacao-$(date +%Y%m%d-%H%M%S).sqlite"
  node server/global-backup.cjs backup "$capilux_backup_file" --confirm
  bash scripts/termux.sh stop
  node -e 'require("./server/global-backup.cjs").assertStopped()'
  git pull --ff-only origin main
  bash scripts/termux.sh install
  npm run test:termux
  bash scripts/termux.sh start
  bash scripts/termux.sh status
  node -e 'fetch("http://127.0.0.1:"+(process.env.FINAN_PORT||8793)+"/").then(r=>{if(!r.ok)throw Error("HTTP "+r.status);console.log("Capilux respondeu HTTP "+r.status)}).catch(e=>{console.error(e.message);process.exitCode=1})'
)
```

Depois do bloco, ligue o túnel e pegue o link para os outros aparelhos:

```bash
cd "$HOME/finan-as" && npm run tunnel:start && npm run tunnel:status
```

No Capilux do celular: **Mais → Servidor e conexão** → cole o endereço `https://…trycloudflare.com` → **Conectar servidor**. Depois **Mais → Usar em outro aparelho** → copie o link com o endereço do servidor.

Se OpenSSL CLI estiver ausente, use `pkg install openssl-tool` antes de repetir. Depois de confirmar o HTTP local, os comandos existentes `npm run tunnel:check`, `npm run tunnel:start` e `npm run tunnel:status` continuam disponíveis. O túnel não é alterado automaticamente por este bloco.

Em **Mais → Personalização → Seu ícone Capilux**, autentique a identidade/cache privado e escolha automático, um dos quatro desenhos ou padrão. A preferência é privada por identidade; sincronize a cópia no cofre para levá-la a outros dispositivos. Ao sair, o app exibe o ícone padrão. A atualização do launcher Android é controlada pelo navegador e pode exigir reinstalar o atalho.

Validação física ainda necessária: Android/Termux, suspensão/retomada, consumo de memória/bateria, instalação e atualização do atalho. A suíte `test:termux` executada em Linux não substitui esses testes no aparelho. Nenhuma integração financeira real foi ativada; EstúdioClip não foi modificado. A disponibilidade comercial da marca Capilux não foi pesquisada nem afirmada.
