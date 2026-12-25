import type { WorldPromptData } from '../types/game';

export type SceneMood = 'dawn' | 'day' | 'golden' | 'dusk' | 'night';

export interface SceneMotifs {
  mood: SceneMood;
  hasForest: boolean;
  hasWater: boolean;
  hasMountains: boolean;
  hasFlowers: boolean;
  hasBirds: boolean;
  hasButterflies: boolean;
  hasCabin: boolean;
  hasSnow: boolean;
  hasFireflies: boolean;
  hasMoon: boolean;
  hasAutumn: boolean;
  hasWind: boolean;
  seed: number;
  title: string;
  description: string;
  matchedWords: string[];
  accentPalette: {
    skyTop: string;
    skyMid: string;
    skyBottom: string;
    orb: string;
    orbGlow: string;
    farHill: string;
    midHill: string;
    nearHill: string;
    meadow: string;
    treeDark: string;
    treeLight: string;
    trunk: string;
    waterTop: string;
    waterBottom: string;
    flowerA: string;
    flowerB: string;
    accent: string;
    textOnCard: string;
  };
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function createRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function matchesAny(word: string, roots: string[]): boolean {
  return roots.some((root) => word.includes(root));
}

const FOREST_ROOTS = ['erdő', 'fa', 'tölgy', 'fenyő', 'nyír', 'hárs', 'liget', 'lomb', 'ág', 'bokor', 'cserje', 'pagony', 'gally', 'levél', 'gyökér', 'moh'];
const WATER_ROOTS = ['víz', 'patak', 'tó', 'folyó', 'eső', 'tenger', 'hullám', 'zápor', 'csob', 'harmat', 'nádas', 'part', 'csónak', 'evez', 'hal', 'kagyló'];
const MOUNTAIN_ROOTS = ['hegy', 'szikla', 'völgy', 'domb', 'kő', 'barlang', 'szirt', 'bérc', 'kavics', 'bazalt'];
const FLOWER_ROOTS = ['virág', 'rózsa', 'ibolya', 'pipacs', 'liliom', 'tulip', 'rét', 'mező', 'búza', 'fű', 'gyopár', 'pitypang', 'jázmin', 'orgona', 'bodza', 'nefelejcs'];
const BIRD_ROOTS = ['madár', 'rigó', 'galamb', 'fecske', 'bagoly', 'hattyú', 'kacsa', 'harkály', 'pacsirta', 'seregély', 'gólya', 'sólyom', 'varjú', 'gerle', 'fácán', 'cinke'];
const BUTTERFLY_ROOTS = ['pillangó', 'lepke', 'méh', 'bogár', 'szitaköt', 'csiga', 'hangya', 'tücsök'];
const CABIN_ROOTS = ['ház', 'ablak', 'ajtó', 'kemence', 'kandalló', 'tűz', 'láng', 'parázs', 'lámpa', 'otthon', 'szoba', 'fészek', 'torony', 'kápolna', 'kastély', 'malom', 'kút'];
const SNOW_ROOTS = ['hó', 'jég', 'dér', 'tél', 'fagy', 'pehely', 'zúzmara', 'takar'];
const NIGHT_ROOTS = ['hold', 'éj', 'éjszaka', 'csillag', 'álom', 'sötét', 'fülemüle', 'bagoly', 'mécs'];
const DAWN_ROOTS = ['hajnal', 'reggel', 'pír', 'kel', 'kora', 'harmat'];
const GOLDEN_ROOTS = ['nap', 'sugár', 'arany', 'fény', 'nyár', 'meleg', 'verő', 'süt', 'méz', 'borostyán'];
const DUSK_ROOTS = ['est', 'alkony', 'bíborkék', 'bíbor', 'szürk', 'árny', 'köd', 'csend'];
const AUTUMN_ROOTS = ['ősz', 'sárga', 'vörös', 'rozsda', 'gomba', 'makk', 'gesztenye', 'szőlő', 'szüret', 'barack'];
const WIND_ROOTS = ['szél', 'szellő', 'vihar', 'lebeg', 'repül', 'felhő', 'zsong', 'suhan'];

function getMoodPalette(mood: SceneMood, hasAutumn: boolean): SceneMotifs['accentPalette'] {
  switch (mood) {
    case 'dawn':
      return {
        skyTop: '#9AA8B5',
        skyMid: '#DFC5B8',
        skyBottom: '#F5E4D3',
        orb: '#FFF6E8',
        orbGlow: 'rgba(255, 224, 186, 0.55)',
        farHill: '#B7B4AF',
        midHill: '#8B9A86',
        nearHill: '#6E8266',
        meadow: hasAutumn ? '#C4A877' : '#8FA07F',
        treeDark: hasAutumn ? '#8E5A44' : '#4C6147',
        treeLight: hasAutumn ? '#C98A5B' : '#738C6B',
        trunk: '#5E4B3E',
        waterTop: '#C9D2D5',
        waterBottom: '#8BA2A8',
        flowerA: '#F6E8DC',
        flowerB: '#D49A8A',
        accent: '#A6755D',
        textOnCard: '#2E2A25',
      };
    case 'golden':
      return {
        skyTop: '#8FA3A8',
        skyMid: '#D8C9A9',
        skyBottom: '#F2E3C4',
        orb: '#FFF3CC',
        orbGlow: 'rgba(244, 211, 140, 0.55)',
        farHill: '#B4AE9D',
        midHill: '#889477',
        nearHill: '#677B58',
        meadow: hasAutumn ? '#C6A063' : '#94A270',
        treeDark: hasAutumn ? '#8C533D' : '#4A5F43',
        treeLight: hasAutumn ? '#CFA05C' : '#7C9366',
        trunk: '#584436',
        waterTop: '#D4CEAF',
        waterBottom: '#889B96',
        flowerA: '#FAF0DC',
        flowerB: '#C98A63',
        accent: '#A6755D',
        textOnCard: '#2E2A25',
      };
    case 'dusk':
      return {
        skyTop: '#566473',
        skyMid: '#9B8D8C',
        skyBottom: '#E0C0A9',
        orb: '#FCEBD5',
        orbGlow: 'rgba(232, 182, 148, 0.45)',
        farHill: '#7C7E84',
        midHill: '#616E66',
        nearHill: '#4A5C4D',
        meadow: '#5F6E57',
        treeDark: '#384739',
        treeLight: hasAutumn ? '#9E6E52' : '#586E56',
        trunk: '#3E332C',
        waterTop: '#B59E9B',
        waterBottom: '#576873',
        flowerA: '#EED9C8',
        flowerB: '#C28A7A',
        accent: '#D49E7E',
        textOnCard: '#2E2A25',
      };
    case 'night':
      return {
        skyTop: '#24303B',
        skyMid: '#374954',
        skyBottom: '#5C6F73',
        orb: '#F4F0E4',
        orbGlow: 'rgba(230, 224, 198, 0.36)',
        farHill: '#46585E',
        midHill: '#394B47',
        nearHill: '#2C3D36',
        meadow: '#364A3E',
        treeDark: '#202E27',
        treeLight: '#3E5548',
        trunk: '#29221E',
        waterTop: '#6B7E82',
        waterBottom: '#2B3B44',
        flowerA: '#E3DFD3',
        flowerB: '#A6B5A8',
        accent: '#E3C38F',
        textOnCard: '#F7F4EE',
      };
    case 'day':
    default:
      return {
        skyTop: '#9BB0B7',
        skyMid: '#C9D5CF',
        skyBottom: '#F1ECE1',
        orb: '#FFFDF5',
        orbGlow: 'rgba(255, 248, 225, 0.55)',
        farHill: '#B2BDB7',
        midHill: '#859883',
        nearHill: '#637A5E',
        meadow: hasAutumn ? '#BCA37A' : '#8EA17B',
        treeDark: hasAutumn ? '#8A5A45' : '#465941',
        treeLight: hasAutumn ? '#C48D5E' : '#718A68',
        trunk: '#59473A',
        waterTop: '#BFD1D4',
        waterBottom: '#7E9AA1',
        flowerA: '#FCF8EF',
        flowerB: '#C78A78',
        accent: '#5D7357',
        textOnCard: '#2E2A25',
      };
  }
}

export function analyzeRoundScene(words: string[]): SceneMotifs {
  const cleanWords = words
    .map((w) => w.trim().toLocaleLowerCase('hu-HU'))
    .filter((w) => w.length >= 2);
  const signature = cleanWords.join('|') || 'betuliget';
  const seed = hashString(signature);
  const rng = createRng(seed);

  const hasForest = cleanWords.some((w) => matchesAny(w, FOREST_ROOTS)) || true;
  const hasWater =
    cleanWords.some((w) => matchesAny(w, WATER_ROOTS)) || rng() > 0.35;
  const hasMountains =
    cleanWords.some((w) => matchesAny(w, MOUNTAIN_ROOTS)) || rng() > 0.3;
  const hasFlowers =
    cleanWords.some((w) => matchesAny(w, FLOWER_ROOTS)) || rng() > 0.25;
  const hasBirds =
    cleanWords.some((w) => matchesAny(w, BIRD_ROOTS)) || rng() > 0.4;
  const hasButterflies =
    cleanWords.some((w) => matchesAny(w, BUTTERFLY_ROOTS)) || rng() > 0.55;
  const hasCabin = cleanWords.some((w) => matchesAny(w, CABIN_ROOTS));
  const hasSnow = cleanWords.some((w) => matchesAny(w, SNOW_ROOTS));
  const hasAutumn = cleanWords.some((w) => matchesAny(w, AUTUMN_ROOTS));
  const hasWind = cleanWords.some((w) => matchesAny(w, WIND_ROOTS));

  let mood: SceneMood = 'day';
  if (cleanWords.some((w) => matchesAny(w, NIGHT_ROOTS))) mood = 'night';
  else if (cleanWords.some((w) => matchesAny(w, DUSK_ROOTS))) mood = 'dusk';
  else if (cleanWords.some((w) => matchesAny(w, DAWN_ROOTS))) mood = 'dawn';
  else if (cleanWords.some((w) => matchesAny(w, GOLDEN_ROOTS))) mood = 'golden';
  else {
    const moods: SceneMood[] = ['dawn', 'day', 'golden', 'dusk', 'night'];
    mood = moods[seed % moods.length];
  }

  const hasMoon = mood === 'night';
  const hasFireflies = mood === 'night' || mood === 'dusk' || hasCabin;

  const moodAdj: Record<SceneMood, string[]> = {
    dawn: ['Hajnalodó', 'Pirkadati', 'Harmatos'],
    day: ['Derűs', 'Csendes', 'Napsütötte'],
    golden: ['Aranyhajú', 'Meleg fényű', 'Déli'],
    dusk: ['Alkonyi', 'Szürkületi', 'Bársonyos'],
    night: ['Holdfényes', 'Csillagos', 'Éjszakai'],
  };

  const nounOptions: string[] = [];
  if (hasSnow) nounOptions.push('fenyőerdő');
  else if (hasAutumn) nounOptions.push('őszi liget');
  if (hasWater) nounOptions.push('patakpart', 'tóvidék');
  if (hasMountains) nounOptions.push('hegyvölgy');
  if (hasFlowers) nounOptions.push('vadvirágos tisztás');
  if (hasCabin) nounOptions.push('ligeti menedék');
  if (nounOptions.length === 0) nounOptions.push('tölgyfaliget', 'erdei ösvény');

  const adjList = moodAdj[mood];
  const adj = adjList[seed % adjList.length];
  const noun = nounOptions[(seed >> 3) % nounOptions.length];
  const title = `${adj} ${noun}`;

  const matched = words.slice(0, 6).map((w) => w.toLocaleUpperCase('hu-HU'));
  const motifPhrases: string[] = [];
  if (hasWater) motifPhrases.push('csillogó víztükörrel');
  if (hasMountains) motifPhrases.push('párás hegygerincekkel');
  if (hasFlowers) motifPhrases.push('tarka mezei virágokkal');
  if (hasCabin) motifPhrases.push('meleg fényű kis kunyhóval');
  if (hasSnow) motifPhrases.push('halkan hulló hóval');
  else if (hasFireflies) motifPhrases.push('lebegő szentjánosbogarakkal');
  else if (hasBirds) motifPhrases.push('szálló madarakkal');

  const tail =
    motifPhrases.length > 0
      ? ` ${motifPhrases.slice(0, 3).join(', ')}.`
      : ' nyugodt fényekkel és lágy szellővel.';

  const description =
    matched.length > 0
      ? `A kirakott szavaidból (${matched.slice(0, 4).join(', ')}) született ez a nyugodt képeslap-táj${tail}`
      : `A Betűliget csendes tája${tail}`;

  const accentPalette = getMoodPalette(mood, hasAutumn);
  if (hasSnow) {
    accentPalette.nearHill = mood === 'night' ? '#4C5B63' : '#DCDAD4';
    accentPalette.meadow = mood === 'night' ? '#6B7A82' : '#ECEAE4';
    accentPalette.treeLight = mood === 'night' ? '#6A7C7E' : '#B8C4BC';
    accentPalette.farHill = mood === 'night' ? '#586970' : '#D2D6D6';
  }

  return {
    mood,
    hasForest,
    hasWater,
    hasMountains,
    hasFlowers,
    hasBirds,
    hasButterflies,
    hasCabin,
    hasSnow,
    hasFireflies,
    hasMoon,
    hasAutumn,
    hasWind,
    seed,
    title,
    description,
    matchedWords: matched,
    accentPalette,
  };
}

export function buildLocalWorldPromptData(words: string[]): WorldPromptData {
  const scene = analyzeRoundScene(words);
  return {
    hungarianThemeTitle: scene.title,
    hungarianDescription: scene.description,
    worldPrompt: `local-canvas:${scene.seed}`,
  };
}

function drawTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  sway: number,
  kind: 'oak' | 'pine' | 'birch',
  palette: SceneMotifs['accentPalette'],
  hasSnow: boolean,
) {
  ctx.save();
  ctx.translate(x, y);
  const topOffset = sway * 10 * scale;

  if (kind === 'pine') {
    ctx.fillStyle = palette.trunk;
    ctx.fillRect(-3.5 * scale, -18 * scale, 7 * scale, 22 * scale);

    for (let layer = 0; layer < 3; layer++) {
      const ly = (-16 - layer * 22) * scale;
      const w = (28 - layer * 6) * scale;
      const h = (38 - layer * 4) * scale;
      ctx.beginPath();
      ctx.moveTo(topOffset * (0.4 + layer * 0.3), ly - h);
      ctx.lineTo(-w, ly);
      ctx.lineTo(w, ly);
      ctx.closePath();
      ctx.fillStyle = layer === 0 ? palette.treeDark : palette.treeLight;
      ctx.fill();

      if (hasSnow) {
        ctx.beginPath();
        ctx.moveTo(topOffset * (0.4 + layer * 0.3), ly - h);
        ctx.lineTo(-w * 0.55, ly - h * 0.35);
        ctx.lineTo(w * 0.55, ly - h * 0.35);
        ctx.closePath();
        ctx.fillStyle = 'rgba(252, 251, 248, 0.72)';
        ctx.fill();
      }
    }
  } else if (kind === 'birch') {
    ctx.strokeStyle = '#E8E2D6';
    ctx.lineWidth = Math.max(2, 5 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 4 * scale);
    ctx.quadraticCurveTo(topOffset * 0.3, -38 * scale, topOffset, -72 * scale);
    ctx.stroke();

    // Subtle bark marks
    ctx.strokeStyle = 'rgba(70, 62, 54, 0.45)';
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    for (let m = 0; m < 4; m++) {
      const my = (-12 - m * 14) * scale;
      ctx.beginPath();
      ctx.moveTo(-2.5 * scale, my);
      ctx.lineTo(2 * scale, my);
      ctx.stroke();
    }

    ctx.fillStyle = palette.treeLight;
    ctx.beginPath();
    ctx.ellipse(topOffset - 8 * scale, -64 * scale, 18 * scale, 22 * scale, -0.15, 0, Math.PI * 2);
    ctx.ellipse(topOffset + 10 * scale, -58 * scale, 16 * scale, 20 * scale, 0.2, 0, Math.PI * 2);
    ctx.ellipse(topOffset, -78 * scale, 15 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = palette.trunk;
    ctx.beginPath();
    ctx.moveTo(-5 * scale, 6 * scale);
    ctx.quadraticCurveTo(-2 * scale, -22 * scale, -3 * scale + topOffset * 0.25, -46 * scale);
    ctx.lineTo(3 * scale + topOffset * 0.25, -46 * scale);
    ctx.quadraticCurveTo(2 * scale, -22 * scale, 5.5 * scale, 6 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.treeDark;
    ctx.beginPath();
    ctx.arc(topOffset - 14 * scale, -48 * scale, 20 * scale, 0, Math.PI * 2);
    ctx.arc(topOffset + 16 * scale, -46 * scale, 18 * scale, 0, Math.PI * 2);
    ctx.arc(topOffset, -62 * scale, 24 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.treeLight;
    ctx.beginPath();
    ctx.arc(topOffset - 6 * scale, -66 * scale, 17 * scale, 0, Math.PI * 2);
    ctx.arc(topOffset + 10 * scale, -56 * scale, 14 * scale, 0, Math.PI * 2);
    ctx.fill();

    if (hasSnow) {
      ctx.fillStyle = 'rgba(252, 251, 248, 0.68)';
      ctx.beginPath();
      ctx.ellipse(topOffset - 4 * scale, -75 * scale, 18 * scale, 8 * scale, -0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export interface RenderOptions {
  timeSec: number;
  pointerX?: number; // -1..1 gentle parallax steering
  pointerY?: number; // -1..1
  postcard?: boolean;
  score?: number;
  wordsCount?: number;
}

export function renderRewardScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: SceneMotifs,
  options: RenderOptions,
) {
  const { timeSec, pointerX = 0, pointerY = 0, postcard = false, score, wordsCount } = options;
  const p = scene.accentPalette;
  const rng = createRng(scene.seed);
  const breezeSpeed = scene.hasWind ? 1.55 : 0.7;

  const artHeight = postcard ? height * 0.84 : height;
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  if (postcard) {
    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(0, 0, width, height);
  }

  // Clip artwork area when rendering framed postcard
  ctx.save();
  if (postcard) {
    const pad = Math.round(width * 0.025);
    ctx.beginPath();
    ctx.rect(pad, pad, width - pad * 2, artHeight - pad);
    ctx.clip();
  }

  // 1. Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, artHeight * 0.78);
  skyGrad.addColorStop(0, p.skyTop);
  skyGrad.addColorStop(0.56, p.skyMid);
  skyGrad.addColorStop(1, p.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, artHeight);

  // 2. Stars at night
  if (scene.mood === 'night') {
    for (let i = 0; i < 42; i++) {
      const sx = rng() * width;
      const sy = rng() * artHeight * 0.44;
      const sr = 0.7 + rng() * 1.6;
      const twinkle = 0.45 + 0.55 * Math.sin(timeSec * (1.2 + (i % 5) * 0.35) + i * 1.7);
      ctx.fillStyle = `rgba(250, 246, 232, ${twinkle * 0.82})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Playfully hidden subtle 4-point winter star tucked quietly in the upper sky
  {
    const starX = width * (scene.seed % 2 === 0 ? 0.87 : 0.13) + pointerX * 8;
    const starY = artHeight * 0.14 + pointerY * 5;
    const starOuter = Math.max(4.5, Math.min(width, artHeight) * 0.014);
    const starInner = starOuter * 0.28;
    const starPulse = 0.72 + 0.28 * Math.sin(timeSec * 1.4 + 0.8);
    const starAlpha = scene.mood === 'night' ? 0.62 * starPulse : 0.42 * starPulse;
    ctx.save();
    ctx.translate(starX, starY);
    ctx.fillStyle = `rgba(252, 248, 236, ${starAlpha})`;
    ctx.beginPath();
    for (let pt = 0; pt < 8; pt++) {
      const r = pt % 2 === 0 ? starOuter : starInner;
      const angle = (pt * Math.PI) / 4 - Math.PI / 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (pt === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3. Celestial orb (Sun / Moon)
  const orbX = width * (0.26 + (scene.seed % 48) / 100) + pointerX * 14;
  const orbY = artHeight * (scene.mood === 'dawn' || scene.mood === 'dusk' ? 0.42 : 0.25) + pointerY * 8;
  const orbR = Math.min(width, artHeight) * (scene.mood === 'night' ? 0.07 : 0.09);

  const glow = ctx.createRadialGradient(orbX, orbY, orbR * 0.2, orbX, orbY, orbR * 3.8);
  glow.addColorStop(0, p.orbGlow);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR * 3.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = p.orb;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
  ctx.fill();

  if (scene.hasMoon) {
    ctx.fillStyle = p.skyTop;
    ctx.beginPath();
    ctx.arc(orbX + orbR * 0.36, orbY - orbR * 0.16, orbR * 0.82, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Soft drifting clouds
  const cloudColor =
    scene.mood === 'night'
      ? 'rgba(130, 148, 156, 0.16)'
      : scene.mood === 'dusk'
        ? 'rgba(244, 214, 198, 0.32)'
        : 'rgba(252, 251, 248, 0.42)';
  ctx.fillStyle = cloudColor;
  for (let i = 0; i < 4; i++) {
    const base = rng() * width;
    const speed = 5 + i * 2.1;
    const cx = ((base + timeSec * speed) % (width + 260)) - 130 + pointerX * (6 + i * 2);
    const cy = artHeight * (0.14 + rng() * 0.22);
    const cw = 64 + rng() * 72;
    const ch = 14 + rng() * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.42, cy + 4, cw * 0.56, ch * 0.78, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.44, cy + 5, cw * 0.52, ch * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Distant mountains / ridges
  if (scene.hasMountains) {
    ctx.fillStyle = p.farHill;
    ctx.beginPath();
    ctx.moveTo(0, artHeight);
    const shift = pointerX * 18;
    for (let x = 0; x <= width + 40; x += 40) {
      const n =
        Math.sin((x - shift) * 0.0045 + scene.seed * 0.3) * 0.5 +
        Math.sin((x - shift) * 0.011 + scene.seed) * 0.28 +
        0.5;
      const y = artHeight * 0.58 - n * artHeight * 0.21;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, artHeight);
    ctx.closePath();
    ctx.fill();
  }

  // 6. Mid rolling hill
  ctx.fillStyle = p.midHill;
  ctx.beginPath();
  ctx.moveTo(0, artHeight);
  const midShift = pointerX * 26;
  for (let x = 0; x <= width + 32; x += 32) {
    const wave =
      Math.sin((x - midShift) * 0.0052 + scene.seed * 0.7) * (artHeight * 0.065) +
      Math.cos((x - midShift) * 0.0024 + 1.2) * (artHeight * 0.03);
    ctx.lineTo(x, artHeight * 0.61 + wave);
  }
  ctx.lineTo(width, artHeight);
  ctx.closePath();
  ctx.fill();

  // Midground trees
  const midTreeCount = 7 + (scene.seed % 4);
  for (let i = 0; i < midTreeCount; i++) {
    const tx = ((i + 0.35 + rng() * 0.5) / midTreeCount) * width + pointerX * 24;
    const wave =
      Math.sin((tx - midShift) * 0.0052 + scene.seed * 0.7) * (artHeight * 0.065) +
      Math.cos((tx - midShift) * 0.0024 + 1.2) * (artHeight * 0.03);
    const ty = artHeight * 0.625 + wave;
    const scale = (0.48 + rng() * 0.32) * (height / 360);
    const sway = Math.sin(timeSec * breezeSpeed + i * 1.1) * 0.35;
    const kind = scene.hasSnow ? 'pine' : i % 3 === 0 ? 'oak' : i % 3 === 1 ? 'birch' : 'pine';
    drawTree(ctx, tx, ty, scale, sway, kind, p, scene.hasSnow);
  }

  // 7. Shimmering lake or brook
  if (scene.hasWater) {
    const waterY = artHeight * 0.69;
    const waterGrad = ctx.createLinearGradient(0, waterY, 0, artHeight * 0.92);
    waterGrad.addColorStop(0, p.waterTop);
    waterGrad.addColorStop(1, p.waterBottom);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, waterY, width, artHeight - waterY);

    // Gentle light ripples reflecting sun/moon
    ctx.fillStyle = scene.mood === 'night' ? 'rgba(244, 240, 228, 0.28)' : 'rgba(255, 250, 236, 0.36)';
    for (let r = 0; r < 14; r++) {
      const ry = waterY + 6 + r * ((artHeight * 0.22) / 14);
      const rw = (22 + r * 6) * (0.7 + 0.3 * Math.sin(timeSec * 2 + r));
      const rx = orbX + Math.sin(timeSec * 1.4 + r * 0.8) * 10 - rw / 2;
      ctx.fillRect(rx, ry, rw, 2);
    }
  }

  // 8. Near foreground meadow banks
  const nearShift = pointerX * 36;
  ctx.fillStyle = p.nearHill;
  ctx.beginPath();
  ctx.moveTo(0, artHeight);
  for (let x = 0; x <= width + 24; x += 24) {
    const nx = x / width;
    const valleyDip = scene.hasWater
      ? Math.exp(-Math.pow((nx - 0.52) / 0.24, 2)) * (artHeight * 0.14)
      : 0;
    const curve =
      Math.sin((x - nearShift) * 0.004 + scene.seed * 0.2) * (artHeight * 0.035) + valleyDip;
    ctx.lineTo(x, artHeight * 0.72 + curve);
  }
  ctx.lineTo(width, artHeight);
  ctx.closePath();
  ctx.fill();

  // Warm foreground grass wash
  ctx.fillStyle = p.meadow;
  ctx.beginPath();
  ctx.moveTo(0, artHeight);
  for (let x = 0; x <= width + 24; x += 24) {
    const nx = x / width;
    const sideSlope = scene.hasWater
      ? Math.exp(-Math.pow((nx - 0.5) / 0.3, 2)) * (artHeight * 0.22)
      : 0;
    const curve = Math.cos((x - nearShift) * 0.006 + 0.5) * (artHeight * 0.025) + sideSlope;
    ctx.lineTo(x, artHeight * 0.81 + curve);
  }
  ctx.lineTo(width, artHeight);
  ctx.closePath();
  ctx.fill();

  // 9. Cozy cabin with glowing window
  if (scene.hasCabin) {
    const cx = width * 0.23 + pointerX * 30;
    const cy = artHeight * 0.72;
    const cs = height / 360;
    ctx.fillStyle = '#EFE6D7';
    ctx.fillRect(cx - 22 * cs, cy - 22 * cs, 44 * cs, 28 * cs);

    ctx.fillStyle = '#7E5A46';
    ctx.beginPath();
    ctx.moveTo(cx - 28 * cs, cy - 20 * cs);
    ctx.lineTo(cx, cy - 44 * cs);
    ctx.lineTo(cx + 28 * cs, cy - 20 * cs);
    ctx.closePath();
    ctx.fill();

    // Warm lit window
    const glowPulse = 0.78 + 0.22 * Math.sin(timeSec * 2.2);
    ctx.fillStyle = `rgba(245, 200, 120, ${glowPulse})`;
    ctx.fillRect(cx - 6 * cs, cy - 12 * cs, 12 * cs, 10 * cs);

    // Chimney + rising soft smoke
    ctx.fillStyle = '#6D5C51';
    ctx.fillRect(cx + 10 * cs, cy - 42 * cs, 6 * cs, 14 * cs);
    for (let s = 0; s < 4; s++) {
      const progress = ((timeSec * 0.22 + s * 0.25) % 1);
      const sx = cx + 13 * cs + Math.sin(progress * 5 + s) * 8 * cs + progress * 18 * cs;
      const sy = cy - 46 * cs - progress * 48 * cs;
      ctx.fillStyle = `rgba(247, 244, 238, ${(1 - progress) * 0.34})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (4 + progress * 9) * cs, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 10. Foreground framing trees
  const fgTrees = [
    { x: width * 0.08 + pointerX * 42, y: artHeight * 0.9, scale: 1.05 * (height / 360), kind: scene.hasSnow ? 'pine' as const : 'oak' as const },
    { x: width * 0.9 + pointerX * 44, y: artHeight * 0.92, scale: 1.15 * (height / 360), kind: scene.hasSnow ? 'pine' as const : 'birch' as const },
    { x: width * 0.78 + pointerX * 38, y: artHeight * 0.85, scale: 0.78 * (height / 360), kind: 'oak' as const },
  ];
  fgTrees.forEach((tree, i) => {
    const sway = Math.sin(timeSec * breezeSpeed + i * 2.1) * 0.65;
    drawTree(ctx, tree.x, tree.y, tree.scale, sway, tree.kind, p, scene.hasSnow);
  });

  // 11. Wildflowers swaying in foreground
  if (scene.hasFlowers && !scene.hasSnow) {
    for (let f = 0; f < 28; f++) {
      const fx = rng() * width + pointerX * 40;
      const nx = fx / width;
      if (scene.hasWater && nx > 0.34 && nx < 0.66) continue;
      const fy = artHeight * (0.83 + rng() * 0.14);
      const sway = Math.sin(timeSec * 2 + f) * 2.2;
      ctx.strokeStyle = p.treeDark;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 6);
      ctx.lineTo(fx + sway, fy);
      ctx.stroke();

      ctx.fillStyle = f % 2 === 0 ? p.flowerA : p.flowerB;
      ctx.beginPath();
      ctx.arc(fx + sway, fy, 2.3 + (f % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 12. Birds gliding gently across the sky
  if (scene.hasBirds && scene.mood !== 'night') {
    ctx.strokeStyle = scene.mood === 'dusk' ? 'rgba(62, 51, 44, 0.68)' : 'rgba(46, 42, 37, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let b = 0; b < 5; b++) {
      const bx = (((scene.seed + b * 170) % width) + timeSec * (18 + b * 3.5)) % (width + 80) - 40;
      const by = artHeight * (0.2 + (b % 3) * 0.08) + Math.sin(timeSec * 2.2 + b) * 7;
      const flap = Math.sin(timeSec * 6.5 + b * 1.4) * 3.8;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 8, by + flap);
      ctx.stroke();
    }
  }

  // 13. Ambient floating elements (Snow, Fireflies, Butterflies, or Drifting Leaves)
  if (scene.hasSnow) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (let i = 0; i < 36; i++) {
      const sx = (rng() * width + timeSec * (12 + (i % 4) * 5) + Math.sin(timeSec + i) * 18) % width;
      const sy = (rng() * artHeight + timeSec * (24 + (i % 5) * 6)) % artHeight;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.3 + rng() * 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (scene.hasFireflies) {
    for (let i = 0; i < 18; i++) {
      const fx = (rng() * width + Math.sin(timeSec * 0.7 + i * 1.9) * 26 + width) % width;
      const fy = artHeight * (0.58 + rng() * 0.34) + Math.cos(timeSec * 0.9 + i) * 12;
      const alpha = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(timeSec * 2.1 + i * 1.4)), 2);
      ctx.fillStyle = `rgba(252, 232, 162, ${alpha * 0.9})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(252, 232, 162, ${alpha * 0.24})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Drifting leaves / pollen motes
    for (let i = 0; i < 16; i++) {
      const lx = (rng() * width + timeSec * (10 + (i % 4) * 4)) % width;
      const ly = (rng() * artHeight + timeSec * (8 + (i % 3) * 3) + Math.sin(timeSec * 1.6 + i) * 14) % artHeight;
      ctx.fillStyle = scene.hasAutumn ? 'rgba(184, 118, 72, 0.58)' : 'rgba(252, 248, 232, 0.5)';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 3.2, 1.8, timeSec + i, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle paper vignette
  const vig = ctx.createRadialGradient(width / 2, artHeight / 2, Math.min(width, artHeight) * 0.32, width / 2, artHeight / 2, Math.max(width, artHeight) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(46, 42, 37, 0.14)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, artHeight);

  ctx.restore(); // end artwork clip

  // 14. Postcard margin caption when exporting PNG
  if (postcard) {
    const pad = Math.round(width * 0.025);
    const footTop = artHeight + pad * 0.55;
    ctx.fillStyle = '#2E2A25';
    ctx.font = `600 ${Math.round(width * 0.026)}px Georgia, serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(scene.title, pad, footTop);

    ctx.fillStyle = '#6E655B';
    ctx.font = `500 ${Math.round(width * 0.0145)}px system-ui, -apple-system, sans-serif`;
    const subParts: string[] = ['Betűliget'];
    if (typeof score === 'number') subParts.push(`${score} pont`);
    if (typeof wordsCount === 'number') subParts.push(`${wordsCount} kirakott szó`);
    if (scene.matchedWords.length > 0) subParts.push(scene.matchedWords.slice(0, 5).join(' · '));
    ctx.fillText(subParts.join('  ·  '), pad, footTop + Math.round(width * 0.036));
  }

  ctx.restore();
}

export function downloadPostcardPng(
  scene: SceneMotifs,
  meta: { score: number; wordsCount: number },
): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  renderRewardScene(ctx, canvas.width, canvas.height, scene, {
    timeSec: 1.8,
    postcard: true,
    score: meta.score,
    wordsCount: meta.wordsCount,
  });

  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = url;
  link.download = `betuliget-${scene.seed.toString(36)}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
