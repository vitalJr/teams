// W30 e a escolha da tela da exclusão (STEP-DEL-02, write-sets, screens.md §16.2).
import {
  buildAccountDeletionUpdate,
  deletionScreen,
  type AccountDeletionInput,
  type DeletionFacts,
} from '../src/lib/account-deletion';

const TIMESTAMP = { '.sv': 'timestamp' };

const baseInput = (
  changes: Partial<AccountDeletionInput> = {},
): AccountDeletionInput => ({
  myUid: 'alice',
  myEmail: 'Alice.Silva@Example.com',
  contactUids: [],
  receivedFromUids: [],
  sentToUids: [],
  chatIds: [],
  groups: [],
  timestamp: TIMESTAMP,
  ...changes,
});

describe('buildAccountDeletionUpdate', () => {
  it('should delete every own node, the e-mail index and write the marker', () => {
    const changes = buildAccountDeletionUpdate(baseInput());

    expect(changes).toEqual({
      'users/alice': null,
      'publicProfiles/alice': null,
      'contacts/alice': null,
      'contactRequests/alice': null,
      'sentRequests/alice': null,
      'blocks/alice': null,
      'conversations/alice': null,
      'hiddenMessages/alice': null,
      'presence/alice': null,
      'privacySettings/alice': null,
      'socialProfiles/alice': null,
      'scraps/alice': null,
      'socialRate/alice': null,
      'testimonialsPending/alice': null,
      'testimonialsApproved/alice': null,
      'posts/alice': null,
      'postPhotos/alice': null,
      'postPreviews/alice': null,
      'photoCounts/alice': null,
      'feed/alice': null,
      'likes/alice': null,
      'comments/alice': null,
      'visitSettings/alice': null,
      'visits/alice': null,
      'reportCopies/alice': null,
      'userEmails/alice,silva@example,com': null,
      'deletedUsers/alice': { deletedAt: TIMESTAMP },
    });
  });

  it('should remove the visits I made and their socialOut entries (STEP-SOC-08)', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({ visitedOwnerUids: ['bob', 'carol'] }),
    );

    expect(changes['visits/bob/alice']).toBeNull();
    expect(changes['socialOut/alice/visits/bob']).toBeNull();
    expect(changes['visits/carol/alice']).toBeNull();
    expect(changes['socialOut/alice/visits/carol']).toBeNull();
  });

  it('should remove the copies of my reports and my socialOut entries, keeping reports (STEP-SOC-09)', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        myReports: [
          { contentKey: 'scrap_alice_s1', authorUid: 'bob', reportId: 'r1' },
          { contentKey: 'testimonial_dave_carol', authorUid: 'carol', reportId: 'r2' },
        ],
      }),
    );

    expect(changes['reportCopies/bob/r1']).toBeNull();
    expect(changes['socialOut/alice/reports/scrap_alice_s1']).toBeNull();
    expect(changes['reportCopies/carol/r2']).toBeNull();
    expect(changes['socialOut/alice/reports/testimonial_dave_carol']).toBeNull();
    expect(Object.keys(changes).some(path => path.startsWith('reports/'))).toBe(false);
  });

  it('should delete the copies of the reports against me as a whole node, without reading them', () => {
    const changes = buildAccountDeletionUpdate(baseInput());

    expect(changes['reportCopies/alice']).toBeNull();
    expect(changes).not.toHaveProperty('reports/alice');
  });

  it('should never write a path inside visits/me for a visit to myself', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({ visitedOwnerUids: ['alice'] }),
    );

    expect(changes).not.toHaveProperty('visits/alice/alice');
    expect(changes['visits/alice']).toBeNull();
  });

  it('should remove my like on another person’s post with the counter −1 (STEP-SOC-05)', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        writtenLikes: [{ postId: 'p1', postAuthorUid: 'bob', isStillLiked: true }],
        counterIncrement: delta => ({ increment: delta }),
      }),
    );

    expect(changes['likes/bob/p1/alice']).toBeNull();
    expect(changes['posts/bob/p1/likeCount']).toEqual({ increment: -1 });
    expect(changes['socialOut/alice/likes/p1']).toBeNull();
  });

  it('should only remove the socialOut entry when my like no longer exists', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        writtenLikes: [{ postId: 'p1', postAuthorUid: 'bob', isStillLiked: false }],
        counterIncrement: delta => ({ increment: delta }),
      }),
    );

    expect(changes['socialOut/alice/likes/p1']).toBeNull();
    expect(changes).not.toHaveProperty('likes/bob/p1/alice');
    expect(changes).not.toHaveProperty('posts/bob/p1/likeCount');
  });

  it('should only remove the socialOut entry for a like on my own post (likes/alice goes whole)', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        writtenLikes: [{ postId: 'p1', postAuthorUid: 'alice', isStillLiked: true }],
        counterIncrement: delta => ({ increment: delta }),
      }),
    );

    expect(changes['socialOut/alice/likes/p1']).toBeNull();
    expect(changes['likes/alice']).toBeNull();
    expect(changes).not.toHaveProperty('likes/alice/p1/alice');
    expect(changes).not.toHaveProperty('posts/alice/p1/likeCount');
  });

  it('should refuse to build a like removal without counterIncrement', () => {
    expect(() =>
      buildAccountDeletionUpdate(
        baseInput({
          writtenLikes: [{ postId: 'p1', postAuthorUid: 'bob', isStillLiked: true }],
        }),
      ),
    ).toThrow('counterIncrement');
  });

  const writtenComment = (
    commentId: string,
    postAuthorUid: string,
    postId: string,
    isStillThere = true,
  ) => ({ commentId, postAuthorUid, postId, isStillThere });

  it('should remove my comments on another person’s post with one counter −k per post (STEP-SOC-06)', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        writtenComments: [
          writtenComment('c1', 'bob', 'p1'),
          writtenComment('c2', 'bob', 'p1'),
          writtenComment('c3', 'bob', 'p1'),
          writtenComment('c4', 'carol', 'p9'),
        ],
        counterIncrement: delta => ({ increment: delta }),
      }),
    );

    expect(changes['comments/bob/p1/c1']).toBeNull();
    expect(changes['comments/bob/p1/c3']).toBeNull();
    expect(changes['posts/bob/p1/commentCount']).toEqual({ increment: -3 });
    expect(changes['comments/carol/p9/c4']).toBeNull();
    expect(changes['posts/carol/p9/commentCount']).toEqual({ increment: -1 });
    expect(changes['socialOut/alice/comments/c2']).toBeNull();
  });

  it('should only remove the socialOut entry when my comment no longer exists', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        writtenComments: [writtenComment('c1', 'bob', 'p1', false)],
        counterIncrement: delta => ({ increment: delta }),
      }),
    );

    expect(changes['socialOut/alice/comments/c1']).toBeNull();
    expect(changes).not.toHaveProperty('comments/bob/p1/c1');
    expect(changes).not.toHaveProperty('posts/bob/p1/commentCount');
  });

  it('should only remove the socialOut entry for a comment on my own post (comments/alice goes whole)', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        writtenComments: [writtenComment('c1', 'alice', 'p1')],
        counterIncrement: delta => ({ increment: delta }),
      }),
    );

    expect(changes['socialOut/alice/comments/c1']).toBeNull();
    expect(changes['comments/alice']).toBeNull();
    expect(changes).not.toHaveProperty('comments/alice/p1/c1');
    expect(changes).not.toHaveProperty('posts/alice/p1/commentCount');
  });

  it('should refuse to build a comment removal without counterIncrement', () => {
    expect(() =>
      buildAccountDeletionUpdate(
        baseInput({ writtenComments: [writtenComment('c1', 'bob', 'p1')] }),
      ),
    ).toThrow('counterIncrement');
  });

  it('should not touch the feed entries of my posts on my contacts (STEP-SOC-04, BR-SOC-014)', () => {
    const changes = buildAccountDeletionUpdate(baseInput({ contactUids: ['bob'] }));

    expect(Object.keys(changes).filter(path => path.startsWith('feed/bob'))).toEqual([]);
  });

  it('should delete each scrap I wrote on other profiles with its socialOut entry (STEP-SOC-02)', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({ writtenScraps: [{ scrapId: 's1', ownerUid: 'bob' }] }),
    );

    expect(changes['scraps/bob/s1']).toBeNull();
    expect(changes['socialOut/alice/scraps/s1']).toBeNull();
    expect(changes).not.toHaveProperty('socialOut/alice');
  });

  it('should delete my testimonial on each profile, pending or approved, with its socialOut entry (STEP-SOC-03)', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({ testimonialOwnerUids: ['bob'] }),
    );

    expect(changes['testimonialsPending/bob/alice']).toBeNull();
    expect(changes['testimonialsApproved/bob/alice']).toBeNull();
    expect(changes['socialOut/alice/testimonials/bob']).toBeNull();
  });

  it('should remove my entries from contacts and from both request lists', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        contactUids: ['bob'],
        receivedFromUids: ['dave'],
        sentToUids: ['carol'],
      }),
    );

    expect(changes['contacts/bob/alice']).toBeNull();
    expect(changes['sentRequests/dave/alice']).toBeNull();
    expect(changes['contactRequests/carol/alice']).toBeNull();
  });

  it('should anonymize the partner summary of each 1:1 chat and clear reads and typing', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({ chatIds: ['alice_bob'] }),
    );

    expect(changes).toMatchObject({
      'conversations/bob/alice_bob/name': null,
      'conversations/bob/alice_bob/email': null,
      'chatReads/alice_bob/alice': null,
      'typing/alice_bob/alice': null,
    });
  });

  it('should clear reads and typing in groups without touching the summaries of others', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({ chatIds: ['groupOne'] }),
    );

    expect(changes['chatReads/groupOne/alice']).toBeNull();
    expect(changes['typing/groupOne/alice']).toBeNull();
    const summaryPaths = Object.keys(changes).filter(
      path =>
        path.startsWith('conversations/') && path !== 'conversations/alice',
    );
    expect(summaryPaths).toEqual([]);
  });

  it('should skip the anonymization of a malformed 1:1 chat id', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({ chatIds: ['bob_alice'] }),
    );

    expect(changes['conversations/bob/bob_alice/name']).toBeUndefined();
    expect(changes['chatReads/bob_alice/alice']).toBeNull();
  });

  it('should leave an active group with leftAt and drop my name there', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        groups: [
          {
            groupId: 'groupOne',
            status: 'active',
            members: [
              { id: 'alice', role: 'member', joinedAt: 1 },
              { id: 'bob', role: 'admin', joinedAt: 2 },
            ],
          },
        ],
      }),
    );

    expect(changes['chatMembers/groupOne/alice/leftAt']).toBe(TIMESTAMP);
    expect(changes['chatMembers/groupOne/alice/name']).toBeNull();
    expect(changes['chatMembers/groupOne/bob/role']).toBeUndefined();
  });

  it('should only drop my name in a group I had already left', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({ groups: [{ groupId: 'groupTwo', status: 'left' }] }),
    );

    expect(changes['chatMembers/groupTwo/alice/name']).toBeNull();
    expect(changes['chatMembers/groupTwo/alice/leftAt']).toBeUndefined();
  });

  it('should promote the oldest active member when I am the only active admin', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        groups: [
          {
            groupId: 'groupOne',
            status: 'active',
            members: [
              { id: 'alice', role: 'admin', joinedAt: 3 },
              { id: 'hank', role: 'member', joinedAt: 2 },
              { id: 'bob', role: 'member', joinedAt: 1 },
              { id: 'erin', role: 'member', joinedAt: 0, leftAt: 5 },
            ],
          },
        ],
      }),
    );

    expect(changes['chatMembers/groupOne/bob/role']).toBe('admin');
    expect(changes['chatMembers/groupOne/hank/role']).toBeUndefined();
    expect(changes['chatMembers/groupOne/erin/role']).toBeUndefined();
  });

  it('should break a joinedAt tie by the lowest uid when promoting', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        groups: [
          {
            groupId: 'groupOne',
            status: 'active',
            members: [
              { id: 'alice', role: 'admin', joinedAt: 1 },
              { id: 'dave', role: 'member', joinedAt: 2 },
              { id: 'carol', role: 'member', joinedAt: 2 },
            ],
          },
        ],
      }),
    );

    expect(changes['chatMembers/groupOne/carol/role']).toBe('admin');
    expect(changes['chatMembers/groupOne/dave/role']).toBeUndefined();
  });

  it('should not promote anyone when another active admin remains', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        groups: [
          {
            groupId: 'groupThree',
            status: 'active',
            members: [
              { id: 'alice', role: 'admin', joinedAt: 1 },
              { id: 'bob', role: 'admin', joinedAt: 2 },
              { id: 'carol', role: 'member', joinedAt: 0 },
            ],
          },
        ],
      }),
    );

    expect(changes['chatMembers/groupThree/carol/role']).toBeUndefined();
  });

  it('should not promote anyone in a group where I am the only active member', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({
        groups: [
          {
            groupId: 'groupFour',
            status: 'active',
            members: [
              { id: 'alice', role: 'admin', joinedAt: 1 },
              { id: 'bob', role: 'member', joinedAt: 0, leftAt: 2 },
            ],
          },
        ],
      }),
    );

    expect(changes['chatMembers/groupFour/bob/role']).toBeUndefined();
    expect(changes['chatMembers/groupFour/alice/leftAt']).toBe(TIMESTAMP);
  });

  it('should never write messages, attachments or chats', () => {
    const changes = buildAccountDeletionUpdate(
      baseInput({ chatIds: ['alice_bob', 'groupOne'] }),
    );

    const forbidden = Object.keys(changes).filter(path =>
      /^(messages|attachments|chats)\//.test(path),
    );
    expect(forbidden).toEqual([]);
  });
});

