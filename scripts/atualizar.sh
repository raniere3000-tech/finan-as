#!/usr/bin/env bash
# Atualiza o Capilux no Termux com um comando só:
#   cd ~/finan-as && git fetch origin main && bash -c "$(git show origin/main:scripts/atualizar.sh)"
# Faz backup de todos os cofres, para o servidor, baixa a versão nova, instala, testa, liga de novo
# e (se o cloudflared estiver instalado) religa o túnel e mostra o endereço. Para em qualquer falha.
set -eu
cd "${CAPILUX_DIR:-$HOME/finan-as}"
passo(){ printf '\n\033[1;32m== %s\033[0m\n' "$1"; }
falha(){ printf '\n\033[1;31m%s\033[0m\n' "$1" >&2; exit 1; }

passo "1/8 Conferindo a pasta"
[ "$(git branch --show-current)" = main ] || falha "Entre na branch main antes de atualizar: git switch main"
git diff --quiet && git diff --cached --quiet || falha "Há alterações locais na pasta. Guarde-as (git stash) antes de atualizar."
antes=$(node -p 'require("./package.json").version')
bash scripts/termux.sh check

passo "2/8 Backup de todos os cofres"
dir="${FINAN_HOME:-$HOME/.finan-as}/backups"; mkdir -p "$dir"; chmod 700 "$dir"
arquivo="$dir/pre-atualizacao-$(date +%Y%m%d-%H%M%S).sqlite"
node server/global-backup.cjs backup "$arquivo" --confirm
echo "Backup salvo em $arquivo"

passo "3/8 Parando o servidor e o túnel"
command -v cloudflared >/dev/null && { npm run -s tunnel:stop || true; }
bash scripts/termux.sh stop
# O "stop" só desliga o servidor ligado pelo termux.sh. Se ele foi ligado de outro jeito (npm start,
# outra pasta), a trava server-active.lock guarda o PID do próprio servidor do Capilux: desligamos esse.
trava="${FINAN_HOME:-$HOME/.finan-as}/server-active.lock"
esperar(){ for _ in $(seq 1 "$1"); do [ -e "$trava" ] || return 0; sleep 0.5; done; return 1; }
if ! esperar 20; then
  alvo=$(node -e 'try{const r=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));if(Number.isInteger(r.pid)&&r.pid>1)console.log(r.pid)}catch{}' "$trava")
  if [ -n "$alvo" ] && kill -0 "$alvo" 2>/dev/null; then
    echo "O servidor do Capilux (processo $alvo) ainda estava ligado; desligando com segurança…"
    kill -TERM "$alvo" 2>/dev/null || true
    esperar 40 || { echo "Ainda encerrando; aguardando mais um pouco…"; kill -INT "$alvo" 2>/dev/null || true; esperar 40 || true; }
  fi
  if [ -e "$trava" ] && { [ -z "${alvo:-}" ] || ! kill -0 "$alvo" 2>/dev/null; }; then
    echo "O servidor já tinha parado, mas deixou a trava. Liberando com a recuperação segura…"
    node server/global-backup.cjs unlock --confirm
  fi
fi
node -e 'require("./server/global-backup.cjs").assertStopped()' || falha "O servidor do Capilux continua ligado. Feche a aba do Termux onde ele roda (ou reinicie o Termux) e rode a linha de atualização de novo."
parado=1
trap 'st=$?; if [ "${parado:-0}" = 1 ]; then printf '"'"'\n\033[1;33mAlgo falhou com o servidor desligado. Religando a versão que está na pasta…\033[0m\n'"'"'; bash scripts/termux.sh start || true; fi; exit $st' EXIT

passo "4/8 Baixando a versão nova"
git pull --ff-only origin main
depois=$(node -p 'require("./package.json").version')

passo "5/8 Instalando"
bash scripts/termux.sh install

passo "6/8 Testando (pode levar alguns minutos)"
relatorio="$dir/testes-$(date +%Y%m%d-%H%M%S).txt"
if npm run -s test:termux >"$relatorio" 2>&1; then
  echo "Todos os testes passaram."
else
  printf '\033[1;33mAtenção: alguns testes falharam. O servidor será ligado mesmo assim (o backup do passo 2 está salvo).\033[0m\n'
  grep -E '^[ℹ#] (tests|pass|fail) ' "$relatorio" || true
  grep -E '^✖|^not ok' "$relatorio" | head -15 || true
  echo "Relatório completo: $relatorio"
fi

passo "7/8 Ligando o servidor"
bash scripts/termux.sh start
parado=0
bash scripts/termux.sh status
node -e 'fetch("http://127.0.0.1:"+(process.env.FINAN_PORT||8793)+"/").then(r=>{if(!r.ok)throw Error("HTTP "+r.status);console.log("Capilux respondeu HTTP "+r.status)}).catch(e=>{console.error(e.message);process.exitCode=1})'

passo "8/8 Túnel para os outros aparelhos"
if command -v cloudflared >/dev/null; then
  npm run -s tunnel:start
  npm run -s tunnel:status
  echo "Cole o endereço https://…trycloudflare.com acima em: Capilux → Mais → Servidor e conexão."
  echo "Depois: Mais → Usar em outro aparelho → copie o link com o endereço do servidor."
else
  echo "cloudflared não está instalado; o túnel ficou de fora. Para instalar: pkg install cloudflared"
fi

printf '\n\033[1;32mPronto! Capilux atualizado de %s para %s.\033[0m\n' "$antes" "$depois"
