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

  it("shows both auth choices to signed-out profile visitors", () => {
    expect(furrioApp).toContain("auth-choice-group");
    expect(furrioApp).toContain("Log in");
    expect(furrioApp).toContain("Create profile");
    expect(furrioApp).toContain("onJoin");
    expect(furrioApp).toContain("onClick={onLogin}");
    expect(furrioApp).toContain("onClick={onJoin}");
    expect(furrioApp).toContain("onJoin={startJoin}");
    expect(furrioApp).toContain('startAuth0("login")');
    expect(furrioApp).toContain('startAuth0("signup")');
  });

  it("gives auth choices a soft glass entrance without forcing motion", () => {
    expect(stylesheet).toMatch(/\.auth-empty \{[\s\S]*?backdrop-filter:\s*blur\(/);
    expect(stylesheet).toContain("@keyframes furrio-auth-choice-in");
    expect(stylesheet).toMatch(/\.auth-choice-group \{[\s\S]*?animation:\s*furrio-auth-choice-in/);
    expect(stylesheet).toMatch(/\.account-dock \{[\s\S]*?animation:\s*furrio-account-dock-in/);
    expect(stylesheet).toMatch(/prefers-reduced-motion:\s*reduce[\s\S]*?\.auth-choice-group \{[\s\S]*?animation:\s*none/);
  });

  it("keeps action popovers and profile editing inside a full-screen glass motion layer", () => {
    expect(stylesheet).toMatch(/\.modal-layer \{[\s\S]*?inset:\s*0[\s\S]*?backdrop-filter:\s*blur\(/);
    expect(stylesheet).toMatch(/\.profile-editor[\s\S]*?backdrop-filter:\s*blur\(/);
    expect(stylesheet).toMatch(/\.post-menu__popover[\s\S]*?backdrop-filter:\s*blur\(/);
    expect(stylesheet).toContain("@keyframes furrio-modal-in");
    expect(stylesheet).toContain("@keyframes furrio-popover-in");
    expect(stylesheet).toMatch(/\.modal-layer[\s\S]*?animation:\s*furrio-modal-in/);
    expect(stylesheet).toMatch(/\.post-menu__popover[\s\S]*?animation:\s*furrio-popover-in/);
    expect(stylesheet).toMatch(/prefers-reduced-motion:\s*reduce[\s\S]*?\.modal-layer[\s\S]*?animation:\s*none/);
  });

  it("keeps post comments and popup surfaces outside the post clipping context", () => {
    expect(furrioApp).toContain("createPortal");
    expect(furrioApp).toContain('comments-modal-layer');
    expect(stylesheet).toMatch(/\.post-card \{[\s\S]*?overflow:\s*visible;/);
    expect(stylesheet).toMatch(/\.post-menu__popover[\s\S]*?z-index:\s*80;/);
  });

  it("only exposes profile editing for the signed-in profile while public handles stay viewable", () => {
    expect(furrioApp).toContain("trpc.social.mine.useQuery(undefined, { enabled: isAuthenticated })");
    expect(furrioApp).toContain("profile?.userId === (mine.data?.profile as CreatorProfile | undefined)?.userId");
    expect(furrioApp).toContain("{owner ? <button className=\"secondary-button\"");
    expect(furrioApp).toContain("publicCreator && <FollowButton creator={publicCreator}");
    expect(furrioApp).toContain("setSelectedProfile(null)");
  });
});
