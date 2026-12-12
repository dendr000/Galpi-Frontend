// src/domains/macro/MarkdownRenderer.jsx
import React, { useMemo, useRef } from 'react';
import useSettingStore from '../../store/useSettingStore';
import { renderMarkdownHtml } from './utils/renderMarkdownHtml';
import { useFootnoteTooltip } from './hooks/useFootnoteTooltip';
import { useHeadingFold } from './hooks/useHeadingFold';
import { useCodeCopyButtons } from './hooks/useCodeCopyButtons';

// workTitle, charExt: 대화 매크로가 캐릭터 이미지를 찾을 때 쓴다(없으면 이미지 없이 그린다).
const MarkdownRenderer = ({ rawText, onNodeClick, startH1 = 1, workTitle, charExt }) => {
  const containerRef = useRef(null);

  const foldEnabled = useSettingStore((s) => s.foldEnabled);
  const foldDefault = useSettingStore((s) => s.foldDefault);

  const renderedHtml = useMemo(
    () => renderMarkdownHtml(rawText, startH1, { workTitle, charExt, foldEnabled, foldDefault }),
    [rawText, startH1, workTitle, charExt, foldEnabled, foldDefault]
  );

  useFootnoteTooltip();
  useHeadingFold(containerRef, [renderedHtml]);
  useCodeCopyButtons(containerRef, [renderedHtml]);

  if (!rawText) return null;

  return (
    <>
      <style>{`
        .markdown-body h2 { border-bottom: 1px solid var(--border-color); padding-bottom: 6px; margin-bottom: 14px; margin-top: 24px; }
        .markdown-body h3, .markdown-body h4 { border-bottom: 1px dashed var(--border-color); padding-bottom: 4px; margin-bottom: 12px; margin-top: 20px; }
        .markdown-body h2:first-child, .markdown-body h3:first-child { margin-top: 0; }
        .galpi-spoiler { background-color: #111; color: #111; cursor: pointer; padding: 2px 6px; border-radius: 4px; font-weight: bold; transition: color 0.3s ease; }
        .galpi-spoiler:hover, .galpi-spoiler:focus { color: #fff !important; outline: none; }
        
        /* ★ 백링크(하이퍼링크) 텍스트 강제 제어 (밑줄 삭제, 순수 파란 텍스트) */
        .wiki-backlink { 
          color: var(--primary-color) !important; 
          font-weight: 900; 
          text-decoration: none !important; 
          border-bottom: none !important; 
          cursor: pointer; 
          transition: opacity 0.2s ease; 
        }
        .wiki-backlink:hover { opacity: 0.6; }

        /* 코드 블록: 오른쪽 위 복사 버튼. 마우스를 올리거나 키보드로 갈 때 또렷해진다 */
        .markdown-body pre.galpi-code-block { position: relative; padding-right: 76px; overflow-x: auto; }
        .galpi-code-copy {
          position: absolute; top: 6px; right: 6px; display: inline-flex; align-items: center; gap: 4px;
          padding: 3px 9px; font-size: 12px; font-weight: 700; white-space: nowrap; cursor: pointer;
          color: var(--text-secondary); background: var(--surface-color); border: 1px solid var(--border-color);
          border-radius: 6px; opacity: 0.75; transition: opacity .15s ease, color .15s ease, border-color .15s ease;
        }
        .markdown-body pre.galpi-code-block:hover .galpi-code-copy, .galpi-code-copy:focus-visible { opacity: 1; }
        .galpi-code-copy:hover { color: var(--primary-color); border-color: var(--primary-color); }
        .galpi-code-copy.is-copied { color: var(--primary-color); border-color: var(--primary-color); opacity: 1; }
      `}</style>
      <div 
        ref={containerRef}
        className="markdown-body" 
        dangerouslySetInnerHTML={{ __html: renderedHtml }} 
        onClick={(e) => {
          if (e.target.classList.contains('wiki-backlink') && onNodeClick) {
            onNodeClick(e.target.dataset.target || e.target.textContent);
          }
        }}
      />
    </>
  );
};

export default MarkdownRenderer;