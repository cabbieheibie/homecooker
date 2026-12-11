/** iOS 風格分段切換（月報／年報、通路篩選、期間） */
export interface SegmentedControlProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** 框架：介面已定案，Phase 2 實作 */
export function SegmentedControl(_props: SegmentedControlProps<string>): null {
  return null;
}
