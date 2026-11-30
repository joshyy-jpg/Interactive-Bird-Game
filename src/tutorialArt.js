// Pictures for the How to play slides, as inline SVG strings animated by
// tutorial.css. The silhouette shows the player's own motion, mirrored like the
// camera view: leaning to screen-right is the player leaning to their right.

const BIRD_PATH = "M60 23 Q40 3 4 9 L30 24 47 30 52 39 47 46 60 42 73 46 68 39 73 30 90 24 116 9 Q80 3 60 23Z";

function person(pose, extra = "") {
  return `<svg class="person pose-${pose}" viewBox="0 0 240 250">
    ${extra}
    <path class="legs" d="M108 150 L98 236 M132 150 L142 236"/>
    <g class="upper">
      <g class="arms">
        <g class="arm arm-l"><path d="M96 94 L34 94"/><circle class="dot" cx="34" cy="94" r="6.5"/></g>
        <g class="arm arm-r"><path d="M144 94 L206 94"/><circle class="dot" cx="206" cy="94" r="6.5"/></g>
      </g>
      <path class="torso" d="M92 88 Q120 78 148 88 L142 156 Q120 164 98 156 Z"/>
      <circle class="head" cx="120" cy="56" r="21"/>
      <circle class="dot" cx="96" cy="94" r="6.5"/>
      <circle class="dot" cx="144" cy="94" r="6.5"/>
    </g>
    <circle class="dot" cx="105" cy="152" r="6.5"/>
    <circle class="dot" cx="135" cy="152" r="6.5"/>
  </svg>`;
}

function sky(motion) {
  return `<svg class="sky sky-${motion}" viewBox="0 0 240 200">
    <g class="sea-group"><rect class="sea" x="-160" y="146" width="560" height="260"/></g>
    <g class="trails"><path d="M64 30v26M176 18v30M120 6v22M36 92v20M204 88v22"/></g>
    <g class="bird"><g class="bird-shape"><path d="${BIRD_PATH}" transform="translate(60 76)"/></g></g>
  </svg>`;
}

function card(tag, content, className = "") {
  return `<div class="art-card ${className}"><span class="art-tag">${tag}</span>${content}</div>`;
}

const motionSlide = (pose, motion) => `<div class="art-pair">${card("You", person(pose))}${card("Your bird", sky(motion))}</div>`;

function keys(rows) {
  return `<div class="keyset">${rows
    .map((row) => `<div class="keyrow">${row.map(([label, className]) => `<kbd class="${className}">${label}</kbd>`).join("")}</div>`)
    .join('<span class="key-or">or</span>')}</div>`;
}

const keySlide = (keyRows, motion) => `<div class="art-pair">${card("Press", keys(keyRows))}${card("Your bird", sky(motion))}</div>`;

// An angular five-petal blossom inside a gold hexagon, as on the real collectible.
function flower(x, y, r, className = "") {
  const petals = [0, 72, 144, 216, 288]
    .map((a) => `<polygon points="0,0 ${0.42 * r},${-0.5 * r} ${0.3 * r},${-0.92 * r} 0,${-0.84 * r} ${-0.3 * r},${-0.92 * r} ${-0.42 * r},${-0.5 * r}" transform="rotate(${a})"/>`)
    .join("");
  const hex = [0, 60, 120, 180, 240, 300]
    .map((a) => `${(1.42 * r * Math.sin((a * Math.PI) / 180)).toFixed(1)},${(-1.42 * r * Math.cos((a * Math.PI) / 180)).toFixed(1)}`)
    .join(" ");
  return `<g class="flower ${className}" transform="translate(${x} ${y})"><polygon class="flower-hex" points="${hex}"/><g class="flower-petals">${petals}</g><circle class="flower-heart" r="${0.2 * r}"/></g>`;
}

const flyingBird = (path, seconds) => `<g class="flyer"><path class="flyer-shape" d="${BIRD_PATH}" transform="translate(-22 -9) scale(.38)"/><animateMotion dur="${seconds}s" repeatCount="indefinite" path="${path}"/></g>`;

const SEA = '<rect class="sea" x="0" y="172" width="520" height="60"/>';

const RING_PATH = "M20 150 C70 150 90 118 130 110 C190 96 210 44 260 44 C320 44 340 132 400 132 C440 132 470 110 510 100";

