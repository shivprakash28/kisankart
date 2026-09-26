import { Request, Response } from 'express';
import prisma from '../config/db';
import { OrderStatus, ProductStatus, Role, VerificationStatus } from '@prisma/client';
import fs from 'fs';
import path from 'path';

// Helper to save base64 image
const saveBase64Image = (base64String: string): string => {
  const matches = base64String.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    throw new Error('Invalid base64 image format');
  }

  const ext = matches[1];
  const data = matches[2];
  const buffer = Buffer.from(data, 'base64');

  // Ensure uploads directory exists
  const uploadDir = path.join(__dirname, '../../../uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filename = `product_${Date.now()}_${Math.round(Math.random() * 100000)}.${ext}`;
  const filepath = path.join(uploadDir, filename);
  fs.writeFileSync(filepath, buffer);

  return `/uploads/${filename}`;
};

// ==========================================
// Seller Dashboard Analytics & Reporting
// ==========================================

export interface SalesAnalyticsResult {
  dateRange: {
    from: string;
    to: string;
    period: string;
  };
  summary: {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    processingOrders: number;
    totalProductsSold: number;
    totalUnitsSold: number;
  };
  productSales: Array<{
    productId: number;
    productName: string;
    brand: string | null;
    unitsSold: number;
    orderCount: number;
    revenue: number;
    avgPrice: number;
  }>;
  dailyTrend: Array<{
    date: string;
    revenue: number;
    orderCount: number;
    unitsSold: number;
  }>;
}

