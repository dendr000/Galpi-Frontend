// Copyright (c) dendr000. MIT License.
// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderMarkdownHtml } from './renderMarkdownHtml';
import { lintWikiText } from '../../../utils/markdown/lintWikiText';

const doc = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
const SRC = '앞글\n\n[접기:비밀 설정]\n첫 줄\n\n둘째 **굵게**\n[/접기]\n\n뒷글';

describe('접기 블록 렌더링', () => {
  it('기본은 접힌 details 로 나오고 제목과 본문이 들어간다', () => {
    const d = doc(renderMarkdownHtml(SRC, 1, {}));
    const el = d.querySelector('details.galpi-fold');
    expect(el).not.toBeNull();
    expect(el.hasAttribute('open')).toBe(false);
    expect(el.querySelector('summary').textContent).toContain('비밀 설정');
    expect(el.querySelector('.galpi-fold-body strong').textContent).toBe('굵게');
    expect(el.querySelectorAll('.galpi-fold-body p').length).toBe(2);
  });

  it('설정 foldDefault=open 이면 펼친 채로 나온다', () => {
    const el = doc(renderMarkdownHtml(SRC, 1, { foldDefault: 'open' })).querySelector('details');
    expect(el.hasAttribute('open')).toBe(true);
  });

  it('글에서 정한 펼침/접힘은 설정보다 우선한다', () => {
    const open = doc(renderMarkdownHtml('[접기:가:펼침]\n내용\n[/접기]', 1, { foldDefault: 'closed' })).querySelector('details');
    const closed = doc(renderMarkdownHtml('[접기:나:접힘]\n내용\n[/접기]', 1, { foldDefault: 'open' })).querySelector('details');
    expect(open.hasAttribute('open')).toBe(true);
    expect(open.querySelector('summary').textContent).toContain('가');
    expect(closed.hasAttribute('open')).toBe(false);
  });

  it('접기 기능을 끄면 details 없이 내용이 항상 보인다', () => {
    const d = doc(renderMarkdownHtml(SRC, 1, { foldEnabled: false }));
    expect(d.querySelector('details')).toBeNull();
    const flat = d.querySelector('.galpi-fold-flat');
    expect(flat.querySelector('.galpi-fold-title').textContent).toContain('비밀 설정');
    expect(flat.querySelector('.galpi-fold-body').textContent).toContain('첫 줄');
  });

  it('접기 안에 스포일러와 로그탭을 넣을 수 있다', () => {
    const src = '[접기:안쪽]\n[스포일러]범인[/스포일러]\n\n[로그탭:설정] 마력 [/로그탭]\n[/접기]';
    const el = doc(renderMarkdownHtml(src, 1, {})).querySelector('details');
    expect(el.querySelector('.galpi-spoiler').textContent).toBe('범인');
    expect(el.textContent).toContain('마력');
  });

  it('제목의 꺾쇠는 글자로 보이고 태그가 되지 않는다', () => {
    const d = doc(renderMarkdownHtml('[접기:<b>x</b>]\n내용\n[/접기]', 1, {}));
    expect(d.querySelector('summary b')).toBeNull();
    expect(d.querySelector('summary').textContent).toContain('<b>x</b>');
  });

  it('코드 블록 안의 접기 문법은 변환하지 않는다', () => {
    const d = doc(renderMarkdownHtml('```\n[접기:예시]\n내용\n[/접기]\n```', 1, {}));
    expect(d.querySelector('details')).toBeNull();
    expect(d.querySelector('code').textContent).toContain('[접기:예시]');
  });
});

describe('접기 문법 검사', () => {
  it('닫히지 않은 접기를 알려 준다', () => {
    expect(lintWikiText('[접기:제목]\n내용').length).toBeGreaterThan(0);
    expect(lintWikiText('[접기:제목]\n내용\n[/접기]')).toEqual([]);
  });
});
