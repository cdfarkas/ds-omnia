# Governance

Decisions are recorded as **ADRs** (Architecture Decision Records) in `docs/adr/`. Each ADR captures
the context, the decision, and its consequences, and carries a status.

## Changing a locked decision

A decision recorded in an Accepted ADR changes only when **all four** hold:

1. a **reasoned written argument** for the change,
2. **verifiable evidence** — a failing or passing test, or a benchmark — not an opinion,
3. an **explicit human decision**, and
4. a **PR that supersedes the ADR** (the old one is marked Superseded, linked to the new one).

## No silent deviation

If a rule blocks you mid-task, do not quietly work around it. **Flag it, pick a sane default, and
note it for human review** — in the PR description or an ADR stub — so the decision stays visible and
contestable. A guess that hides a broken rule costs more than the pause to surface it.

## ADR format

ADRs are checked by the shared `adr / check` workflow (`.github/adr-check.json`).

- **Legacy ADRs (0001 to 0036)**: format and status are not checked, but a PR may change only their
  Status section. Any other edit, a rename or a deletion fails (`legacy on the base, nothing outside
  its Status section can change`). To change a decision, write a new ADR (0037 and up) that cites the
  old one and point the old Status at it. The check accepts any Status text there.
- **ADRs 0037 and up**: status is `Proposed`, `Accepted (YYYY-MM-DD).` or `Superseded by ADR NNNN
  (YYYY-MM-DD).`. An accepted ADR is cited in a living doc. Once accepted, only its Status may change,
  to superseded.
- **Living docs** (listed in `.github/adr-check.json`) may cite any legacy ADR, but a 0037+ ADR only
  once accepted.
