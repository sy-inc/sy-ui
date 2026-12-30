"use client";

export interface UseDisclosureGroupNavigationProps {
  expandedKeys: Set<string | number>;
  itemIds: string[];
  onExpandedChange: (keys: Set<string | number>) => void;
}

export interface UseDisclosureGroupNavigationReturn {
  isPrevDisabled: boolean;
  isNextDisabled: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export function useDisclosureGroupNavigation({
  expandedKeys,
  itemIds,
  onExpandedChange,
}: UseDisclosureGroupNavigationProps): UseDisclosureGroupNavigationReturn {
  // Nothing expanded counts as being on the first item.
  const currentIndex = Math.max(
    itemIds.findIndex((id) => expandedKeys.has(id)),
    0,
  );
  const expand = (index: number) => {
    const id = itemIds[index];

    if (id) onExpandedChange(new Set([id]));
  };

  return {
    isPrevDisabled: currentIndex <= 0,
    isNextDisabled: currentIndex >= itemIds.length - 1,
    onPrevious: () => expand(currentIndex - 1),
    onNext: () => expand(currentIndex + 1),
  };
}
