// Toques rápidos em "Curtir" (FR-SOC-010, write-sets W40/W41): uma gravação
// por vez, o resultado final é o do último toque, sem curtida duplicada.
import {
  createLikeSync,
  writeLikeChange,
  type LikeWriteOutcome,
} from '../src/modules/social/like-toggle-flow';
import { TimeoutError } from '../src/lib/timeout';

const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

describe('writeLikeChange', () => {
  it('should be saved when the write succeeds', async () => {
    const readState = jest.fn();

    await expect(
      writeLikeChange({ isLiked: true, write: async () => undefined, readState }),
    ).resolves.toEqual({ kind: 'saved' });
    expect(readState).not.toHaveBeenCalled();
  });

  it('should be gone when denied and the post no longer exists', async () => {
    await expect(
      writeLikeChange({
        isLiked: true,
        write: async () => Promise.reject(denied()),
        readState: async () => ({ postExists: false, isLiked: false }),
      }),
    ).resolves.toEqual({ kind: 'gone' });
  });

  it('should be saved when denied because another device already liked', async () => {
    await expect(
      writeLikeChange({
        isLiked: true,
        write: async () => Promise.reject(denied()),
        readState: async () => ({ postExists: true, isLiked: true }),
      }),
    ).resolves.toEqual({ kind: 'saved' });
  });

  it('should fail with the state read on the server when denied (blocked, no longer a contact)', async () => {
    await expect(
      writeLikeChange({
        isLiked: true,
        write: async () => Promise.reject(denied()),
        readState: async () => ({ postExists: true, isLiked: false }),
      }),
    ).resolves.toEqual({ kind: 'failed', isLiked: false });
  });

  it('should fail with the previous state after 15 s without reading again', async () => {
    const readState = jest.fn();

    await expect(
      writeLikeChange({
        isLiked: false,
        write: async () => Promise.reject(new TimeoutError()),
        readState,
      }),
    ).resolves.toEqual({ kind: 'failed', isLiked: true });
    expect(readState).not.toHaveBeenCalled();
  });

  it('should fail with the previous state when the reread also fails', async () => {
    await expect(
      writeLikeChange({
        isLiked: true,
        write: async () => Promise.reject(denied()),
        readState: async () => Promise.reject(new Error('offline')),
      }),
    ).resolves.toEqual({ kind: 'failed', isLiked: false });
  });
});

/** Gravações controladas pelo teste: cada uma termina quando o teste manda. */
function controlledWrites() {
  const pending: { isLiked: boolean; finish: (outcome: LikeWriteOutcome) => void }[] = [];
  const writeChange = jest.fn(
    (isLiked: boolean) =>
      new Promise<LikeWriteOutcome>(resolve => pending.push({ isLiked, finish: resolve })),
  );
  const finishNext = async (outcome: LikeWriteOutcome = { kind: 'saved' }) => {
    pending.shift()?.finish(outcome);
    await Promise.resolve();
    await Promise.resolve();
  };
  return { writeChange, pending, finishNext };
}

function syncWith(confirmedIsLiked: boolean, writeChange: (isLiked: boolean) => Promise<LikeWriteOutcome>) {
  const events = {
    onChange: jest.fn(),
    onFailure: jest.fn(),
    onGone: jest.fn(),
    onIdle: jest.fn(),
  };
  const sync = createLikeSync({ confirmedIsLiked, writeChange, ...events });
  return { sync, ...events };
}

describe('createLikeSync', () => {
  it('should show the new state at once and write it', async () => {
    const writes = controlledWrites();
    const { sync, onChange, onIdle } = syncWith(false, writes.writeChange);

    expect(sync.toggle()).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(true);
    await writes.finishNext();

    expect(writes.writeChange).toHaveBeenCalledTimes(1);
    expect(writes.writeChange).toHaveBeenCalledWith(true);
    expect(onIdle).toHaveBeenCalledTimes(1);
  });

  it('should end liked after 5 rapid taps, with one write at a time and no duplicate like', async () => {
    const writes = controlledWrites();
    const { sync, onChange, onIdle } = syncWith(false, writes.writeChange);

    for (let tapIndex = 0; tapIndex < 5; tapIndex += 1) {
      sync.toggle();
    }
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(writes.pending).toHaveLength(1);
    await writes.finishNext();

    // The first write (like) already matches the last tap: nothing else to write.
    expect(writes.writeChange.mock.calls).toEqual([[true]]);
    expect(onIdle).toHaveBeenCalledTimes(1);
  });

  it('should write again only when the last tap differs from the confirmed state', async () => {
    const writes = controlledWrites();
    const { sync, onIdle } = syncWith(false, writes.writeChange);

    sync.toggle(); // like (writing)
    sync.toggle(); // unlike
    sync.toggle(); // like
    sync.toggle(); // unlike: desired false
    await writes.finishNext(); // like confirmed, desired false → unlike
    expect(writes.pending).toHaveLength(1);
    await writes.finishNext();

    expect(writes.writeChange.mock.calls).toEqual([[true], [false]]);
    expect(onIdle).toHaveBeenCalledTimes(1);
  });

  it('should go back to the confirmed state and report the failure', async () => {
    const writes = controlledWrites();
    const { sync, onChange, onFailure, onIdle } = syncWith(true, writes.writeChange);

    sync.toggle(); // unlike
    await writes.finishNext({ kind: 'failed', isLiked: true });

    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(onFailure).toHaveBeenCalledWith(false);
    expect(onIdle).toHaveBeenCalledTimes(1);
  });

  it('should drop the taps made during a failed write', async () => {
    const writes = controlledWrites();
    const { sync, onChange } = syncWith(false, writes.writeChange);

    sync.toggle();
    sync.toggle();
    sync.toggle();
    await writes.finishNext({ kind: 'failed', isLiked: false });

    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(writes.writeChange).toHaveBeenCalledTimes(1);
  });

  it('should stop and report when the post was deleted', async () => {
    const writes = controlledWrites();
    const { sync, onGone, onIdle } = syncWith(false, writes.writeChange);

    sync.toggle();
    sync.toggle();
    sync.toggle();
    await writes.finishNext({ kind: 'gone' });

    expect(onGone).toHaveBeenCalledTimes(1);
    expect(onIdle).not.toHaveBeenCalled();
    expect(writes.writeChange).toHaveBeenCalledTimes(1);
  });

  it('should start a new write when tapped again after becoming idle', async () => {
    const writes = controlledWrites();
    const { sync } = syncWith(false, writes.writeChange);

    sync.toggle();
    await writes.finishNext();
    sync.toggle();
    await writes.finishNext();

    expect(writes.writeChange.mock.calls).toEqual([[true], [false]]);
  });
});
