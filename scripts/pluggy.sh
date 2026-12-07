#!/usr/bin/env bash
# Liga o Open Finance (Meu Pluggy) ao Capilux. Rode no Termux:
#   cd ~/finan-as && bash scripts/pluggy.sh
# Pede o Client ID, o Client Secret e os IDs das conexões (um por banco), confere a chave na Pluggy
# e guarda tudo só neste celular, em ~/.finan-as/pluggy.json (permissão 600). Nada vai para o GitHub.
set -eu
cd "${CAPILUX_DIR:-$HOME/finan-as}"
home_dados="${FINAN_HOME:-$HOME/.finan-as}"
arquivo="$home_dados/pluggy.json"
mkdir -p "$home_dados"; chmod 700 "$home_dados"

printf '\n\033[1;32m== Open Finance pelo Meu Pluggy\033[0m\n'
echo "Você vai precisar do dashboard.pluggy.ai aberto (aba Aplicação e lista de conexões)."
echo
read -r -p "Client ID: " client_id
read -r -s -p "Client Secret (não aparece enquanto digita): " client_secret; echo
echo
echo "Agora cole o ID de cada conexão (Item ID), um por linha. Ele está na lista de conexões do Dashboard."
echo "Quando terminar, aperte Enter numa linha vazia."
itens=()
while true; do
  read -r -p "Item ID $(( ${#itens[@]} + 1 )): " item
  [ -z "$item" ] && break
  itens+=("$item")
done
[ -n "$client_id" ] && [ -n "$client_secret" ] && [ "${#itens[@]}" -gt 0 ] || { echo "Faltou o Client ID, o Secret ou pelo menos um Item ID. Nada foi gravado."; exit 1; }

echo
echo "Conferindo a chave na Pluggy…"
PLUGGY_ID="$client_id" PLUGGY_SECRET="$client_secret" PLUGGY_ITENS="$(printf '%s\n' "${itens[@]}")" PLUGGY_ARQ="$arquivo" node -e '
const fs=require("fs");
(async()=>{
  const r=await fetch((process.env.FINAN_PLUGGY_URL||"https://api.pluggy.ai")+"/auth",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({clientId:process.env.PLUGGY_ID,clientSecret:process.env.PLUGGY_SECRET})});
  if(!r.ok){console.error("A Pluggy recusou a chave (HTTP "+r.status+"). Confira o Client ID e o Secret. Nada foi gravado.");process.exit(1);}
  const items=process.env.PLUGGY_ITENS.split("\n").map(s=>s.trim()).filter(Boolean);
  fs.writeFileSync(process.env.PLUGGY_ARQ,JSON.stringify({clientId:process.env.PLUGGY_ID,clientSecret:process.env.PLUGGY_SECRET,items},null,1),{mode:0o600});
  fs.chmodSync(process.env.PLUGGY_ARQ,0o600);
  console.log("Chave conferida e guardada com "+items.length+" conexão(ões).");
})().catch(e=>{console.error("Não consegui falar com a Pluggy: "+e.message);process.exit(1);});
'
unset client_secret
echo
echo "Pronto. No app, abra Agentes e toque em Executar no Agente 2 (Importação)."
echo "Depois disso ele busca sozinho a cada 6 horas enquanto o servidor estiver ligado."
