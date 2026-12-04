import { describe, expect, it } from "vitest";
import { withEun, withRo } from "./josa";

describe("josa", () => {
  it("로/으로", () => {
    expect(withRo("모션")).toBe("모션으로");
    expect(withRo("디자인")).toBe("디자인으로");
    expect(withRo("여행")).toBe("여행으로");
    expect(withRo("요리")).toBe("요리로");
    expect(withRo("음악")).toBe("음악으로");
    expect(withRo("서울")).toBe("서울로");
    expect(withRo("Design")).toBe("Design(으)로");
  });

  it("은/는", () => {
    expect(withEun("디자인")).toBe("디자인은");
    expect(withEun("요리")).toBe("요리는");
    expect(withEun("AI")).toBe("AI은(는)");
  });
});
