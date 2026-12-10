// Host do Firebase Emulator em desenvolvimento, derivado do servidor do Expo.

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1']);

/** "192.168.1.199:8081" → "192.168.1.199"; `undefined` se não for um host simples. */
const HOST_URI_PATTERN = /^([A-Za-z0-9.-]+)(?::\d+)?$/;

/**
 * Onde o app encontra o emulador. Num aparelho físico, é o IP de rede do Mac,
 * o mesmo do servidor do Expo (`hostUri`). Sem esse host, ou quando ele é o
 * próprio aparelho (localhost), usa o padrão do simulador: o emulador Android
 * enxerga o Mac como 10.0.2.2; o simulador iOS, como 127.0.0.1.
 */
export function emulatorHost(
  hostUri: string | undefined,
  platform: string,
): string {
  const host = hostUri?.trim().match(HOST_URI_PATTERN)?.[1];
  if (host !== undefined && !LOOPBACK_HOSTS.has(host)) {
    return host;
  }
  return platform === 'android' ? '10.0.2.2' : '127.0.0.1';
}