export const computeSellerSalesAnalytics = async (
  sellerId: number,
  fromQuery?: string,
  toQuery?: string,
  periodQuery?: string
): Promise<SalesAnalyticsResult> => {
  const now = new Date();
  let startDate: Date;
  let endDate: Date;
  const period = (periodQuery || (fromQuery && toQuery ? 'custom' : 'last7days')).toLowerCase();

  if (period === 'last7days') {
    startDate = new Date(now);
    startDate.setDate(now.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);
  } else if (period === 'last30days') {
    startDate = new Date(now);
    startDate.setDate(now.getDate() - 29);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);
  } else if (period === 'last3months') {
    startDate = new Date(now);
    startDate.setMonth(now.getMonth() - 3);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);
  } else if (period === 'last6months') {
    startDate = new Date(now);
    startDate.setMonth(now.getMonth() - 6);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);
  } else if (period === 'last1year') {
    startDate = new Date(now);
    startDate.setFullYear(now.getFullYear() - 1);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);
  } else if (fromQuery && toQuery) {
    const fromStr = fromQuery.includes('T') ? fromQuery : `${fromQuery}T00:00:00.000Z`;
    const toStr = toQuery.includes('T') ? toQuery : `${toQuery}T23:59:59.999Z`;
    startDate = new Date(fromStr);
    endDate = new Date(toStr);
  } else if (fromQuery) {
    const fromStr = fromQuery.includes('T') ? fromQuery : `${fromQuery}T00:00:00.000Z`;
    startDate = new Date(fromStr);
    endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);
  } else {
    startDate = new Date(now);
    startDate.setDate(now.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);
  }

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    throw new Error('Invalid date range provided. Please provide valid dates.');
  }

  if (startDate > endDate) {
    throw new Error('From Date cannot be after To Date.');
  }

  // Max 5 years limit
  const fiveYearsMs = 5 * 365.25 * 24 * 60 * 60 * 1000;
  if (endDate.getTime() - startDate.getTime() > fiveYearsMs) {
    throw new Error('Date range cannot exceed 5 years.');
  }

  const productSales = await prisma.$queryRaw<Array<{
    productId: number;
    productName: string;
    brand: string | null;
    unitsSold: number;
    orderCount: number;
    revenue: number;
    avgPrice: number;
  }>>`
    SELECT 
      p.id as "productId",
      p.name as "productName",
      p.brand as "brand",
      COALESCE(SUM(oi.quantity), 0)::int as "unitsSold",
      COUNT(DISTINCT oi."orderId")::int as "orderCount",
      COALESCE(SUM(oi.quantity * oi."priceAtPurchase"), 0)::float as "revenue",
      CASE 
        WHEN SUM(oi.quantity) > 0 THEN (SUM(oi.quantity * oi."priceAtPurchase") / SUM(oi.quantity))::float
        ELSE 0::float 
      END as "avgPrice"
    FROM public."OrderItem" oi
    JOIN public."Product" p ON oi."productId" = p.id
    JOIN public."Order" o ON oi."orderId" = o.id
    WHERE p."sellerId" = ${sellerId}
      AND o."createdAt" >= ${startDate}
      AND o."createdAt" <= ${endDate}
      AND o.status != 'CANCELLED'
    GROUP BY p.id, p.name, p.brand
    ORDER BY "unitsSold" DESC;
  `;

  const summaryRes = await prisma.$queryRaw<Array<{
    totalRevenue: number;
    totalOrders: number;
    totalUnitsSold: number;
    totalProductsSold: number;
  }>>`
    SELECT 
      COALESCE(SUM(oi.quantity * oi."priceAtPurchase"), 0)::float as "totalRevenue",
      COUNT(DISTINCT o.id)::int as "totalOrders",
      COALESCE(SUM(oi.quantity), 0)::int as "totalUnitsSold",
      COUNT(DISTINCT p.id)::int as "totalProductsSold"
    FROM public."OrderItem" oi
    JOIN public."Product" p ON oi."productId" = p.id
    JOIN public."Order" o ON oi."orderId" = o.id
    WHERE p."sellerId" = ${sellerId}
      AND o."createdAt" >= ${startDate}
      AND o."createdAt" <= ${endDate}
      AND o.status != 'CANCELLED';
  `;

  const procRes = await prisma.$queryRaw<Array<{ processingOrders: number }>>`
    SELECT COUNT(DISTINCT o.id)::int as "processingOrders"
    FROM public."OrderItem" oi
    JOIN public."Product" p ON oi."productId" = p.id
    JOIN public."Order" o ON oi."orderId" = o.id
    WHERE p."sellerId" = ${sellerId}
      AND o."createdAt" >= ${startDate}
      AND o."createdAt" <= ${endDate}
      AND o.status = 'PROCESSING';
  `;

  const dailyTrend = await prisma.$queryRaw<Array<{
    date: string;
    revenue: number;
    orderCount: number;
    unitsSold: number;
  }>>`
    SELECT 
      TO_CHAR(o."createdAt", 'YYYY-MM-DD') as "date",
      COALESCE(SUM(oi.quantity * oi."priceAtPurchase"), 0)::float as "revenue",
      COUNT(DISTINCT o.id)::int as "orderCount",
      COALESCE(SUM(oi.quantity), 0)::int as "unitsSold"
    FROM public."OrderItem" oi
    JOIN public."Product" p ON oi."productId" = p.id
    JOIN public."Order" o ON oi."orderId" = o.id
    WHERE p."sellerId" = ${sellerId}
      AND o."createdAt" >= ${startDate}
      AND o."createdAt" <= ${endDate}
      AND o.status != 'CANCELLED'
    GROUP BY TO_CHAR(o."createdAt", 'YYYY-MM-DD')
    ORDER BY "date" ASC;
  `;

  const summary = summaryRes[0] || { totalRevenue: 0, totalOrders: 0, totalUnitsSold: 0, totalProductsSold: 0 };
  const processingOrders = procRes[0]?.processingOrders || 0;
  const avgOrderValue = summary.totalOrders > 0 ? Number((summary.totalRevenue / summary.totalOrders).toFixed(2)) : 0;

  return {
    dateRange: {
      from: startDate.toISOString(),
      to: endDate.toISOString(),
      period: periodQuery || (fromQuery && toQuery ? 'custom' : 'last7days'),
    },
    summary: {
      totalRevenue: Number(summary.totalRevenue.toFixed(2)),
      totalOrders: summary.totalOrders,
      averageOrderValue: avgOrderValue,
      processingOrders,
      totalProductsSold: summary.totalProductsSold,
      totalUnitsSold: summary.totalUnitsSold,
    },
    productSales: productSales.map((ps) => ({
      ...ps,
      revenue: Number(ps.revenue.toFixed(2)),
      avgPrice: Number(ps.avgPrice.toFixed(2)),
    })),
    dailyTrend: dailyTrend.map((dt) => ({
      ...dt,
      revenue: Number(dt.revenue.toFixed(2)),
    })),
  };
};

