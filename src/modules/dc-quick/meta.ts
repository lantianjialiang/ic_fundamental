import { loc } from '../../i18n/locale'
import type { ModuleId } from '../catalog'

export const DC_QUICK_META = {
  dqResources: loc('DC Test 与 ATE 资源', 'DC test and ATE resources'),
  dqContinuity: loc('开短路与 ESD 保护路径', 'Opens, shorts, and ESD paths'),
  dqInputCurrent: loc('输入电流 IIH / IIL', 'Input current: IIH / IIL'),
  dqInputLevels: loc('VIH / VIL 与逻辑阈值', 'Input levels: VIH / VIL'),
  dqOutputDrive: loc('输出驱动 VOH / VOL / IOS', 'Output drive: VOH / VOL / IOS'),
  dqThreeState: loc('High-Z 与三态漏电', 'High-Z and three-state leakage'),
  dqSupplyCurrent: loc('ICC / IDDQ 与待机功耗', 'ICC, IDDQ, and standby power'),
  dqTestFlow: loc('Test Flow、并行与节拍', 'Test flow, parallelism, and test time'),
}

export type DcQuickId = keyof typeof DC_QUICK_META
export const DC_QUICK_LESSONS = Object.keys(DC_QUICK_META) as DcQuickId[]

export function isDcQuickLesson(id: ModuleId): id is DcQuickId {
  return Object.hasOwn(DC_QUICK_META, id)
}
