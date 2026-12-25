import { createGroupDirectory } from '../src/lib/group-directory';

const flush = () => new Promise<void>(resolve => setImmediate(resolve));

function setup() {
  const readMembers = jest.fn(
    async (_groupId: string, memberUids: readonly string[]) =>
      memberUids
        .filter(memberUid => memberUid !== 'denied')
        .map(memberUid => ({ id: memberUid, name: `Nome ${memberUid}` })),
  );
  const readMessage = jest.fn(async (_groupId: string, messageId: string) => ({
    id: messageId,
    type: 'system',
    senderUid: 'bia',
    event: 'groupCreated',
  }));
  const directory = createGroupDirectory({ readMembers, readMessage });
  return { directory, readMembers, readMessage };
}

describe('createGroupDirectory', () => {
  it('should store the read entries and mark the unreadable ones as null', async () => {
    const { directory } = setup();

    directory.requestMembers('G1', ['bia', 'denied']);
    await flush();

    const members = directory.getSnapshot().members.get('G1');
    expect(members?.get('bia')).toEqual({ id: 'bia', name: 'Nome bia' });
    expect(members?.get('denied')).toBeNull();
  });

  it('should read each member only once', async () => {
    const { directory, readMembers } = setup();

    directory.requestMembers('G1', ['bia']);
    directory.requestMembers('G1', ['bia']);
    await flush();
    directory.requestMembers('G1', ['bia']);

    expect(readMembers).toHaveBeenCalledTimes(1);
  });

  it('should read only the members still missing', async () => {
    const { directory, readMembers } = setup();

    directory.requestMembers('G1', ['bia']);
    await flush();
    directory.requestMembers('G1', ['bia', 'caio']);

    expect(readMembers).toHaveBeenLastCalledWith('G1', ['caio']);
  });

  it('should try again after a failed read', async () => {
    const { directory, readMembers } = setup();
    readMembers.mockRejectedValueOnce(new Error('offline'));

    directory.requestMembers('G1', ['bia']);
    await flush();
    directory.requestMembers('G1', ['bia']);
    await flush();

    expect(readMembers).toHaveBeenCalledTimes(2);
    expect(directory.getSnapshot().members.get('G1')?.get('bia')).toEqual({
      id: 'bia',
      name: 'Nome bia',
    });
  });

  it('should read a message once and keep it by group and id', async () => {
    const { directory, readMessage } = setup();

    directory.requestMessage('G1', 'm1');
    directory.requestMessage('G1', 'm1');
    await flush();

    expect(readMessage).toHaveBeenCalledTimes(1);
    expect(directory.getSnapshot().messages.get('G1/m1')?.event).toBe(
      'groupCreated',
    );
  });

  it('should notify the listeners when something is stored', async () => {
    const { directory } = setup();
    const listener = jest.fn();
    directory.subscribe(listener);

    directory.requestMessage('G1', 'm1');
    await flush();

    expect(listener).toHaveBeenCalled();
  });

  it('should drop results that arrive after clear (end of session)', async () => {
    const { directory } = setup();

    directory.requestMembers('G1', ['bia']);
    directory.clear();
    await flush();

    expect(directory.getSnapshot().members.size).toBe(0);
  });
});
