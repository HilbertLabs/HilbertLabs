#!/bin/sh
set -eu
mkdir -p dist
cp public/* dist/
if [ ! -f runs.json ]; then
 node -e "const fs=require('fs');fs.writeFileSync('runs.json',require('zlib').gunzipSync(Buffer.from(fs.readFileSync('traces.b64','utf8'),'base64')))"
fi
node verify.cjs
node test.mjs
node chain-test.mjs
node matrix-test.mjs
node pulse-test.cjs
node analysis-test.mjs
node flywheel-test.mjs
npx esbuild worker.mjs --bundle --outfile=dist/compute-worker.js --minify
npx esbuild app.jsx --bundle --outfile=dist/app.js --minify --loader:.woff2=file --define:process.env.NODE_ENV='"production"'
