// Tela em foco para os avisos (STEP-SOC-02): sem faixa de recado com
// Meus recados visível (BR-SOC-013, Q-SOC-7 = A).
import { focusedScrapsOwnerUid } from '../src/navigation/navigationRef';

let mockIsReady = true;
let mockCurrentRoute: { name: string; params?: object } | undefined;
jest.mock('@react-navigation/native', () => ({
  createNavigationContainerRef: () => ({
    isReady: () => mockIsReady,
    getCurrentRoute: () => mockCurrentRoute,
  }),
}));

beforeEach(() => {
  mockIsReady = true;
  mockCurrentRoute = undefined;
});

describe('focusedScrapsOwnerUid', () => {
  it('should return the owner of the Recados screen on top', () => {
    mockCurrentRoute = { name: 'Scraps', params: { ownerUid: 'me', name: '' } };
    expect(focusedScrapsOwnerUid()).toBe('me');
  });

  it('should return null on any other screen', () => {
    mockCurrentRoute = { name: 'MyProfile' };
    expect(focusedScrapsOwnerUid()).toBeNull();
  });

  it('should return null before the navigation is ready', () => {
    mockIsReady = false;
    mockCurrentRoute = { name: 'Scraps', params: { ownerUid: 'me', name: '' } };
    expect(focusedScrapsOwnerUid()).toBeNull();
  });
});
