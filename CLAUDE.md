# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A static educational portal ("Portal de Jogos Educacionais - Escola Estadual") with two math mini-games, built in vanilla HTML/CSS/JS with no build tooling and no external dependencies. Hosted on GitHub Pages at https://escolaeducars.github.io/EscolaEstadual/.

## Running locally

There is no build step. Any of these work:

```bash
# Just open it
start index.html   # Windows

# Or serve it (needed if a browser blocks local script/file access)
python -m http.server 8000
# or
npx http-server
```

There are no package.json, test suite, or linter configured in this repo.

## Architecture

### Shared profile/ranking/accounts (`shared/storage.js`)
- Global module attached to `window.Storage` (no ES modules, no build) — loaded via `<script>` on the root `index.html` and on both games, always *before* that page's own script.
- Two separate localStorage concerns, don't conflate them:
  - **Accounts** (`localStorage['jm_contas']`, an array): created by `Storage.registrar(dados)` (includes `senha`, rejects duplicate `nome` case-insensitively), checked by `Storage.login(nome, senha)`. This is the only place `senha` is ever stored.
  - **Current session** (`localStorage['jm_player']`, a single object: `nome`, `serie`, `escola`, `cidade`, `estado` — **no `senha`**): set by `registrar`/`login` on success, read via `Storage.getJogador()`, cleared via `Storage.limparJogador()`.
