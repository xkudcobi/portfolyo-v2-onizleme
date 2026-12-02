const characterAsset = path => new URL('../assets/personal/karakter/' + path, import.meta.url).href;

export const CHARACTER_SIZE = {"w": 914,"h": 1757,"visualWidth": 644};
export const CHARACTER_POINTS = {
  headTop: [458,20],
  headCenter: [465,165],
  neck: [455,321],
  pelvis: [451,1001],
  shoulderL: [283,403],
  shoulderR: [629,404],
  elbowL: [225,681],
  elbowR: [684,676],
  wristL: [182,887],
  wristR: [733,889],
  handL: [183,1048],
  handR: [726,1044],
  hipL: [363,975],
  hipR: [542,975],
  kneeL: [351,1313],
  kneeR: [555,1314],
  ankleL: [347,1559],
  ankleR: [555,1562],
  footL: [312,1689],
  footR: [603,1689],
};

const drawings = {
  head: {"src": "ragdoll/testa.webp","pointA": "neck","pointB": "headTop","anchorA": [149,315],"anchorB": [152,14],"z": 14},
  torso: {"src": "ragdoll/torso.webp","pointA": "neck","pointB": "pelvis","anchorA": [219,24],"anchorB": [215,704],"z": 6},
  upperArmL: {"src": "ragdoll/spalla sinistra.webp","pointA": "shoulderL","pointB": "elbowL","anchorA": [130,56],"anchorB": [72,334],"z": 7},
  upperArmR: {"src": "ragdoll/spalla destra.webp","pointA": "shoulderR","pointB": "elbowR","anchorA": [47,59],"anchorB": [102,331],"z": 7},
  foreArmL: {"src": "ragdoll/braccio sinistro.webp","pointA": "elbowL","pointB": "wristL","anchorA": [77,29],"anchorB": [34,235],"z": 8},
  foreArmR: {"src": "ragdoll/braccio destro.webp","pointA": "elbowR","pointB": "wristR","anchorA": [59,28],"anchorB": [108,241],"z": 8},
  handL: {"src": "ragdoll/mano sinistra.webp","pointA": "wristL","pointB": "handL","anchorA": [46,23],"anchorB": [47,184],"z": 9},
  handR: {"src": "ragdoll/mano destra.webp","pointA": "wristR","pointB": "handR","anchorA": [49,23],"anchorB": [42,178],"z": 9},
  thighL: {"src": "ragdoll/gamba1 sinistra.webp","pointA": "hipL","pointB": "kneeL","anchorA": [160,51],"anchorB": [148,389],"z": 3},
  thighR: {"src": "ragdoll/gamba1 destra.webp","pointA": "hipR","pointB": "kneeR","anchorA": [97,54],"anchorB": [110,393],"z": 3},
  shinL: {"src": "ragdoll/gamba2 sinistra.webp","pointA": "kneeL","pointB": "ankleL","anchorA": [69,31],"anchorB": [65,277],"z": 2},
  shinR: {"src": "ragdoll/gamba2 destra_.webp","pointA": "kneeR","pointB": "ankleR","anchorA": [69,33],"anchorB": [69,281],"z": 2},
  footL: {"src": "ragdoll/piede sinistra.webp","pointA": "ankleL","pointB": "footL","anchorA": [105,15],"anchorB": [70,145],"z": 10},
  footR: {"src": "ragdoll/piede destro.webp","pointA": "ankleR","pointB": "footR","anchorA": [55,19],"anchorB": [103,146],"z": 10},
};

export const CHARACTER_PARTS = Object.fromEntries(
  Object.entries(drawings).map(([name, part]) => [name, {...part, src: characterAsset(part.src)}])
);

export const CHARACTER_FACES = {
  normal: characterAsset("ragdoll/testa.webp"),
  blink: characterAsset("ragdoll/testa-occhichiusi.webp"),
  impact: characterAsset("ragdoll/testa-colpo.webp"),
  idleAnimation: characterAsset("ragdoll/testa-animata.gif"),
};

export function characterDistance(a, b) {
  const [ax, ay] = CHARACTER_POINTS[a];
  const [bx, by] = CHARACTER_POINTS[b];
  return Math.hypot(bx - ax, by - ay);
}
