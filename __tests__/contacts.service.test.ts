import {
  databaseMock,
  mockAuth,
  mockData,
  resetMocks,
} from '../test-utils/firebaseMocks';
import { signOut } from '../src/modules/auth/auth.service';
import { sendContactRequest } from '../src/modules/contacts/contacts.service';

jest.mock(
  'firebase/database',
  () => require('../test-utils/firebaseMocks').databaseMock,
);
jest.mock('firebase/auth', () => ({ signOut: jest.fn(async () => undefined) }));
jest.mock('../src/config/firebase', () => ({
  auth: require('../test-utils/firebaseMocks').mockAuth,
  db: {},
}));

describe('sendContactRequest', () => {
  beforeEach(async () => {
    await signOut(); // limpa o cache do perfil
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
    mockData['users/ana'] = {
      name: 'Ana',
      email: 'ana@example.com',
      createdAt: 1,
    };
    mockData['userEmails/bia@example,com'] = 'bia';
  });

  it('should send the request when there is no pending request', async () => {
    await sendContactRequest('bia@example.com');

    expect(databaseMock.set).toHaveBeenCalledWith('contactRequests/bia/ana', {
      name: 'Ana',
      email: 'ana@example.com',
      createdAt: 0,
    });
  });

  it('should reject a request when the target already sent one to the user', async () => {
    mockData['contactRequests/ana/bia'] = {
      name: 'Bia',
      email: 'bia@example.com',
      createdAt: 1,
    };

    await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
      'Este usuário já te enviou um pedido. Veja na aba Pedidos.',
    );
    expect(databaseMock.set).not.toHaveBeenCalled();
  });

  it('should reject a request to someone who is already a contact', async () => {
    mockData['contacts/ana/bia'] = {
      name: 'Bia',
      email: 'bia@example.com',
      createdAt: 1,
    };

    await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
      'Este usuário já está nos seus contatos.',
    );
  });
});
