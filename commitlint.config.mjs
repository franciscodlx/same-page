export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [1, 'always', ['core', 'api', 'web', 'e2e', 'infra', 'docs', 'ci', 'deps', 'data']],
    'subject-case': [0],
  },
};
