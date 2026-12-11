/**
 * 框架階段使用：函式介面與規則已定案，但尚未實作。
 * 實作完成後，專案內不應再有任何呼叫（測試會檢查）。
 */
export class NotImplementedError extends Error {
  constructor(what: string, phase: string) {
    super(`尚未實作：${what}（預計 ${phase}）`);
    this.name = 'NotImplementedError';
  }
}

export function notImplemented(what: string, phase: string): never {
  throw new NotImplementedError(what, phase);
}