export const getSellerDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not a registered seller' });
      return;
    }

    const sId = seller.id;

    // 1. Total products & Active products (exclude inactive/deleted ones)
    const totalProducts = await prisma.product.count({
      where: { sellerId: sId, status: ProductStatus.ACTIVE },
    });
    const activeProducts = await prisma.product.count({
      where: { sellerId: sId, status: ProductStatus.ACTIVE, availability: true },
    });

    // 2. Total inventory units
    const inventorySum = await prisma.inventory.aggregate({
      where: {
        product: { sellerId: sId, status: ProductStatus.ACTIVE },
      },
      _sum: {
        stock: true,
      },
    });
    const totalInventory = inventorySum._sum.stock ?? 0;

    // 3. Low stock count (1-10 units)
    const lowStockProducts = await prisma.inventory.count({
      where: {
        product: { sellerId: sId, status: ProductStatus.ACTIVE },
        stock: {
          gt: 0,
          lte: 10,
        },
      },
    });

    // 4. Total customer orders containing their products
    const totalOrders = await prisma.order.count({
      where: {
        items: {
          some: {
            product: { sellerId: sId },
          },
        },
      },
    });

    // 5. Pending orders containing their products
    const pendingOrders = await prisma.order.count({
      where: {
        status: OrderStatus.PENDING,
        items: {
          some: {
            product: { sellerId: sId },
          },
        },
      },
    });

    // 6. Analytics computation for date range if provided or default
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;
    const period = req.query.period as string | undefined;
    const analytics = await computeSellerSalesAnalytics(sId, from, to, period);

    res.status(200).json({
      status: 'success',
      data: {
        statistics: {
          totalProducts,
          activeProducts,
          totalInventory,
          lowStockProducts,
          totalOrders,
          pendingOrders,
        },
        analytics,
      },
    });
  } catch (error: any) {
    console.error('Get Seller Dashboard Stats Error:', error);
    res.status(500).json({ status: 'error', message: error.message || 'Failed to retrieve seller analytics' });
  }
};

export const getSellerAnalytics = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not a registered seller' });
      return;
    }

    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;
    const period = req.query.period as string | undefined;

    const analytics = await computeSellerSalesAnalytics(seller.id, from, to, period);

    res.status(200).json({
      status: 'success',
      data: analytics,
    });
  } catch (error: any) {
    console.error('Get Seller Analytics Error:', error);
    res.status(error.message?.includes('Invalid') || error.message?.includes('cannot') ? 400 : 500).json({
      status: 'error',
      message: error.message || 'Failed to retrieve sales analytics',
    });
  }
};

