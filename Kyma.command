#!/bin/bash
# Ανοίγει το Kyma στον browser. Άσε το παράθυρο ανοιχτό όσο ακούς.
cd "$(dirname "$0")" || exit 1
if curl -s -m 2 http://localhost:8765/ | grep -q Kyma; then open "http://localhost:8765"; exit 0; fi
( sleep 1; open "http://localhost:8765" ) &
exec python3 -m http.server 8765 --bind 127.0.0.1
