module.exports = {
  preset: 'jest-expo',
  // Os testes das Security Rules rodam no Firebase Emulator: `npm run test:rules`.
  testPathIgnorePatterns: ['/node_modules/', '/rules-tests/'],
};