// ==========================================
// Seller Application Onboarding Flow
// ==========================================
export const applySeller = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const {
      businessName,
      phoneNumber,
      address,
      gstin,
      pan,
      description,
      businessType,
      street,
      city,
      district,
      state,
      postalCode,
    } = req.body;

    // Validation
    if (!businessName || !phoneNumber || !address || !street || !city || !district || !state || !postalCode) {
      res.status(400).json({ status: 'error', message: 'Required registration fields cannot be empty' });
      return;
    }

    if (!/^\d{10}$/.test(phoneNumber)) {
      res.status(400).json({ status: 'error', message: 'Mobile number must be exactly 10 digits' });
      return;
    }

    if (!/^\d{6}$/.test(postalCode)) {
      res.status(400).json({ status: 'error', message: 'PIN code must be exactly 6 digits' });
      return;
    }

    // Check if application exists
    const existing = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (existing && existing.verificationStatus === VerificationStatus.APPROVED) {
      res.status(400).json({ status: 'error', message: 'You are already an approved seller' });
      return;
    }

    let application;
    if (existing) {
      // Re-apply/Update
      application = await prisma.sellerProfile.update({
        where: { userId: req.user.id },
        data: {
          businessName,
          phoneNumber,
          address,
          gstin,
          pan,
          description,
          businessType,
          street,
          city,
          district,
          state,
          postalCode,
          verificationStatus: VerificationStatus.PENDING,
          rejectionReason: null,
        },
      });
    } else {
      // Create new application
      application = await prisma.sellerProfile.create({
        data: {
          userId: req.user.id,
          businessName,
          phoneNumber,
          address,
          gstin,
          pan,
          description,
          businessType,
          street,
          city,
          district,
          state,
          postalCode,
          verificationStatus: VerificationStatus.PENDING,
        },
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Seller application submitted successfully. Your application is waiting for admin approval.',
      data: { application },
    });
  } catch (err: any) {
    console.error('Apply Seller Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to submit seller application' });
  }
};

export const getSellerApplication = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const application = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    res.status(200).json({
      status: 'success',
      data: { application },
    });
  } catch (err: any) {
    console.error('Get Seller Application Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch seller application status' });
  }
};

// ==========================================
// Seller Product Management Flow
// ==========================================
export const getSellerProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not a registered seller' });
      return;
    }

    const products = await prisma.product.findMany({
      where: { sellerId: seller.id, status: ProductStatus.ACTIVE },
      include: {
        images: true,
        inventory: true,
        subcategory: { include: { category: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Compute stockSold for each product owned by this seller from non-cancelled orders
    const soldAggregates = await prisma.$queryRaw<Array<{ productId: number; stockSold: number }>>`
      SELECT oi."productId", COALESCE(SUM(oi.quantity), 0)::int as "stockSold"
      FROM public."OrderItem" oi
      JOIN public."Order" o ON oi."orderId" = o.id
      JOIN public."Product" p ON oi."productId" = p.id
      WHERE p."sellerId" = ${seller.id}
        AND o.status != 'CANCELLED'
      GROUP BY oi."productId";
    `;
    const soldMap = new Map<number, number>();
    soldAggregates.forEach((s) => soldMap.set(s.productId, s.stockSold));

    const productsWithSold = products.map((p) => {
      const sold = soldMap.get(p.id) || 0;
      const remaining = p.inventory?.stock ?? 0;
      return {
        ...p,
        stockSold: sold,
        stockRemaining: remaining,
        initialStock: remaining + sold,
      };
    });

    res.status(200).json({
      status: 'success',
      data: { products: productsWithSold },
    });
  } catch (err: any) {
    console.error('Get Seller Products Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch seller products' });
  }
};

export const getSellerProductStock = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not a registered seller' });
      return;
    }

    const product = await prisma.product.findFirst({
      where: { id, sellerId: seller.id, status: ProductStatus.ACTIVE },
      include: { inventory: true },
    });

    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found or access denied' });
      return;
    }

    // Calculate Stock Sold: total quantity in non-cancelled orders for this product
    const soldResult = await prisma.$queryRaw<Array<{ stockSold: number }>>`
      SELECT COALESCE(SUM(oi.quantity), 0)::int as "stockSold"
      FROM public."OrderItem" oi
      JOIN public."Order" o ON oi."orderId" = o.id
      WHERE oi."productId" = ${id}
        AND o.status != 'CANCELLED';
    `;

    const stockSold = soldResult[0]?.stockSold ?? 0;
    const stockRemaining = product.inventory?.stock ?? 0;
    const initialStock = stockRemaining + stockSold;

    res.status(200).json({
      status: 'success',
      data: {
        productId: product.id,
        productName: product.name,
        brand: product.brand,
        unit: product.unit,
        stockSold,
        stockRemaining,
        initialStock,
      },
    });
  } catch (err: any) {
    console.error('Get Seller Product Stock Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch product stock details' });
  }
};

