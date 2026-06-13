import { prisma } from "../src/prisma/client";

async function main() {
  console.log("🌱 Starting seed...");

  // ─── Categories ────────────────────────────────────────────────────────────
  const categoryDefs = [
    { name: "Groceries",  slug: "groceries",  description: "Everyday pantry staples and fresh produce" },
    { name: "Drinks",     slug: "drinks",     description: "Soft drinks, water, juices and beverages" },
    { name: "Snacks",     slug: "snacks",     description: "Crisps, biscuits and light bites" },
    { name: "Household",  slug: "household",  description: "Cleaning supplies and home essentials" },
  ];

  const categories: Record<string, string> = {}; // slug → id

  for (const cat of categoryDefs) {
    const record = await prisma.category.upsert({
      where:  { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: { name: cat.name, slug: cat.slug, description: cat.description },
    });
    categories[cat.slug] = record.id;
    console.log(`  ✔ Category: ${cat.name}`);
  }

  // ─── Supermarkets ──────────────────────────────────────────────────────────
  const supermarketDefs = [
    {
      name:          "Shoprite Ikeja City Mall",
      slug:          "shoprite-ikeja",
      description:   "One of Nigeria's largest retail chains in the heart of Ikeja.",
      area:          "Ikeja City Mall, Oba Nla Street",
      city:          "Ikeja",
      state:         "Lagos",
      rating:        4.5,
      deliveryFee:   1000,
      etaMinMinutes: 20,
      etaMaxMinutes: 35,
      imageUrl:      "https://placehold.co/400x200/22c55e/ffffff/png?text=Shoprite",
    },
    {
      name:          "FoodCo Dugbe",
      slug:          "foodco-dugbe",
      description:   "Ibadan's leading supermarket chain for fresh and packaged goods.",
      area:          "Dugbe Market Road",
      city:          "Ibadan",
      state:         "Oyo",
      rating:        4.3,
      deliveryFee:   700,
      etaMinMinutes: 25,
      etaMaxMinutes: 45,
      imageUrl:      "https://placehold.co/400x200/f97316/ffffff/png?text=FoodCo",
    },
  ];

  const supermarkets: Record<string, string> = {}; // slug → id

  for (const sm of supermarketDefs) {
    const record = await prisma.supermarket.upsert({
      where:  { slug: sm.slug },
      update: {
        name: sm.name, description: sm.description, area: sm.area,
        city: sm.city, state: sm.state, rating: sm.rating,
        deliveryFee: sm.deliveryFee, etaMinMinutes: sm.etaMinMinutes,
        etaMaxMinutes: sm.etaMaxMinutes, imageUrl: sm.imageUrl,
      },
      create: {
        name: sm.name, slug: sm.slug, description: sm.description,
        area: sm.area, city: sm.city, state: sm.state,
        rating: sm.rating, deliveryFee: sm.deliveryFee,
        etaMinMinutes: sm.etaMinMinutes, etaMaxMinutes: sm.etaMaxMinutes,
        imageUrl: sm.imageUrl,
      },
    });
    supermarkets[sm.slug] = record.id;
    console.log(`  ✔ Supermarket: ${sm.name}`);
  }

  // ─── Products ──────────────────────────────────────────────────────────────
  // 6 products per supermarket, realistic Nigerian names & NGN prices
  type ProductDef = {
    name: string;
    slug: string;
    description: string;
    category: string;   // category slug
    price: number;      // NGN
    unit: string;
    stockQty: number;
    imageUrl: string;
  };

  const shopriteSKUs: ProductDef[] = [
    {
      name: "Dangote Sugar Refined 1kg",
      slug: "dangote-sugar-refined-1kg",
      description: "Pure refined white sugar, ideal for baking and beverages.",
      category: "groceries",
      price: 1600,
      unit: "1 kg",
      stockQty: 200,
      imageUrl: "https://placehold.co/300x300/fef9c3/1e293b/png?text=Sugar",
    },
    {
      name: "Semolina (Golden Penny) 2kg",
      slug: "golden-penny-semolina-2kg",
      description: "Smooth semolina for swallow. Made from premium durum wheat.",
      category: "groceries",
      price: 2800,
      unit: "2 kg",
      stockQty: 150,
      imageUrl: "https://placehold.co/300x300/fef9c3/1e293b/png?text=Semolina",
    },
    {
      name: "Coca-Cola Classic 60cl PET",
      slug: "coca-cola-60cl-pet",
      description: "Chilled refreshing Coca-Cola in a 60 cl resealable bottle.",
      category: "drinks",
      price: 400,
      unit: "60 cl",
      stockQty: 500,
      imageUrl: "https://placehold.co/300x300/dc2626/ffffff/png?text=Coca-Cola",
    },
    {
      name: "Malta Guinness Can 33cl",
      slug: "malta-guinness-can-33cl",
      description: "Non-alcoholic malt drink packed with vitamins B.",
      category: "drinks",
      price: 350,
      unit: "33 cl",
      stockQty: 400,
      imageUrl: "https://placehold.co/300x300/92400e/ffffff/png?text=Malta",
    },
    {
      name: "Plantain Chips (Sweet) 100g",
      slug: "plantain-chips-sweet-100g",
      description: "Crunchy sweet plantain chips, lightly salted.",
      category: "snacks",
      price: 600,
      unit: "100 g",
      stockQty: 300,
      imageUrl: "https://placehold.co/300x300/ca8a04/ffffff/png?text=Plantain+Chips",
    },
    {
      name: "Ariel Detergent Powder 2.5kg",
      slug: "ariel-detergent-powder-2-5kg",
      description: "Powerful laundry detergent that removes tough stains.",
      category: "household",
      price: 5500,
      unit: "2.5 kg",
      stockQty: 80,
      imageUrl: "https://placehold.co/300x300/1d4ed8/ffffff/png?text=Ariel",
    },
  ];

  const foodcoSKUs: ProductDef[] = [
    {
      name: "Garri Ijebu (Ozone) 2kg",
      slug: "garri-ijebu-ozone-2kg",
      description: "Sour Ijebu garri, perfect for eba and soaking.",
      category: "groceries",
      price: 2200,
      unit: "2 kg",
      stockQty: 180,
      imageUrl: "https://placehold.co/300x300/fef9c3/1e293b/png?text=Garri",
    },
    {
      name: "Mama Gold Parboiled Rice 5kg",
      slug: "mama-gold-parboiled-rice-5kg",
      description: "Long grain parboiled rice, non-sticky when cooked.",
      category: "groceries",
      price: 9500,
      unit: "5 kg",
      stockQty: 120,
      imageUrl: "https://placehold.co/300x300/fef9c3/1e293b/png?text=Rice",
    },
    {
      name: "Eva Table Water 75cl",
      slug: "eva-table-water-75cl",
      description: "Pure treated table water, refreshing and healthy.",
      category: "drinks",
      price: 250,
      unit: "75 cl",
      stockQty: 600,
      imageUrl: "https://placehold.co/300x300/bae6fd/1e293b/png?text=Eva+Water",
    },
    {
      name: "Chivita Active Juice 1L",
      slug: "chivita-active-juice-1l",
      description: "Mixed fruit juice with vitamin C, no preservatives.",
      category: "drinks",
      price: 1100,
      unit: "1 L",
      stockQty: 250,
      imageUrl: "https://placehold.co/300x300/fb923c/ffffff/png?text=Chivita",
    },
    {
      name: "Pringles Original 165g",
      slug: "pringles-original-165g",
      description: "Once you pop, you can't stop. Classic salted crisps.",
      category: "snacks",
      price: 2800,
      unit: "165 g",
      stockQty: 100,
      imageUrl: "https://placehold.co/300x300/dc2626/ffffff/png?text=Pringles",
    },
    {
      name: "Izal Disinfectant 1L",
      slug: "izal-disinfectant-1l",
      description: "Hospital-grade disinfectant for floors and surfaces.",
      category: "household",
      price: 1400,
      unit: "1 L",
      stockQty: 90,
      imageUrl: "https://placehold.co/300x300/16a34a/ffffff/png?text=Izal",
    },
  ];

  const catalog: { supermarketSlug: string; products: ProductDef[] }[] = [
    { supermarketSlug: "shoprite-ikeja", products: shopriteSKUs },
    { supermarketSlug: "foodco-dugbe",   products: foodcoSKUs },
  ];

  for (const { supermarketSlug, products } of catalog) {
    const supermarketId = supermarkets[supermarketSlug];

    for (const p of products) {
      const categoryId = categories[p.category];
      if (!categoryId) {
        console.warn(`  ⚠ Unknown category slug: ${p.category}`);
        continue;
      }

      await prisma.product.upsert({
        where: {
          supermarketId_slug: { supermarketId, slug: p.slug },
        },
        update: {
          name: p.name, description: p.description, categoryId,
          price: p.price, unit: p.unit, stockQty: p.stockQty,
          imageUrl: p.imageUrl, isAvailable: true,
        },
        create: {
          supermarketId, categoryId,
          name: p.name, slug: p.slug, description: p.description,
          price: p.price, unit: p.unit, stockQty: p.stockQty,
          imageUrl: p.imageUrl, isAvailable: true,
        },
      });
      console.log(`  ✔ Product [${supermarketSlug}]: ${p.name}`);
    }
  }

  console.log("\n✅ Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