- `Storage.exigirJogador()` is the access guard: if no active session exists it redirects to `../index.html` and returns `false`. Both games call this at the very top of their script (before building any UI) — if you add a new game page, it must do the same or it'll be reachable without logging in.
- Rankings are per-game lists at `localStorage['jm_ranking_<jogo>']` (`jogo` is `'balao'` or `'quiz'`), capped at the top 20 by score. `Storage.salvarPontuacao(jogo, pontuacao, extra)` snapshots the *current* session profile into the ranking entry (so historical entries don't change if the player's profile is later edited) merged with whatever `extra` fields the caller passes (e.g. `{ fase, tempoMedio }` for Balões, `{ acertos, nivel }` for Quiz). `Storage.getRanking(jogo)` returns the sorted array for display.
- `shared/storage.js` also exports `UF_BRASIL` (the 27 state sigla/name pairs) for populating the state `<select>`.
- The password check is a plain string compare against `localStorage` — there's no backend and no hashing. Fine for this classroom/local-only use case, but don't treat it as real auth (don't reuse this pattern anywhere security actually matters).

### Root portal (`index.html`)
- Single page, no routing. `#conteudo-oculto` (game cards + ranking) is **always visible**, logged in or not — it's a public preview, not gated. Only "Jogar" is gated: clicking it checks `Storage.getJogador()` and either navigates straight to the game or opens the auth modal (see below) at `painel-escolha`.
- Header has two mutually-exclusive regions toggled by login state: `#auth-buttons` (Logar / Cadastrar buttons, shown when logged out) and `#info-jogador` (name/school + "Trocar Jogador", shown when logged in). Don't add a third state — `renderizarPagina()` is the single place that decides which one shows.
- `#overlay-auth` is a modal hidden by default (not auto-shown on load, unlike the previous iteration) with three panels toggled via `.hidden` + `mostrarPainelAuth(id)`: `#painel-escolha` (Logar/Cadastrar hub, only reachable by clicking "Jogar" while logged out), `#painel-cadastro` (registration form, includes `senha`), `#painel-login` (nome + senha). Entry points: header buttons call `abrirAuth(painel)` to jump straight to cadastro/login; the "Jogar" buttons and a small cross-link in each form (`[data-ir-login]` / `[data-ir-cadastro]`) go through `mostrarPainelAuth`. `#btn-fechar-modal` (✕) is the only way to fully close the modal from any panel — `[data-voltar]` just steps back to `painel-escolha`, it doesn't close.
- Submitting cadastro calls `Storage.registrar(...)`; submitting login calls `Storage.login(...)`. Both return `{ ok, erro? }` — on failure the form stays open and the error renders into `#erro-cadastro` / `#erro-login` without a page reload. On success `renderizarPagina()` closes the modal and switches the header to `#info-jogador`.
- Ranking section is tab-toggled between `'quiz'` and `'balao'` (plain DOM, no framework) — `renderizarRanking()` re-reads `Storage.getRanking(abaAtiva)` on every tab switch, regardless of login state (it's part of the public preview too).

### Game 1 — Balões (`jogoBalao/`)
- `index.html` is intentionally a near-empty shell: a single `#game-app` mount point. All DOM is injected by `BalloonGame` in `baloes.js` (the file comment calls this out explicitly — don't add markup/text back into the HTML). `../shared/storage.js` is loaded before `baloes.js`.
- `window.onload` guards with `Storage.exigirJogador()` before constructing `BalloonGame` — if there's no profile, it redirects and the class never initializes.
- `BalloonGame` is a single stateful class driving the whole game loop:
  - `getSafeUserName()` reads the display name from `Storage.getJogador().nome` (falls back to `'Estudante'`).
  - `expressionQueue` holds up to 5 active math expressions; balloons spawn with either a correct or offset-but-non-negative value and must be matched by click to an entry in the queue.
  - Difficulty scales with `this.phase` (spawn rate `2000 - phase*150`ms, expression rate `7000 - phase*500`ms, fall speed `1.3 + phase*0.4`), advancing every 5 hits.
  - Game over triggers after `maxErrors` (3) wrong clicks; `saveRanking()` calls `Storage.salvarPontuacao('balao', this.score, { fase, tempoMedio })` at that point. The in-game sidebar ranking widget (`renderRanking()`) reads back via `Storage.getRanking('balao')` and only shows name+score — the full table (with série/escola/cidade) lives on the portal.
  - `setupSecurity()` is an anti-cheat: `window.onblur` and `visibilitychange` auto-pause the game.
  - All `setInterval` timers (spawn, queue, per-balloon animation) are tracked in `this.timers` and must be cleared via `clearGameplay()` — if you add new timers, register/clear them the same way or they'll leak across restarts.
  - The game-over overlay's "VOLTAR AO PORTAL" button navigates to `../index.html`.

### Game 2 — Quiz (`jogoQuiz/`)
- Simpler, function-based (no class) script in `quiz.js`, unlike the OOP structure of `baloes.js`. The whole file body is wrapped in `if (Storage.exigirJogador()) { ... }` — if there's no profile, none of the game functions are even defined and the page has already redirected.
- Runs as a **60-second timed round** (not infinite): `iniciarJogo(nivel)` starts a 1s `setInterval` counting down `tempoRestante` from `DURACAO_RODADA` (60); reaching 0 calls `finalizarRodada()`.
- Three difficulty levels (`facil`/`medio`/`dificil`) map to addition/subtraction/multiplication with different number ranges — see `gerarPergunta()`. Correct answers award `PONTOS_POR_NIVEL[nivel]` (10/15/20) and immediately generate the next question (small `setTimeout` for feedback, no `location.reload()`).
- Answer interaction is native HTML5 drag-and-drop (`draggable`, `ondragstart`/`ondrop`/`ondragover`), not click-based like the balloon game. Wrong answers just reset the drop zone, no penalty, unlimited retries per question.
- `finalizarRodada()` stops the timer, calls `Storage.salvarPontuacao('quiz', pontuacao, { acertos, nivel })`, and shows `#overlay-resultado` with "JOGAR NOVAMENTE" (back to the difficulty picker) / "VOLTAR AO PORTAL" (`../index.html`).

### Conventions to preserve
- No frameworks, no bundler, no transpilation — keep additions as plain ES5/ES6 vanilla JS/CSS/HTML.
- UI strings and comments are in Portuguese (pt-br); keep new UI text consistent with that.
- `localStorage` keys use the `jm_` prefix (`jm_player`, `jm_ranking_<jogo>`) via `shared/storage.js` — don't read/write them directly from a game script; go through `Storage.*` so the schema stays in one place. A page that needs the current player or needs to persist a score should load `shared/storage.js` and call `exigirJogador()` / `salvarPontuacao()` rather than re-implementing localStorage access.