export const getSellerProductById = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not a registered seller' });
      return;
    }

    const product = await prisma.product.findFirst({
      where: { id, sellerId: seller.id, status: ProductStatus.ACTIVE },
      include: { images: true, inventory: true },
    });

    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found or access denied' });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: { product },
    });
  } catch (err: any) {
    console.error('Get Seller Product By ID Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch product details' });
  }
};

export const createSellerProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller || seller.verificationStatus !== VerificationStatus.APPROVED) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not an approved seller' });
      return;
    }

    const {
      name,
      brand,
      description,
      subcategoryId,
      customSubcategory,
      price, // Original MRP
      discountPrice, // Selling Price
      unit,
      stock,
      image, // Base64 (legacy single image)
      images, // Array of { data: string; isPrimary: boolean } (new multi-image support)
    } = req.body;

    const isCustomSub = typeof customSubcategory === 'string' && customSubcategory.trim().length > 0;

    // Validations
    if (!name || !brand || !description || (!subcategoryId && !isCustomSub) || !price || !discountPrice || !unit || stock === undefined) {
      res.status(400).json({ status: 'error', message: 'Required fields cannot be empty' });
      return;
    }

    const mrpValue = parseFloat(price);
    const sellingPriceValue = parseFloat(discountPrice);
    const stockValue = parseInt(stock, 10);

    if (isNaN(mrpValue) || mrpValue <= 0) {
      res.status(400).json({ status: 'error', message: 'Original MRP must be greater than 0' });
      return;
    }

    if (isNaN(sellingPriceValue) || sellingPriceValue <= 0) {
      res.status(400).json({ status: 'error', message: 'Selling Price must be greater than 0' });
      return;
    }

    if (sellingPriceValue > mrpValue) {
      res.status(400).json({ status: 'error', message: 'Selling Price cannot be greater than Original MRP' });
      return;
    }

    if (isNaN(stockValue) || stockValue < 0) {
      res.status(400).json({ status: 'error', message: 'Stock quantity must be a positive number' });
      return;
    }

    // Process multiple images
    const savedImages: { imageUrl: string; isPrimary: boolean }[] = [];
    if (images && Array.isArray(images) && images.length > 0) {
      for (const imgObj of images) {
        if (imgObj.data) {
          try {
            const imageUrl = saveBase64Image(imgObj.data);
            savedImages.push({ imageUrl, isPrimary: !!imgObj.isPrimary });
          } catch (imgErr: any) {
            res.status(400).json({ status: 'error', message: imgErr.message || 'Failed to parse base64 image' });
            return;
          }
        }
      }
      // Ensure at least one image is primary
      if (savedImages.length > 0 && !savedImages.some(i => i.isPrimary)) {
        savedImages[0].isPrimary = true;
      }
    } else if (image) {
      // Fallback legacy support
      try {
        const imageUrl = saveBase64Image(image);
        savedImages.push({ imageUrl, isPrimary: true });
      } catch (imgErr: any) {
        res.status(400).json({ status: 'error', message: imgErr.message || 'Failed to parse base64 image' });
        return;
      }
    }

    // Resolve subcategoryId (support custom subcategory under 'Other' category)
    let finalSubcategoryId: number;
    if (isCustomSub) {
      const subName = customSubcategory.trim();
      let otherCategory = await prisma.category.findUnique({
        where: { name: 'Other' },
      });
      if (!otherCategory) {
        otherCategory = await prisma.category.create({
          data: {
            name: 'Other',
            description: 'Other agriculture and farming products',
          },
        });
      }

      let sub = await prisma.subcategory.findFirst({
        where: {
          categoryId: otherCategory.id,
          name: { equals: subName, mode: 'insensitive' },
        },
      });

      if (!sub) {
        sub = await prisma.subcategory.create({
          data: {
            categoryId: otherCategory.id,
            name: subName,
            description: `Custom ${subName} subcategory under Other`,
          },
        });
      }
      finalSubcategoryId = sub.id;
    } else {
      finalSubcategoryId = parseInt(subcategoryId, 10);
    }

    // Transactional save
    const product = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.create({
        data: {
          sellerId: seller.id,
          subcategoryId: finalSubcategoryId,
          name,
          brand,
          description,
          price: mrpValue,
          discountPrice: sellingPriceValue,
          unit,
          status: ProductStatus.ACTIVE,
          availability: stockValue > 0,
        },
      });

      await tx.inventory.create({
        data: {
          productId: prod.id,
          stock: stockValue,
        },
      });

      if (savedImages.length > 0) {
        await tx.productImage.createMany({
          data: savedImages.map(i => ({
            productId: prod.id,
            imageUrl: i.imageUrl,
            isPrimary: i.isPrimary
          }))
        });
      }

      return prod;
    });

    res.status(201).json({
      status: 'success',
      message: 'Product created successfully',
      data: { product },
    });
  } catch (err: any) {
    console.error('Create Seller Product Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to create product' });
  }
};

