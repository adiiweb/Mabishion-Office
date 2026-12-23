# Mabishion Universal Workflow

This is a separate, browser-first starter based on the workflow in Office v3, not a replacement, migration, or backup of the live Office. It contains no existing business data, credentials, deployments or native marketplace OAuth connections.

## 1. Open it

Unzip and open **Mabishion-Workflow.html** in a desktop browser. No install, internet, AI account or API key is required for manual workflow mode. The app keeps one active record in your browser; export JSON for a durable backup and before resetting. File-based browser storage can vary, so verify it before relying on it. Browser controls guide a solo owner; they are not a production identity or permissions system.

A specialist stage exports an editable Markdown handoff for any AI/agent that accepts text. Copy its result back for review. Research, Planner, Builder/Codex, independent QA and Marketing are separate roles. The founder personally records selection, plan approval, acceptance and launch review. AI responses do not advance stages. A moved project imports title and research into a new project ID, not the old approvals.

**Workflow:** Research → selection → versioned plan → build approval → private build → independent QA → founder acceptance → marketing draft → launch review. Design can hand an approved specification to Builder; Mickii can coordinate but doesn't replace the specialist or owner. DevEngManager is a Builder instruction reference, not a new runtime.

## 2. Optional local or hosted AI

For the model bridge, run the supplied dependency-free Node.js server on the computer that can reach the model, then open **http://127.0.0.1:8787/** in that computer's browser:

    node server.mjs

Use Node.js 22+ and an already-running Ollama with a downloaded model. In the web UI choose **Local Ollama** and enter the exact installed model name. The starter contacts loopback; don't select a cloud model alias. A local Ollama backend is still a local service, but everyday use is through the browser. A closed-browser cloud AI can use the Markdown route without an API key.

For an explicitly approved compatible provider, configure **MODEL_CHAT_URL** (the full Chat Completions endpoint) and, where required, **MODEL_API_KEY** in the server environment. A compatible model may run locally or with a hosted provider. The server accepts a non-streaming text response only; tool calls, autonomous execution, multimodal inputs and provider-specific APIs are not integrated. Some models require another adapter. Verify usage costs and privacy before sending any project data. The UI asks before sending title and recorded text. Keys are never included in the browser or portable exports.

Official references: [Ollama compatible chat](https://docs.ollama.com/api/openai-chat-completions), [OpenAI Chat API](https://developers.openai.com/api/reference/cli/resources/chat).

The supplied server binds to loopback only. For a later remote workspace, run it in a private cloud workstation and open its browser there. A shared HTTPS deployment needs real owner authentication, access control, private data storage, quota controls and its own approval review; do not expose this server directly.

## 3. Social and marketplace drafts

Built-in destinations: Instagram, Facebook/Meta, X, LinkedIn, YouTube, Gumroad, Etsy, Shopify, Payhip, Whop, and Custom. These are **draft export targets**, not existing connections. After product acceptance and marketing preparation, choose a destination, export JSON, and use the official platform draft editor or an independently authorized connected app. Include only private asset references in the draft; it does not upload the asset or verify who can access it. Do not call release review a live approval on a different system.

For a custom platform or connected-app bridge, implement the private draft receiver described in **CONNECTOR-CONTRACT.md**, review permissions for the exact asset/account, then configure the approved channel. A channel without a confirmed safe draft action stays manual. You can also map a custom platform as a reusable destination label without any account setup.

No publish, schedule, checkout, payment, fulfillment, store or social API endpoint is built into this starter. The separate Office v3 and its Gumroad draft were not edited.

## Verification

Run `node --test workflow.test.mjs smoke.test.mjs`. The 9 checks cover stage order, founder gating, invalidation, portable draft packets, UI serving, model calls with a local fixture, wrong-origin rejection, unconfigured relay and the absent publish endpoint. Real models/accounts and hosted/browser interaction were not tested. Rebuild the single-file HTML from source with `node make-html.mjs`.
