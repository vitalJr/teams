// Banco falso em memória para testar os serviços sem inicializar o Firebase.
// Use com: jest.mock('firebase/database', () => require('../test-utils/firebaseMocks').databaseMock);

export const mockData: Record<string, unknown> = {};
export const mockAuth: {
  currentUser: {
    uid: string;
    email: string | null;
    emailVerified?: boolean;
  } | null;
  languageCode?: string | null;
} = { currentUser: null };

export const databaseMock = {
  ref: (_db: unknown, path = '') => path,
  get: jest.fn(async (path: string) => ({
    val: () => mockData[path] ?? null,
    exists: () => mockData[path] !== undefined,
  })),
  set: jest.fn(async () => undefined),
  update: jest.fn(async () => undefined),
  remove: jest.fn(async () => undefined),
  serverTimestamp: () => 0,
};

export function resetMocks() {
  for (const key of Object.keys(mockData)) {
    delete mockData[key];
  }
  mockAuth.currentUser = null;
  jest.clearAllMocks();
}

/** O mínimo de um `DataSnapshot` que os serviços leem em `onValue`. */
export type FakeSnapshot = { val: () => unknown };

export const fakeSnapshot = (value: unknown): FakeSnapshot => ({
  val: () => value,
});

/** `onValue` falso e tipado; o padrão não emite nada e devolve o cancelamento. */
export const onValueMock = jest.fn(
  (
      _query: unknown,
      _onData: (snapshot: FakeSnapshot) => void,
      _onError?: (error: Error) => void,
    ): (() => void) =>
    () =>
      undefined,
);
