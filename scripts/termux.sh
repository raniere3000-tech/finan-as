#!/usr/bin/env bash
set -euo pipefail
umask 077
FINAN_PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$FINAN_PROJECT_DIR"
check_runtime() {
  command -v node >/dev/null || { echo 'Instale um runtime Node.js 24 ou superior para o Finan-as.' >&2; exit 1; }
  node -e 'if(Number(process.versions.node.split(".")[0])<24)throw Error("Node.js 24 ou superior é necessário. Não altere o runtime do EstúdioClip; use um runtime separado quando necessário."); const {DatabaseSync}=require("node:sqlite"); const db=new DatabaseSync(":memory:");db.exec("SELECT 1");db.close(); const c=require("node:crypto");const key=c.randomBytes(32),iv=c.randomBytes(12),cipher=c.createCipheriv("aes-256-gcm",key,iv);const data=Buffer.concat([cipher.update("sintetico"),cipher.final()]);const d=c.createDecipheriv("aes-256-gcm",key,iv);d.setAuthTag(cipher.getAuthTag());if(Buffer.concat([d.update(data),d.final()]).toString()!=="sintetico")throw Error("Criptografia indisponível");'
  case "${FINAN_HOME:-$HOME/.finan-as}" in /storage/*|/sdcard/*) echo 'Use um diretório privado do Termux para o cofre, fora do armazenamento compartilhado.' >&2; exit 1;; esac
}
case "${1:-check}" in
  check) check_runtime; echo 'Runtime, SQLite e AES-GCM disponíveis. O teste no aparelho ainda deve medir recursos, suspensão e coexistência.' ;;
  install)
    check_runtime
    command -v python3 >/dev/null || { echo 'Python 3 é necessário para gerar a interface.' >&2; exit 1; }
    npm install --omit=dev --ignore-scripts --no-audit --no-fund
    python3 build.py
    node -e 'const v=require("./server/store.cjs");v.setup();const s=v.openStore(require("./server/engine.cjs").initial);s.close();console.log("Cofre privado preparado; nenhuma integração foi ativada.")'
    ;;
  test) check_runtime; command -v openssl >/dev/null || { echo "Instale OpenSSL CLI: pkg install openssl-tool" >&2; exit 1; }; exec npm run test:termux ;;
  global-backup) check_runtime; shift; exec node server/global-backup.cjs "$@" ;;
  profiles) check_runtime; shift; exec node server/profile-recovery.cjs "$@" ;;
  security) check_runtime; shift; exec node server/security.cjs "$@" ;;
  tunnel) check_runtime; shift; exec node server/tunnel.cjs "$@" ;;
  start|stop|status|backup|restore) check_runtime; exec node server/manage.cjs "$@" ;;
  *) echo 'Use check, install, start, stop, status, backup CAMINHO ou restore CAMINHO --confirm.' >&2; exit 1 ;;
esac
