/* The enemy machines as seen head-on, coming at the viewer: dark silhouettes with a rim of firelight and
   a few glowing lights. Each returns an SVG string with its width and height attributes set. */

const BODY = '#150f0b'
const RIM = 'rgba(232,140,88,0.75)'
const sw = `stroke="${RIM}" stroke-width="1" stroke-linejoin="round"`

export const droneFront = () => `<svg width="90" height="40" viewBox="0 0 90 40" style="overflow:visible">
  <g fill="${BODY}" ${sw}><path d="M30 20 Q45 8 60 20 Q56 34 45 34 Q34 34 30 20Z"/><path d="M12 12 L32 20 M78 12 L58 20" fill="none"/></g>
  <ellipse cx="12" cy="10" rx="16" ry="2.6" fill="rgba(90,62,44,.85)"><animate attributeName="rx" values="16;5;16;9;16" dur=".09s" repeatCount="indefinite"/></ellipse>
  <ellipse cx="78" cy="10" rx="16" ry="2.6" fill="rgba(90,62,44,.85)"><animate attributeName="rx" values="5;16;8;16;5" dur=".1s" repeatCount="indefinite"/></ellipse>
  <circle cx="45" cy="24" r="4" fill="#ff3b30"><animate attributeName="opacity" values="1;.3;1" dur=".7s" repeatCount="indefinite"/></circle></svg>`

export const jetFront = () => `<svg width="130" height="64" viewBox="0 0 130 64" style="overflow:visible">
  <g fill="${BODY}" ${sw}>
    <path d="M65 30 L2 40 L3 45 L65 40 L127 45 L128 40Z"/>
    <path d="M55 24 L49 2 L54 2 L60 22Z M75 24 L81 2 L76 2 L70 22Z"/>
    <ellipse cx="65" cy="34" rx="13" ry="16"/>
    <ellipse cx="50" cy="39" rx="7" ry="8"/><ellipse cx="80" cy="39" rx="7" ry="8"/>
  </g>
  <ellipse cx="50" cy="39" rx="4.4" ry="5.4" fill="#050302"/><ellipse cx="80" cy="39" rx="4.4" ry="5.4" fill="#050302"/>
  <circle cx="50" cy="40" r="2" fill="#ff8a2a" opacity=".7"/><circle cx="80" cy="40" r="2" fill="#ff8a2a" opacity=".7"/>
  <path d="M58 28 Q65 16 72 28Z" fill="#7a5238" stroke="${RIM}" stroke-width=".7"/>
  <path d="M61 25 Q65 20 66 25" stroke="#ffd9a8" stroke-width="1" fill="none" opacity=".7"/>
  <circle cx="3" cy="42" r="2.2" fill="#ff3b30"><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></circle>
  <circle cx="127" cy="42" r="2.2" fill="#4ade80"><animate attributeName="opacity" values="0;1;0" dur="1s" repeatCount="indefinite"/></circle>
  <circle cx="65" cy="22" r="1.8" fill="#fff"><animate attributeName="opacity" values="1;0;1" dur=".8s" repeatCount="indefinite"/></circle></svg>`

export const missileFront = () => `<svg width="44" height="44" viewBox="-22 -22 44 44" style="overflow:visible">
  <circle r="20" fill="url(#mg)" opacity=".9"/>
  <defs><radialGradient id="mg"><stop offset="0" stop-color="#fff6d0"/><stop offset=".35" stop-color="#ff9a2e"/><stop offset="1" stop-color="#e2561a" stop-opacity="0"/></radialGradient></defs>
  <g fill="${BODY}" ${sw}><path d="M-3 -14 H3 L2 -4 H-2Z M-3 14 H3 L2 4 H-2Z M-14 -3 V3 L-4 2 V-2Z M14 -3 V3 L4 2 V-2Z"/><circle r="6"/></g>
  <circle r="2.4" fill="#ff3b30"><animate attributeName="opacity" values="1;.2;1" dur=".3s" repeatCount="indefinite"/></circle></svg>`

