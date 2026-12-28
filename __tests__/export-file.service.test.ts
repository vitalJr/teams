// Arquivo do "Baixar meus dados" (STEP-DEL-03): gravação no cache e menu de
// compartilhamento do sistema.
import {
  deleteExportFiles,
  shareExportFile,
} from '../src/modules/export/export-file.service';
import {
  createExportCancellation,
  ExportCancelledError,
} from '../src/lib/data-export';

const mockWrites: { uri: string; content: string }[] = [];
const mockDirectory = { exists: false, deleted: 0, created: 0 };
const mockIsAvailable = jest.fn(async () => true);
const mockShare = jest.fn(async (_uri: string, _options: unknown) => undefined);

jest.mock('expo-file-system', () => ({
  Paths: { cache: { uri: 'file:///cache' } },
  Directory: class {
    uri: string;
    constructor(parent: { uri: string }, name: string) {
      this.uri = `${parent.uri}/${name}`;
    }
    get exists() {
      return mockDirectory.exists;
    }
    create() {
      mockDirectory.created += 1;
      mockDirectory.exists = true;
    }
    delete() {
      mockDirectory.deleted += 1;
      mockDirectory.exists = false;
    }
  },
  File: class {
    uri: string;
    constructor(parent: { uri: string }, name: string) {
      this.uri = `${parent.uri}/${name}`;
    }
    async write(content: string) {
      mockWrites.push({ uri: this.uri, content });
    }
  },
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: () => mockIsAvailable(),
  shareAsync: (uri: string, options: unknown) => mockShare(uri, options),
}));

beforeEach(() => {
  mockWrites.length = 0;
  Object.assign(mockDirectory, { exists: false, deleted: 0, created: 0 });
  jest.clearAllMocks();
});

describe('shareExportFile', () => {
  it('should write the JSON in the cache and open the system share menu', async () => {
    await shareExportFile('{"a":1}', 'prosa.json', createExportCancellation());

    expect(mockWrites).toEqual([
      { uri: 'file:///cache/data-export/prosa.json', content: '{"a":1}' },
    ]);
    expect(mockShare).toHaveBeenCalledWith(
      'file:///cache/data-export/prosa.json',
      expect.objectContaining({ mimeType: 'application/json', UTI: 'public.json' }),
    );
  });

  it('should delete the file of a previous export before writing', async () => {
    mockDirectory.exists = true;
    await shareExportFile('{}', 'prosa.json', createExportCancellation());
    expect(mockDirectory.deleted).toBe(1);
    expect(mockDirectory.created).toBe(1);
  });

  it('should fail without writing when sharing is not available', async () => {
    mockIsAvailable.mockResolvedValueOnce(false);
    await expect(
      shareExportFile('{}', 'prosa.json', createExportCancellation()),
    ).rejects.toThrow();
    expect(mockWrites).toHaveLength(0);
    expect(mockShare).not.toHaveBeenCalled();
  });

  it('should not open the menu when cancelled while writing', async () => {
    const cancellation = createExportCancellation();
    cancellation.cancel();
    await expect(
      shareExportFile('{}', 'prosa.json', cancellation),
    ).rejects.toThrow(ExportCancelledError);
    expect(mockShare).not.toHaveBeenCalled();
  });
});

describe('deleteExportFiles', () => {
  it('should remove the export folder when it exists', () => {
    mockDirectory.exists = true;
    deleteExportFiles();
    expect(mockDirectory.deleted).toBe(1);
  });

  it('should never throw when the folder cannot be deleted', () => {
    mockDirectory.exists = true;
    const errorLog = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const deleteSpy = jest
      .spyOn(
        jest.requireMock('expo-file-system').Directory.prototype,
        'delete',
      )
      .mockImplementation(() => {
        throw new Error('busy');
      });

    expect(() => deleteExportFiles()).not.toThrow();

    deleteSpy.mockRestore();
    errorLog.mockRestore();
  });

  it('should do nothing when there is no export', () => {
    deleteExportFiles();
    expect(mockDirectory.deleted).toBe(0);
  });
});
