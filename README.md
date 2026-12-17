# Hilbert Labs

An interactive lab for exploring how transaction order affects Solana transfers and how to check a matrix product without repeating the full multiplication.

## Run locally

Use Node.js 24 and npm. From the repository root, run

```sh
npm ci
npm run build
npx --yes serve dist
```

Open the printed localhost URL. The build unpacks the bundled traces, runs six verification and test scripts, then bundles the React application and compute worker with esbuild. Local exploration and matrix checks work offline after installation. Static hosting alone does not serve the functions in `api/`.

## Architecture and verification

### Solana execution and Merkle DAGs

The React Flow explorer renders states computed by `engine.mjs`. Each edge processes a transfer. Histories converge when their processed transaction masks and balances agree. Partial order reduction groups independent interleavings and preserves their multiplicities.

Each state commits to its mask, balances and outgoing edges with SHA-256. Each edge includes a transaction index, success flag, compute units and child hash. The root binds the initial state hash to the input and weight. Receipt verification rebuilds the graph and compares the canonical receipt. This checks consistency with the local transfer model. It cannot establish mainnet inclusion or validate arbitrary programs.

Run `npm run generate` and `node transitions.mjs` to regenerate the LiteSVM fixtures. Run `node verify.cjs` and `node test.mjs` to check traces, exhaustive comparisons and receipt integrity.

### Matrix computation and Freivalds verification

Open `/#compute` to compare a reference run with row partitions processed by Web Workers. For a proposed product C = AB modulo 65521, the verifier checks A(Br) = Cr for an all-ones vector and then independent random binary vectors. Each projection costs quadratic work. A mismatch proves an error. A passing result offers probabilistic assurance for a fixed product. Inject a fault to exercise rejection.

The downloadable matrix contains row-major Uint16 values. Anchoring commits only to the SHA-256 digest of the output bytes. Timings and hardware remain unverified.

### Mainnet and telemetry

Use a Vercel-compatible function runtime for the API routes. Optionally set SOLANA_RPC_URL on the server. The chain endpoint reads RPC data and estimates fees. The connected wallet approves and broadcasts real mainnet payments or Memo transactions. File hashing stays in the browser. Inspection checks successful finalized transactions for a matching top-level Memo. A digest establishes publication only.

The pulse endpoint aggregates block metadata and performance samples over separate windows. Provider probes measure server-to-RPC latency. The test suite executes signed transactions locally in LiteSVM.

### AI integrations

The analysis picker captures a graph, matrix receipt or network sample and generates a Node.js script. Review the snapshot before sharing it with a provider. Run the script separately with the environment variable shown for Gemini, Claude, DeepSeek, Mistral, Groq, Cerebras or Hugging Face. The Codex option requires an installed and authenticated SDK. Provider tests use mocks.

## License and attribution

Project code is distributed under the [ISC license](LICENSE). Third-party fonts and marks retain their respective terms. Font notices are included in `public/`.

## Resource artwork
The resource links point to independent projects. Their marks are sourced from:
- https://huggingface.co/front/assets/huggingface_logo-noborder.svg
- https://raw.githubusercontent.com/jax-ml/jax/main/images/jax_logo.svg
- https://onnx.ai/images/icon/icon-ONNX-logo.svg
- https://raw.githubusercontent.com/WebAssembly/web-assembly-logo/main/dist/icon/web-assembly-icon.svg

The RPC selector pins block telemetry to a specific provider. Auto uses server-side failover. Slot probes measure Vercel-to-RPC response times independently. Wallet transactions use the selected injected provider only. Marks in logos.json are sourced from solana-labs/token-list (SOL), publicnode.com/favicon.ico, tatum.io (site favicon), phantom.com/_web_platform_assets/favicon-96x96.png, www.solflare.com/wp-content/themes/solflare-web-2024/static/ui/favicon/favicon-96x96.png and backpack.app/favicon.ico.
AI API and SDK directory uses the Gemini website sparkle, OpenAI favicon for Codex SDK, and documentation or product favicons from claude.ai, api-docs.deepseek.com, docs.mistral.ai, console.groq.com and inference-docs.cerebras.ai. Documentation links do not execute remote inference. Instrument Sans Variable Latin from @fontsource-variable/instrument-sans is embedded locally under the SIL Open Font License in public/InstrumentSans-LICENSE.txt.

## Holder Flywheel

Open /#flywheel and connect a wallet holding any positive balance of PNqkuM4Jfapci6AE2x3uwezbotgfG9HJU4rAcryGsvm. The read-only API aggregates finalized SPL balances across the owner's token accounts for this mint. The browser checks again every minute.

Three daily challenges rotate at midnight UTC. Identify the altered wallet or confirm an intact leaf. The verifier reconstructs the SHA-256 commitment before awarding 100 points per unique correct challenge. At 100 points, export the candidate proof. At 200, compare bit differences across all four paths. The public Merkle explorer remains free.

This is a local educational feature. Wallet connection does not cryptographically authenticate the user. Browser scores are editable, non-transferable, and unsuitable for payouts or access to secrets. No funds move. Tests run with node flywheel-test.mjs.
