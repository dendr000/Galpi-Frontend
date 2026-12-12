// 파일 위치: src/components/common/GenreCursor.jsx
// 기능 요약: 작품의 장르 테마(무협·사이버펑크·아포칼립스 각 세부 방향)에 따라 지정된
// 영역(zoneId) 안에서만 커스텀 마우스 커서를 보여준다. 사용자의 전역 "마우스 커서 스무스
// 모션" 설정과는 별개로, 이 작품을 보는 동안에만 해당 테마의 커서가 나타난다.
// 움직임 로직은 useGenreCursorMotion.js에, 생김새는 GenreCursor.css에 있다 — 여기서는
// 테마→커서종류 매핑과, 종류별로 필요한 DOM 구조 선택만 다룬다.
import React, { useRef } from 'react';
import './GenreCursor.css';
import { useGenreCursorMotion } from './useGenreCursorMotion';
import { useGenreClickBurst } from './useGenreClickBurst';
import { useGenreTitleBoot } from './useGenreTitleBoot';
import { useGenreTitleGlitch } from './useGenreTitleGlitch';

// 테마별 커서 없음(null)이면 아무것도 렌더링하지 않는다
const CURSOR_KIND = {
  'cyberpunk-neon': 'reticle',
  'cyberpunk-terminal': 'block',
  'cyberpunk-graffiti': 'chroma',
  'wuxia-ink': 'brush',
  'wuxia-blood': 'blade',
  'wuxia-ascend': 'orb',
  'wuxia-brush': 'inkbrush',
  'apocalypse-rad': 'geiger',
  'apocalypse-infect': 'crosshair',
  'apocalypse-camp': 'campfire',
  'hero-comic': 'comicstar',
  'hero-hud': 'hudbracket',
  'hero-urban': 'beacon',
  'hunter-gate': 'gatering',
  'hunter-hologram': 'trackcross',
  'joseon-talisman': 'talisman',
  'joseon-shrine': 'ribbon',
  'joseon-lantern': 'lantern',
  'horror-archive': 'rec',
  'horror-store': 'pricetag',
  'horror-corridor': 'thinring',
  'academy-magic': 'starlit',
  'academy-knight': 'knightmark',
  'academy-drill': 'drillmark',
  'academy-atlas': 'atlasmark',
  'ninja-moon': 'ninjamark',
  'mission-system': 'sysmark',
  'academy-twin': 'twinring',
  'academy-species': 'sprout',
  'academy-ability': 'spectrum',
};

