module.exports = {
  preset: 'jest-expo',
  // Os testes das Security Rules rodam no Firebase Emulator: `npm run test:rules`.
  // Cópias do projeto dos agentes (`.claude/worktrees`) não são deste checkout.
  testPathIgnorePatterns: ['/node_modules/', '/rules-tests/', '/.claude/'],
};
