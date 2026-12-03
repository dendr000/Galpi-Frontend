// Copyright (c) dendr000. MIT License.
// 파일 위치: src/domains/macro/hooks/useCodeCopyButtons.js
// 기능 요약: 마크다운 본문의 ``` 코드 블록(pre) 오른쪽 위에 "복사" 버튼을 붙인다.
// 누르면 코드 글자를 클립보드에 넣고 잠깐 "복사됨"으로 바뀐다. 렌더된 HTML 은 건드리지 않고 DOM 에만 주입한다.
import { useEffect } from 'react';
import { iconHtml } from '../../../components/common/icons/iconRegistry';

export const COPY_LABEL = '복사';
export const COPIED_LABEL = '복사됨';
const RESET_MS = 1600;

const paint = (btn, copied) => {
  btn.innerHTML = `${iconHtml(copied ? 'check' : 'copy')}<span>${copied ? COPIED_LABEL : COPY_LABEL}</span>`;
  btn.classList.toggle('is-copied', copied);
};

const writeClipboard = async (text) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  area.remove();
};

export const attachCopyButtons = (container) => {
  container.querySelectorAll('pre').forEach((pre) => {
    if (pre.querySelector(':scope > .galpi-code-copy')) return;
    pre.classList.add('galpi-code-block');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'galpi-code-copy';
    btn.setAttribute('aria-label', '코드 복사');
    btn.contentEditable = 'false';
    paint(btn, false);
    pre.appendChild(btn);
  });
};

export const useCodeCopyButtons = (containerRef, deps) => {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    attachCopyButtons(container);

    const timers = new Set();
    const onClick = async (e) => {
      const btn = e.target.closest?.('.galpi-code-copy');
      if (!btn || !container.contains(btn)) return;
      const pre = btn.closest('pre');
      const code = pre.querySelector('code');
      const text = (code ? code.textContent : pre.textContent.replace(btn.textContent, '')).replace(/\n$/, '');
      try {
        await writeClipboard(text);
      } catch {
        return;
      }
      paint(btn, true);
      const t = setTimeout(() => { paint(btn, false); timers.delete(t); }, RESET_MS);
      timers.add(t);
    };
    container.addEventListener('click', onClick);
    return () => {
      container.removeEventListener('click', onClick);
      timers.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};
