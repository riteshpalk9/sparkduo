# Severity and Confidence

Severity estimates potential impact and exploitability. Confidence expresses how strongly evidence supports the finding. They are independent.

## Severity

### Critical
Likely severe compromise with broad or high-value impact, such as unauthenticated remote code execution or unrestricted access to highly sensitive data. Use sparingly and justify.

### High
Significant compromise, such as account takeover, privilege escalation, or unauthorized access to sensitive user data under realistic conditions.

### Medium
Meaningful security weakness with constrained impact, prerequisites, or exploitability.

### Low
Limited impact or difficult-to-exploit weakness with narrow consequences.

### Informational
Hardening opportunity, observation, or best-practice gap without demonstrated direct security impact.

## Confidence

- `high`: direct, repeatable evidence or clear vulnerable code path with validated conditions.
- `medium`: credible evidence, but one or more assumptions remain.
- `low`: indication or hypothesis requiring validation.

## Required context

Every severity assignment should explain:
- affected asset and data,
- attacker prerequisites,
- exploitability,
- impact,
- scope/blast radius,
- environmental assumptions.

Do not mechanically map a scanner label to severity. Consider application context. If uncertain, explain the uncertainty rather than inflating severity.
