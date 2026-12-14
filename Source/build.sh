#!/bin/sh
# Bundle src/ -> www/game.js (ES2018 / Chrome 61 compatible). Needs esbuild (npm i) or ESBUILD=/path/to/esbuild
ESB=${ESBUILD:-./node_modules/.bin/esbuild}
$ESB src/main.js --bundle --minify --target=chrome61 --format=iife --legal-comments=none --outfile=www/game.js
