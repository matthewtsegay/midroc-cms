import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import StrategicDirectionsPage, { metadata } from "./page";

describe("vision and mission route", () => {
  it("renders the official mission and vision statements and pillars", () => {
    const markup = renderToStaticMarkup(<StrategicDirectionsPage />);
    expect(markup).toContain("Vision &amp; Mission");
    expect(markup).toContain("Our Mission");
    expect(markup).toContain("Our Vision");
    expect(markup).toContain("To provide high-quality construction services in roads, bridges, dams, large buildings, and stadiums, while producing and supplying concrete and asphalt products that meet the highest standards of safety, durability, and client satisfaction.");
    expect(markup).toContain("To be Ethiopia&#x27;s most trusted and leading construction company, recognized for engineering excellence, reliable delivery, and meaningful contribution to national infrastructure and economic development.");
    expect(markup).toContain("Roads, Bridges &amp; Dams");
    expect(markup).toContain("Large Buildings &amp; Stadiums");
    expect(markup).toContain("Concrete &amp; Asphalt Production Supplies");
  });

  it("exports page metadata", () => {
    expect(metadata.title).toBe("Vision & Mission");
  });
});
