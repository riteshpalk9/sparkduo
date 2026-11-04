
# Mock Skill: Mock Finding

Purpose: validate finding ingestion and reporting only. This skill does not inspect or test the application.

Expected behavior:
- Accept the standard skill input.
- Return one synthetic check with outcome `failed`.
- Return one clearly labeled synthetic finding with low severity and low confidence.
- Evidence must be explicitly labeled synthetic.
- Include a limitation stating this is a mock and the finding is not a real vulnerability.
