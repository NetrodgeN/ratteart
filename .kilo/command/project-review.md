---
description: Code review изменений по правилам проекта (гонки, хуки, state, SSR, security, Next.js 16, a11y)
argument-hint: "[commit [SHA] | branch [name] | pr <number> | path] (по умолчанию: незакоммиченные изменения)"
agent: code-review
---

Проведи code review.

Цель ревью: $ARGUMENTS

Если цель не указана выше, проверь текущие незакоммиченные изменения (staged, unstaged и untracked).

Действуй строго по правилам ревью из своего системного промпта: определи диф, примени правила проекта из `AGENTS.md`,
найди и подтверди дефекты, отчитайся в описанном формате. Ничего не меняй.
