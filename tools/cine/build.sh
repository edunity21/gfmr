#!/bin/sh
# 시범 장면 스크립트를 한 파일로 묶는다(three.js에서 쓰는 부분만)
cd /home/claude/gfmr-src/cine && npx esbuild src/cine.js --bundle --minify --format=esm --target=es2020 --loader:.json=json --outfile=/home/claude/gfmr/assets/cine.js --log-level=warning && ls -la /home/claude/gfmr/assets/cine.js | awk '{print "cine.js", $5}'
