import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const release = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
const appPath = "/Guerras_Egipcias/";

async function openMainMenu(page) {
  await page.goto(appPath);
  await page.getByRole("button", { name: "Iniciar" }).click();
}

test("menu abre uma partida local pronta para planejar", async ({ page }) => {
  await openMainMenu(page);
  await page.getByTitle("Solo (Hotseat)").click();
  await expect(page.getByText(/Planejar|Planejamento/)).toBeVisible();
  await expect(page.getByText("Revelar")).toBeVisible();
});

test("construtor preserva um deck salvo após recarregar", async ({ page }) => {
  await openMainMenu(page);
  await page.getByTitle("Decks").click();
  await page.getByRole("button", { name: "Salvar" }).first().click();
  await page.getByPlaceholder("Nome do deck").fill("Smoke M11");
  await page.getByRole("button", { name: "Salvar" }).last().click();
  await page.reload();
  await page.getByRole("button", { name: "Iniciar" }).click();
  await page.getByTitle("Decks").click();
  await page.getByRole("button", { name: /Meus decks/ }).first().click();
  await expect(page.getByText("Smoke M11")).toBeVisible();
});

test("fluxo multiplayer chega à tela de conexão", async ({ page }) => {
  await openMainMenu(page);
  await page.getByTitle("Multiplayer").click();
  await expect(page.getByText("monte seu deck")).toBeVisible();
  await page.getByRole("button", { name: /Continuar/ }).click();
  await expect(page.getByLabel("Servidor")).toBeVisible();
  await expect(page.getByRole("button", { name: "Conectar" })).toBeVisible();
});

for (const width of [390, 1280]) {
  test("menu abre a câmara VR em " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await openMainMenu(page);
    const link = page.getByRole("link", { name: "Jogar em VR" });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/vr\/$/);
    await expect(page).toHaveTitle("Guerras Egípcias • VR " + release);
    const response = await page.request.get(appPath + "vr/game-core/provenance.json");
    expect((await response.json()).cards).toBeGreaterThanOrEqual(81);
  });
}

test("duelo com busca em segundo plano conclui a primeira rodada",async({page})=>{
  await openMainMenu(page);
  await page.getByTitle("Jogar contra Bot").click();
  await page.getByRole("button",{name:/Faraó/}).click();
  await page.getByRole("button",{name:"Iniciar duelo"}).click();
  await page.getByRole("button",{name:"Revelar",exact:true}).click();
  await expect(page.getByText(/R 2$|^2\/6$/).first()).toBeVisible({timeout:18000});
});
test("laboratório processa uma dupla com lados alternados",async({page})=>{
  await openMainMenu(page);
  await page.getByTitle("Jogar contra Bot").click();
  await page.getByRole("button",{name:"Simulação"}).click();
  await page.getByRole("combobox",{name:"Partidas",exact:true}).selectOption("2",{timeout:4500});
  await page.getByRole("button",{name:"Simular partidas"}).click();
  await expect(page.getByText(/2 partidas ·/)).toBeVisible();
  await expect(page.getByLabel("Etapa da partida")).toBeVisible();
});

