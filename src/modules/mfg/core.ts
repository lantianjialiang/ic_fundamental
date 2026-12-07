/** MFG / APK 共用的教学示意模型。金额、良率、尺寸都是相对量级，不是任何公司的数据。 */

export const TEACH = {
  waferMm: 300,
  dieMm: 10,
  scribeMm: 0.1,
  d0: 0.1,
  eps0: 8.854e-12,
  rhoCu: 1.68e-8,
  reticleMm2: 26 * 33,
} as const

export function diesPerWafer(waferMm: number, dieW: number, dieH: number, scribeMm: number, edgeExclMm: number): number {
  const area = (dieW + scribeMm) * (dieH + scribeMm)
  const d = Math.max(0, waferMm - 2 * edgeExclMm)
  if (area <= 0 || d <= 0) return 0
  return Math.round((Math.PI * (d / 2) ** 2) / area - (Math.PI * d) / Math.sqrt(2 * area))
}

function areaCm2(areaMm2: number) {
  return areaMm2 / 100
}

export function poissonYield(d0PerCm2: number, areaMm2: number): number {
  return Math.exp(-d0PerCm2 * areaCm2(areaMm2))
}

export function murphyYield(d0PerCm2: number, areaMm2: number): number {
  const ad = d0PerCm2 * areaCm2(areaMm2)
  if (ad < 1e-9) return 1
  const x = (1 - Math.exp(-ad)) / ad
  return x * x
}

export function negBinomialYield(d0PerCm2: number, areaMm2: number, alpha: number): number {
  const ad = d0PerCm2 * areaCm2(areaMm2)
  return (1 + ad / alpha) ** -alpha
}

export function rayleighCdNm(k1: number, lambdaNm: number, na: number): number {
  return (k1 * lambdaNm) / na
}

export function d0Learning(d00: number, dInf: number, tauMonths: number, t: number): number {
  return dInf + (d00 - dInf) * Math.exp(-t / tauMonths)
}

export function sheetResistance4pt(vV: number, iA: number): number {
  return (Math.PI / Math.LN2) * (vV / iA)
}

export function viaChainResistance(n: number, rVia: number): number {
  return n * rVia
}

export function cpk(mean: number, sigma: number, lsl: number, usl: number): number {
  return Math.min((usl - mean) / (3 * sigma), (mean - lsl) / (3 * sigma))
}

export function controlLimits(mean: number, sigma: number, n: number): { lcl: number; ucl: number } {
  const half = (3 * sigma) / Math.sqrt(n)
  return { lcl: mean - half, ucl: mean + half }
}

export function unitCost(nre: number, volume: number, variable: number): number {
  return nre / volume + variable
}

export function breakEvenVolume(nreA: number, varA: number, nreB: number, varB: number): number {
  return (nreB - nreA) / (varA - varB)
}

export function mpwShare(maskCost: number, nProjects: number): number {
  return maskCost / nProjects
}

export function perInsertionCost(consumableCost: number, lifeInsertions: number): number {
  return consumableCost / lifeInsertions
}

export function maxSites(testerChannels: number, pinsPerDut: number): number {
  return Math.floor(testerChannels / pinsPerDut)
}

export function seriesLBandwidthGHz(lNh: number, z0: number): number {
  return (2 * z0) / (2 * Math.PI * lNh)
}

export function microstripZ0(w: number, h: number, t: number, epsR: number): number {
  return (87 / Math.sqrt(epsR + 1.41)) * Math.log((5.98 * h) / (0.8 * w + t))
}

export function escapeTraces(pitch: number, padDia: number, line: number, space: number): number {
  return Math.max(0, Math.floor((pitch - padDia - space) / (line + space)))
}

export function layerYield(perLayerYield: number, layers: number): number {
  return perLayerYield ** layers
}

export function panelUnits(panelW: number, panelH: number, margin: number, unitW: number, unitH: number, gap: number) {
  const usableW = panelW - 2 * margin
  const usableH = panelH - 2 * margin
  const nx = Math.floor((usableW + gap) / (unitW + gap))
  const ny = Math.floor((usableH + gap) / (unitH + gap))
  const n = nx * ny
  return { nx, ny, n, utilization: (n * unitW * unitH) / (panelW * panelH) }
}

export function allPairsIsolation(nets: number): number {
  return (nets * (nets - 1)) / 2
}

export function flyingProbeTimeS(testPoints: number, moveTimeS: number, probes: number): number {
  return (testPoints * moveTimeS) / probes
}

export function fixtureBreakEven(nreFixture: number, costFlyingPerUnit: number, costFixturePerUnit: number): number {
  return nreFixture / (costFlyingPerUnit - costFixturePerUnit)
}

export type FlowNode = {
  name: string
  yield: number
  coverage?: number
  testCost?: number
  stepCost?: number
  scrapsValue?: boolean
}

export function flowYieldCost(nodes: FlowNode[]) {
  let yieldAll = 1
  let costOnUnit = 0
  let inputCost = 0
  let scrap = 0
  let test = 0
  for (const node of nodes) {
    const testCost = node.testCost ?? 0
    const stepCost = (node.stepCost ?? 0) + testCost
    test += yieldAll * testCost
    inputCost += yieldAll * stepCost
    costOnUnit += stepCost
    scrap += yieldAll * (1 - node.yield) * costOnUnit
    yieldAll *= node.yield
  }
  return { yield: yieldAll, inputCost, costPerGood: yieldAll > 0 ? inputCost / yieldAll : Infinity, scrapCost: scrap, testCost: test }
}

/**
 * 一次落针要覆盖一组完整的 site。圆片上只有四角都落在圆内的组才算有效，
 * 因此同样 die 数下组越大，边缘能凑齐的组越少（groupedDies < dies）。
 * 边缘凑不齐的 die 只能单颗补测，各多一次落针。
 */
function groupSlotsInWafer(cols: number, rows: number, waferMm: number, dieMm: number) {
  const gw = cols * dieMm
  const gh = rows * dieMm
  const r = waferMm / 2
  const span = Math.ceil((2 * r) / Math.min(gw, gh)) + 2
  let slots = 0
  for (let i = -span; i <= span; i += 1) {
    for (let j = -span; j <= span; j += 1) {
      const cx = i * gw
      const cy = j * gh
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]]
      if (corners.every(([sx, sy]) => {
        const x = cx + (sx * gw) / 2
        const y = cy + (sy * gh) / 2
        return x * x + y * y <= r * r
      })) slots += 1
    }
  }
  return slots
}

export function planTouchdowns(dies: number, cols: number, rows: number) {
  const n = cols * rows
  const slotsInWafer = groupSlotsInWafer(cols, rows, TEACH.waferMm, TEACH.dieMm)
  const groupedDies = Math.min(dies, slotsInWafer * n)
  const groupedTd = Math.ceil(groupedDies / n)
  const leftoverDies = dies - groupedDies
  // 边缘凑不成整组的 die 单颗补测；1×1 时没有 leftover
  const touchdowns = groupedTd + leftoverDies
  const capacity = touchdowns * n
  const partial = capacity - dies
  return { touchdowns, partial, efficiency: dies / capacity, groupedDies, leftoverDies, slotsInWafer }
}

export function waferTestTime(touchdowns: number, tTouchdownS: number, tLoadS: number): number {
  return touchdowns * tTouchdownS + tLoadS
}

export function product(values: number[]): number {
  return values.reduce((acc, v) => acc * v, 1)
}
