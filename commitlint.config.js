// Conventional Commits 1.0.0: https://www.conventionalcommits.org/en/v1.0.0/
// Формат: <тип>(<область>)!: <описание>, тип — feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert.
// Проверяется локально (хук .githooks/commit-msg) и в CI — коммиты и заголовок PR (он становится коммитом в master)
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    // Описание пишем по-русски с заглавной буквы — регистр не проверяем
    "subject-case": [0],
  },
};