const facts = (changes: Partial<DeletionFacts> = {}): DeletionFacts => ({
  write: 'none',
  hasTimedOut: false,
  isUncertainStored: false,
  marker: 'unknown',
  loginDeletion: 'none',
  ...changes,
});

describe('deletionScreen', () => {
  it('should stay on the confirmation while the write is pending under 10 s', () => {
    expect(deletionScreen(facts({ write: 'pending' }))).toBe('confirm');
  });

  it('should show the uncertain result when the write is pending after 10 s', () => {
    expect(deletionScreen(facts({ write: 'pending', hasTimedOut: true }))).toBe(
      'uncertain',
    );
  });

  it('should ignore a cached marker while the write of this process is pending', () => {
    expect(
      deletionScreen(
        facts({ write: 'pending', hasTimedOut: true, marker: 'present' }),
      ),
    ).toBe('uncertain');
  });

  it('should go back to the confirmation with the error when the write is rejected', () => {
    expect(deletionScreen(facts({ write: 'rejected' }))).toBe('confirmFailed');
  });

  it('should go to the login when the write resolved and the login was deleted', () => {
    expect(
      deletionScreen(facts({ write: 'resolved', loginDeletion: 'done' })),
    ).toBe('login');
  });

  it('should show the incomplete deletion when the login deletion failed', () => {
    expect(
      deletionScreen(facts({ write: 'resolved', loginDeletion: 'failed' })),
    ).toBe('incomplete');
  });

  it('should go to the login after "Concluir exclusão" succeeds', () => {
    expect(deletionScreen(facts({ loginDeletion: 'done' }))).toBe('login');
  });

  it('should keep the uncertain result on a new process until the marker is read', () => {
    expect(deletionScreen(facts({ isUncertainStored: true }))).toBe(
      'uncertain',
    );
  });

  it('should show the incomplete deletion on a new process with the marker', () => {
    expect(
      deletionScreen(facts({ isUncertainStored: true, marker: 'present' })),
    ).toBe('incomplete');
  });

  it('should go back to the confirmation on a new process without the marker', () => {
    expect(
      deletionScreen(facts({ isUncertainStored: true, marker: 'absent' })),
    ).toBe('confirmFailed');
  });

  it('should show the incomplete deletion at sign-in when the marker exists', () => {
    expect(deletionScreen(facts({ marker: 'present' }))).toBe('incomplete');
  });

  it('should leave the normal session at sign-in without the marker', () => {
    expect(deletionScreen(facts({ marker: 'absent' }))).toBe('confirm');
  });
});
