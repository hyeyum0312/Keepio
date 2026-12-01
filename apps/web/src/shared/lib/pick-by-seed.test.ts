import { pickBySeed } from "./pick-by-seed";

describe("pickBySeed", () => {
  it("같은 값은 늘 같은 항목, 여러 값은 여러 항목에 고르게 나뉜다", () => {
    const items = ["a", "b", "c", "d"] as const;
    expect(pickBySeed("id-1", items)).toBe(pickBySeed("id-1", items));
    const used = new Set(
      Array.from({ length: 40 }, (_, i) => pickBySeed(`bookmark-${i}`, items)),
    );
    expect(used.size).toBe(items.length);
  });
});
