import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const stylesheet = readFileSync(
  path.resolve(import.meta.dirname, "../client/src/index.css"),
  "utf8",
);
const furrioApp = readFileSync(
  path.resolve(import.meta.dirname, "../client/src/pages/FurrioApp.tsx"),
  "utf8",
);

describe("mobile touch contract", () => {
  it("keeps decorative navigation layers out of the hit-testing tree", () => {
    expect(stylesheet).toContain(".mobile-nav::before");
    expect(stylesheet).toContain(".mobile-nav::after");
    expect(stylesheet).toContain(".mobile-nav__glider");
    expect(stylesheet).toMatch(
      /\.mobile-nav::before,[\s\S]*?\.mobile-nav__glider \{[\s\S]*?pointer-events:\s*none;/,
    );
  });

  it("keeps mobile navigation items tappable above the glass shell", () => {
    expect(stylesheet).toMatch(
      /\.mobile-nav__item \{[\s\S]*?z-index:\s*1;[\s\S]*?pointer-events:\s*auto;[\s\S]*?touch-action:\s*manipulation;/,
    );
    expect(stylesheet).toMatch(
      /\.mobile-nav \{[\s\S]*?z-index:\s*50;[\s\S]*?pointer-events:\s*auto;/,
    );
  });

  it("lets signed-out users open Profile and reach its sign-in CTA", () => {
    expect(furrioApp).toContain('onClick={() => chooseSection("Profile")}');
    expect(furrioApp).toContain('onClick={() => chooseSection(item.name)}');
    expect(furrioApp).toContain('if (!isAuthenticated && !handle) return');
  });
});
