const output = (reading, verdict) => `${reading} · ${verdict}`
const within = (condition) => condition ? 'Pass' : 'Fail'
const observation = '表征读数（此条件不做规格判定）'

export const OUTPUT_DRIVE_SPEC = { vdd: 3300, vohMin: 2400, volMax: 400 }

export function readOutputDrive(sinkMa, sourceMa, ohms) {
  // With current in mA, I × R is a voltage drop in mV.
  const high = OUTPUT_DRIVE_SPEC.vdd - sinkMa * ohms
  const low = sourceMa * ohms
  return {
    voh: high / 1000,
    vol: low / 1000,
    vohPass: high >= OUTPUT_DRIVE_SPEC.vohMin,
    volPass: low <= OUTPUT_DRIVE_SPEC.volMax,
  }
}

export function readLogic(voltage, strobe) {
  const settling = Math.abs(voltage - 1.4) < 0.3 ? 8 : 4
  if (strobe < settling) return '未稳定'
  return voltage >= 1.4 ? 'H' : 'L'
}

/** @type {Record<string, (config: Record<string, string>) => string>} */
export const labs = {
  pmu({ mode, resistance }) {
    if (mode === 'fvmi') {
      return output(`Force 1.00 V，Measure ${(1000 / resistance).toFixed(2)} mA`, '激励已建立')
    }
    const targetVoltage = resistance / 1000
    if (targetVoltage > 3) {
      return output(`Measure 3.00 V，实际电流 ${(3000 / resistance).toFixed(2)} mA`, '命中电压钳位，未达到 Force 1 mA')
    }
    return output(`Force 1.00 mA，Measure ${targetVoltage.toFixed(2)} V`, '激励已建立')
  },
  continuity({ connection, current }) {
    const measured = {
      normal: current === '100' ? 0.64 : 0.58,
      open: 1.2,
      short: Number(current) * 40 / 1e6,
    }[connection]
    const reading = `Force +${current} µA，Measure ${measured.toFixed(3)} V`
    if (connection === 'open') {
      return output(reading, current === '100' ? 'Fail，读数到钳位，未建立指定电流' : '命中钳位，未建立指定电流')
    }
    return output(reading, current === '100' ? within(measured >= 0.3 && measured <= 0.9) : observation)
  },
  'input-leakage'({ structure, bias }) {
    const device = {
      cmos: { high: [0.10, 1], low: [-0.05, 1] },
      ttl: { high: [12, 20], low: [-310, 400] },
      pullup: { high: [0.20, 1], low: [-32, 50] },
    }[structure]
    const [current, limit] = device[bias]
    return output(`Force ${bias === 'high' ? '3.3' : '0'} V，Measure ${current} µA，课堂限值 ±${limit} µA`, within(Math.abs(current) <= limit))
  },
  thresholds({ bias, strobe }) {
    const voltage = Number(bias)
    const actual = readLogic(voltage, Number(strobe))
    const reading = `输入 ${voltage.toFixed(2)} V，Strobe ${strobe} ns，读到 ${actual}`
    if (actual === '未稳定') return output(reading, '延后采样再判断输入识别')
    if (voltage === 0.8 || voltage === 2) return output(reading, within(actual === (voltage === 0.8 ? 'L' : 'H')))
    return output(reading, observation)
  },
  ios({ strength, bias }) {
    const resistance = strength === 'normal' ? 82 : 220
    const current = -(3.3 - Number(bias)) / resistance * 1000
    return output(`Force ${bias} V，Measure ${current.toFixed(1)} mA`, bias === '0' ? within(current >= -60 && current <= -20) : observation)
  },
  'high-z'({ output: state, bias }) {
    const current = bias === 'high' ? 0.20 : state === 'off' ? -0.30 : -3300
    const reading = `Force ${bias === 'high' ? '3.3' : '0'} V，Measure ${current.toFixed(2)} µA`
    if (state === 'on') return output(reading, 'OE 未禁用，未建立 IOZ 规格条件')
    return output(reading, within(Math.abs(current) <= 1) + '（课堂限值 ±1 µA）')
  },
  supply({ mode, window }) {
    const [steadyCurrent, limit] = {
      standby: [0.06, 0.10],
      quiescent: [0.18, 0.25],
      active: [4.1, 5],
    }[mode]
    if (window === 'early') return output(`切换暂态 ${(steadyCurrent + 6).toFixed(2)} mA`, '等待稳定后重测')
    return output(`DPS 3.3 V，Measure ${steadyCurrent.toFixed(2)} mA，约 ${(3.3 * steadyCurrent).toFixed(2)} mW`, within(steadyCurrent <= limit))
  },
  flow({ sample, channels, sequence }) {
    if (sequence === 'early') return '工单未运行。将 Continuity 设为上电前的检查项后再提交。'
    if (sample === 'open') return 'Continuity Fail（Pin 3，读数钳位）。耗时 3 ms，未上电，未执行 DC。'
    const time = 3 + Math.ceil(8 / Number(channels)) * 2 + 5
    const check = sample === 'weak' ? '带载 VOH = 2.20 V，Fail，分入输出驱动失败档' : '带载 VOH = 2.90 V，Pass，归入良品档'
    return `Continuity Pass，供电及输入测试 Pass。${check}。其余 DC 项结果为 Pass。总计 ${time} ms。`
  },
}

