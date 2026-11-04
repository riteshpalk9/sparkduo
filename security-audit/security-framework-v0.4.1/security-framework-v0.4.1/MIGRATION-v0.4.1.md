# Migration notes: v0.4.0 → v0.4.1

1. Back up the project's complete `security-audit/` folder.
2. Install v0.4.1 in a new global framework directory.
3. Run `python security_orchestrator.py upgrade-state --project <project-root>`.
4. The migration preserves audit ID, ledger filename, prior executions, findings and history. It updates the active framework version and skill registry metadata.
5. Old results receive `legacy_agent_reported_unclassified` when their execution mode was not captured by v0.4.0. Their historical timestamps are preserved as supplied and are not silently rewritten.
6. New results require explicit `execution_mode`, check `check_type`, `finding_type: vulnerability` on findings and timezone-aware `completed_at`.
7. Run `coverage` and inspect the new `Check outcomes by type` ledger section.

The migration cannot retrospectively prove whether a prior agent run used a real AI agent or a synthetic fixture. It labels those records as legacy/unclassified rather than guessing.
