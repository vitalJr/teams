import {
  databaseMock,
  mockAuth,
  mockData,
  resetMocks,
} from '../test-utils/firebaseMocks';
import { getMyProfile, signOut } from '../src/modules/auth/auth.service';

jest.mock(
  'firebase/database',
  () => require('../test-utils/firebaseMocks').databaseMock,
);
jest.mock('firebase/auth', () => ({ signOut: jest.fn(async () => undefined) }));
jest.mock('../src/config/firebase', () => ({
  auth: require('../test-utils/firebaseMocks').mockAuth,
  db: {},
}));

const ANA = { name: 'Ana', email: 'ana@example.com', createdAt: 1 };
const BIA = { name: 'Bia', email: 'bia@example.com', createdAt: 2 };

describe('getMyProfile', () => {
  beforeEach(async () => {
    await signOut(); // limpa o cache entre os testes
    resetMocks();
    mockData['users/ana'] = ANA;
    mockData['users/bia'] = BIA;
  });

  it('should read the profile from the database only once per session', async () => {
    mockAuth.currentUser = { uid: 'ana', email: ANA.email };

    expect(await getMyProfile()).toEqual(ANA);
    expect(await getMyProfile()).toEqual(ANA);
    expect(databaseMock.get).toHaveBeenCalledTimes(1);
  });

  it('should not reuse the profile of another user', async () => {
    mockAuth.currentUser = { uid: 'ana', email: ANA.email };
    await getMyProfile();

    mockAuth.currentUser = { uid: 'bia', email: BIA.email };
    expect(await getMyProfile()).toEqual(BIA);
  });

  it('should read the database again after sign out', async () => {
    mockAuth.currentUser = { uid: 'ana', email: ANA.email };
    await getMyProfile();
    await signOut();
    mockAuth.currentUser = { uid: 'ana', email: ANA.email };

    await getMyProfile();
    expect(databaseMock.get).toHaveBeenCalledTimes(2);
  });

  it('should not cache a missing profile', async () => {
    mockAuth.currentUser = { uid: 'carla', email: 'carla@example.com' };
    await expect(getMyProfile()).rejects.toThrow(
      'Seu perfil não foi encontrado',
    );

    mockData['users/carla'] = { ...ANA, name: 'Carla' };
    expect((await getMyProfile()).name).toBe('Carla');
  });
});
