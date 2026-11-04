#!/usr/bin/env python3
"""Standard-library-only state and reporting utility for agent-driven security audits."""
from __future__ import annotations
import argparse, json, os, re, sys, uuid, shutil
from datetime import datetime, timezone, timedelta
from pathlib import Path

FRAMEWORK_ROOT = Path(__file__).resolve().parent
REGISTRY_PATH = FRAMEWORK_ROOT / "registry" / "skills.json"

def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def parse_agent_timestamp(value):
    """Parse timezone-aware ISO-8601 and normalize to UTC Z; reject naive/future clocks."""
    if not isinstance(value, str) or not value.strip():
        raise ValueError("completed_at must be an ISO-8601 timestamp with an explicit timezone")
    raw = value.strip()
    try:
        parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError("completed_at must be valid ISO-8601 (example: 2026-11-01T04:10:00+05:30)") from exc
    if parsed.tzinfo is None or parsed.utcoffset() is None:
        raise ValueError("completed_at has no timezone. Include Z for UTC or an explicit offset such as +05:30")
    parsed = parsed.astimezone(timezone.utc)
    current = datetime.now(timezone.utc)
    if parsed > current + timedelta(minutes=10):
        raise ValueError("completed_at is more than 10 minutes in the future. If this is local time, include the correct timezone offset (for example +05:30), not Z")
    return parsed.isoformat(timespec="seconds").replace("+00:00", "Z")


def evidence_path_is_excluded(rel):
    parts = [part.lower() for part in rel.parts]
    name = rel.name.lower()
    excluded_dirs = {".git", "node_modules", "vendor", "dist", "build", "coverage", ".next", ".nuxt", ".venv", "venv", "__pycache__", "security-audit", ".cache"}
    if any(part in excluded_dirs for part in parts):
        return True
    if name == "data-store.json" or name.endswith((".sqlite", ".sqlite3", ".db", ".db3", ".dump", ".bak")):
        return True
    if name.startswith(".env") or name in {"id_rsa", "id_ed25519", "credentials", "secrets.json", "service-account.json"}:
        return True
    if rel.suffix.lower() in {".pem", ".key", ".p12", ".pfx", ".jks", ".keystore"}:
        return True
    if any(token in name for token in ("prod-dump", "production-dump", "customer-data", "database-dump")):
        return True
    return False

