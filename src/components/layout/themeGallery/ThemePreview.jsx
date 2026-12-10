// Copyright (c) dendr000. MIT License.
// 파일 위치: src/components/layout/themeGallery/ThemePreview.jsx
// 테마 한 개의 축소 견본. 작품 페이지가 쓰는 gt-* 표지를 그대로 써서 실제 모습과 같게 보인다.
// 실제 크기(520px)로 그린 뒤 절반으로 줄여 보여 주고, 마우스·키 입력은 받지 않는다.
import styles from './ThemeGallery.module.css';

const FULL_W = 520;
const FULL_H = 300;

const ThemePreview = ({ theme, scale = 0.5 }) => (
  <div className={styles.previewFrame} style={{ width: FULL_W * scale, height: FULL_H * scale }} aria-hidden="true">
    <div data-genre-theme={theme} className={styles.previewInner} style={{ width: FULL_W, height: FULL_H, transform: `scale(${scale})` }}>
      <div className="gt-hero-fallback" style={{ minHeight: 84, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <h1 className="gt-hero-title" style={{ margin: 0, fontSize: 28 }}>작품 제목</h1>
        <div style={{ fontSize: 13, marginTop: 4 }}>한 줄 소개가 들어가는 자리</div>
      </div>
      <div style={{ display: 'flex', gap: 6, margin: '10px 0' }}>
        <span className="gt-tag" style={{ padding: '2px 10px', fontSize: 12 }}>분류</span>
        <span className="gt-tag" style={{ padding: '2px 10px', fontSize: 12 }}>태그</span>
      </div>
      <div className="gt-section-header" style={{ marginBottom: 10 }}>
        <h2 className="gt-section-title" style={{ margin: 0, fontSize: 18 }}>1. 인물</h2>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        {['첫째 인물', '둘째 인물'].map((n) => (
          <div key={n} className="gt-card" style={{ width: 150, padding: 10, boxSizing: 'border-box' }}>
            <h4 style={{ margin: '0 0 4px', fontSize: 14 }}>{n}</h4>
            <div style={{ fontSize: 12 }}>짧은 설명</div>
          </div>
        ))}
        <table className="gt-table" style={{ borderCollapse: 'collapse', fontSize: 12, flex: 1 }}>
          <tbody>
            <tr><th style={{ padding: 4 }}>구분</th><th style={{ padding: 4 }}>값</th></tr>
            <tr><td style={{ padding: 4 }}>가</td><td style={{ padding: 4 }}>나</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

export default ThemePreview;
