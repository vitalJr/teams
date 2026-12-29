// Contadores do cartão depois das minhas ações na Postagem (STEP-SOC-06,
// FR-SOC-010, FR-SOC-011): Novidades e Postagens do perfil mostram na hora
// as curtidas e os comentários que mudei, sem escuta por item (A38).
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useKnownPostCounters } from '../src/hooks/useKnownPostCounters';
import { usePost } from '../src/hooks/usePost';
import { withKnownCounters, type SeenPageCounters } from '../src/lib/known-counters';
import type { Post } from '../src/lib/posts';
import {
  forgetKnownPostCountersForTests,
  knownPostCounters,
  rememberPostCounters,
  subscribeKnownPostCounters,
} from '../src/modules/social/known-post-counters';

let mockPostListener: ((post: Post | null) => void) | null = null;
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => false }));
jest.mock('../src/modules/social/posts.service', () => ({
  subscribePost: (_authorUid: string, _postId: string, onData: (post: Post | null) => void) => {
    mockPostListener = onData;
    return () => {
      mockPostListener = null;
    };
  },
}));

const pagePost = (changes: Partial<Post> = {}): Post => ({
  id: 'p1',
  authorUid: 'ana',
  text: 'oi',
  createdAt: 1,
  likeCount: 2,
  commentCount: 3,
  ...changes,
});

let shownPosts: readonly Post[] = [];
function FeedList({ posts }: { posts: readonly Post[] }) {
  shownPosts = useKnownPostCounters(posts);
  return null;
}
function OpenPost() {
  usePost('ana', 'p1');
  return null;
}

let listRoot: Root;
let postRoot: Root;
const shownCounts = () => ({
  likeCount: shownPosts[0]?.likeCount,
  commentCount: shownPosts[0]?.commentCount,
});

/** Abre a Postagem, recebe os valores da escuta e volta para a lista. */
async function openPostAndReceive(...livePosts: Post[]) {
  postRoot = createRoot();
  await act(async () => postRoot.render(<OpenPost />));
  for (const livePost of livePosts) {
    await act(async () => mockPostListener?.(livePost));
  }
  await act(async () => postRoot.unmount());
}

beforeEach(() => {
  forgetKnownPostCountersForTests();
  listRoot = createRoot();
  postRoot = createRoot();
  shownPosts = [];
});

afterEach(() => {
  act(() => listRoot.unmount());
});

describe('feed card counts after my actions on the Postagem screen', () => {
  it('should show the page counts while nothing changed', async () => {
    await act(async () => listRoot.render(<FeedList posts={[pagePost()]} />));

    expect(shownCounts()).toEqual({ likeCount: 2, commentCount: 3 });
  });

  it('should add 1 comment on the card after commenting on the post and going back', async () => {
    await act(async () => listRoot.render(<FeedList posts={[pagePost()]} />));

    await openPostAndReceive(pagePost(), pagePost({ commentCount: 4 }));

    expect(shownCounts()).toEqual({ likeCount: 2, commentCount: 4 });
  });

  it('should subtract 1 comment on the card after deleting a comment there', async () => {
    await act(async () => listRoot.render(<FeedList posts={[pagePost()]} />));

    await openPostAndReceive(pagePost({ commentCount: 2 }));

    expect(shownCounts()).toEqual({ likeCount: 2, commentCount: 2 });
  });

  it('should follow a like and an unlike made on the post', async () => {
    await act(async () => listRoot.render(<FeedList posts={[pagePost()]} />));

    await openPostAndReceive(pagePost({ likeCount: 3 }));
    expect(shownCounts().likeCount).toBe(3);

    await openPostAndReceive(pagePost({ likeCount: 2 }));
    expect(shownCounts().likeCount).toBe(2);
  });

  it('should go back to the old count when the write fails (the listener reverts it)', async () => {
    await act(async () => listRoot.render(<FeedList posts={[pagePost()]} />));

    await openPostAndReceive(pagePost({ commentCount: 4 }), pagePost({ commentCount: 3 }));

    expect(shownCounts()).toEqual({ likeCount: 2, commentCount: 3 });
  });

  it('should update the card at once while the list stays mounted under the post', async () => {
    await act(async () => listRoot.render(<FeedList posts={[pagePost()]} />));
    await act(async () => postRoot.render(<OpenPost />));

    await act(async () => mockPostListener?.(pagePost({ likeCount: 3, commentCount: 4 })));

    expect(shownCounts()).toEqual({ likeCount: 3, commentCount: 4 });
    await act(async () => postRoot.unmount());
  });

  it('should keep the page values for the other posts', async () => {
    await act(async () =>
      listRoot.render(<FeedList posts={[pagePost(), pagePost({ id: 'p2', likeCount: 7 })]} />),
    );

    await openPostAndReceive(pagePost({ likeCount: 9 }));

    expect(shownPosts.map(post => post.likeCount)).toEqual([9, 7]);
  });

  it('should prefer a newer page read over the counts seen on the post', async () => {
    await act(async () => listRoot.render(<FeedList posts={[pagePost()]} />));
    await openPostAndReceive(pagePost({ commentCount: 4 }));

    await act(async () => listRoot.render(<FeedList posts={[pagePost({ commentCount: 6 })]} />));

    expect(shownCounts().commentCount).toBe(6);
  });

  it('should ignore counts seen before the list was opened (its page is newer)', async () => {
    await openPostAndReceive(pagePost({ commentCount: 1 }));

    await act(async () => listRoot.render(<FeedList posts={[pagePost()]} />));

    expect(shownCounts().commentCount).toBe(3);
  });

  it('should remember nothing for a deleted post', async () => {
    await act(async () => postRoot.render(<OpenPost />));
    await act(async () => mockPostListener?.(null));
    await act(async () => postRoot.unmount());

    expect(knownPostCounters('me', 'ana', 'p1')).toBeUndefined();
  });
});

describe('known post counters store', () => {
  it('should notify only when a counter changes', () => {
    const listener = jest.fn();
    subscribeKnownPostCounters(listener);

    rememberPostCounters('me', pagePost());
    rememberPostCounters('me', pagePost());
    rememberPostCounters('me', pagePost({ likeCount: 5 }));

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('should keep the counts of each signed-in user apart', () => {
    rememberPostCounters('me', pagePost({ likeCount: 5 }));

    expect(knownPostCounters('other', 'ana', 'p1')).toBeUndefined();
  });
});

describe('withKnownCounters', () => {
  const known = { likeCount: 8, commentCount: 9, version: 2 };

  it('should return the page post without known counts', () => {
    const post = pagePost();
    expect(withKnownCounters(post, undefined, 0, new Map())).toBe(post);
  });

  it('should ignore known counts older than the list', () => {
    const post = pagePost();
    expect(withKnownCounters(post, known, 2, new Map())).toBe(post);
  });

  it('should use known counts newer than the list while the page is the same', () => {
    const seenPages = new Map<string, SeenPageCounters>();
    expect(withKnownCounters(pagePost(), known, 1, seenPages)).toMatchObject({
      likeCount: 8,
      commentCount: 9,
    });
    expect(withKnownCounters(pagePost(), known, 1, seenPages).likeCount).toBe(8);
  });

  it('should use the page once it was read again with other counts', () => {
    const seenPages = new Map<string, SeenPageCounters>();
    withKnownCounters(pagePost(), known, 1, seenPages);
    expect(withKnownCounters(pagePost({ likeCount: 4 }), known, 1, seenPages).likeCount).toBe(4);
  });
});