const GenreCursor = ({ theme, zoneId }) => {
  const kind = CURSOR_KIND[theme];
  const refs = {
    cursor: useRef(null),
    ghostA: useRef(null),
    ghostB: useRef(null),
    brushDot: useRef(null),
    brushGhosts: [useRef(null), useRef(null), useRef(null)],
    geigerPos: useRef(null),
    geigerVisual: useRef(null),
    campfire: useRef(null),
    hudPos: useRef(null),
    hudReadout: useRef(null),
    gatePos: useRef(null),
    trackReadout: useRef(null),
    recTimecode: useRef(null),
  };

  useGenreCursorMotion({ kind, zoneId, refs });
  useGenreClickBurst({ kind, zoneId });
  useGenreTitleBoot({ theme, zoneId });
  useGenreTitleGlitch({ theme, zoneId });

  if (!kind) return null;

  return (
    <>
      {/* 영역 안의 모든 자식 요소도 네이티브 커서를 감추도록 스코프된 스타일 */}
      <style>{`#${zoneId}, #${zoneId} * { cursor: none !important; }`}</style>

      {kind === 'reticle' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-reticle" style={cursorBaseStyle} />
      )}

      {kind === 'block' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-block" style={{ ...cursorBaseStyle, left: 0, top: 0 }} />
      )}

      {kind === 'chroma' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-chroma" style={{ ...cursorBaseStyle, left: 0, top: 0 }}>
          <div ref={refs.ghostA} className="gt-cursor-chroma-ghost gt-cursor-chroma-red" />
          <div ref={refs.ghostB} className="gt-cursor-chroma-ghost gt-cursor-chroma-cyan" />
          <div className="gt-cursor-chroma-core" />
        </div>
      )}

      {kind === 'brush' && (
        <div ref={refs.cursor} className="gt-cursor">
          <div ref={refs.brushDot} className="gt-cursor-part gt-cursor-brush-dot" />
          {refs.brushGhosts.map((ref, i) => (
            <div key={i} ref={ref} className="gt-cursor-part gt-cursor-brush-ghost" style={{ width: 16 - i * 3, height: 16 - i * 3, opacity: 0.28 - i * 0.06 }} />
          ))}
        </div>
      )}

      {kind === 'blade' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-blade" style={{ ...cursorBaseStyle, left: 0, top: 0 }} />
      )}

      {kind === 'orb' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-orb" style={cursorBaseStyle} />
      )}

      {kind === 'geiger' && (
        <div ref={refs.cursor} className="gt-cursor">
          <div ref={refs.geigerPos} className="gt-cursor-part">
            <div ref={refs.geigerVisual} className="gt-cursor-geiger" />
          </div>
        </div>
      )}

      {kind === 'crosshair' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-crosshair" style={{ ...cursorBaseStyle, left: 0, top: 0 }} />
      )}

      {kind === 'campfire' && (
        <div ref={refs.cursor} className="gt-cursor">
          <div ref={refs.campfire} className="gt-cursor-part gt-cursor-campfire" />
        </div>
      )}

      {kind === 'comicstar' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-comicstar">
          <svg viewBox="0 0 100 100"><polygon points="50,4 61,38 96,38 68,58 79,92 50,72 21,92 32,58 4,38 39,38" fill="#ffd400" stroke="#141110" strokeWidth="5" /></svg>
        </div>
      )}

      {kind === 'hudbracket' && (
        <div ref={refs.cursor} className="gt-cursor">
          <div ref={refs.hudPos} className="gt-cursor-part gt-cursor-hud-wrap">
            <div className="gt-cursor-hud">
              <div className="bracket b1" /><div className="bracket b2" /><div className="bracket b3" /><div className="bracket b4" />
            </div>
            <div ref={refs.hudReadout} className="gt-cursor-hud-readout">PWR 100%</div>
          </div>
        </div>
      )}

      {kind === 'beacon' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-beacon">
          <div className="gt-cursor-beacon-ping" />
          <div className="gt-cursor-beacon-core" />
        </div>
      )}

      {kind === 'gatering' && (
        <div ref={refs.cursor} className="gt-cursor">
          <div ref={refs.gatePos} className="gt-cursor-part gt-cursor-gate-wrap">
            <div className="gt-cursor-gate-ring" />
            <div className="gt-cursor-gate-dash" />
          </div>
        </div>
      )}

      {kind === 'trackcross' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-trackcross" style={{ ...cursorBaseStyle, left: 0, top: 0 }}>
          <div ref={refs.trackReadout} className="gt-cursor-trackcross-readout">X0 Y0</div>
        </div>
      )}

      {kind === 'talisman' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-talisman">
          <div className="gt-cursor-talisman-glyph">令</div>
        </div>
      )}

      {kind === 'ribbon' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-ribbon" />
      )}

      {kind === 'lantern' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-lantern">
          <div className="gt-cursor-lantern-cap" />
          <div className="gt-cursor-lantern-body" />
        </div>
      )}

      {kind === 'rec' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-rec" style={{ ...cursorBaseStyle, left: 0, top: 0 }}>
          <div className="gt-cursor-rec-dot" />
          <div ref={refs.recTimecode} className="gt-cursor-rec-tc">00:00:00</div>
        </div>
      )}

      {kind === 'pricetag' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-pricetag" style={{ ...cursorBaseStyle, left: 0, top: 0 }}>₩1,500</div>
      )}

      {kind === 'thinring' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-thinring" style={cursorBaseStyle} />
      )}

      {/* 아카데미 계열 — 별빛 반짝임, 기사 표식, 쌍둥이 고리, 새싹 잎, 여섯 빛깔 점 */}
      {kind === 'starlit' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-starlit" style={cursorBaseStyle} />
      )}

      {kind === 'knightmark' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-knightmark" style={cursorBaseStyle} />
      )}

      {kind === 'drillmark' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-drillmark" style={cursorBaseStyle} />
      )}

      {kind === 'atlasmark' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-atlasmark" style={cursorBaseStyle} />
      )}

      {kind === 'ninjamark' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-ninjamark" style={cursorBaseStyle} />
      )}

      {kind === 'sysmark' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-sysmark" style={cursorBaseStyle} />
      )}

      {kind === 'twinring' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-twinring" style={cursorBaseStyle}>
          <div className="gt-cursor-twinring-b" />
        </div>
      )}

      {kind === 'sprout' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-sprout" style={cursorBaseStyle} />
      )}

      {kind === 'inkbrush' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-inkbrush" style={cursorBaseStyle} />
      )}

      {kind === 'spectrum' && (
        <div ref={refs.cursor} className="gt-cursor gt-cursor-spectrum" style={cursorBaseStyle} />
      )}
    </>
  );
};

const cursorBaseStyle = { transform: 'translate(-50%, -50%)' };

export default GenreCursor;
