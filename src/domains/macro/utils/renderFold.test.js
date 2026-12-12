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

describe('접기 겹침과 목차 이동', () => {
  it('겹친 접기가 바깥과 안쪽 모두 정상으로 나온다', () => {
    const d = doc(renderMarkdownHtml('[접기:바깥]\n바깥 글\n\n[접기:안쪽:펼침]\n안쪽 글\n[/접기]\n\n바깥 끝\n[/접기]', 1, {}));
    const outer = d.querySelector('details');
    const inner = outer.querySelector('details');
    expect(inner).not.toBeNull();
    expect(inner.querySelector('summary').textContent).toContain('안쪽');
    expect(inner.hasAttribute('open')).toBe(true);
    expect(outer.hasAttribute('open')).toBe(false);
    expect(d.textContent).not.toContain('[/접기]');
    expect(d.textContent).not.toContain('[접기');
  });

  it('로그탭 안의 접기도 접기로 나온다', () => {
    const d = doc(renderMarkdownHtml('[로그탭:설정]\n[접기:속]\n비밀\n[/접기]\n[/로그탭]', 1, {}));
    expect(d.querySelector('.galpi-log-tab-wrapper details summary').textContent).toContain('속');
    expect(d.textContent).not.toContain('[/접기]');
  });

  it('openFoldAncestors 는 감싼 접기를 모두 펼친다', async () => {
    const { openFoldAncestors } = await import('./openFoldAncestors');
    const d = doc('<details class="galpi-fold"><summary>a</summary><details class="galpi-fold"><summary>b</summary><h2 id="t">제목</h2></details></details>');
    document.body.appendChild(d);
    openFoldAncestors(d.querySelector('#t'));
    expect([...d.querySelectorAll('details')].every((x) => x.open)).toBe(true);
    d.remove();
  });
});

describe('각주 안의 서식', () => {
  it('각주 안의 백링크와 색 문법이 말풍선에서 태그 글자로 보이지 않는다', () => {
    const d = doc(renderMarkdownHtml('문장[* 참고: [[리안]] 과 [red:경고]]끝', 1, {}));
    const content = d.querySelector('sup.wiki-footnote').getAttribute('data-content');
    expect(content).toBe('참고: 리안 과 경고');
    expect(d.querySelector('.galpi-footnote-list li').textContent).toBe('참고: 리안 과 경고');
  });

  it('각주 안의 대괄호 한 겹은 각주를 끊지 않는다', () => {
    const d = doc(renderMarkdownHtml('수치[* 값은 [3] 이다]끝', 1, {}));
    expect(d.querySelector('sup.wiki-footnote').getAttribute('data-content')).toBe('값은 [3] 이다');
    expect(d.querySelector('.md-box').textContent).toContain('끝');
    expect(d.querySelector('.md-box p').textContent).not.toContain('이다]');
  });
});

describe('마크다운 표 안의 백링크 별칭', () => {
  it('| 로 쓴 별칭이 칸을 쪼개지 않는다', () => {
    const d = doc(renderMarkdownHtml('| 이름 | 설명 |\n|---|---|\n| [[리안|소년]] | 주인공 |', 1, {}));
    const rows = [...d.querySelectorAll('tr')].map((tr) => tr.children.length);
    expect(rows).toEqual([2, 2]);
    const link = d.querySelector('.wiki-backlink');
    expect(link.textContent).toBe('소년');
    expect(link.getAttribute('data-target')).toBe('리안');
  });
});