export const updateSellerProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller || seller.verificationStatus !== VerificationStatus.APPROVED) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not an approved seller' });
      return;
    }

    // Check ownership
    const existing = await prisma.product.findFirst({
      where: { id, sellerId: seller.id, status: ProductStatus.ACTIVE },
    });

    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Product not found or access denied' });
      return;
    }

    const {
      name,
      brand,
      description,
      subcategoryId,
      customSubcategory,
      price,
      discountPrice,
      unit,
      stock,
      image, // base64 optional (legacy single image)
      images, // array of { id?: number; data?: string; imageUrl?: string; isPrimary: boolean } (new multi-image support)
    } = req.body;

    const mrpValue = price !== undefined ? parseFloat(price) : existing.price;
    const sellingPriceValue = discountPrice !== undefined ? parseFloat(discountPrice) : (existing.discountPrice ?? existing.price);
    const stockValue = stock !== undefined ? parseInt(stock, 10) : undefined;

    if (mrpValue <= 0) {
      res.status(400).json({ status: 'error', message: 'Original MRP must be greater than 0' });
      return;
    }

    if (sellingPriceValue <= 0) {
      res.status(400).json({ status: 'error', message: 'Selling Price must be greater than 0' });
      return;
    }

    if (sellingPriceValue > mrpValue) {
      res.status(400).json({ status: 'error', message: 'Selling Price cannot be greater than Original MRP' });
      return;
    }

    // Process images
    const imagesToKeepOrAdd: { id?: number; imageUrl: string; isPrimary: boolean }[] = [];
    if (images && Array.isArray(images)) {
      for (const imgObj of images) {
        if (imgObj.data) {
          // New image upload base64
          try {
            const imageUrl = saveBase64Image(imgObj.data);
            imagesToKeepOrAdd.push({ imageUrl, isPrimary: !!imgObj.isPrimary });
          } catch (imgErr: any) {
            res.status(400).json({ status: 'error', message: imgErr.message || 'Failed to parse base64 image' });
            return;
          }
        } else if (imgObj.imageUrl) {
          // Existing image kept
          imagesToKeepOrAdd.push({ id: imgObj.id, imageUrl: imgObj.imageUrl, isPrimary: !!imgObj.isPrimary });
        }
      }
      // Ensure at least one is primary
      if (imagesToKeepOrAdd.length > 0 && !imagesToKeepOrAdd.some(i => i.isPrimary)) {
        imagesToKeepOrAdd[0].isPrimary = true;
      }
    } else if (image) {
      // Legacy single image update fallback
      try {
        const imageUrl = saveBase64Image(image);
        imagesToKeepOrAdd.push({ imageUrl, isPrimary: true });
      } catch (imgErr: any) {
        res.status(400).json({ status: 'error', message: imgErr.message || 'Failed to parse base64 image' });
        return;
      }
    }

    // Resolve subcategoryId if updated
    let finalSubcategoryId: number | undefined = undefined;
    if (customSubcategory && typeof customSubcategory === 'string' && customSubcategory.trim().length > 0) {
      const subName = customSubcategory.trim();
      let otherCategory = await prisma.category.findUnique({
        where: { name: 'Other' },
      });
      if (!otherCategory) {
        otherCategory = await prisma.category.create({
          data: {
            name: 'Other',
            description: 'Other agriculture and farming products',
          },
        });
      }

      let sub = await prisma.subcategory.findFirst({
        where: {
          categoryId: otherCategory.id,
          name: { equals: subName, mode: 'insensitive' },
        },
      });

      if (!sub) {
        sub = await prisma.subcategory.create({
          data: {
            categoryId: otherCategory.id,
            name: subName,
            description: `Custom ${subName} subcategory under Other`,
          },
        });
      }
      finalSubcategoryId = sub.id;
    } else if (subcategoryId !== undefined) {
      finalSubcategoryId = parseInt(subcategoryId, 10);
    }

    const product = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id },
        data: {
          name: name !== undefined ? name : existing.name,
          brand: brand !== undefined ? brand : existing.brand,
          description: description !== undefined ? description : existing.description,
          subcategoryId: finalSubcategoryId !== undefined ? finalSubcategoryId : existing.subcategoryId,
          price: mrpValue,
          discountPrice: sellingPriceValue,
          unit: unit !== undefined ? unit : existing.unit,
          availability: stockValue !== undefined ? stockValue > 0 : existing.availability,
        },
      });

      if (stockValue !== undefined) {
        await tx.inventory.update({
          where: { productId: id },
          data: { stock: stockValue },
        });
      }

      // Handle multi-image database updates
      if (images && Array.isArray(images)) {
        const keptIds = imagesToKeepOrAdd.filter(i => i.id).map(i => i.id!);
        // Delete removed ones
        await tx.productImage.deleteMany({
          where: {
            productId: id,
            id: { notIn: keptIds }
          }
        });

        // Insert new ones & update existing primary/secondary flags
        for (const img of imagesToKeepOrAdd) {
          if (img.id) {
            await tx.productImage.update({
              where: { id: img.id },
              data: { isPrimary: img.isPrimary }
            });
          } else {
            await tx.productImage.create({
              data: {
                productId: id,
                imageUrl: img.imageUrl,
                isPrimary: img.isPrimary
              }
            });
          }
        }
      } else if (image && imagesToKeepOrAdd.length > 0) {
        // Legacy fallback: wipe old images and insert single primary image
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.create({
          data: {
            productId: id,
            imageUrl: imagesToKeepOrAdd[0].imageUrl,
            isPrimary: true
          }
        });
      }

      return prod;
    });

    res.status(200).json({
      status: 'success',
      message: 'Product updated successfully',
      data: { product },
    });
  } catch (err: any) {
    console.error('Update Seller Product Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to update product' });
  }
};

