import {
  createSessionImages,
  sessionImageKey,
} from '../src/lib/session-images';

const KEY = sessionImageKey('ana_bia', 'm1');
const IMAGE = 'data:image/jpeg;base64,AAAA';

/** Leitura que só termina quando o teste manda. */
function deferredRead() {
  let resolve: (uri: string) => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  const read = jest.fn(
    () =>
      new Promise<string>((resolvePromise, rejectPromise) => {
        resolve = resolvePromise;
        reject = rejectPromise;
      }),
  );
  return {
    read,
    resolve: (uri: string) => resolve(uri),
    reject: (error: Error) => reject(error),
  };
}

describe('createSessionImages (BR-ATT-010)', () => {
  it('should key an image by conversation and message', () => {
    expect(KEY).toBe('ana_bia/m1');
  });

  it('should show an image I sent as loaded, without reading it (FR-ATT-002)', async () => {
    const images = createSessionImages();
    const read = jest.fn(async () => IMAGE);

    images.put(KEY, IMAGE);

    expect(images.get(KEY)).toEqual({ status: 'loaded', uri: IMAGE });
    await expect(images.load(KEY, read)).resolves.toBe(true);
    expect(read).not.toHaveBeenCalled();
  });

  it('should show "loading" while reading and keep the image once read', async () => {
    const images = createSessionImages();
    const pending = deferredRead();

    const loading = images.load(KEY, pending.read);
    expect(images.get(KEY)).toEqual({ status: 'loading' });

    pending.resolve(IMAGE);
    await expect(loading).resolves.toBe(true);
    expect(images.get(KEY)).toEqual({ status: 'loaded', uri: IMAGE });
  });

  it('should read only once when tapped twice while loading', async () => {
    const images = createSessionImages();
    const pending = deferredRead();

    const first = images.load(KEY, pending.read);
    const second = images.load(KEY, pending.read);
    pending.resolve(IMAGE);

    await expect(Promise.all([first, second])).resolves.toEqual([true, true]);
    expect(pending.read).toHaveBeenCalledTimes(1);
  });

  it('should open a downloaded image again without a new read', async () => {
    const images = createSessionImages();
    const read = jest.fn(async () => IMAGE);

    await images.load(KEY, read);
    await images.load(KEY, read);
    await images.load(KEY, read);

    expect(read).toHaveBeenCalledTimes(1);
  });

  it('should become "error" when the read fails, and read again on retry', async () => {
    const images = createSessionImages();
    const failing = jest.fn(async () => {
      throw new Error('offline');
    });

    await expect(images.load(KEY, failing)).resolves.toBe(false);
    expect(images.get(KEY)).toEqual({ status: 'error' });

    await expect(images.load(KEY, async () => IMAGE)).resolves.toBe(true);
    expect(images.get(KEY)).toEqual({ status: 'loaded', uri: IMAGE });
  });

  it('should read again after a read that failed synchronously', async () => {
    const images = createSessionImages();
    const throwsNow = jest.fn((): Promise<string> => {
      throw new Error('boom');
    });

    await images.load(KEY, throwsNow);
    await images.load(KEY, throwsNow);

    expect(throwsNow).toHaveBeenCalledTimes(2);
  });

  it('should forget a broken image and show "error"', async () => {
    const images = createSessionImages();
    await images.load(KEY, async () => IMAGE);

    images.fail(KEY);

    expect(images.get(KEY)).toEqual({ status: 'error' });
  });

  it('should forget everything when cleared (signing out)', async () => {
    const images = createSessionImages();
    await images.load(KEY, async () => IMAGE);

    images.clear();

    expect(images.get(KEY)).toBeUndefined();
  });

  it('should drop a read that finishes after clearing', async () => {
    const images = createSessionImages();
    const pending = deferredRead();
    const loading = images.load(KEY, pending.read);

    images.clear();
    pending.resolve(IMAGE);

    await expect(loading).resolves.toBe(false);
    expect(images.get(KEY)).toBeUndefined();
  });

  it('should notify listeners on each change, until unsubscribed', async () => {
    const images = createSessionImages();
    const listener = jest.fn();
    const unsubscribe = images.subscribe(listener);

    await images.load(KEY, async () => IMAGE);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    images.fail(KEY);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('images deleted for everyone (STEP-MSG-03, BR-ATT-010, S-MSG-4)', () => {
  it('should drop the image from memory and mark it deleted', () => {
    const images = createSessionImages();
    images.put(KEY, IMAGE);

    images.forgetDeleted(KEY);

    expect(images.get(KEY)).toBeUndefined();
    expect(images.isDeleted(KEY)).toBe(true);
  });

  it('should notify the listeners once, even if forgotten again', () => {
    const images = createSessionImages();
    const listener = jest.fn();
    images.subscribe(listener);

    images.forgetDeleted(KEY);
    images.forgetDeleted(KEY);

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('should not keep a read that finishes after the deletion', async () => {
    const images = createSessionImages();
    const reading = deferredRead();
    const loading = images.load(KEY, reading.read);

    images.forgetDeleted(KEY);
    reading.resolve(IMAGE);

    await expect(loading).resolves.toBe(false);
    expect(images.get(KEY)).toBeUndefined();
  });

  it('should undo the mark when the image is loaded again (deletion refused)', async () => {
    const images = createSessionImages();
    images.forgetDeleted(KEY);

    await images.load(KEY, async () => IMAGE);

    expect(images.isDeleted(KEY)).toBe(false);
    expect(images.get(KEY)).toEqual({ status: 'loaded', uri: IMAGE });
  });

  it('should forget the marks when the session is cleared', () => {
    const images = createSessionImages();
    images.forgetDeleted(KEY);

    images.clear();

    expect(images.isDeleted(KEY)).toBe(false);
  });
});
