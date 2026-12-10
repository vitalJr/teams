import { emulatorHost } from '../src/config/emulator-host';

describe('emulatorHost', () => {
  it('should use the LAN IP of the dev server on a physical device', () => {
    expect(emulatorHost('192.168.1.199:8081', 'ios')).toBe('192.168.1.199');
    expect(emulatorHost('192.168.1.199:8081', 'android')).toBe('192.168.1.199');
  });

  it('should accept a host without a port', () => {
    expect(emulatorHost('192.168.1.199', 'ios')).toBe('192.168.1.199');
  });

  it('should use 10.0.2.2 on Android when the dev server is localhost', () => {
    expect(emulatorHost('localhost:8081', 'android')).toBe('10.0.2.2');
    expect(emulatorHost('127.0.0.1:8081', 'android')).toBe('10.0.2.2');
  });

  it('should use 127.0.0.1 on iOS when the dev server is localhost', () => {
    expect(emulatorHost('localhost:8081', 'ios')).toBe('127.0.0.1');
  });

  it('should fall back to the simulator default when hostUri is missing', () => {
    expect(emulatorHost(undefined, 'android')).toBe('10.0.2.2');
    expect(emulatorHost(undefined, 'ios')).toBe('127.0.0.1');
  });

  it('should fall back when hostUri is not a plain host', () => {
    expect(emulatorHost('', 'ios')).toBe('127.0.0.1');
    expect(emulatorHost('[::1]:8081', 'android')).toBe('10.0.2.2');
    expect(emulatorHost('http://192.168.1.199:8081', 'ios')).toBe('127.0.0.1');
    expect(emulatorHost('192.168.1.199:8081/path', 'ios')).toBe('127.0.0.1');
  });
});