export const deleteSellerProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller || seller.verificationStatus !== VerificationStatus.APPROVED) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not an approved seller' });
      return;
    }

    // Verify ownership
    const existing = await prisma.product.findFirst({
      where: { id, sellerId: seller.id, status: ProductStatus.ACTIVE },
    });

    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Product not found or access denied' });
      return;
    }

    // Soft-delete so historic orders do not fail
    await prisma.product.update({
      where: { id },
      data: {
        status: ProductStatus.INACTIVE,
        availability: false,
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'Product deleted successfully',
    });
  } catch (err: any) {
    console.error('Delete Seller Product Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to delete product' });
  }
};

// ==========================================
// Seller Store Profile Management
// ==========================================

export const getSellerStore = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true,
            isActive: true,
          },
        },
      },
    });

    if (!seller) {
      res.status(404).json({ status: 'error', message: 'Seller profile not found' });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: {
        store: {
          id: seller.id,
          userId: seller.userId,
          businessName: seller.businessName,
          email: seller.user.email,
          phoneNumber: seller.phoneNumber,
          businessType: seller.businessType || 'Individual',
          gstin: seller.gstin || null,
          pan: seller.pan || null,
          address: seller.address,
          street: seller.street || null,
          city: seller.city || null,
          district: seller.district || null,
          state: seller.state || null,
          postalCode: seller.postalCode || null,
          description: seller.description || null,
          verificationStatus: seller.verificationStatus,
          rejectionReason: seller.rejectionReason || null,
          createdAt: seller.createdAt,
          updatedAt: seller.updatedAt,
        },
      },
    });
  } catch (error: any) {
    console.error('Get Seller Store Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve store information' });
  }
};

