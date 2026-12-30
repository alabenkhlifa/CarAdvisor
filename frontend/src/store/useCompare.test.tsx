import { beforeEach, describe, it, expect, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { toast } from 'sonner';
import { useCompare } from './useCompare';
import { useMarket } from './useMarket';

vi.mock('sonner', () => ({ toast: vi.fn() }));

describe('useCompare', () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    vi.mocked(toast).mockReset();
  });

  it('is shared between users and kept for the browser session', () => {
    const first = renderHook(() => useCompare());
    const second = renderHook(() => useCompare());

    act(() => first.result.current.toggleCompare(3));

    expect(second.result.current.selectedIds).toEqual([3]);
    expect(sessionStorage.getItem('ca_compare')).toBe('[3]');
  });

  it('says so when a fifth car is chosen', () => {
    const { result } = renderHook(() => useCompare());

    [1, 2, 3, 4, 5].forEach((id) => act(() => result.current.toggleCompare(id)));

    expect(result.current.selectedIds).toEqual([1, 2, 3, 4]);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  it('is cleared when the country changes, not when it is chosen again', () => {
    const market = renderHook(() => useMarket());
    const compare = renderHook(() => useCompare());
    act(() => market.result.current.setMarket('tn'));
    act(() => compare.result.current.toggleCompare(3));

    act(() => market.result.current.setMarket('tn'));
    expect(compare.result.current.selectedIds).toEqual([3]);
    act(() => market.result.current.setMarket('de'));
    expect(compare.result.current.selectedIds).toEqual([]);
  });
});
