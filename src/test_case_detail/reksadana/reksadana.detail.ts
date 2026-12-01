import type { Page } from '@playwright/test';
import type { CaseInput } from '../../../config/run';
import type { TestContext } from '../../../utils/steps';
import { HomeKeywords } from '../../keywords/home/home.keywords';
import { ProductsKeywords } from '../../keywords/products/products.keywords';
import { ReksadanaKeywords } from '../../keywords/reksadana/reksadana.keywords';

export class ReksadanaDetail {
  constructor(private readonly page: Page) {}

  async openLanding(dataRow: CaseInput, ctx: TestContext) {
    const { menu, target } = this.validateData(dataRow);
    await this.openHome(dataRow.url, ctx);
    await this.openProducts(menu, ctx);
    return this.openReksadana(target, ctx);
  }

  validateData(dataRow: CaseInput) {
    const { menu, target } = dataRow;
    if (!menu || !menu.trim() || !target || !target.trim()) {
      throw new Error(`Test case "${dataRow.name}" (${dataRow.id}): Menu dan Target wajib diisi untuk membuka landing Reksa Dana.`);
    }
    return { menu, target };
  }

  async openHome(url: string, ctx: TestContext) {
    const home = new HomeKeywords(this.page);

    // Step 1: Buka halaman utama dan pastikan navigasi siap.
    await ctx.step('Open home page', 'Home page and navigation are ready.', async observed => {
      await this.page.goto(url);
      await home.expectReady();
      observed('Home page component checks passed.');
      await ctx.capture('Home page');
    });
  }

  async openProducts(menu: string, ctx: TestContext) {
    const home = new HomeKeywords(this.page);
    const products = new ProductsKeywords(this.page);

    // Step 2: Buka katalog produk dan periksa konteks investasi.
    await ctx.step('Open Products catalog', 'The catalog displays the requested investment context.', async observed => {
      await home.header.openProducts();
      await products.expectInvestmentContext(menu);
      observed('Catalog navigation and investment option checks passed.');
      await ctx.capture(`Products catalog - ${menu}`);
    });
  }

  async openReksadana(target: string, ctx: TestContext) {
    const products = new ProductsKeywords(this.page);
    const landing = new ReksadanaKeywords(this.page);

    // Step 3: Buka Reksa Dana dan tunggu halaman siap.
    await ctx.step('Open Reksa Dana', 'Reksa Dana landing page is ready.', async observed => {
      await products.openReksadana(target);
      await landing.expectReady();
      observed('Reksa Dana landing page checks passed.');
      await ctx.capture(target);
    });

    return landing;
  }

  async verifyLanding(ctx: TestContext) {
    await ctx.step('Verify Reksa Dana screen', 'Landing content and Pasar Uang category are visible.', async observed => {
      await new ReksadanaKeywords(this.page).expectReady();
      observed('Reksa Dana landing content and Pasar Uang category are visible.');
    });
  }
}