export const updateSellerStore = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const existingSeller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true,
          },
        },
      },
    });

    if (!existingSeller) {
      res.status(404).json({ status: 'error', message: 'Seller profile not found' });
      return;
    }

    const {
      businessName,
      phoneNumber,
      address,
      street,
      city,
      district,
      state,
      postalCode,
      gstin,
      businessType,
      description,
    } = req.body;

    // Required fields validation
    if (!businessName || typeof businessName !== 'string' || !businessName.trim()) {
      res.status(400).json({ status: 'error', message: 'Business name cannot be empty' });
      return;
    }

    if (!phoneNumber || typeof phoneNumber !== 'string' || !phoneNumber.trim()) {
      res.status(400).json({ status: 'error', message: 'Phone number cannot be empty' });
      return;
    }

    if (!/^\d{10}$/.test(phoneNumber.trim())) {
      res.status(400).json({ status: 'error', message: 'Phone number must be exactly 10 digits' });
      return;
    }

    if (!address || typeof address !== 'string' || !address.trim()) {
      res.status(400).json({ status: 'error', message: 'Address cannot be empty' });
      return;
    }

    if (postalCode && typeof postalCode === 'string' && postalCode.trim() && !/^\d{6}$/.test(postalCode.trim())) {
      res.status(400).json({ status: 'error', message: 'Postal PIN code must be exactly 6 digits' });
      return;
    }

    if (gstin && typeof gstin === 'string' && gstin.trim()) {
      const trimmedGstin = gstin.trim();
      if (trimmedGstin.length !== 15) {
        res.status(400).json({ status: 'error', message: 'GSTIN must be exactly 15 characters if provided' });
        return;
      }
    }

    const updatedSeller = await prisma.sellerProfile.update({
      where: { userId: req.user.id },
      data: {
        businessName: businessName.trim(),
        phoneNumber: phoneNumber.trim(),
        address: address.trim(),
        street: street && typeof street === 'string' && street.trim() ? street.trim() : null,
        city: city && typeof city === 'string' && city.trim() ? city.trim() : null,
        district: district && typeof district === 'string' && district.trim() ? district.trim() : null,
        state: state && typeof state === 'string' && state.trim() ? state.trim() : null,
        postalCode: postalCode && typeof postalCode === 'string' && postalCode.trim() ? postalCode.trim() : null,
        gstin: gstin && typeof gstin === 'string' && gstin.trim() ? gstin.trim() : null,
        businessType: businessType && typeof businessType === 'string' && businessType.trim() ? businessType.trim() : null,
        description: description && typeof description === 'string' && description.trim() ? description.trim() : null,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true,
          },
        },
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'Store profile updated successfully',
      data: {
        store: {
          id: updatedSeller.id,
          userId: updatedSeller.userId,
          businessName: updatedSeller.businessName,
          email: updatedSeller.user.email,
          phoneNumber: updatedSeller.phoneNumber,
          businessType: updatedSeller.businessType || 'Individual',
          gstin: updatedSeller.gstin || null,
          pan: updatedSeller.pan || null,
          address: updatedSeller.address,
          street: updatedSeller.street || null,
          city: updatedSeller.city || null,
          district: updatedSeller.district || null,
          state: updatedSeller.state || null,
          postalCode: updatedSeller.postalCode || null,
          description: updatedSeller.description || null,
          verificationStatus: updatedSeller.verificationStatus,
          rejectionReason: updatedSeller.rejectionReason || null,
          createdAt: updatedSeller.createdAt,
          updatedAt: updatedSeller.updatedAt,
        },
      },
    });
  } catch (error: any) {
    console.error('Update Seller Store Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update store information' });
  }
};

