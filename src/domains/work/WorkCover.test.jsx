// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../api/axiosCore', () => ({ default: { put: vi.fn() } }));
import api from '../../api/axiosCore';
import WorkCover from './WorkCover';

afterEach(cleanup);

it('대문 위치를 저장하면 설정만 바뀌고 다른 설정과 본문은 그대로다', async () => {
  api.put.mockResolvedValue({});
  const noop = () => {};
  render(
    <MemoryRouter>
      <WorkCover work={{ id: 5, title: '작품', meta: '{"alias":"가","coverY":10}', description: '본문' }} workId="5" coverExt="png" coverUrl="" coverY={40}
        setCoverY={noop} isCoverEdit setIsCoverEdit={noop} isCoverDragging={false} setIsCoverDragging={noop} setWork={noop} />
    </MemoryRouter>
  );
  fireEvent.click(screen.getByText(/저장/));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/works/5', expect.objectContaining({ meta: '{"alias":"가","coverY":40}', description: '본문' })));
});