test("histórico, Duat e ergonomia da mesa",async({page})=>{
  await openMainMenu(page);
  await page.getByTitle("Solo (Hotseat)").click();
  const mobile = page.viewportSize().width < 960;
  if(mobile) await page.getByRole("button",{name:"Histórico",exact:true}).click();
  const book=page.getByRole("region",{name:"Diário da partida"});
  await book.getByRole("button",{name:/Duat/}).click();
  await expect(book.getByText(/Nenhuma destruição/)).toBeVisible();
  await book.getByRole("button",{name:"Histórico"}).click();
  if(mobile) await page.getByRole("button",{name:/Fechar/}).click();
  await page.getByRole("button",{name:"Revelar",exact:true}).click();
  await expect(page.getByText(/R 2$|^2\/6$/).first()).toBeVisible({timeout:18000});
  if(mobile) await page.getByRole("button",{name:"Histórico",exact:true}).click();
  await book.getByLabel("Filtrar rodada").selectOption("1");
  await expect(book.getByText("Fim da rodada")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});

test("busca sem acento, curva de energia e limpeza de filtros",async({page})=>{
  await openMainMenu(page);
  await page.getByTitle("Decks").click();
  const box=page.getByLabel("Buscar cartas").first();
  await box.fill("moises");
  await expect(page.getByText(/Moisés, Portador/).first()).toBeVisible();
  await page.getByRole("button",{name:/Custo 4,/}).first().click();
  await expect(page.getByText("Nenhuma carta encontrada").first()).toBeVisible();
  await page.getByRole("button",{name:"Limpar filtros"}).first().click();
  await expect(box).toHaveValue("");
});

test("inspeção da mão e seleção de via ao alcance do polegar",async({page})=>{
  await page.setViewportSize({width:360,height:740});
  await openMainMenu(page);
  await page.getByTitle("Solo (Hotseat)").click();
  await page.getByTitle("Ampliar",{exact:true}).first().click();
  const zoom=page.getByRole("dialog");
  await expect(zoom).toBeVisible();
  await zoom.getByRole("button",{name:"Fechar",exact:true}).click();
  await page.getByRole("button",{name:/^Selecionar /}).first().click();
  const lanes=page.getByRole("button",{name:/Jogar na via/});
  await expect(lanes).toHaveCount(3);
  await expect(lanes.first()).toBeInViewport({ratio:0.9});
  await expect(page.locator(".ge-field img").first()).toBeInViewport({ratio:0.9});
  const bounds=await lanes.first().boundingBox();
  expect(bounds.y).toBeGreaterThan(370);
  expect(bounds.height).toBeGreaterThanOrEqual(44);
});

test("iPhone em tela cheia mantém a abertura, os cabeçalhos e as ações dentro da área segura", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto(appPath);
  // Chromium não emula o recorte físico. Injete as margens em pixels CSS.
  await page.addStyleTag({ content: ":root{--safe-top:59px;--safe-bottom:34px}" });
  async function reachable(locator) {
    await expect(locator).toBeVisible();
    const rect = await locator.boundingBox();
    expect(rect.y).toBeGreaterThanOrEqual(59);
    expect(rect.y + rect.height).toBeLessThanOrEqual(page.viewportSize().height - 33);
    await locator.click({trial:true});
  }
  const start = page.getByRole("button",{name:"Iniciar",exact:true});
  for (const height of [852, 705, 852]) {
    await page.setViewportSize({width:393,height});
    await reachable(start);
    await expect(page.locator("#root")).toHaveCSS("height", (height - 93) + "px");
    await expect(page.locator("html")).toHaveCSS("background-color","rgb(12, 10, 9)");
    expect(await page.evaluate(()=>document.scrollingElement.scrollHeight)).toBe(height);
  }
  await start.click();
  await page.getByTitle("Jogar contra Bot").click();
  const back = page.getByRole("button",{name:/Menu/});
  await reachable(back);
  await back.click();
  await page.getByTitle("Decks").click();
  await reachable(page.getByTitle("Multiplayer online"));
  await reachable(page.getByRole("button",{name:/Hotseat/}));
  await page.getByRole("button",{name:/Hotseat/}).click();
  await reachable(page.getByRole("button",{name:"Revelar",exact:true}));
  await expect(page.getByText("R 1",{exact:true})).toBeVisible();
  expect((await page.getByText("R 1",{exact:true}).boundingBox()).y).toBeGreaterThanOrEqual(59);
});

test("iPhone instalado mantém Menu e rodapé na área desenhável, mesmo com a janela reduzida", async ({page})=>{
  await page.setViewportSize({width:393,height:793});
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,"standalone",{value:true});
    Object.defineProperty(screen,"width",{value:393});
    Object.defineProperty(screen,"height",{value:852});
  });
  await page.goto(appPath);
  await page.addStyleTag({content:":root{--safe-top:59px;--safe-bottom:34px}"});
  await page.getByRole("button",{name:"Iniciar",exact:true}).click();
  await page.getByTitle("Decks").click();
  const menu=page.getByRole("button",{name:/Menu/});
  await menu.click();
  await page.getByTitle("Jogar contra Bot").click();
  await menu.click();
  await page.getByTitle("Solo (Hotseat)").click();
  await menu.click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  const top=await menu.boundingBox();
  expect(top.y).toBeGreaterThanOrEqual(79);
  for (const height of [793,852,793]) {
    await page.setViewportSize({width:393,height});
    const bottom = Math.min(height,818);
    await expect.poll(async () => {
      const dock=await page.locator(".ge-dock").boundingBox();
      return Math.abs(dock.y + dock.height - bottom);
    }).toBeLessThan(2);
    const controls = page.locator(".ge-dock > button");
    await expect(controls).toHaveCount(4);
    for (const button of await controls.all()) {
      await expect(button).toBeInViewport({ratio:0.99});
      expect(await button.evaluate(el => {
        const r=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-2));
      })).toBe(true);
    }
  }
  await page.getByRole("button",{name:"Histórico",exact:true}).click();
  await page.getByRole("button",{name:/Fechar/}).click();
  await menu.click();
  await page.getByRole("button",{name:/Sair para o menu principal/}).click();
  await expect(page.getByTitle("Decks")).toBeVisible();
});

test("galeria de animações, preferências e retorno ao menu",async({page})=>{
  await openMainMenu(page);
  await page.getByRole("button",{name:/Animações/}).click();
  const dialog=page.getByRole("dialog",{name:"Animações"});
  await dialog.getByLabel("Ritmo").selectOption("cinema");
  for(const name of ["Heka","Hathor","Sobek","Múmia","Bennu","Set","Maat","Sekhmet","Isfet"]){
    await dialog.getByRole("button",{name,exact:true}).click();
    await expect(dialog.locator("img").first()).toHaveAttribute("alt",name);
    await expect.poll(()=>dialog.locator("canvas").evaluate(el=>el.getContext("2d").getImageData(0,0,540,260).data.some(n=>n>0))).toBe(true);
  }
  await dialog.getByLabel("Reduzir movimento").check();
  await dialog.getByRole("button",{name:"Fechar"}).click();
  await page.getByRole("button",{name:/Animações/}).click();
  await expect(dialog.getByLabel("Reduzir movimento")).toBeChecked();
  await expect(dialog.getByLabel("Ritmo")).toHaveValue("cinema");
});
