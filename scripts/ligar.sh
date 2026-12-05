#!/usr/bin/env bash
# Liga o Capilux no Termux e mostra o link para os outros aparelhos:
#   termux-wake-lock; cd ~/finan-as && git fetch origin main && bash -c "$(git show origin/main:scripts/ligar.sh)"
# Mantém o celular acordado, atualiza o cloudflared, para só o servidor e o túnel do Capilux
# (outros túneis, como o do EstúdioClip, ficam intactos), baixa a versão nova se houver (com backup),
# liga o servidor, liga o túnel e espera o endereço ficar pronto.
set -eu
cd "${CAPILUX_DIR:-$HOME/finan-as}"
passo(){ printf '\n\033[1;32m== %s\033[0m\n' "$1"; }
falha(){ printf '\n\033[1;31m%s\033[0m\n' "$1" >&2; exit 1; }
home_dados="${FINAN_HOME:-$HOME/.finan-as}"
trava="$home_dados/server-active.lock"

passo "1/6 Preparando o celular"
command -v termux-wake-lock >/dev/null && termux-wake-lock || true
if command -v pkg >/dev/null; then echo "Atualizando o cloudflared…"; pkg install -y cloudflared >/dev/null 2>&1 || true; fi
command -v cloudflared >/dev/null || falha "cloudflared não está instalado. Rode: pkg install cloudflared"
bash scripts/termux.sh check

passo "2/6 Parando o Capilux (outros servidores ficam ligados)"
npm run -s tunnel:stop || true
bash scripts/termux.sh stop || true
esperar(){ for _ in $(seq 1 "$1"); do [ -e "$trava" ] || return 0; sleep 0.5; done; return 1; }
if ! esperar 20; then
  alvo=$(node -e 'try{const r=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));if(Number.isInteger(r.pid)&&r.pid>1)console.log(r.pid)}catch{}' "$trava")
  if [ -n "$alvo" ] && kill -0 "$alvo" 2>/dev/null; then kill -TERM "$alvo" 2>/dev/null || true; esperar 40 || true; fi
  if [ -e "$trava" ] && { [ -z "${alvo:-}" ] || ! kill -0 "$alvo" 2>/dev/null; }; then node server/global-backup.cjs unlock --confirm; fi
fi
node -e 'require("./server/global-backup.cjs").assertStopped()' || falha "O servidor do Capilux continua ligado. Feche a aba do Termux onde ele roda e cole o comando de novo."
parado=1
trap 'st=$?; if [ "${parado:-0}" = 1 ]; then printf '"'"'\n\033[1;33mAlgo falhou com o servidor desligado. Religando a versão que está na pasta…\033[0m\n'"'"'; bash scripts/termux.sh start || true; fi; exit $st' EXIT

passo "3/6 Procurando versão nova"
git fetch -q origin main
if [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ]; then
  echo "Já está na versão mais nova ($(node -p 'require("./package.json").version'))."
elif [ "$(git branch --show-current)" != main ] || ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Há uma versão nova, mas a pasta tem alterações locais; ligando a versão atual. Para atualizar, use scripts/atualizar.sh."
else
  mkdir -p "$home_dados/backups"; chmod 700 "$home_dados/backups"
  node server/global-backup.cjs backup "$home_dados/backups/pre-atualizacao-$(date +%Y%m%d-%H%M%S).sqlite" --confirm >/dev/null
  echo "Backup feito. Baixando…"
  git pull -q --ff-only origin main
  bash scripts/termux.sh install
  echo "Atualizado para $(node -p 'require("./package.json").version')."
fi

passo "4/6 Ligando o servidor"
bash scripts/termux.sh start
parado=0
node -e 'fetch("http://127.0.0.1:"+(process.env.FINAN_PORT||8793)+"/").then(r=>{if(!r.ok)throw Error("HTTP "+r.status);console.log("Capilux respondeu HTTP "+r.status)}).catch(e=>{console.error(e.message);process.exitCode=1})'

passo "5/6 Ligando o túnel (pode levar até 3 minutos)"
npm run -s tunnel:start
url=""
for _ in $(seq 1 36); do
  estado=$(node server/tunnel.cjs status 2>/dev/null || true)
  url=$(printf '%s' "$estado" | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | head -1 || true)
  [ -n "$url" ] && break
  if printf '%s' "$estado" | grep -q '"status":"falha'; then echo; falha "O túnel não conseguiu ligar: $(printf '%s' "$estado" | grep -o '"status":"[^"]*"')"; fi
  printf '.'; sleep 5
done
echo
[ -n "$url" ] || falha "O túnel não ficou pronto em 3 minutos. Veja o motivo com: node server/tunnel.cjs status"

passo "6/6 Pronto!"
link="https://raniere3000-tech.github.io/finan-as/?servidor=$(node -p 'encodeURIComponent(process.argv[1])' "$url")"
printf '\nEndereço do servidor:\n  \033[1m%s\033[0m\n' "$url"
printf '\nLink para abrir nos outros aparelhos (já leva o endereço do servidor):\n  \033[1m%s\033[0m\n' "$link"
printf '\nNeste celular: Capilux → Mais → Servidor e conexão → cole o endereço do servidor → Conectar servidor.\n'
printf 'Nos outros aparelhos: abra o link acima e entre com seu usuário e senha.\n'
printf 'O endereço muda quando o túnel reinicia: é só colar este comando de novo.\n'
