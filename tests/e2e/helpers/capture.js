import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

// La identificación se añade solamente durante la captura y se retira después.
export async function capture(
  page,
  testInfo,
  name,
  { waitForImages = true, directory = "evidencias/capturas" } = {},
) {
  const browser = page.context().browser();
  const metadata = {
    motor: browser.browserType().name(),
    version: browser.version(),
    proyecto: testInfo.project.name,
    caso: testInfo.title,
    viewport: page.viewportSize(),
    fecha: new Date().toISOString(),
    zonaHoraria: "America/Santiago",
    url: page.url(),
  };
  if (waitForImages) {
    await page.evaluate(() => document.fonts.ready);
    await page.locator("img").evaluateAll(async (images) => {
      await Promise.all(
        images.map(async (image) => {
          image.loading = "eager";
          await image.decode().catch(() => {});
        }),
      );
    });
  }
  const date = new Intl.DateTimeFormat("es-CL", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: metadata.zonaHoraria,
  }).format(new Date(metadata.fecha));
  await page.evaluate(
    (data) => {
      const banner = document.createElement("div");
      banner.dataset.evidenceBanner = "true";
      banner.style.cssText =
        "box-sizing:border-box;position:relative;width:100%;background:#152b37;color:#fff;border-bottom:4px solid #ee9b37;padding:12px 16px;font:13px/1.6 monospace;overflow-wrap:anywhere;text-align:left;";
      const identity = document.createElement("strong");
      identity.textContent = `EVIDENCIA · ${data.motor} ${data.version} · ${data.viewport.width} × ${data.viewport.height} px`;
      const description = document.createElement("div");
      description.textContent = `Caso: ${data.caso} · ${data.date} (Chile)`;
      banner.append(identity, description);
      document.body.prepend(banner);
      window.scrollTo(0, 0);
    },
    { ...metadata, date },
  );
  await page.mouse.move(0, 0);
  const folder = path.resolve(directory, metadata.proyecto);
  const file = path.join(folder, `${name}.png`);
  await mkdir(folder, { recursive: true });
  try {
    await page.screenshot({
      path: file,
      fullPage: true,
      animations: "disabled",
    });
    await writeFile(
      path.join(folder, `${name}.json`),
      JSON.stringify(metadata, null, 2) + "\n",
    );
    if (testInfo.attach)
      await testInfo.attach(name, { path: file, contentType: "image/png" });
  } finally {
    await page
      .locator("[data-evidence-banner]")
      .evaluateAll((nodes) => nodes.forEach((node) => node.remove()));
  }
}
