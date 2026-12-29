// Comentários no rodapé do cartão (STEP-SOC-06, FR-SOC-011, design social SOC-06):
// "X curtidas · Y comentários" e o botão "Comentar".
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { PostLikesFooter } from '../src/components/social/PostLikesFooter';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

let root: Root;
function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') return [node];
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const pressableLabeled = (label: string) =>
  (root.container.queryAll(
    (node: any) => node.props?.accessibilityLabel === label && typeof node.props?.onClick === 'function',
  ) as any[])[0];

const likes = { isLiked: false, count: 2, onToggle: jest.fn(), onOpenLikes: jest.fn() };

beforeEach(() => {
  root = createRoot();
});

afterEach(() => {
  act(() => root.unmount());
});

describe('PostLikesFooter with comments', () => {
  it('should show the likes and the comments count side by side', async () => {
    const comments = { count: 3, onComment: jest.fn(), onOpenComments: jest.fn() };
    await act(async () => root.render(<PostLikesFooter {...likes} comments={comments} />));

    expect(shownTexts()).toContain('2 curtidas|·|3 comentários');
  });

  it('should hide the comments count when there are none, keeping "Comentar"', async () => {
    const comments = { count: 0, onComment: jest.fn(), onOpenComments: jest.fn() };
    await act(async () => root.render(<PostLikesFooter {...likes} comments={comments} />));

    expect(shownTexts()).not.toContain('comentário');
    expect(shownTexts()).not.toContain('·');
    expect(pressableLabeled('Comentar')).toBeDefined();
  });

  it('should call onComment when "Comentar" is pressed', async () => {
    const comments = { count: 1, onComment: jest.fn(), onOpenComments: jest.fn() };
    await act(async () => root.render(<PostLikesFooter {...likes} comments={comments} />));

    await act(async () => pressableLabeled('Comentar').props.onClick());

    expect(comments.onComment).toHaveBeenCalledTimes(1);
  });

  it('should open the comments when the count is pressed', async () => {
    const comments = { count: 1, onComment: jest.fn(), onOpenComments: jest.fn() };
    await act(async () => root.render(<PostLikesFooter {...likes} comments={comments} />));
    const countButton = (root.container.queryAll(
      (node: any) =>
        typeof node.props?.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.startsWith('1 comentário') &&
        typeof node.props?.onClick === 'function',
    ) as any[])[0];

    await act(async () => countButton.props.onClick());

    expect(comments.onOpenComments).toHaveBeenCalledTimes(1);
  });

  it('should show no "Comentar" button without the comments prop', async () => {
    await act(async () => root.render(<PostLikesFooter {...likes} />));

    expect(pressableLabeled('Comentar')).toBeUndefined();
  });
});
