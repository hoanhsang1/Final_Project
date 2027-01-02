---
name: mems-git-workflow
description: GitHub Flow, branch naming, Conventional Commits, conflict checks, and Pull Request verification rules for MEMS. Activate whenever creating branches, committing changes, pushing to GitHub, or opening/commenting on Pull Requests.
---

# MEMS Git & GitHub Workflow Skill

> Applies to the **MEMS** repository (`Final_Project`).  
> Standard: **Conventional Commits v1.0.0** + **GitHub Flow (`feature/*` → `develop` → `main`)**.

---

## 1. English-Only Convention (Mandatory)

All Git and GitHub artifacts **MUST be written 100% in English**:
- **Branch names**
- **Commit messages**
- **Pull Request titles & descriptions**
- **Pull Request review comments & close/merge notes**

Never use Vietnamese (with or without accents) in branch names, commits, PRs, or PR comments.

---

## 2. Branch Naming Convention

### Format
```text
<type>/<scope>-<short-english-kebab-case>
```

### Rules
- Use only lowercase letters (`a-z`), digits (`0-9`), and hyphens (`-`).
- Keep branch names concise (under ~50 characters).
- **Never** push feature or bugfix commits directly to `main` or `develop`. Always branch from the latest `develop` (unless hotfixing `main`) and merge back via Pull Request.

### Allowed `<type>` prefixes
| Type | Purpose | MEMS Examples |
| :--- | :--- | :--- |
| `feat/` | New feature | `feat/people-docx-import`, `feat/schedule-faculty-review` |
| `fix/` | Bug fix | `fix/schedule-available-rooms-403`, `fix/people-faculty-filter` |
| `refactor/` | Code refactoring (no behavior change) | `refactor/identity-permission-catalog` |
| `docs/` | Documentation & migrations docs | `docs/mems-architecture-diagrams` |
| `test/` | Unit / integration / E2E tests | `test/schedule-reservation-concurrency` |
| `chore/` | Tooling, config, dependencies, skills | `chore/mems-git-workflow-skill` |
| `hotfix/` | Urgent production fix | `hotfix/gateway-cors-headers` |

---

## 3. Commit Message Convention (Conventional Commits)

### Format
```text
<type>(<scope>): <imperative English summary without trailing period>
```

### Recommended MEMS Scopes
`identity`, `people`, `schedule`, `facility`, `gateway`, `frontend`, `db`, `docs`, `ci`, `mems`

### Examples
- `feat(people): add multi-format docx and xlsx curriculum import`
- `fix(schedule): filter class subjects by target semester in auto-schedule`
- `test(frontend): add quick-session toggle tests for curriculum detail`
- `chore(skills): add mems-git-workflow skill with English-only PR rules`

---

## 4. Pre-Commit, Push & Pull Request Checklist

1. **Exclude secrets & local artifacts:** Never stage `.env`, database dump files (`mems_clean_backup*.sql`), or local helper scripts (`auto-login.bat`).
2. **Verification Gate before pushing/PR:**
   - Modified backend services must pass `.\mvnw.cmd test`.
   - Modified frontend code must pass `npx vitest run` (relevant suites) and `npm run build`.
3. **Sync with target branch (`develop`):**
   ```powershell
   git fetch origin --prune
   git merge origin/develop
   ```
4. **Open Pull Request (`gh pr create`):**
   - Base branch: `develop` (or `main` for release PRs from `develop`).
   - Include a clear English `## Summary` and `## Verification` section listing exact test/build results.