export const ART = {
  frame: `<div class="art-pair">
    ${card("You", person("frame", '<g class="finder"><path d="M22 36V14H50M190 14H218V36M218 214V236H190M50 236H22V214"/></g>'))}
    ${card("Camera needs to see", '<ul class="frame-list"><li>Head</li><li>Shoulders</li><li>Hips</li><li class="frame-note">Hands can leave the frame while you steer</li></ul>')}
  </div>`,
  lean: motionSlide("lean", "steer"),
  tip: motionSlide("tip", "steer"),
  flap: motionSlide("flap", "flap"),
  climb: motionSlide("climb", "climb"),
  dive: motionSlide("dive", "dive"),
  cameraKeys: `<div class="art-single key-list">
    <div><kbd class="press-1">C</kbd><span>Recalibrate</span></div>
    <div><kbd class="press-2">H</kbd><span>Camera view</span></div>
    <div><kbd class="press-3">Esc</kbd><span>Pause</span></div>
  </div>`,
  keySteer: keySlide([[["←", "press-left"], ["→", "press-right"]], [["A", "press-left"], ["D", "press-right"]]], "steer"),
  keyFlap: keySlide([[["Space", "wide press-hold"]]], "flap"),
  keyClimb: keySlide([[["↑", "press-hold"]], [["W", "press-hold"]]], "climb"),
  keyDive: keySlide([[["↓", "press-hold"]], [["S", "press-hold"]]], "dive"),
  keyPause: '<div class="art-single key-list"><div><kbd class="press-3">Esc</kbd><span>Pause</span></div></div>',
  petals: `<div class="art-single art-scene">
    <svg viewBox="0 0 520 220" preserveAspectRatio="xMidYMid slice">
      ${SEA}
      ${flower(180, 84, 26, "f1")}${flower(330, 64, 26, "f2")}${flower(450, 112, 26, "f3")}
      <g class="guide-demo" transform="translate(330 16)"><rect x="-8" y="-8" width="16" height="16" transform="rotate(45)"/></g>
      ${flyingBird("M-20 130 C70 130 120 84 180 84 C250 84 270 64 330 64 C400 64 410 112 450 112 C490 112 510 100 560 90", 5)}
    </svg>
    <span class="art-counter">03/08 <small>Sky petals</small></span>
  </div>`,
  rings: `<div class="art-single art-scene">
    <svg viewBox="0 0 520 220" preserveAspectRatio="xMidYMid slice">
      ${SEA}
      <path class="flight-line" d="${RING_PATH}"/>
      <g class="demo-ring"><ellipse cx="130" cy="110" rx="17" ry="34"/><ellipse cx="260" cy="44" rx="17" ry="34"/><ellipse cx="400" cy="132" rx="17" ry="34"/></g>
      ${flyingBird(RING_PATH, 5)}
    </svg>
  </div>`,
  obstacles: `<div class="art-single art-scene">
    <svg viewBox="0 0 520 220" preserveAspectRatio="xMidYMid slice">
      ${SEA}
      <g class="demo-ring"><ellipse cx="92" cy="104" rx="17" ry="34"/></g>
      <path class="return-line" d="M304 74 C250 8 150 14 108 58"/>
      <path class="return-head" d="M122 62 L104 62 L108 44"/>
      <g class="crystal"><polygon points="310,62 322,84 346,76 334,100 356,112 332,120 342,146 318,134 306,158 298,132 272,140 284,116 262,104 286,96 278,70 300,82"/><circle cx="310" cy="109" r="16"/></g>
      <g class="pillar"><path d="M438 176V60L450 36L462 60V176Z"/><path class="pillar-band" d="M437 84H463M437 124H463"/></g>
      <g class="crasher"><path d="${BIRD_PATH}" transform="translate(-22 -9) scale(.38)"/></g>
    </svg>
    <span class="art-note">Hit = back to your last ring</span>
  </div>`,
  tips: `<div class="art-pair">
    ${card("Stamina", '<div class="stamina-demo"><div class="demo-track"><div class="demo-fill"></div></div><span class="demo-warning">Low stamina</span><span class="demo-hint">Glide to refill</span></div>')}
    ${card("Dive, then climb", `<svg class="swoop" viewBox="0 0 240 200"><rect class="sea" x="0" y="172" width="240" height="30"/><path class="flight-line" d="M14 36 C70 40 90 150 128 150 C168 150 186 80 228 26"/>${flyingBird("M14 36 C70 40 90 150 128 150 C168 150 186 80 228 26", 2.8)}</svg>`)}
  </div>`,
};
