// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import React, { useRef } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { useCodeCopyButtons } from './useCodeCopyButtons';

const Box = ({ html }) => {
  const ref = useRef(null);
  useCodeCopyButtons(ref, [html]);
  return <div ref={ref} dangerouslySetInnerHTML={{ __html: html }} />;
};

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('useCodeCopyButtons', () => {
  it('코드 블록마다 복사 버튼이 하나씩 붙는다', () => {
    render(<Box html={'<pre><code>a</code></pre><pre><code>b</code></pre><p>x</p>'} />);
    expect(screen.getAllByLabelText('코드 복사')).toHaveLength(2);
  });

  it('인라인 코드에는 붙지 않는다', () => {
    render(<Box html={'<p><code>a</code></p>'} />);
    expect(screen.queryByLabelText('코드 복사')).toBeNull();
  });

  it('누르면 코드 글자만 복사하고 복사됨으로 바뀐다', async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Box html={'<pre><code>line1\nline2\n</code></pre>'} />);
    fireEvent.click(screen.getByLabelText('코드 복사'));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('line1\nline2'));
    await waitFor(() => expect(screen.getByLabelText('코드 복사').textContent).toContain('복사됨'));
  });
});
