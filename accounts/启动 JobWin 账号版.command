#!/bin/zsh
cd "$(dirname "$0")" || exit 1
if [[ -f "./server.py" ]]; then
  exec /usr/bin/python3 ./server.py --open
else
  exec /usr/bin/python3 "./JobWin-账号服务/server.py" --open
fi
