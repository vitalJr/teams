// Pílula "Novas mensagens": altura mínima, sem corte com fonte grande (STEP-DSG-12, item 6).
import React, { act } from 'react';
import { StyleSheet } from 'react-native';
import { createRoot, type Root } from 'test-renderer';
import { NewMessagesButton } from '../src/components/chat/NewMessagesButton';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

let root: Root;

beforeEach(() => {
  root = createRoot();
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('NewMessagesButton pill', () => {
  it('should use a minimum height of 40 instead of a fixed height', async () => {
    await act(async () => {
      root.render(<NewMessagesButton hasNewMessages onPress={jest.fn()} />);
    });

    const pill = root.container.queryAll(
      node => StyleSheet.flatten(node.props?.style)?.minHeight === 40,
    )[0];
    expect(pill).toBeDefined();
    expect(StyleSheet.flatten(pill?.props.style).height).toBeUndefined();
  });
});
