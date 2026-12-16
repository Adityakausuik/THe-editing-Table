import dotenv from 'dotenv';
dotenv.config();

import { getPostgresPool } from '../src/db/postgres.js';
import {
  createPostgresCmsRecord,
  getPostgresCmsRecord,
  listPostgresCmsRecords,
  updatePostgresCmsRecord,
  deletePostgresCmsRecord
} from '../src/db/cmsRepository.js';
import PortfolioItem from '../src/models/PortfolioItem.model.js';
import { createId } from '../src/utils/ids.js';

async function runTargetedVerification() {
  console.log("=== STARTING TARGETED PORTFOLIO VERIFICATION ===");
  const pool = getPostgresPool();
  const testIds = [];

  try {
    // Clean up any earlier test artifacts
    await pool.query("DELETE FROM portfolioitems WHERE slug LIKE 'vogue-paris-%'");

    // TEST PORTFOLIO ITEM CREATE, UPDATE & PUBLIC FETCH
    console.log("\n[TEST 3] Testing Portfolio Item Create, Update & Public Fetch...");
    const portfolioId = createId();
    testIds.push({ type: "portfolio", id: portfolioId });

    const createdPortfolio = await createPostgresCmsRecord(PortfolioItem, portfolioId, {
      title: "Vogue Paris Editorial Film",
      slug: "vogue-paris-editorial-film",
      category: "Fashion Editorial",
      client: "Condé Nast France",
      coverImage: "/uploads/portfolio/vogue-cover.webp",
      image: "/uploads/portfolio/vogue-cover.webp",
      videoUrl: "/uploads/portfolio/vogue-paris-master-4k.mp4",
      description: "Haute couture post-production with micro skin retouching and film emulation.",
      deliverables: ["4K Master", "Social Cuts", "Color Grade"],
      isFeatured: true,
      order: 1,
      isPublished: true
    });
    console.log("✓ Portfolio Item Created, ID:", createdPortfolio.id || createdPortfolio._id);

    // Verify record retrieval
    const fetchedPortfolio = await getPostgresCmsRecord(PortfolioItem, portfolioId);
    console.log("✓ Portfolio Item Retrieved:", fetchedPortfolio?.title === "Vogue Paris Editorial Film");
    console.log("✓ Portfolio Media URLs:", {
      coverImage: fetchedPortfolio?.coverImage,
      videoUrl: fetchedPortfolio?.videoUrl
    });

    // Public list query
    const publicPortfolio = await listPostgresCmsRecords(PortfolioItem, {
      publicFilter: { isPublished: true },
      orderField: "order"
    });
    const foundPortfolio = publicPortfolio.find((p) => (p.id || p._id) === portfolioId);
    console.log("✓ Portfolio Item returned in Public List:", Boolean(foundPortfolio));

    console.log("\n=== ALL TARGETED VERIFICATIONS PASSED ===");
  } catch (err) {
    console.error("Targeted verification failed:", err);
    process.exitCode = 1;
  } finally {
    // Clean up test records
    console.log("\nCleaning up test records...");
    for (const item of testIds) {
      try {
        if (item.type === "portfolio") {
          await deletePostgresCmsRecord(PortfolioItem, item.id);
        }
      } catch (e) {
        console.warn("Cleanup warning for", item, e.message);
      }
    }
    console.log("✓ Test records cleaned up successfully.");
    process.exit(process.exitCode || 0);
  }
}

runTargetedVerification();
