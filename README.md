# Max Note MVP (static, local-first)

Open `index.html` or deploy the directory as a static website. Requires no dependencies or server.

Features: capture tasks, edit title/priority/due/next step, manually change status, select up to three focus tasks, view three explainable suggestions, write a daily reflection, export/import JSON backup. The suggestions are **rules, not AI**; no bot/agent tasks run.

**Privacy and limitations:** task text is saved in browser `localStorage` only for the current origin and browser. This version has no login or device sync. Export the JSON backup before switching phone/browser/domain or clearing storage; backup includes private task text. `file://` and `https://...` origins have different storage. A failure to read browser storage blocks writes until the underlying data is addressed.

Tests: `node test.js` (core checks). Static JS syntax checked with `node --check`. Browser/device interaction on iOS still requires user testing.

Publishing: this directory is prepared for a dedicated GitHub repository, preferably **private** because it documents a personal workflow. GitHub Actions runs syntax checks and 10 core tests on each push or PR. Deploy the repository as a static Vercel project (framework: Other; root: repository root), or open `index.html` locally. The existing `max-note-daily.vercel.app` site was initially deployed separately, not yet linked to GitHub; linking or redeploying must be verified after the repository is created.

Roadmap (not implemented): secure authenticated cross-device sync and optional AI suggestions based on real task data. Speech recognition and Siri Shortcut are later considerations.

## Themes and end-of-day review

In **Giao diện** pick one of five visual themes (Mộc xanh, Biển xanh, Nắng ấm, Tím nhẹ, Đêm sâu) and either Thoáng or Gọn density. Preferences are kept in a **separate browser-only key** `max-note-appearance-v1` and never modify `max-note-mvp-v1` task data. Theme links like `/?theme=dem&density=compact` apply a known preset, then remove the query to avoid reverting future manual choices.

The **Review** tab now summarizes real current task counts (open, selected, overdue, blocked, done total) and shows an editable-via-reflection, **read-only prompt preview**. Only pressing **Sao chép bản review để hỏi AI** copies task information to the clipboard; no AI model is called and nothing is uploaded. Before pasting in any AI service, review the preview for private work/client details. The task storage schema is unchanged; no new dependency or server is used.

Validation: `node --check logic.js`, `node --check appearance.js`, `node --check test.js`, `node test.js` (21 assertions), browser harness for theme switching/persistence and task/review reload at 390px and 320px. Real iOS/Safari/touch still requires device QA.

## Daily Workflow P0 (2026-11-12)

- Morning: pick up to three tasks on **Hôm nay**. Focus selection expires the next calendar day in Vietnam (the tasks do not disappear). If migrating from an older backup without `focusDate`, current focus is preserved on first use and dated today.
- Evening: switch tasks to Done and open **Review**. “Xong hôm nay” counts only tasks explicitly marked Done since this update, using the optional `completedAt` timestamp in Vietnam's timezone. Older Done tasks without that timestamp are still included in the **total Done** count but not falsely attributed to today. Reopening a Done task removes its completedAt; marking Done again creates a new completion timestamp.
- Backups remain version 1 and old files are accepted, with optional `focusDate` and `completedAt`. Existing task text, projects, due dates and reflections are unchanged. Same storage key (`max-note-mvp-v1`), domain and local-first behavior.
- `node test.js` covers migration, day rollover, timezone boundary, Done/reopen transitions, summary accuracy and backup round trip.
- Still no server, login, automatic AI execution, voice, or cross-device sync. Test on actual iPhone/Safari before considering P0 entirely signed off.
## AI Duo (local only)

`duo.html` (Cozy 16-bit look) has work folders, each with a group channel (both AIs answer at once), private ChatGPT and Claude channels, per-folder roles, and "Giao nhiệm vụ" (the first AI does its role, the second picks up its result). A folder can link one Max Note task; the linked task and the Vườn focus timer are read (never written) and sent as context. It calls the `claude` and `codex` CLIs installed on your machine, so it only works through the local server (Node 24+; `import.meta.main` starts it), not on the Vercel site:

```
node duo-server.mjs   # then open http://127.0.0.1:8787/duo.html
```

The server listens on 127.0.0.1 only, serves this folder (dotfiles blocked) and runs both CLIs read-only inside this folder (codex `--sandbox read-only`; claude with write, shell and web tools denied and `.env*`/backup JSON unreadable) so they can read AGENTS.md, docs and code. Codex can still read any file here, so keep secrets and task backups out of this folder.

"Cho phép sửa file" on a mission lets only the second agent edit, in a per-folder git worktree at `../max-note-duo-worktrees/<folder>` on branch `duo/<folder>`, branched from the last commit (uncommitted work is not visible). Claude gets `acceptEdits` with shell and web denied; codex gets `--sandbox workspace-write` (it cannot be stopped from running commands, only from writing outside the worktree). Duo commits the edits on that branch; review with "Xem thay đổi", then `git merge duo/<folder>` yourself. Deleting a Duo folder leaves its worktree and branch; remove them with `git worktree remove` and `git branch -D`. Whatever you type, including a pasted Review, is sent to Anthropic and OpenAI through those CLIs. Folders, chats and missions are saved only in this browser under localStorage `max-note-duo-v1`. Check: `node scripts/duo.test.mjs`.

**Context Bridge** (card "05 / Context Bridge"): import Markdown, TXT or a ChatGPT `conversations*.json` from the official export (Settings › Data controls › Export, unzip first). The JSON is parsed in the browser only; you pick one conversation, preview it, and only its active branch (visible user/assistant text) is uploaded. Documents are stored per Duo folder in `../max-note-duo-context/<folder-id>/` (outside the repo and worktrees, so the CLIs' working folders never contain them) with a `manifest.json` (id, source, sha256, bytes, approved, updatedAt). Before storing, API keys, tokens, private keys, connection strings and `password=`-style values are replaced by `[ĐÃ ẨN: kind]`; `.env`, key, credential and Max Note backup files are refused, as are binary files and documents over 512 KB. Each turn sends only the most relevant chunks (keyword ranking, ≤6 chunks / 6000 characters) of the ticked documents, fenced as untrusted data, plus the last 6 chat messages and up to 4 older relevant ones; never the whole history. "Xem trước đoạn sẽ gửi" shows exactly what would be attached, and "📎 Lưu vào context" on an answer shares it with the other agent. A document edited outside Duo (hash mismatch) is skipped. The server rejects requests whose Host/Origin is not `127.0.0.1`/`localhost` and bodies over 2 MB. Limit: codex's read-only sandbox can still read the context folder by absolute path if asked to; nothing in the prompt points it there. Port override for testing: `DUO_PORT=8799`.