export const heliFront = () => `<svg width="150" height="90" viewBox="0 0 150 90" style="overflow:visible">
  <ellipse cx="75" cy="8" rx="72" ry="3" fill="rgba(90,62,44,.7)" stroke="${RIM}" stroke-width=".5"><animate attributeName="rx" values="72;30;72;50;72" dur=".13s" repeatCount="indefinite"/></ellipse>
  <g fill="${BODY}" ${sw}>
    <path d="M72 8 H78 V22 H72Z"/>
    <path d="M44 38 Q75 16 106 38 L110 62 Q75 74 40 62Z"/>
    <path d="M36 72 H114 M46 64 L42 72 M104 64 L108 72" fill="none" stroke-width="2"/>
    <path d="M30 40 L44 44 L44 54 L30 52Z M120 40 L106 44 L106 54 L120 52Z"/>
  </g>
  <path d="M52 40 Q75 26 98 40 L100 54 Q75 62 50 54Z" fill="#6a4630" stroke="${RIM}" stroke-width=".7"/>
  <path d="M58 38 Q75 30 84 36" stroke="#ffd9a8" stroke-width="1.2" fill="none" opacity=".6"/>
  <circle cx="75" cy="66" r="4" fill="#fff6d0"><animate attributeName="opacity" values="1;.6;1" dur="1.2s" repeatCount="indefinite"/></circle>
  <circle cx="30" cy="46" r="2" fill="#ff3b30"/><circle cx="120" cy="46" r="2" fill="#4ade80"/></svg>`

export const bomberFront = () => `<svg width="230" height="80" viewBox="0 0 230 80" style="overflow:visible">
  <g fill="${BODY}" ${sw}>
    <path d="M115 36 L2 44 L2 51 L115 48 L228 51 L228 44Z"/>
    <path d="M110 24 L112 4 L118 4 L120 24Z"/>
    <ellipse cx="115" cy="42" rx="16" ry="19"/>
    <ellipse cx="38" cy="46" rx="8" ry="10"/><ellipse cx="76" cy="46" rx="8" ry="10"/><ellipse cx="154" cy="46" rx="8" ry="10"/><ellipse cx="192" cy="46" rx="8" ry="10"/>
  </g>
  <g fill="rgba(90,62,44,.5)"><ellipse cx="38" cy="46" rx="15" ry="15"><animate attributeName="opacity" values=".5;.2;.5" dur=".1s" repeatCount="indefinite"/></ellipse><ellipse cx="76" cy="46" rx="15" ry="15"><animate attributeName="opacity" values=".2;.5;.2" dur=".1s" repeatCount="indefinite"/></ellipse><ellipse cx="154" cy="46" rx="15" ry="15"><animate attributeName="opacity" values=".5;.2;.5" dur=".11s" repeatCount="indefinite"/></ellipse><ellipse cx="192" cy="46" rx="15" ry="15"><animate attributeName="opacity" values=".2;.5;.2" dur=".11s" repeatCount="indefinite"/></ellipse></g>
  <path d="M104 34 Q115 22 126 34Z" fill="#7a5238" stroke="${RIM}" stroke-width=".7"/>
  <g fill="#ff8a2a" opacity=".8"><circle cx="38" cy="46" r="2"/><circle cx="76" cy="46" r="2"/><circle cx="154" cy="46" r="2"/><circle cx="192" cy="46" r="2"/></g>
  <circle cx="2" cy="47" r="2.4" fill="#ff3b30"><animate attributeName="opacity" values="1;0;1" dur="1.2s" repeatCount="indefinite"/></circle>
  <circle cx="228" cy="47" r="2.4" fill="#4ade80"><animate attributeName="opacity" values="0;1;0" dur="1.2s" repeatCount="indefinite"/></circle></svg>`

export const tankFront = () => `<svg width="130" height="76" viewBox="0 0 130 76" style="overflow:visible">
  <g fill="${BODY}" ${sw}>
    <rect x="6" y="40" width="22" height="34" rx="4"/><rect x="102" y="40" width="22" height="34" rx="4"/>
    <path d="M26 44 L36 32 H94 L104 44 V68 H26Z"/>
    <path d="M44 32 L50 14 H80 L86 32Z"/>
    <circle cx="65" cy="22" r="9"/>
  </g>
  <circle cx="65" cy="22" r="5.5" fill="#050302"/><circle cx="65" cy="22" r="2.4" fill="#ff8a2a" opacity=".8"/>
  <path d="M10 46 V70 M16 46 V70 M22 46 V70 M108 46 V70 M114 46 V70 M120 46 V70" stroke="${RIM}" stroke-width=".6" opacity=".6"/>
  <rect x="38" y="48" width="14" height="4" fill="#ffd27a" opacity=".85"/><rect x="78" y="48" width="14" height="4" fill="#ffd27a" opacity=".85"/></svg>`
