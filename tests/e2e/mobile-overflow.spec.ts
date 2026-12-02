import { expect, test, type Page } from "@playwright/test";

const MOBILE_VIEWPORTS = [
  { name: "375x812", width: 375, height: 812 },
  { name: "390x844", width: 390, height: 844 },
] as const;

async function assertNoHorizontalOverflow(page: Page, label: string) {
  await page.waitForLoadState("networkidle");
  const metrics = await page.evaluate(() => {
    const innerWidth = window.innerWidth;
    const docScrollWidth = document.documentElement.scrollWidth;
    const bodyScrollWidth = document.body.scrollWidth;

    const overflowingTables: Array<{ index: number; scrollWidth: number; clientWidth: number }> = [];
    document.querySelectorAll<HTMLElement>(".table-wrap").forEach((el, index) => {
      if (el.scrollWidth > el.clientWidth + 1) {
        overflowingTables.push({
          index,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        });
      }
    });

    const overflowingElements: Array<{ tag: string; cls: string; right: number }> = [];
    document.querySelectorAll<HTMLElement>("header *, main *").forEach((el) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      if (rect.right > innerWidth + 2) {
        overflowingElements.push({
          tag: el.tagName.toLowerCase(),
          cls: typeof el.className === "string" ? el.className : "",
          right: Math.round(rect.right),
        });
      }
    });

    return {
      innerWidth,
      docScrollWidth,
      bodyScrollWidth,
      overflowingTables,
      overflowingElements: overflowingElements.slice(0, 10),
    };
  });

  expect(
    metrics.docScrollWidth,
    `${label}: documentElement.scrollWidth (${metrics.docScrollWidth}) > innerWidth (${metrics.innerWidth}); overflowing=${JSON.stringify(metrics.overflowingElements)}`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
  expect(
    metrics.bodyScrollWidth,
    `${label}: body.scrollWidth (${metrics.bodyScrollWidth}) > innerWidth (${metrics.innerWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
  expect(
    metrics.overflowingTables,
    `${label}: .table-wrap horizontal overflow detected`,
  ).toEqual([]);
  expect(
    metrics.overflowingElements,
    `${label}: visible elements extend beyond viewport width (${metrics.innerWidth}px)`,
  ).toEqual([]);
}

test.describe("Mobile horizontal overflow check (375px & 390px)", () => {
  for (const vp of MOBILE_VIEWPORTS) {
    test(`zero horizontal overflow across public and authenticated pages at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1. Home (/) - CLASAMENT, FORMA, MARCATORI
      await page.goto("/");
      await assertNoHorizontalOverflow(page, `/ CLASAMENT (${vp.name})`);

      await page.getByRole("tab", { name: "FORMA" }).click();
      await assertNoHorizontalOverflow(page, `/ FORMA (${vp.name})`);

      await page.getByRole("tab", { name: "MARCATORI" }).click();
      await assertNoHorizontalOverflow(page, `/ MARCATORI (${vp.name})`);

      // 2. Program (/program)
      await page.goto("/program");
      await assertNoHorizontalOverflow(page, `/program (${vp.name})`);

      // 3. Statistici (/statistici)
      await page.goto("/statistici");
      await assertNoHorizontalOverflow(page, `/statistici (${vp.name})`);

      // 4. Team profile (/echipe/[id])
      await page.goto("/");
      const firstTeamHref = await page
        .locator('table.standings tbody a[href^="/echipe/"]')
        .first()
        .getAttribute("href");
      if (firstTeamHref) {
        await page.goto(firstTeamHref);
        await assertNoHorizontalOverflow(page, `${firstTeamHref} (${vp.name})`);

        // 5. Player profile (/jucatori/[id])
        const firstPlayerHref = await page
          .locator('a[href^="/jucatori/"]')
          .first()
          .getAttribute("href");
        if (firstPlayerHref) {
          await page.goto(firstPlayerHref);
          await assertNoHorizontalOverflow(page, `${firstPlayerHref} (${vp.name})`);
        }
      }

      // 6. Match detail (/meciuri/[id])
      await page.goto("/program");
      const firstMatchHref = await page
        .locator('a[href^="/meciuri/"]')
        .first()
        .getAttribute("href");
      if (firstMatchHref) {
        await page.goto(firstMatchHref);
        await assertNoHorizontalOverflow(page, `${firstMatchHref} (${vp.name})`);
      }

      // 7. Login (/login)
      await page.goto("/login");
      await assertNoHorizontalOverflow(page, `/login (${vp.name})`);

      // 8. Authenticate as Admin to verify /admin, /arbitru, /capitan, /notificari
      await page.getByLabel("Email").fill("admin@superliga.ro");
      await page.getByLabel("Parolă").fill("Admin123!");
      await page.getByRole("button", { name: "Intră în cont" }).click();
      await page.waitForURL(/\/admin/);

      // /admin (all 4 tabs)
      for (const tabLabel of [
        "Generator program",
        "Transferuri între sezoane",
        "Echipe & Terenuri",
        "Conturi & Roluri",
      ]) {
        await page.getByRole("tab", { name: tabLabel }).click();
        await assertNoHorizontalOverflow(page, `/admin [${tabLabel}] (${vp.name})`);
      }

      // /arbitru
      await page.goto("/arbitru");
      await assertNoHorizontalOverflow(page, `/arbitru (${vp.name})`);

      // /capitan & /capitan/foaie-meci/[matchId]
      await page.goto("/capitan");
      await assertNoHorizontalOverflow(page, `/capitan (${vp.name})`);
      const firstSheetHref = await page
        .locator('a[href^="/capitan/foaie-meci/"]')
        .first()
        .getAttribute("href");
      if (firstSheetHref) {
        await page.goto(firstSheetHref);
        await assertNoHorizontalOverflow(page, `${firstSheetHref} (${vp.name})`);
      }

      // /notificari
      await page.goto("/notificari");
      await assertNoHorizontalOverflow(page, `/notificari (${vp.name})`);
    });
  }
});
