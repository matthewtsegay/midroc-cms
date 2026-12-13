import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import MajorGoalsPage, { metadata } from "./page";

describe("core values route", () => {
  it("renders all 8 official core values in order", () => {
    const markup = renderToStaticMarkup(<MajorGoalsPage />);
    const values = ["Quality","Cost-Effectiveness","Efficiency","Integrity","Transparency and Accountability","Teamwork","Environmental Care and Safety","Social Service"];
    let last = -1;
    for (const v of values) {
      const idx = markup.indexOf(v);
      expect(idx).toBeGreaterThan(-1);
      expect(idx).toBeGreaterThan(last);
      last = idx;
    }
    for (const n of ["01","02","03","04","05","06","07","08"]) expect(markup).toContain(n);
  });

  it("exports page metadata", () => {
    expect(metadata.title).toBe("Our Core Values");
  });
});
