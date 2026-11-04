# Installation and Upgrade

## Fresh installation
1. Extract the framework ZIP to a stable global folder (for example `%USERPROFILE%\.security-framework\v0.4.1` on Windows or `~/.security-framework/v0.4.1` on macOS/Linux).
2. Keep the framework outside individual application repositories.
3. Ensure Python 3.9+ is available. No third-party Python packages are required by the CLI.
4. Initialize a project with `python security_orchestrator.py init --project <absolute-project-path> --mode full`.
5. Give the coding agent the global `ORCHESTRATOR.md` and `templates/start-audit-agent-prompt.md`.

## Upgrade from v0.3.0
1. Back up the project's entire `security-audit/` folder.
2. Extract v0.4.1 to a new global folder; do not overwrite the only copy of v0.3.0 until you have verified the new package.
3. Point your coding agent to the v0.4.1 `ORCHESTRATOR.md`.
4. Run `python <v0.4.1-folder>/security_orchestrator.py upgrade-state --project <absolute-project-path>`.
5. Confirm the same audit ID and ledger filename remain, 20 active skills are listed, and the old mock slots are retained under `legacy_skills`.
6. Continue the audit. To rerun the updated reconnaissance instructions, use `start-skill --skill reconnaissance --retest`.

## Important
Upgrade modifies only the project's `security-audit/` metadata and generated ledger. It does not modify application source. Keep the backup until you inspect the migration output.


## Upgrade from v0.4.0
1. Back up the project's `security-audit/` folder.
2. Extract v0.4.1 to a new global folder.
3. Run `python security_orchestrator.py upgrade-state --project <absolute-project-path>`.
4. Run `coverage` and confirm discovery/security-control totals are separate. Existing execution JSON and ledgers are preserved; legacy executions are marked `legacy_agent_reported_unclassified` because their execution mode cannot be proven retroactively.
5. New agent results must include `execution_mode`, `check_type`, `finding_type` for findings, and timezone-aware `completed_at`.