def atomic_json(path: Path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    json.loads(tmp.read_text(encoding="utf-8"))
    os.replace(tmp, path)

def load_registry():
    data = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    if not isinstance(data.get("skills"), list):
        raise ValueError("Registry must contain a skills array")
    return data

def detect_stack(root: Path):
    found = []
    manifests = {
        "package.json": "Node.js / JavaScript / TypeScript",
        "pyproject.toml": "Python",
        "requirements.txt": "Python",
        "Pipfile": "Python",
        "Cargo.toml": "Rust",
        "go.mod": "Go",
        "pom.xml": "Java / Maven",
        "build.gradle": "Java / Gradle",
        "Gemfile": "Ruby",
        "composer.json": "PHP",
        "pubspec.yaml": "Dart / Flutter",
        "*.csproj": ".NET / C#",
    }
    for pattern, label in manifests.items():
        if any(root.glob(pattern)):
            if label not in found:
                found.append(label)
    if (root / "Dockerfile").exists() or (root / "docker-compose.yml").exists() or (root / "compose.yaml").exists():
        found.append("Docker / container configuration")
    if (root / "next.config.js").exists() or (root / "next.config.ts").exists():
        found.append("Next.js")
    if (root / "vite.config.js").exists() or (root / "vite.config.ts").exists():
        found.append("Vite")
    return found

def next_ledger_version(audit_dir: Path):
    versions = []
    for p in audit_dir.glob("security_audit_v*.md"):
        m = re.fullmatch(r"security_audit_v(\d+)\.md", p.name)
        if m:
            versions.append(int(m.group(1)))
    return max(versions, default=-1) + 1

def project_name(root):
    return root.name or str(root)

def init_audit(root: Path, mode="full"):
    root = root.expanduser().resolve()
    if not root.is_dir():
        raise ValueError(f"Project root does not exist or is not a directory: {root}")
    audit_dir = root / "security-audit"
    audit_dir.mkdir(parents=True, exist_ok=True)
    state_path = audit_dir / "audit-state.json"
    if state_path.exists():
        existing = json.loads(state_path.read_text(encoding="utf-8"))
        if existing.get("status") not in ("completed", "completed_with_limitations", "failed"):
            raise ValueError(f"An unfinished audit already exists: {existing.get('audit_id')}. Use resume.")
    registry = load_registry()
    version = next_ledger_version(audit_dir)
    audit_id = "audit-" + datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ") + "-" + uuid.uuid4().hex[:8]
    stack = detect_stack(root)
    skills = {}
    for item in registry["skills"]:
        skills[item["id"]] = {
            "name": item["name"], "version": item.get("version", "unknown"),
            "status": "pending", "execution_id": None, "execution_mode": None, "summary": None, "findings": []
        }
    timestamp = now()
    state = {
        "schema_version": "0.1.0",
        "audit_id": audit_id,
        "project": {"name": project_name(root), "root": str(root),
                    "profile_path": "project-profile.md",
                    "technology_stack": stack, "profile_status": "completed"},
        "framework": {"version": (FRAMEWORK_ROOT / "VERSION").read_text().strip(),
                      "skill_versions": {k: v["version"] for k, v in skills.items()}},
        "configuration": {"mode": mode, "scope": "Authorized local source repository; read-only source review. No active testing or remediation.",
                          "authorized_targets": [str(root)],
                          "execution_policy": {"default_execution_mode": "ai_agent_source_review", "active_testing_authorized": False, "remediation_requires_approval": True, "mock_results_count_as_coverage": False},
                          "permissions": {"read_only": True, "remediation": False, "active_testing": False}},
        "status": "created",
        "progress": {"total_skills": len(skills), "completed_skills": 0, "remaining_skills": len(skills)},
        "skills": skills, "findings": [], "remediations": [], "approvals": [],
        "history": [{"at": timestamp, "event": "audit_initialized",
                     "details": f"Initialized audit; AI-agent instruction skills registered; ledger v{version}"}],
        "ledger_path": f"security_audit_v{version}.md",
        "created_at": timestamp, "updated_at": timestamp
    }
    atomic_json(state_path, state)
    profile = [
        "# Project Profile", "", f"- **Project:** {project_name(root)}",
        f"- **Root:** `{root}`", f"- **Audit ID:** `{audit_id}`",
        f"- **Detected stack:** {', '.join(stack) if stack else 'Not detected'}",
        "- **Discovery method:** Basic manifest and configuration filename inspection",
        "- **Limitations:** This is lightweight discovery, not a complete framework/dependency analysis."
    ]
    (audit_dir / "project-profile.md").write_text("\n".join(profile) + "\n", encoding="utf-8")
    (audit_dir / "executions").mkdir(exist_ok=True)
    (audit_dir / "evidence").mkdir(exist_ok=True)
    write_ledger(audit_dir, state)
    print(f"Initialized {audit_id}")
    print(f"Project: {root}")
    print(f"Audit folder: {audit_dir}")
    print(f"Ledger: {audit_dir / state['ledger_path']}")
    print(f"Detected stack: {', '.join(stack) if stack else 'Not detected'}")
    print("NOTE: Skills are executed by your AI coding agent; the Python CLI manages state and validation only.")
    return audit_dir

def load_state(audit_dir):
    path = audit_dir / "audit-state.json"
    if not path.exists():
        raise ValueError(f"No audit-state.json found in {audit_dir}. Run init first.")
    return json.loads(path.read_text(encoding="utf-8"))

def save_state(audit_dir, state):
    state["updated_at"] = now()
    atomic_json(audit_dir / "audit-state.json", state)
    write_ledger(audit_dir, state)

def write_ledger(audit_dir, state):
    rows = [
        "# Security Audit Ledger", "",
        f"- **Project:** {state['project']['name']}",
        f"- **Audit ID:** `{state['audit_id']}`",
        f"- **Framework version:** `{state['framework']['version']}`",
        f"- **Ledger:** `{state.get('ledger_path', 'unknown')}`",
        f"- **Status:** `{state['status']}`",
        f"- **Created:** {state['created_at']}",
        f"- **Updated:** {state['updated_at']}",
        f"- **Scope:** {state.get('configuration', {}).get('scope', 'Not specified')}",
        f"- **Mode:** {state.get('configuration', {}).get('mode', 'Not specified')}", "",
        "## Project technology stack", "",
        *([f"- {x}" for x in state['project'].get('technology_stack', [])] or ["- Not detected"]),
        "", "## Skill execution status", "",
        "| Skill | Type | Status | Execution mode | Checks | Findings |",
        "|---|---|---|---|---:|---:|"
    ]
    for sid, skill in state["skills"].items():
        summary = skill.get("summary") or {}
        registry_item = next((x for x in load_registry()["skills"] if x["id"] == sid), {})
        rows.append(f"| {sid} | {registry_item.get('check_type', 'unknown')} | {skill['status']} | {skill.get('execution_mode') or '—'} | {summary.get('total', 0)} | {len(skill.get('findings', []))} |")
    rows += ["", "## Check outcomes by type", "", "| Check type | Passed | Failed | Inconclusive | Not tested | Blocked | Not applicable |", "|---|---:|---:|---:|---:|---:|---:|"]
    registry_by_id = {x["id"]: x for x in load_registry()["skills"]}
    for check_type in ("discovery", "risk_assessment", "security_control"):
        relevant = [slot for sid, slot in state.get("skills", {}).items() if registry_by_id.get(sid, {}).get("check_type") == check_type]
        totals = {k: sum(int((slot.get("summary") or {}).get(k, 0)) for slot in relevant) for k in ("passed", "failed", "inconclusive", "not_tested", "blocked", "not_applicable")}
        rows.append("| " + check_type + " | " + " | ".join(str(totals[k]) for k in ("passed", "failed", "inconclusive", "not_tested", "blocked", "not_applicable")) + " |")
    rows += ["", "## Findings", ""]
    if not state["findings"]:
        rows.append("No findings recorded.")
    else:
        for f in state["findings"]:
            rows += [f"### {f.get('finding_id')} — {f.get('title')}",
                     f"- Severity: {f.get('severity', 'unknown')}",
                     f"- Confidence: {f.get('confidence', 'unknown')}",
                     f"- Status: {f.get('status', 'open')}",
                     f"- Asset: `{f.get('affected_asset', 'unknown')}`",
                     f"- Description: {f.get('description', '')}",
                     f"- Evidence: {'; '.join((e.get('file', 'unknown') + (f":{e.get('line_start')}" if e.get('line_start') else '')) if isinstance(e, dict) else str(e) for e in f.get('evidence', []))}", ""]
    rows += ["## Execution history", ""]
    for event in state.get("history", []):
        rows.append(f"- {event.get('at')}: **{event.get('event')}** — {event.get('details', '')}")
    rows += ["", "> This ledger is a project-local record. A clean or partial result is not a guarantee that the application is secure.", ""]
    target = audit_dir / state["ledger_path"]
    target.write_text("\n".join(rows), encoding="utf-8")

def resume_audit(audit_dir):
    state = load_state(audit_dir)
    interrupted = []
    for sid, slot in state.get("skills", {}).items():
        if slot.get("status") == "running":
            slot["status"] = "interrupted"
            interrupted.append(sid)
            state["history"].append({"at": now(), "event": "execution_reconciled",
                                     "details": f"{sid} was marked interrupted; rerun with start-skill --retest after reviewing its previous execution."})
    state["status"] = "paused"
    save_state(audit_dir, state)
    print(f"Resumed audit context: {state['audit_id']}")
    print(f"Interrupted skills requiring review: {', '.join(interrupted) if interrupted else 'none'}")
    print("Continue by reviewing pending/interrupted skills and starting the next agent-driven skill.")


def generate_report(audit_dir):
    state = load_state(audit_dir)
    report_dir = audit_dir / "reports"
    report_dir.mkdir(exist_ok=True)
    versions = []
    for p in report_dir.glob("final-report_v*.md"):
        m = re.fullmatch(r"final-report_v(\d+)\.md", p.name)
        if m: versions.append(int(m.group(1)))
    version = max(versions, default=0) + 1
    findings = state.get("findings", [])
    lines = [
        "# Final Security Audit Report", "",
        f"- Project: **{state['project']['name']}**",
        f"- Audit ID: `{state['audit_id']}`",
        f"- Report version: `v{version}`",
        f"- Audit status: `{state['status']}`",
        f"- Scope: {state['configuration']['scope']}", "",
        "## Executive summary", "",
        f"This report contains {len(findings)} recorded finding(s). Results reflect only the skills and checks actually executed; see coverage and limitations below.", "",
        "## Skill coverage", "",
        "| Skill | Type | Status | Execution mode | Checks | Findings |", "|---|---|---|---|---:|---:|"
    ]
    for sid, slot in state.get("skills", {}).items():
        sm = slot.get("summary") or {}
        skill_meta = next((x for x in load_registry()["skills"] if x["id"] == sid), {})
        lines.append(f"| {sid} | {skill_meta.get('check_type', 'unknown')} | {slot.get('status', 'pending')} | {slot.get('execution_mode') or '—'} | {sm.get('total', 0)} | {len(slot.get('findings', []))} |")
    lines += ["", "## Findings", ""]
    if findings:
        for f in findings:
            lines += [f"### {f.get('finding_id')} — {f.get('title')}",
                      f"- Severity: {f.get('severity')}",
                      f"- Confidence: {f.get('confidence')}",
                      f"- Status: {f.get('status')}",
                      f"- Affected asset: `{f.get('affected_asset', 'unknown')}`",
                      f"- Verification: {f.get('verification_method', 'not specified')}",
                      f"- Description: {f.get('description')}",
                      f"- Impact: {f.get('impact', 'Not specified')}",
                      f"- Recommendation: {f.get('recommendation', 'Not specified')}",
                      "- Evidence:"]
            for ev in f.get('evidence', []):
                if isinstance(ev, dict):
                    loc = ev.get('file', 'unknown')
                    if ev.get('line_start') is not None: loc += f":{ev.get('line_start')}-{ev.get('line_end')}"
                    lines.append(f"  - `{loc}` — {ev.get('supports', '')}")
                else:
                    lines.append(f"  - {ev}")
            lines.append("")
    else:
        lines.append("No findings recorded.")
    lines += ["### Check outcomes by type", "", "| Check type | Passed | Failed | Inconclusive | Not tested | Blocked | Not applicable |", "|---|---:|---:|---:|---:|---:|---:|"]
    registry_by_id = {x["id"]: x for x in load_registry()["skills"]}
    for check_type in ("discovery", "risk_assessment", "security_control"):
        relevant = [slot for sid, slot in state.get("skills", {}).items() if registry_by_id.get(sid, {}).get("check_type") == check_type]
        totals = {k: sum(int((slot.get("summary") or {}).get(k, 0)) for slot in relevant) for k in ("passed", "failed", "inconclusive", "not_tested", "blocked", "not_applicable")}
        lines.append("| " + check_type + " | " + " | ".join(str(totals[k]) for k in ("passed", "failed", "inconclusive", "not_tested", "blocked", "not_applicable")) + " |")
    lines += ["", "## Coverage and limitations", "",
              "- Skill execution is performed by the configured AI coding agent or explicitly authorized analysis tool; the CLI records and validates submitted results.",
              "- Discovery checks are inventory outcomes and are not security-control passes.",
              "- Mock fixtures are excluded from real audit coverage.",
              "- Unexecuted skills and checks are not considered passed.",
              "- No source code was modified by the orchestrator.",
              "", "## Conclusion", "",
              "This report is a scoped source-review record, not a penetration-test certification or guarantee of security.", ""]
    path = report_dir / f"final-report_v{version}.md"
    path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Generated report: {path}")



def start_skill(audit_dir, skill_id, retest=False):
    state = load_state(audit_dir)
    if skill_id not in state["skills"]:
        raise ValueError(f"Unknown skill in this audit: {skill_id}")
    slot = state["skills"][skill_id]
    registry_item = next((x for x in load_registry()["skills"] if x["id"] == skill_id), None)
    if registry_item is None:
        raise ValueError(f"Skill is not in the active registry: {skill_id}")
    for dependency in registry_item.get("dependencies", []):
        dep_slot = state["skills"].get(dependency, {})
        if dep_slot.get("status") not in {"completed", "completed_with_findings", "not_applicable"}:
            raise ValueError(f"Prerequisite skill '{dependency}' is not complete")
    if slot.get("status") == "running":
        raise ValueError(f"Skill is already marked running with execution_id={slot.get('execution_id')}")
    if slot.get("status") in {"completed", "completed_with_findings", "not_applicable"} and not retest:
        raise ValueError("Skill is already terminal. Use --retest to create a new execution while preserving history.")
    if retest and slot.get("status") in {"pending", "running"}:
        raise ValueError("--retest is only valid for a previously completed/terminal skill")
    execution_id = "exec-" + uuid.uuid4().hex[:12]
    slot["status"] = "running"
    slot["execution_id"] = execution_id
    state["status"] = "running"
    state["history"].append({
        "at": now(), "event": "agent_skill_retest_started" if retest else "agent_skill_started",
        "details": f"{skill_id} assigned execution {execution_id}" + (" (retest)" if retest else "")
    })
    save_state(audit_dir, state)
    print(json.dumps({"audit_id": state["audit_id"], "skill_id": skill_id,
                      "execution_id": execution_id, "status": "running"}, indent=2))


def record_skill_result(audit_dir, result_path):
    state = load_state(audit_dir)
    result_path = Path(result_path).expanduser().resolve()
    if not result_path.is_file():
        raise ValueError(f"Result JSON does not exist: {result_path}")
    output = json.loads(result_path.read_text(encoding="utf-8"))
    required = ["audit_id", "execution_id", "skill_id", "skill_version",
                "execution_status", "summary", "checks", "findings", "limitations", "completed_at"]
    missing = [key for key in required if key not in output]
    if missing:
        raise ValueError(f"Skill result missing required fields: {missing}")
    if output["audit_id"] != state["audit_id"]:
        raise ValueError("Result audit_id does not match the active project audit")
    allowed_execution_modes = {"ai_agent_source_review", "static_analysis_tool", "dynamic_test_authorized", "mock_fixture"}
    if output.get("execution_mode") not in allowed_execution_modes:
        raise ValueError("execution_mode must truthfully identify ai_agent_source_review, static_analysis_tool, dynamic_test_authorized, or mock_fixture")
    normalized_completed_at = parse_agent_timestamp(output["completed_at"])
    output["completed_at"] = normalized_completed_at
    skill_id = output["skill_id"]
    if skill_id not in state["skills"]:
        raise ValueError(f"Skill is not present in this audit's registry snapshot: {skill_id}")
    if output["execution_status"] not in {
        "completed", "completed_with_findings", "blocked", "failed", "requires_manual_verification", "not_applicable"
    }:
        raise ValueError("Unsupported execution_status")
    if not isinstance(output["checks"], list) or not isinstance(output["findings"], list):
        raise ValueError("checks and findings must be arrays")
    registry_item = next((x for x in load_registry()["skills"] if x["id"] == skill_id), None)
    if registry_item is None:
        raise ValueError(f"Skill is not in the active registry: {skill_id}")
    skill_text = (FRAMEWORK_ROOT / registry_item["path"]).read_text(encoding="utf-8")
    expected_ids = set(re.findall(r"^### ([A-Z]+-\d{3}) — ", skill_text, re.M))
    expected_check_type = registry_item.get("check_type", "security_control")
    for check in output["checks"]:
        if check.get("check_type") != expected_check_type:
            raise ValueError(f"Every check for {skill_id} must have check_type={expected_check_type}")
    actual_ids = [c.get("check_id") for c in output["checks"]]
    if len(actual_ids) != len(set(actual_ids)):
        raise ValueError("Duplicate check_id in skill output")
    if set(actual_ids) != expected_ids:
        missing_ids = sorted(expected_ids - set(actual_ids))
        extra_ids = sorted(set(actual_ids) - expected_ids)
        raise ValueError(f"Check ID mismatch; missing={missing_ids}, extra={extra_ids}")
    outcome_keys = {"passed", "failed", "inconclusive", "not_tested", "blocked", "not_applicable"}
    counts = {k: sum(1 for c in output["checks"] if c.get("outcome") == k) for k in outcome_keys}
    if any(c.get("outcome") not in outcome_keys for c in output["checks"]):
        raise ValueError("Invalid check outcome")
    declared = output["summary"]
    if declared.get("total") != len(output["checks"]) or any(declared.get(k) != v for k, v in counts.items()):
        raise ValueError(f"Summary counts do not match checks: expected {counts}")
    if output.get("skill_version") != registry_item.get("version"):
        raise ValueError("Skill version does not match active registry")
    if output["execution_status"] == "not_applicable" and counts["not_applicable"] != len(output["checks"]):
        raise ValueError("A not_applicable skill must mark every check not_applicable")
    if expected_check_type == "security_control" and counts["failed"] and not output["findings"]:
        raise ValueError("Failed security-control checks must be accompanied by at least one concrete vulnerability finding")
    if expected_check_type == "discovery" and output["findings"]:
        raise ValueError("Discovery-only skills must not submit vulnerability findings; record discovery leads in check details/limitations")
    if output["findings"] and output["execution_status"] != "completed_with_findings":
        raise ValueError("Results with findings must use completed_with_findings status")
    if output["execution_status"] == "completed_with_findings" and not output["findings"]:
        raise ValueError("completed_with_findings requires at least one finding")
    for finding in output["findings"]:
        for key in ("finding_id", "finding_type", "title", "severity", "confidence", "status", "affected_asset", "description",
                    "impact", "evidence", "verification_method", "recommendation"):
            if key not in finding:
                raise ValueError(f"Finding missing required field: {key}")
        if finding.get("finding_type") != "vulnerability":
            raise ValueError("Only concrete vulnerabilities belong in findings; use finding_type='vulnerability'")
        if finding.get("severity") not in {"critical", "high", "medium", "low", "informational"}:
            raise ValueError("Finding has invalid severity")
        if finding.get("confidence") not in {"high", "medium", "low"}:
            raise ValueError("Finding has invalid confidence")
        if finding.get("status") not in {"potential", "verified"}:
            raise ValueError("Skill may only submit potential or verified findings")
        related = finding.get("related_check_ids")
        if not isinstance(related, list) or not related or any(cid not in actual_ids for cid in related):
            raise ValueError(f"Finding {finding.get('finding_id')} must reference one or more check IDs from this execution")
        check_outcomes = {c["check_id"]: c["outcome"] for c in output["checks"]}
        if not any(check_outcomes[cid] in {"failed", "inconclusive"} for cid in related):
            raise ValueError(f"Finding {finding.get('finding_id')} must relate to a failed or inconclusive check")
        if not isinstance(finding.get("evidence"), list) or not finding["evidence"]:
            raise ValueError(f"Finding {finding.get('finding_id')} must include evidence")
        for ev in finding["evidence"]:
            if not isinstance(ev, dict) or not ev.get("file") or not ev.get("supports") or not ev.get("snippet") or ev.get("source_type") not in {"source_code", "configuration", "test", "build_output", "runtime_observation", "dependency_advisory"}:
                raise ValueError(f"Finding {finding.get('finding_id')} has incomplete structured evidence or invalid source_type")
            rel = Path(ev["file"])
            if rel.is_absolute() or ".." in rel.parts:
                raise ValueError("Evidence file must be a project-relative path without traversal")
            if evidence_path_is_excluded(rel):
                raise ValueError(f"Evidence path is excluded because it may contain secrets, generated files or stored user data: {ev['file']}")
            evidence_file = Path(state["project"]["root"]) / rel
            if not evidence_file.is_file():
                raise ValueError(f"Evidence file does not exist in project: {ev['file']}")
            project_root = Path(state["project"]["root"]).resolve()
            resolved_evidence = evidence_file.resolve()
            if not resolved_evidence.is_relative_to(project_root):
                raise ValueError(f"Evidence path resolves outside the project root: {ev['file']}")
            if resolved_evidence.stat().st_size > 2_000_000:
                raise ValueError(f"Evidence source is too large for safe line validation (max 2 MB): {ev['file']}")
            snippet = ev.get("snippet", "")
            if len(snippet) > 600:
                raise ValueError("Evidence snippets must be concise (600 characters maximum); redact and shorten the excerpt")
            secret_patterns = [r"-----BEGIN [A-Z ]*PRIVATE KEY-----", r"\bAKIA[0-9A-Z]{16}\b",
                               r"(?i)(password|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*['\"][^'\"]{8,}['\"]",
                               r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b"]
            if any(re.search(pattern, snippet) for pattern in secret_patterns):
                raise ValueError("Evidence snippet appears to contain a secret/token. Redact the value before recording it.")
            if ev.get("line_start") is not None or ev.get("line_end") is not None:
                if not isinstance(ev.get("line_start"), int) or not isinstance(ev.get("line_end"), int) or ev["line_start"] < 1 or ev["line_end"] < ev["line_start"]:
                    raise ValueError("Evidence line range is invalid")
                if ev["line_end"] > len(resolved_evidence.read_text(encoding="utf-8", errors="replace").splitlines()):
                    raise ValueError(f"Evidence line range exceeds file length: {ev['file']}")
    slot = state["skills"][skill_id]
    if not slot.get("execution_id") or slot["execution_id"] != output["execution_id"]:
        raise ValueError("Result execution_id does not match an assigned active execution; run start-skill first")
    slot["execution_id"] = output["execution_id"]
    slot["execution_mode"] = output["execution_mode"]
    slot["version"] = output["skill_version"]
    slot["status"] = output["execution_status"]
    slot["summary"] = output["summary"]
    slot["findings"] = output["findings"]
    if skill_id == "reconnaissance" and isinstance(output.get("discovery"), dict):
        discovery = output["discovery"]
        profile = ["# Project Profile", "", f"- **Project:** {state['project']['name']}",
                   f"- **Root:** `{state['project']['root']}`", f"- **Audit ID:** `{state['audit_id']}`",
                   f"- **Framework version:** `{state['framework']['version']}`", "", "## Technology stack"]
        for key in ("languages", "frameworks", "package_managers", "entry_points", "api_surfaces", "auth_locations", "data_layer_locations", "security_config_locations", "test_capabilities", "notable_paths", "coverage_limitations"):
            vals = discovery.get(key, [])
            profile += ["", f"### {key.replace('_', ' ').title()}"]
            profile += [f"- `{v}`" for v in vals] if vals else ["- Not identified"]
        profile += ["", "> Generated from reconnaissance output. This is discovery context, not a security verdict.", ""]
        (audit_dir / "project-profile.md").write_text("\n".join(profile), encoding="utf-8")
        state["project"]["technology_stack"] = list(dict.fromkeys(discovery.get("languages", []) + discovery.get("frameworks", []) + discovery.get("package_managers", [])))
        state["project"]["profile_status"] = "updated_from_reconnaissance"
    execution_dir = audit_dir / "executions"
    execution_dir.mkdir(exist_ok=True)
    destination = execution_dir / f"{output['execution_id']}.json"
    atomic_json(destination, output)
    evidence_root = audit_dir / "evidence" / output["execution_id"]
    evidence_root.mkdir(parents=True, exist_ok=True)
    for finding in output["findings"]:
        safe_id = re.sub(r"[^A-Za-z0-9._-]+", "-", finding["finding_id"]).strip(".-")[:100] or "finding"
        evidence_path = evidence_root / f"{safe_id}.json"
        evidence_record = {"audit_id": state["audit_id"], "execution_id": output["execution_id"],
                           "skill_id": skill_id, "finding_id": finding["finding_id"],
                           "finding_type": "vulnerability", "evidence": finding["evidence"]}
        atomic_json(evidence_path, evidence_record)
        finding["evidence_refs"] = [str(evidence_path.relative_to(audit_dir)).replace("\\", "/")]
    existing_by_id = {item.get("finding_id"): i for i, item in enumerate(state["findings"])}
    for finding in output["findings"]:
        if finding.get("finding_id") in existing_by_id:
            idx = existing_by_id[finding["finding_id"]]
            prior = state["findings"][idx]
            finding.setdefault("history", prior.get("history", []))
            finding["history"].append({"at": now(), "event": "retested", "execution_id": output["execution_id"]})
            state["findings"][idx] = finding
        else:
            finding["history"] = [{"at": now(), "event": "first_observed", "execution_id": output["execution_id"]}]
            state["findings"].append(finding)
    state["history"].append({
        "at": now(), "event": "agent_skill_result_recorded",
        "details": f"{skill_id} result persisted from {destination.name}; execution_mode={output['execution_mode']}; completed_at={output['completed_at']}"
    })
    terminal = {"completed", "completed_with_findings", "blocked", "failed", "requires_manual_verification", "not_applicable"}
    accepted_real_modes = {"ai_agent_source_review", "static_analysis_tool", "dynamic_test_authorized"}
    for sid, item in state["skills"].items():
        if item.get("status") not in terminal or item.get("execution_mode") not in accepted_real_modes:
            break
    else:
        state["status"] = "completed_with_limitations"
    state["progress"]["completed_skills"] = sum(
        1 for item in state["skills"].values() if item.get("status") in terminal
    )
    state["progress"]["remaining_skills"] = max(
        0, state["progress"]["total_skills"] - state["progress"]["completed_skills"]
    )
    save_state(audit_dir, state)
    print(f"Recorded {skill_id} result: {output['execution_status']}")
    print(f"Saved execution: {destination}")
    print(f"Updated ledger: {audit_dir / state['ledger_path']}")



def upgrade_state(audit_dir):
    """Migrate an unfinished project-local audit to the current registry without losing history."""
    state = load_state(audit_dir)
    if state.get("status") in {"completed", "completed_with_limitations", "failed"}:
        raise ValueError("This audit is already terminal. Start a new audit to use the current framework version.")
    registry = load_registry()
    old_skills = state.setdefault("skills", {})
    legacy = state.setdefault("legacy_skills", {})
    active_ids = {item["id"] for item in registry["skills"]}
    # Preserve synthetic v0.3 mock slots as legacy history, not active coverage.
    for sid in list(old_skills):
        if sid not in active_ids:
            legacy[sid] = old_skills.pop(sid)
    added = []
    for item in registry["skills"]:
        sid = item["id"]
        if sid not in old_skills:
            old_skills[sid] = {"name": item["name"], "version": item.get("version", "unknown"),
                               "status": "pending", "execution_id": None, "execution_mode": None, "summary": None, "findings": []}
            added.append(sid)
        else:
            # Preserve the version of a completed historical execution. Pending slots adopt the new version.
            old_skills[sid]["name"] = item["name"]
            if old_skills[sid].get("status") in {"pending", "interrupted", "not_started"}:
                old_skills[sid]["version"] = item.get("version", "unknown")
    # Replace stale v0.3 wording that incorrectly described all work as mock execution.
    config = state.setdefault("configuration", {})
    old_scope = config.get("scope", "")
    if "mock execution only" in old_scope.lower() or "mock skills only" in old_scope.lower():
        config["legacy_scope_label"] = old_scope
        config["scope"] = "Authorized local source repository; read-only source review. No active testing or remediation."
    config.setdefault("execution_policy", {"default_execution_mode": "ai_agent_source_review", "active_testing_authorized": False,
                                           "remediation_requires_approval": True, "mock_results_count_as_coverage": False})
    config.setdefault("permissions", {}).setdefault("active_testing", False)
    config.setdefault("permissions", {}).setdefault("remediation", False)
    for sid, slot in old_skills.items():
        if slot.get("execution_id") and slot.get("status") not in {"pending", "interrupted", "not_started"} and not slot.get("execution_mode"):
            slot["execution_mode"] = "legacy_agent_reported_unclassified"
    state.setdefault("framework", {})["version"] = (FRAMEWORK_ROOT / "VERSION").read_text().strip()
    state["framework"]["skill_versions"] = {item["id"]: item.get("version", "unknown") for item in registry["skills"]}
    state.setdefault("progress", {})["total_skills"] = len(active_ids)
    terminal = {"completed", "completed_with_findings", "blocked", "failed", "requires_manual_verification", "not_applicable"}
    state["progress"]["completed_skills"] = sum(1 for x in old_skills.values() if x.get("status") in terminal)
    state["progress"]["remaining_skills"] = max(0, len(active_ids) - state["progress"]["completed_skills"])
    state["status"] = "paused"
    state.setdefault("history", []).append({"at": now(), "event": "framework_upgraded",
        "details": f"Migrated active skill registry to framework {state['framework']['version']}; added {len(added)} skill slots; preserved legacy slots and existing ledger."})
    save_state(audit_dir, state)
    print(json.dumps({"audit_id": state["audit_id"], "framework_version": state["framework"]["version"],
                      "active_skills": len(active_ids), "added_skills": added,
                      "legacy_skill_ids": sorted(legacy.keys()), "ledger": state["ledger_path"]}, indent=2))


def show_coverage(audit_dir):
    state = load_state(audit_dir)
    slots = state.get("skills", {})
    terminal = {"completed", "completed_with_findings", "blocked", "failed", "requires_manual_verification", "not_applicable"}
    counts = {}
    outcome_keys = ("passed", "failed", "inconclusive", "not_tested", "blocked", "not_applicable")
    check_counts = {k: 0 for k in outcome_keys}
    by_type = {"discovery": {k: 0 for k in outcome_keys}, "risk_assessment": {k: 0 for k in outcome_keys}, "security_control": {k: 0 for k in outcome_keys}}
    registry_by_id = {x["id"]: x for x in load_registry()["skills"]}
    mock_slots = []
    legacy_unclassified_slots = []
    for sid, slot in slots.items():
        st = slot.get("status", "pending")
        counts[st] = counts.get(st, 0) + 1
        if slot.get("execution_mode") == "mock_fixture": mock_slots.append(sid)
        if slot.get("execution_mode") == "legacy_agent_reported_unclassified": legacy_unclassified_slots.append(sid)
        typ = registry_by_id.get(sid, {}).get("check_type", "security_control")
        for k, v in (slot.get("summary") or {}).items():
            if k in check_counts:
                check_counts[k] += int(v or 0)
                by_type[typ][k] += int(v or 0)
    total = len(slots)
    completed = sum(1 for x in slots.values() if x.get("status") in terminal)
    real_modes = {"ai_agent_source_review", "static_analysis_tool", "dynamic_test_authorized"}
    real_completed = sum(1 for x in slots.values() if x.get("status") in terminal and x.get("execution_mode") in real_modes)
    result = {"audit_id": state["audit_id"], "audit_status": state["status"],
              "skills": {"registered": total, "completed_or_terminal": completed,
                         "completed_from_non_mock_execution": real_completed,
                         "mock_execution_skills": mock_slots,
                         "legacy_unclassified_skills": legacy_unclassified_slots,
                         "pending": counts.get("pending", 0), "running": counts.get("running", 0),
                         "blocked": counts.get("blocked", 0), "not_applicable": counts.get("not_applicable", 0),
                         "by_status": counts},
              "checks": {"all": check_counts, "by_type": by_type,
                         "discovery_passes_are_not_security_control_passes": True,
                         "risk_assessment_passes_are_not_security_control_passes": True},
              "findings": {"total": len(state.get("findings", [])),
              "by_severity": {sev: sum(1 for f in state.get("findings", []) if f.get("severity") == sev) for sev in ("critical", "high", "medium", "low", "informational")}}}
    print(json.dumps(result, indent=2))
    return result


def main():
    parser = argparse.ArgumentParser(description="Project-local state and reporting utility for AI-agent security audits")
    sub = parser.add_subparsers(dest="command", required=True)
    p_init = sub.add_parser("init", help="Initialize a new audit for a project")
    p_init.add_argument("--project", required=True, help="Absolute or relative project directory")
    p_init.add_argument("--mode", choices=["full", "guided", "targeted"], default="full")
    p_resume = sub.add_parser("resume", help="Resume the existing audit")
    p_resume.add_argument("--project", required=True)
    p_report = sub.add_parser("report", help="Generate a report from current state")
    p_report.add_argument("--project", required=True)
    p_upgrade = sub.add_parser("upgrade-state", help="Migrate an unfinished project audit to the current framework registry")
    p_upgrade.add_argument("--project", required=True)
    p_coverage = sub.add_parser("coverage", help="Show actual skill/check coverage")
    p_coverage.add_argument("--project", required=True)
    p_status = sub.add_parser("status", help="Show current audit status")
    p_status.add_argument("--project", required=True)
    p_record = sub.add_parser("record-result", help="Validate and persist an AI-agent skill result JSON")
    p_record.add_argument("--project", required=True)
    p_record.add_argument("--result", required=True, help="Path to the skill result JSON file")
    p_start = sub.add_parser("start-skill", help="Mark an agent-driven skill running and allocate an execution ID")
    p_start.add_argument("--project", required=True)
    p_start.add_argument("--skill", required=True)
    p_start.add_argument("--retest", action="store_true", help="Start a new execution for a terminal skill while preserving history")
    args = parser.parse_args()
    root = Path(args.project).expanduser().resolve()
    audit_dir = root / "security-audit"
    try:
        if args.command == "init":
            init_audit(root, args.mode)
        elif args.command == "resume":
            resume_audit(audit_dir)
        elif args.command == "report":
            generate_report(audit_dir)
        elif args.command == "upgrade-state":
            upgrade_state(audit_dir)
        elif args.command == "coverage":
            show_coverage(audit_dir)
        elif args.command == "status":
            state = load_state(audit_dir)
            print(json.dumps({"audit_id": state["audit_id"], "status": state["status"],
                              "ledger": state["ledger_path"], "progress": state["progress"],
                              "findings": len(state["findings"])}, indent=2))
        elif args.command == "record-result":
            record_skill_result(audit_dir, args.result)
        elif args.command == "start-skill":
            start_skill(audit_dir, args.skill, retest=args.retest)
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
