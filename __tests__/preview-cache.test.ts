// Cache de prévias no aparelho (BR-SOC-018): guardar, ler, esquecer e apagar.
import {
  cachePreview,
  clearPreviewCache,
  forgetCachedPreview,
  readCachedPreview,
} from '../src/modules/social/preview-cache';

const mockFiles = new Map<string, string>();
const mockDirectories = new Set<string>();

jest.mock('expo-file-system', () => {
  const pathOf = (parent: unknown, name: string) =>
    `${typeof parent === 'string' ? parent : (parent as { uri: string }).uri}/${name}`;
  class MockDirectory {
    uri: string;
    constructor(parent: unknown, name: string) {
      this.uri = pathOf(parent, name);
    }
    get exists() {
      return mockDirectories.has(this.uri);
    }
    create() {
      mockDirectories.add(this.uri);
    }
    delete() {
      mockDirectories.delete(this.uri);
      for (const path of [...mockFiles.keys()]) {
        if (path.startsWith(`${this.uri}/`)) mockFiles.delete(path);
      }
    }
  }
  class MockFile {
    uri: string;
    constructor(parent: unknown, name: string) {
      this.uri = pathOf(parent, name);
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    textSync() {
      return mockFiles.get(this.uri) ?? '';
    }
    async text() {
      return mockFiles.get(this.uri) ?? '';
    }
    writeSync(content: string) {
      mockFiles.set(this.uri, content);
    }
    delete() {
      mockFiles.delete(this.uri);
    }
  }
  return { Directory: MockDirectory, File: MockFile, Paths: { cache: 'cache' } };
});

const PREVIEW = 'data:image/jpeg;base64,PREVIEW';
const fileOf = (key: string) => `cache/post-previews/${key}.txt`;

beforeEach(() => {
  clearPreviewCache();
  mockFiles.clear();
  mockDirectories.clear();
});

it('should return null for a preview never cached', async () => {
  await expect(readCachedPreview('ana.p1')).resolves.toBeNull();
});

it('should read back a cached preview', async () => {
  cachePreview('ana.p1', PREVIEW);

  await expect(readCachedPreview('ana.p1')).resolves.toBe(PREVIEW);
});

it('should keep the preview in a file of the cache folder', () => {
  cachePreview('ana.p1', PREVIEW);

  expect(mockFiles.get(fileOf('ana.p1'))).toBe(PREVIEW);
});

it('should return null and drop the entry when the file is gone', async () => {
  cachePreview('ana.p1', PREVIEW);
  mockFiles.delete(fileOf('ana.p1'));

  await expect(readCachedPreview('ana.p1')).resolves.toBeNull();
});

it('should delete the file of a forgotten preview', async () => {
  cachePreview('ana.p1', PREVIEW);
  forgetCachedPreview('ana.p1');

  expect(mockFiles.has(fileOf('ana.p1'))).toBe(false);
  await expect(readCachedPreview('ana.p1')).resolves.toBeNull();
});

it('should delete every cached preview when cleared (sign out, account deletion)', async () => {
  cachePreview('ana.p1', PREVIEW);
  cachePreview('bob.p2', PREVIEW);
  clearPreviewCache();

  expect(mockFiles.size).toBe(0);
  await expect(readCachedPreview('bob.p2')).resolves.toBeNull();
});
