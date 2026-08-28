import { PrismaClient, Role, VerificationStatus, OrderStatus, PaymentStatus, ProductStatus, NotificationType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Cleaning up existing data...');
  // Delete in reverse order of dependencies
  await prisma.notification.deleteMany();
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.subcategory.deleteMany();
  await prisma.category.deleteMany();
  await prisma.address.deleteMany();
  await prisma.sellerVerification.deleteMany();
  await prisma.sellerProfile.deleteMany();
  await prisma.farmerProfile.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding initial roles...');

  // Hash standard passwords
  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync('KisanKart@123', salt);

  // 1. Create Admin
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@kisankart.com',
      password: hashedPassword,
      role: Role.ADMIN,
    },
  });
  console.log('Admin user created:', adminUser.email);

  // 2. Create Seller
  const sellerUser = await prisma.user.create({
    data: {
      email: 'seller@kisankart.com',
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
    include: {
      sellerProfile: true,
    },
  });
  console.log('Seller user and profile created:', sellerUser.email);

  const sellerProfileId = sellerUser.sellerProfile!.id;

  // Add dummy verification document
  await prisma.sellerVerification.create({
    data: {
      sellerProfileId,
      documentType: 'GSTIN Registration Certificate',
      documentUrl: 'https://kisankart-documents.s3.amazonaws.com/gst_certificate.pdf',
      comments: 'Documents verified by Admin during setup',
    },
  });

  // 3. Create Farmer
  const farmerUser = await prisma.user.create({
    data: {
      email: 'farmer@kisankart.com',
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
    include: {
      farmerProfile: true,
    },
  });
  console.log('Farmer user and profile created:', farmerUser.email);

  // Add Address for Farmer
  const farmerAddress = await prisma.address.create({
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
  console.log('Farmer address added');

  // 4. Create Categories & Subcategories
  console.log('Seeding categories and subcategories...');

  const seedsCat = await prisma.category.create({
    data: {
      name: 'Seeds',
      description: 'High-yield hybrid and organic seeds for crops, fruits, and vegetables',
      subcategories: {
        create: [
          { name: 'Wheat Seeds', description: 'Premium grain wheat seeds' },
          { name: 'Rice/Paddy Seeds', description: 'High-yield paddy seeds' },
          { name: 'Tomato Seeds', description: 'Hybrid juicy tomato seeds' },
          { name: 'Vegetable Seeds', description: 'Miscellaneous farm vegetable seeds' },
        ],
      },
    },
    include: { subcategories: true },
  });

  const fertCat = await prisma.category.create({
    data: {
      name: 'Fertilizers',
      description: 'Organic, chemical, and bio-fertilizers to enrich soil health',
      subcategories: {
        create: [
          { name: 'Urea & DAP', description: 'Essential chemical plant nutrients' },
          { name: 'NPK', description: 'Balanced Nitrogen, Phosphorus, Potassium feeds' },
          { name: 'Vermicompost', description: 'Organic soil conditioner' },
        ],
      },
    },
    include: { subcategories: true },
  });

  const pestCat = await prisma.category.create({
    data: {
      name: 'Pesticides and Crop Protection',
      description: 'Fungicides, herbicides, and insecticides for plant health',
      subcategories: {
        create: [
          { name: 'Insecticides', description: 'Pest control chemicals' },
          { name: 'Fungicides', description: 'Fungal control and treatment' },
          { name: 'Herbicides', description: 'Weed management solutions' },
        ],
      },
    },
    include: { subcategories: true },
  });

  const toolsCat = await prisma.category.create({
    data: {
      name: 'Farming Tools',
      description: 'Manual hand tools, sprayers, and essential equipment',
      subcategories: {
        create: [
          { name: 'Hand Tools', description: 'Spades, sickles, shovels' },
          { name: 'Hand Sprayers', description: 'Manual and battery-operated sprayers' },
        ],
      },
    },
    include: { subcategories: true },
  });

  const machCat = await prisma.category.create({
    data: {
      name: 'Agricultural Machinery',
      description: 'Threshers, tillers, cultivators, and tractor attachments',
      subcategories: {
        create: [
          { name: 'Power Tillers', description: 'Compact garden and field tillers' },
          { name: 'Cultivators', description: 'Tractor attachments for tilling' },
        ],
      },
    },
    include: { subcategories: true },
  });

  const irrCat = await prisma.category.create({
    data: {
      name: 'Irrigation Equipment',
      description: 'Drip systems, sprinklers, pipes, and pumps',
      subcategories: {
        create: [
          { name: 'Drip Irrigation Kits', description: 'Gravity and pump drip sets' },
          { name: 'Sprinklers', description: 'Rotary field sprinklers' },
          { name: 'Water Pumps', description: 'Electric and diesel pumps' },
        ],
      },
    },
    include: { subcategories: true },
  });

  const protCat = await prisma.category.create({
    data: {
      name: 'Crop Protection Materials',
      description: 'Mulching sheets, shade nets, and greenhouse supplies',
      subcategories: {
        create: [
          { name: 'Mulching Sheets', description: 'Soil moisture barrier films' },
          { name: 'Shade Nets', description: 'Greenhouse and nursery shade nets' },
        ],
      },
    },
    include: { subcategories: true },
  });

  console.log('Categories seeded successfully');

  // 5. Create Products, Images & Inventory
  console.log('Seeding products, images, and inventory...');

  // Helper function to find subcategory by name
  const findSub = (cat: any, name: string) => cat.subcategories.find((s: any) => s.name === name).id;

  const productsData = [
    {
      sellerId: sellerProfileId,
      subcategoryId: findSub(seedsCat, 'Tomato Seeds'),
      name: 'Pusa Ruby Hybrid Tomato Seeds',
      description: 'Pusa Ruby tomato is an early growing variety, highly suitable for home gardens as well as commercial farming. Highly disease resistant.',
      brand: 'Pusa AgriTech',
      price: 250.00,
      discountPrice: 199.00,
      unit: 'Packet (100g)',
      stock: 120,
      lowStockThreshold: 10,
      imageUrl: 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&q=80&w=400',
    },
    {
      sellerId: sellerProfileId,
      subcategoryId: findSub(fertCat, 'Vermicompost'),
      name: 'Premium Organic Vermicompost',
      description: '100% pure organic earthworm castings fertilizer. Enriches soil structure, aeration, water retention, and supplies micronutrients.',
      brand: 'GreenEarth',
      price: 499.00,
      discountPrice: 399.00,
      unit: 'Bag (25kg)',
      stock: 50,
      lowStockThreshold: 5,
      imageUrl: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&q=80&w=400',
    },
    {
      sellerId: sellerProfileId,
      subcategoryId: findSub(toolsCat, 'Hand Sprayers'),
      name: '2-in-1 Battery and Manual Knapsack Sprayer',
      description: '16 Litre high density polyethene tank, complete with adjustable brass nozzle, heavy-duty lance, and rechargeable 12V lead-acid battery.',
      brand: 'FarmPro',
      price: 3200.00,
      discountPrice: 2850.00,
      unit: 'Unit',
      stock: 15,
      lowStockThreshold: 3,
      imageUrl: 'https://images.unsplash.com/photo-1599824434842-89cd4f052528?auto=format&fit=crop&q=80&w=400',
    },
    {
      sellerId: sellerProfileId,
      subcategoryId: findSub(irrCat, 'Drip Irrigation Kits'),
      name: 'Standard Gravity Drip Irrigation Kit',
      description: 'Ideal kit for 1/4 acre vegetable garden. Includes main supply line, drip lateral tapes, emitters, valves, and connectors.',
      brand: 'Jain Irrigation',
      price: 4500.00,
      discountPrice: 3999.00,
      unit: 'Kit',
      stock: 8,
      lowStockThreshold: 2,
      imageUrl: 'https://images.unsplash.com/photo-1463123081488-729f511726f5?auto=format&fit=crop&q=80&w=400',
    },
  ];

  for (const p of productsData) {
    const product = await prisma.product.create({
      data: {
        sellerId: p.sellerId,
        subcategoryId: p.subcategoryId,
        name: p.name,
        description: p.description,
        brand: p.brand,
        price: p.price,
        discountPrice: p.discountPrice,
        unit: p.unit,
        availability: true,
        status: ProductStatus.ACTIVE,
        images: {
          create: {
            imageUrl: p.imageUrl,
            isPrimary: true,
          },
        },
        inventory: {
          create: {
            stock: p.stock,
            lowStockThreshold: p.lowStockThreshold,
          },
        },
      },
    });

    console.log(`Product created: ${product.name}`);
  }

  // 6. Create sample order
  console.log('Seeding sample order...');

  const firstProduct = await prisma.product.findFirst();
  if (firstProduct) {
    const orderAmount = firstProduct.discountPrice || firstProduct.price;
    const sampleOrder = await prisma.order.create({
      data: {
        userId: farmerUser.id,
        addressId: farmerAddress.id,
        status: OrderStatus.CONFIRMED,
        totalAmount: orderAmount,
        paymentStatus: PaymentStatus.PAID,
        items: {
          create: {
            productId: firstProduct.id,
            quantity: 1,
            priceAtPurchase: orderAmount,
          },
        },
        payments: {
          create: {
            razorpayOrderId: 'order_test_12345',
            razorpayPaymentId: 'pay_test_12345',
            razorpaySignature: 'sig_test_12345',
            amount: orderAmount,
            status: PaymentStatus.PAID,
          },
        },
      },
    });
    console.log('Sample order seeded:', sampleOrder.id);

    // Create review
    await prisma.review.create({
      data: {
        userId: farmerUser.id,
        productId: firstProduct.id,
        rating: 5,
        comment: 'Excellent germination rate, highly recommended!',
      },
    });
    console.log('Sample review seeded');

    // Update product stats
    await prisma.product.update({
      where: { id: firstProduct.id },
      data: {
        rating: 5.0,
        reviewCount: 1,
      },
    });
  }

  // 7. Seed sample notification
  await prisma.notification.create({
    data: {
      userId: farmerUser.id,
      title: 'Welcome to KisanKart!',
      message: 'Greetings Rajesh! Explore the best agricultural inputs and enjoy seamless shopping.',
      type: NotificationType.SYSTEM,
    },
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
