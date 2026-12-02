import { loadSiteHeaderForRender } from './header-service';

export async function loadMarketingSiteHeader() {
  return loadSiteHeaderForRender(process.env.DATABASE_URL, { previewDraft: false });
}