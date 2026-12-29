import { act, renderHook } from "@testing-library/react";
import { useTriageQueue } from "./useTriageQueue";

const a = { id: "a" };
const b = { id: "b" };
const c = { id: "c" };

describe("useTriageQueue (FEAT-009)", () => {
  it("보고 있는 링크는 목록 순서가 바뀌어도 그대로 둔다(카테고리를 정해 뒤로 밀려도)", () => {
    const { result, rerender } = renderHook(
      ({ items }) => useTriageQueue(items),
      { initialProps: { items: [a, b, c] } },
    );
    expect(result.current.current).toBe(a);

    // 카테고리를 정해 미분류 묶음 뒤로 밀린 경우
    rerender({ items: [b, c, a] });
    expect(result.current.current).toBe(a);
  });

  it("건너뛰면 남은 것 중 맨 앞으로 넘어가고, 보던 링크가 목록에서 사라져도 맨 앞으로 간다", () => {
    const { result, rerender } = renderHook(
      ({ items }) => useTriageQueue(items),
      { initialProps: { items: [a, b, c] } },
    );
    act(() => result.current.skip("a"));
    expect(result.current.current).toBe(b);
    expect(result.current.remaining).toBe(2);

    rerender({ items: [a, c] });
    expect(result.current.current).toBe(c);
  });

  it("release: 보던 링크가 한꺼번에 정리됐으면 맨 앞으로, 아니면 그대로 둔다 (FEAT-021 AC-14)", () => {
    const { result, rerender } = renderHook(
      ({ items }) => useTriageQueue(items),
      { initialProps: { items: [a, b, c] } },
    );
    rerender({ items: [c, a, b] });
    act(() => result.current.release(["b"]));
    expect(result.current.current).toBe(a);
    act(() => result.current.release(["a", "b"]));
    expect(result.current.current).toBe(c);
  });

  it("show: 저장한 링크로 바로 바꾸고, 목록에 아직 없으면 들어올 때 바꾼다. 건너뛴 링크도 다시 보여 준다 (AC-13)", () => {
    const { result, rerender } = renderHook(
      ({ items }) => useTriageQueue(items),
      { initialProps: { items: [a, b] } },
    );
    act(() => result.current.skip("a"));
    expect(result.current.current).toBe(b);

    // 목록을 다시 받기 전: 보던 링크를 둔다
    act(() => result.current.show("c"));
    expect(result.current.current).toBe(b);
    // 새 링크가 들어오면 그 링크로(카테고리가 있어 뒤에 있어도)
    rerender({ items: [a, b, c] });
    expect(result.current.current).toBe(c);
    // 그 뒤로는 다시 그 자리를 지킨다
    rerender({ items: [b, a, c] });
    expect(result.current.current).toBe(c);

    // 건너뛴 링크를 다시 저장(복구)하면 다시 보인다
    act(() => result.current.show("a"));
    expect(result.current.current).toBe(a);
    expect(result.current.remaining).toBe(3);
  });
});
