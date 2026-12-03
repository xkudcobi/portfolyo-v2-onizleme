const characterAsset = path => new URL('../assets/personal/karakter/' + path, import.meta.url).href;

export const CHARACTER_SIZE = {w: 658, h: 1708, visualWidth: 580};
export const CHARACTER_POINTS = {
  headTop: [318, 21],
  headCenter: [318, 171],
  neck: [318, 321],
  pelvis: [322, 974],
  shoulderL: [179, 420],
  shoulderR: [470, 420],
  elbowL: [102, 713],
  elbowR: [553, 713],
  wristL: [74, 917],
  wristR: [585, 917],
  handL: [83, 1043],
  handR: [573, 1042],
  hipL: [237, 966],
  hipR: [403, 966],
  kneeL: [232, 1236],
  kneeR: [413, 1236],
  ankleL: [231, 1509],
  ankleR: [417, 1509],
  footL: [188, 1655],
  footR: [461, 1655],
};

const drawings = {
  head: {"src": "ragdoll/testa.webp", "pointA": "neck", "pointB": "headTop", "anchorA": [130, 308], "anchorB": [130, 8], "z": 14},
  torso: {"src": "ragdoll/torso.webp", "pointA": "neck", "pointB": "pelvis", "anchorA": [169, 42], "anchorB": [174, 696], "z": 6},
  upperArmL: {"src": "ragdoll/spalla sinistra.webp", "pointA": "shoulderL", "pointB": "elbowL", "anchorA": [123, 66], "anchorB": [46, 358], "z": 7},
  upperArmR: {"src": "ragdoll/spalla destra.webp", "pointA": "shoulderR", "pointB": "elbowR", "anchorA": [52, 63], "anchorB": [134, 356], "z": 7},
  foreArmL: {"src": "ragdoll/braccio sinistro.webp", "pointA": "elbowL", "pointB": "wristL", "anchorA": [57, 45], "anchorB": [29, 249], "z": 8},
  foreArmR: {"src": "ragdoll/braccio destro.webp", "pointA": "elbowR", "pointB": "wristR", "anchorA": [57, 48], "anchorB": [90, 252], "z": 8},
  handL: {"src": "ragdoll/mano sinistra.webp", "pointA": "wristL", "pointB": "handL", "anchorA": [35, 34], "anchorB": [43, 160], "z": 9},
  handR: {"src": "ragdoll/mano destra.webp", "pointA": "wristR", "pointB": "handR", "anchorA": [52, 34], "anchorB": [39, 158], "z": 9},
  thighL: {"src": "ragdoll/gamba1 sinistra.webp", "pointA": "hipL", "pointB": "kneeL", "anchorA": [99, 74], "anchorB": [95, 344], "z": 3},
  thighR: {"src": "ragdoll/gamba1 destra.webp", "pointA": "hipR", "pointB": "kneeR", "anchorA": [105, 74], "anchorB": [115, 344], "z": 3},
  shinL: {"src": "ragdoll/gamba2 sinistra.webp", "pointA": "kneeL", "pointB": "ankleL", "anchorA": [56, 25], "anchorB": [55, 298], "z": 2},
  shinR: {"src": "ragdoll/gamba2 destra_.webp", "pointA": "kneeR", "pointB": "ankleR", "anchorA": [53, 24], "anchorB": [57, 297], "z": 2},
  footL: {"src": "ragdoll/piede sinistra.webp", "pointA": "ankleL", "pointB": "footL", "anchorA": [111, 29], "anchorB": [67, 175], "z": 10},
  footR: {"src": "ragdoll/piede destro.webp", "pointA": "ankleR", "pointB": "footR", "anchorA": [52, 28], "anchorB": [95, 174], "z": 10},
};

export const CHARACTER_PARTS = Object.fromEntries(
  Object.entries(drawings).map(([name, part]) => [name, {...part, src: characterAsset(part.src)}])
);

export const CHARACTER_FACES = {
  normal: characterAsset("ragdoll/testa.webp"),
  blink: characterAsset("ragdoll/testa-occhichiusi.webp"),
  impact: characterAsset("ragdoll/testa-colpo.webp"),
  idleAnimation: characterAsset("ragdoll/testa-animata.webp"),
};

export function characterDistance(a, b) {
  const [ax, ay] = CHARACTER_POINTS[a];
  const [bx, by] = CHARACTER_POINTS[b];
  return Math.hypot(bx - ax, by - ay);
}
