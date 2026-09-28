import { PrismaClient, Role, VerificationStatus, OrderStatus, PaymentStatus, ProductStatus, NotificationType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting idempotent seeding...');
  
  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync('KisanKart@123', salt);

  // 1. Ensure Admin exists
  const adminEmail = 'admin@kisankart.com';
  let adminUser = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!adminUser) {
    adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        role: Role.ADMIN,
      },
    });
    console.log('Admin user created:', adminEmail);
  } else {
    console.log('Admin user already exists');
  }

  // 2. Ensure Seller 1 exists
  const seller1Email = 'seller@kisankart.com';
  let seller1User = await prisma.user.findUnique({ 
    where: { email: seller1Email },
    include: { sellerProfile: true },
  });
  if (!seller1User) {
    seller1User = await prisma.user.create({
      data: {
        email: seller1Email,
        password: hashedPassword,
        role: Role.SELLER,
        sellerProfile: {
          create: {
            businessName: 'GreenEarth Organics',
            phoneNumber: '9876543210',
            gstin: '22AAAAA0000A1Z5',
            pan: 'ABCDE1234F',
            address: '45, Market Yard, Pune, Maharashtra - 411037',
            verificationStatus: VerificationStatus.APPROVED,
          },
        },
      },
      include: { sellerProfile: true },
    });
    console.log('Seller 1 created:', seller1Email);
  } else {
    console.log('Seller 1 already exists');
  }

  // 3. Ensure Seller 2 exists (For multi-seller simulation)
  const seller2Email = 'seller2@kisankart.com';
  let seller2User = await prisma.user.findUnique({ 
    where: { email: seller2Email },
    include: { sellerProfile: true },
  });
  if (!seller2User) {
    seller2User = await prisma.user.create({
      data: {
        email: seller2Email,
        password: hashedPassword,
        role: Role.SELLER,
        sellerProfile: {
          create: {
            businessName: 'Kisan Supply Hub',
            phoneNumber: '8877665544',
            gstin: '27BBBBB1111B1Z2',
            pan: 'FGHIJ5678K',
            address: 'Shop 10, APMC Market, Satara, Maharashtra - 415001',
            verificationStatus: VerificationStatus.APPROVED,
          },
        },
      },
      include: { sellerProfile: true },
    });
    console.log('Seller 2 created:', seller2Email);
  } else {
    console.log('Seller 2 already exists');
  }

  const s1Id = seller1User.sellerProfile!.id;
  const s2Id = seller2User.sellerProfile!.id;

  // 4. Ensure Farmer exists
  const farmerEmail = 'farmer@kisankart.com';
  let farmerUser = await prisma.user.findUnique({ 
    where: { email: farmerEmail },
    include: { farmerProfile: true },
  });
  if (!farmerUser) {
    farmerUser = await prisma.user.create({
      data: {
        email: farmerEmail,
        password: hashedPassword,
        role: Role.FARMER,
        farmerProfile: {
          create: {
            name: 'Rajesh Kumar',
            phoneNumber: '9988776655',
          },
        },
        cart: { create: {} },
        wishlist: { create: {} },
      },
      include: { farmerProfile: true },
    });
    console.log('Farmer user created:', farmerEmail);

    // Create address
    await prisma.address.create({
      data: {
        userId: farmerUser.id,
        street: 'Flat No. 102, Shanti Nagar, Near Zilla Parishad School',
        city: 'Satara',
        state: 'Maharashtra',
        postalCode: '415001',
        country: 'India',
        isDefault: true,
      },
    });
  }

  // 5. Seed Categories & Subcategories
  console.log('Seeding categories and subcategories...');

  const categoriesData = [
    {
      name: 'Seeds',
      description: 'High-yield hybrid and organic seeds for crops, fruits, and vegetables',
      subs: ['Wheat Seeds', 'Rice/Paddy Seeds', 'Tomato Seeds', 'Maize Seeds', 'Vegetable Seeds','Other'],
    },
    {
      name: 'Fertilizers',
      description: 'Organic, chemical, and bio-fertilizers to enrich soil health',
      subs: ['Urea & DAP', 'NPK', 'Vermicompost', 'Organic Compost', 'Other'],
    },
    {
      name: 'Pesticides and Crop Protection',
      description: 'Fungicides, herbicides, and insecticides for plant health',
      subs: ['Insecticides', 'Fungicides', 'Herbicides', 'Neem Bio-Pesticides', 'Other'],
    },
    {
      name: 'Farming Tools',
      description: 'Manual hand tools, sprayers, and essential equipment',
      subs: ['Hand Tools', 'Hand Sprayers', 'Manual Seeders', 'Other'],
    },
    {
      name: 'Agricultural Machinery',
      description: 'Threshers, tillers, cultivators, and tractor attachments',
      subs: ['Power Tillers', 'Cultivators', 'Rotavators','Other'],
    },
    {
      name: 'Irrigation Equipment',
      description: 'Drip systems, sprinklers, pipes, and pumps',
      subs: ['Drip Irrigation Kits', 'Sprinklers', 'Water Pumps', 'Pipes & Fittings', 'Other'],
    },
    {
      name: 'Crop Protection Materials',
      description: 'Mulching sheets, shade nets, and greenhouse supplies',
      subs: ['Mulching Sheets', 'Shade Nets', 'Other'],
    },
  ];

  for (const cat of categoriesData) {
    const dbCat = await prisma.category.upsert({
      where: { name: cat.name },
      update: { description: cat.description },
      create: { name: cat.name, description: cat.description },
    });

    for (const sub of cat.subs) {
      await prisma.subcategory.upsert({
        where: {
          categoryId_name: {
            categoryId: dbCat.id,
            name: sub,
          },
        },
        update: {},
        create: {
          categoryId: dbCat.id,
          name: sub,
          description: `Quality ${sub} category`,
        },
      });
    }
  }

  console.log('Categories & Subcategories check complete.');

  // Helper helper to get subcategory ID
  const getSubId = async (catName: string, subName: string): Promise<number> => {
    const category = await prisma.category.findUnique({
      where: { name: catName },
      include: { subcategories: true },
    });
    if (!category) throw new Error(`Category ${catName} not found`);
    const sub = category.subcategories.find((s) => s.name === subName);
    if (!sub) throw new Error(`Subcategory ${subName} in Category ${catName} not found`);
    return sub.id;
  };

  // 6. Seed 20+ Products (idempotent)
  console.log('Seeding 20+ products across multiple categories...');

  const pData = [
    // --- SEEDS ---
    {
      sellerId: s1Id,
      catName: 'Seeds', subName: 'Tomato Seeds',
      name: 'Pusa Ruby Hybrid Tomato Seeds',
      description: 'Early growing disease-resistant hybrid tomato variety. High yield potential and excellent fruit quality.',
      brand: 'Pusa AgriTech', price: 250.0, discountPrice: 199.0, unit: 'Packet (100g)', stock: 150,
      specifications: 'Germination rate: 85%+, Purity: 98%+, Maturity: 60-65 days',
      image: 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s2Id,
      catName: 'Seeds', subName: 'Wheat Seeds',
      name: 'Karan Vandana DBW 187 Wheat Seeds',
      description: 'High-yield wheat variety, resistant to yellow rust and leaf rust diseases. Rich in protein and iron contents.',
      brand: 'Mahyco', price: 950.0, discountPrice: 849.0, unit: 'Bag (40kg)', stock: 80,
      specifications: 'Germination: 90%, Purity: 99%, High tolerance to heat stress',
      image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s2Id,
      catName: 'Seeds', subName: 'Maize Seeds',
      name: 'Pioneer 3396 Hybrid Maize Seeds',
      description: 'Top-performing hybrid corn seeds. Features strong root system, bold orange grains, and high resistance to drought.',
      brand: 'Pioneer', price: 1600.0, discountPrice: 1450.0, unit: 'Bag (4kg)', stock: 65,
      specifications: 'Optimal spacing: 60cm x 20cm, Maturity: 110-115 days',
      image: 'https://images.unsplash.com/photo-1551754625-70c2a7ca482a?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s1Id,
      catName: 'Seeds', subName: 'Vegetable Seeds',
      name: 'F1 Hybrid Bhindi (Okra) Seeds',
      description: 'High-yielding F1 hybrid okra seeds. Tender, dark-green pods with excellent shipping quality.',
      brand: 'Namdhari Seeds', price: 320.0, discountPrice: 280.0, unit: 'Packet (50g)', stock: 120,
      specifications: 'First harvesting: 45 days, High resistance to Yellow Vein Mosaic Virus',
      image: 'https://images.unsplash.com/photo-1625938146369-adc83368bda7?auto=format&fit=crop&q=80&w=300',
    },

    // --- FERTILIZERS ---
    {
      sellerId: s1Id,
      catName: 'Fertilizers', subName: 'NPK',
      name: 'IFFCO NPK 19:19:19 Fertilizer',
      description: 'Water-soluble fertilizer containing Nitrogen, Phosphorus, and Potassium. Essential for vegetative growth stages.',
      brand: 'IFFCO', price: 350.0, discountPrice: 299.0, unit: 'Packet (1kg)', stock: 200,
      specifications: 'Nitrogen: 19%, Phosphate: 19%, Potash: 19%, 100% water-soluble',
      image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s2Id,
      catName: 'Fertilizers', subName: 'Urea & DAP',
      name: 'Premium DAP (Diammonium Phosphate)',
      description: 'Highly concentrated phosphorus fertilizer. Promotes root development and plant vigor.',
      brand: 'Coromandel', price: 1400.0, discountPrice: 1350.0, unit: 'Bag (50kg)', stock: 90,
      specifications: 'Nitrogen: 18%, Phosphorus (P2O5): 46%, Granular size: 2-4mm',
      image: 'https://images.unsplash.com/photo-1605000797499-95a51c5269ae?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s1Id,
      catName: 'Fertilizers', subName: 'Vermicompost',
      name: 'Premium Earthworm Vermicompost',
      description: 'Odourless organic fertilizer enriched with earthworm castings. Revitalizes soil microbiome.',
      brand: 'GreenEarth', price: 499.0, discountPrice: 399.0, unit: 'Bag (25kg)', stock: 150,
      specifications: 'Organic matter: 40%+, Nitrogen: 1.5%, Phosphorus: 1.0%, pH: 6.8',
      image: 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s1Id,
      catName: 'Fertilizers', subName: 'Organic Compost',
      name: 'Bio-Organic Manure Compost',
      description: 'Fermented cow dung compost and agricultural waste. Restores natural soil carbon balance.',
      brand: 'GreenEarth', price: 200.0, discountPrice: 170.0, unit: 'Bag (10kg)', stock: 110,
      specifications: 'Moisture: 15-20%, 100% decomposed, no chemical additives',
      image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&q=80&w=300',
    },

    // --- PESTICIDES ---
    {
      sellerId: s1Id,
      catName: 'Pesticides and Crop Protection', subName: 'Neem Bio-Pesticides',
      name: 'EcoNeem Pure Cold Pressed Neem Oil',
      description: '100% natural bio-pesticide. Effectively repels aphids, spider mites, whiteflies, and caterpillars.',
      brand: 'GreenEarth', price: 380.0, discountPrice: 320.0, unit: 'Bottle (500ml)', stock: 85,
      specifications: 'Azadirachtin content: 1500 PPM, Emulsifiable concentrate, biodegradable',
      image: 'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s2Id,
      catName: 'Pesticides and Crop Protection', subName: 'Fungicides',
      name: 'Saaf Systemic and Contact Fungicide',
      description: 'Broad-spectrum fungicide containing Carbendazim and Mancozeb. Controls leaf spots, blights, and powdery mildew.',
      brand: 'UPL', price: 420.0, discountPrice: 380.0, unit: 'Packet (500g)', stock: 95,
      specifications: 'Active Ingredients: Mancozeb 63% + Carbendazim 12% WP',
      image: 'https://images.unsplash.com/photo-1599824434842-89cd4f052528?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s2Id,
      catName: 'Pesticides and Crop Protection', subName: 'Herbicides',
      name: 'Roundup Ultra Herbicide',
      description: 'Non-selective systemic herbicide. Destroys stubborn broadleaf weeds and annual grasses from roots.',
      brand: 'Bayer', price: 650.0, discountPrice: 590.0, unit: 'Can (1 Litre)', stock: 50,
      specifications: 'Active Ingredient: Glyphosate 41% SL, systemic action',
      image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&q=80&w=300',
    },

    // --- TOOLS ---
    {
      sellerId: s1Id,
      catName: 'Farming Tools', subName: 'Hand Sprayers',
      name: 'KisanKnapsack 16L Battery Sprayer',
      description: 'Rechargeable 12V battery knapsack sprayer. Ideal for spraying chemical crop protectors and micro-nutrients.',
      brand: 'FarmPro', price: 3200.0, discountPrice: 2850.0, unit: 'Unit', stock: 20,
      specifications: 'Tank capacity: 16 Litres, Battery: 12V 8AH, Run-time: 4-5 hours',
      image: 'https://images.unsplash.com/photo-1599824434842-89cd4f052528?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s2Id,
      catName: 'Farming Tools', subName: 'Manual Seeders',
      name: 'Single Row Manual Hand Push Seeder',
      description: 'Adjustable manual seeder for corn, soybeans, and peanuts. Speeds up planting operations.',
      brand: 'Falcon', price: 4200.0, discountPrice: 3850.0, unit: 'Unit', stock: 15,
      specifications: 'Depth: 3.5-7.8 cm, seed count: 1-2 seeds adjustable',
      image: 'https://images.unsplash.com/photo-1500937386664-56d159f87b81?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s1Id,
      catName: 'Farming Tools', subName: 'Hand Tools',
      name: 'Falcon Premium Sickle (Hasiya)',
      description: 'Curved serrated carbon steel blade with strong wooden grip. Engineered for harvesting cereal crops.',
      brand: 'Falcon', price: 180.0, discountPrice: 150.0, unit: 'Piece', stock: 120,
      specifications: 'Blade material: Hardened Carbon Steel, weight: 250g',
      image: 'https://images.unsplash.com/photo-1589923188900-85dae440097e?auto=format&fit=crop&q=80&w=300',
    },

    // --- MACHINERY ---
    {
      sellerId: s2Id,
      catName: 'Agricultural Machinery', subName: 'Power Tillers',
      name: 'KisanDost 7HP Petrol Power Tiller',
      description: 'Compact petrol power weeder/tiller. Perfect for inter-cultivation, tilling, and weeding in orchards.',
      brand: 'Shrachi', price: 45000.0, discountPrice: 42999.0, unit: 'Unit', stock: 5,
      specifications: 'Engine: 7HP 4-stroke Petrol Engine, working depth: 100-150mm',
      image: 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s2Id,
      catName: 'Agricultural Machinery', subName: 'Rotavators',
      name: '42-Blade Heavy Duty Tractor Rotavator',
      description: 'Rigid tractor-mounted rotary cultivator. Pulverizes clayey and dry soils effectively.',
      brand: 'Maschio', price: 95000.0, discountPrice: 89000.0, unit: 'Unit', stock: 3,
      specifications: 'Tractor requirement: 40-50 HP, Gearbox: Multi-speed',
      image: 'https://images.unsplash.com/photo-1472289065668-ce650ac443d2?auto=format&fit=crop&q=80&w=300',
    },

    // --- IRRIGATION ---
    {
      sellerId: s1Id,
      catName: 'Irrigation Equipment', subName: 'Drip Irrigation Kits',
      name: 'Standard Gravity Drip Irrigation Kit',
      description: 'Comprehensive gravity-based drip system for vegetable row farming. Covers up to 1000 square meters.',
      brand: 'Jain Irrigation', price: 4500.0, discountPrice: 3999.0, unit: 'Kit', stock: 12,
      specifications: 'Main supply pipe: 16mm, emitters: 2 LPH online, fittings included',
      image: 'https://images.unsplash.com/photo-1463123081488-729f511726f5?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s2Id,
      catName: 'Irrigation Equipment', subName: 'Water Pumps',
      name: 'Kirloskar 1.0 HP Domestic Water Pump',
      description: 'High efficiency self-priming monobloc pump. Reliable utility for irrigation and domestic usage.',
      brand: 'Kirloskar', price: 6800.0, discountPrice: 5999.0, unit: 'Unit', stock: 18,
      specifications: 'Power: 0.75kW (1.0 HP), Head flow: 6-26 meters, pipe size: 25mm x 25mm',
      image: 'https://images.unsplash.com/photo-1599824434842-89cd4f052528?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s1Id,
      catName: 'Irrigation Equipment', subName: 'Sprinklers',
      name: 'Brass Impact Rotary Field Sprinkler',
      description: 'Adjustable dual-nozzle impact sprinkler. Ensures uniform circular rain coverage over crop fields.',
      brand: 'Jain Irrigation', price: 650.0, discountPrice: 550.0, unit: 'Piece', stock: 75,
      specifications: 'Material: Heavy duty Brass, spray radius: 10-14 meters, pressure: 2-4 kg/cm²',
      image: 'https://images.unsplash.com/photo-1463123081488-729f511726f5?auto=format&fit=crop&q=80&w=300',
    },

    // --- CROP PROTECTION MATERIALS ---
    {
      sellerId: s1Id,
      catName: 'Crop Protection Materials', subName: 'Mulching Sheets',
      name: '25 Micron Silver-Black Mulching Sheet',
      description: 'High strength LDPE mulching film. Prevents weed germination, minimizes soil evaporation and nutrient leaching.',
      brand: 'GreenEarth', price: 1800.0, discountPrice: 1599.0, unit: 'Roll (400m)', stock: 25,
      specifications: 'Thickness: 25 Microns, Width: 1.2 meters, Silver/Black dual finish',
      image: 'https://images.unsplash.com/photo-1500937386664-56d159f87b81?auto=format&fit=crop&q=80&w=300',
    },
    {
      sellerId: s2Id,
      catName: 'Crop Protection Materials', subName: 'Shade Nets',
      name: '50% Green Greenhouse Shade Net',
      description: 'Knitted HDPE shade net. Protects sensitive plants and seedlings from excessive solar radiation and birds.',
      brand: 'Falcon', price: 2500.0, discountPrice: 2200.0, unit: 'Roll (3m x 50m)', stock: 15,
      specifications: 'Shading percentage: 50%, Material: UV stabilized HDPE',
      image: 'https://images.unsplash.com/photo-1589923188900-85dae440097e?auto=format&fit=crop&q=80&w=300',
    }
  ];

  for (const p of pData) {
    const subId = await getSubId(p.catName, p.subName);

    const existingProduct = await prisma.product.findFirst({
      where: { name: p.name },
    });

    if (!existingProduct) {
      const createdProduct = await prisma.product.create({
        data: {
          sellerId: p.sellerId,
          subcategoryId: subId,
          name: p.name,
          description: p.description,
          brand: p.brand,
          price: p.price,
          discountPrice: p.discountPrice,
          unit: p.unit,
          specifications: p.specifications,
          images: {
            create: {
              imageUrl: p.image,
              isPrimary: true,
            },
          },
          inventory: {
            create: {
              stock: p.stock,
            },
          },
        },
      });
      console.log(`Seeded new product: ${createdProduct.name}`);
    } else {
      // Update inventory and specs if already exists
      await prisma.product.update({
        where: { id: existingProduct.id },
        data: {
          price: p.price,
          discountPrice: p.discountPrice,
          brand: p.brand,
          specifications: p.specifications,
        },
      });
      await prisma.inventory.update({
        where: { productId: existingProduct.id },
        data: { stock: p.stock },
      });
      console.log(`Updated existing product parameters: ${existingProduct.name}`);
    }
  }

  console.log('Idempotent seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seeding Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
