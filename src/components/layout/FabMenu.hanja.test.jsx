// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
// Alt+H 한자 변환 결과가 화면 글자뿐 아니라 React 상태(저장되는 값)까지 바꾸는지.
import React, { useState } from 'react';
import { it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../api/axiosCore', () => ({ default: { get: vi.fn(() => Promise.resolve({ data: [] })) } }));
vi.mock('../../utils/dictLocalDb', () => ({
  seedDictIfNeeded: vi.fn(),
  resolveCycleReplacement: vi.fn(async () => ({ matchLength: 2, replacement: '묘연(妙緣)' })),
}));
vi.mock('../../domains/memo/fab/FabMemoModal', () => ({ default: () => null }));

import FabMenu from './FabMenu';

afterEach(cleanup);

let saved;
const Host = () => {
  const [v, setV] = useState('앞 묘연 뒤');
  saved = v;
  return <><textarea value={v} onChange={(e) => setV(e.target.value)} /><FabMenu /></>;
};

it('Alt+H 로 바꾼 글자가 상태에 반영되고 커서는 바뀐 글자 뒤에 있다', async () => {
  const { container } = render(<MemoryRouter><Host /></MemoryRouter>);
  const el = container.querySelector('textarea');
  el.focus();
  el.setSelectionRange(4, 4);
  await act(async () => { fireEvent.keyDown(el, { key: 'h', altKey: true }); });
  expect(saved).toBe('앞 묘연(妙緣) 뒤');
  expect(el.value).toBe(saved);
  expect(el.selectionStart).toBe(8);
});
