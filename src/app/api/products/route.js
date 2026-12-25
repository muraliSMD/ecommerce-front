import dbConnect from '@/lib/db';
import Product from '@/models/Product';
import Category from '@/models/Category';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getFullUserFromRequest, isAdmin } from '@/lib/auth';
import logger from '@/lib/logger';

const escapeRegExp = (string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const sort = searchParams.get('sort') || 'newest';
    const search = searchParams.get('search');

    const page = Number(searchParams.get('page')) || 1;
    const limit = Number(searchParams.get('limit')) || 0; // 0 means all
    const skip = (page - 1) * limit;

    const colors = searchParams.get('colors');
    const sizes = searchParams.get('sizes');
    const minRating = searchParams.get('minRating');

    let filter = {};
    
    // Admin checking for disabled products visibility
    const isAdminFetch = searchParams.get('admin') === 'true';
    let isAdminUser = false;
    
    if (isAdminFetch) {
      const user = await getFullUserFromRequest(request);
      isAdminUser = !!user && isAdmin(user);
    }
    
    if (!isAdminUser) {
      filter.isActive = { $ne: false }; // Show only true or undefined (legacy)
    }
    if (category && category !== "All") {
        // 1. Check if it's a valid ObjectId
        if (category.match(/^[0-9a-fA-F]{24}$/)) {
            filter.category = category;
        } else {
            // 2. Try looking up by slug first, then name
            const escapedCategory = escapeRegExp(category);
            const catDoc = await Category.findOne({ 
              $or: [
                { slug: category },
                { name: { $regex: new RegExp(`^${escapedCategory}$`, 'i') } }
              ]
            });

            if (catDoc) {
                // Find all categories that are descendants of this category
                const descendants = await Category.find({ ancestors: catDoc._id });
                
                // Include the selected category and all its descendants in the filter
                const categoryIds = [catDoc._id, ...descendants.map(d => d._id)];
                
                filter.category = { $in: categoryIds };
            } else {
                 // Category not found
                 filter.category = null; 
            }
        }
    }
    if (search) {
        filter.name = { $regex: escapeRegExp(search), $options: "i" };
    }
    
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    // Advanced Filtering
    if (colors) {
        const colorArray = colors.split(',');
        const regexArray = colorArray.map(c => new RegExp(escapeRegExp(c), 'i'));
        filter.$or = filter.$or || [];
        filter.$or.push({
            $or: [
                { 'variants.color': { $in: regexArray } },
                { 'color': { $in: regexArray } }
            ]
        });
    }

    if (sizes) {
        const sizeArray = sizes.split(',');
        filter['variants.size'] = { $in: sizeArray.map(s => new RegExp(escapeRegExp(s), 'i')) };
    }

    if (minRating) {
        filter.averageRating = { $gte: Number(minRating) };
    }

    const isFeatured = searchParams.get('isFeatured');
    if (isFeatured === 'true') {
      filter.isFeatured = true;
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') sortOption = { price: 1 };
    if (sort === 'price_desc') sortOption = { price: -1 };
    if (sort === 'oldest') sortOption = { createdAt: 1 };

    let query = Product.find(filter).sort(sortOption);

    // Optimize: Return lean data for lists by default
    const type = searchParams.get('type');
    if (type !== 'detail') {
       query = query.select('-description -reviews');
    }
    
    if (limit > 0) {
      query = query.skip(skip).limit(limit);
    }
    
    // Use .lean() for performance since we don't need mongoose document checks here
    const products = await query.populate({ path: 'category', select: 'name slug', strictPopulate: false }).lean();
    
    return NextResponse.json(products, {
      headers: isAdminFetch
        ? { 'Cache-Control': 'no-store' }
        : { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
    });
  } catch (error) {
    logger.error("Failed to fetch products", { error: error.message, stack: error.stack });
    return NextResponse.json({ message: "Server Error", error: error.message }, { status: 500 });
  }
}

import { productSchema } from '@/lib/validations/product';

export async function POST(request) {
  try {
    await dbConnect();
    
    // Auth check
    const user = await getFullUserFromRequest(request);
    if (!isAdmin(user)) {
      return NextResponse.json({ message: "Access denied" }, { status: 403 });
    }

    const body = await request.json();
    const validation = productSchema.safeParse(body);
    
    if (!validation.success) {
        return NextResponse.json({ 
            message: "Validation failed", 
            errors: validation.error.format() 
        }, { status: 400 });
    }

    const validatedData = validation.data;
    
    // Generate slug from name or use provided
    let slug = validatedData.slug;
    if (!slug || slug.trim() === "") {
        slug = validatedData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    } else {
        slug = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    }
    
    // Check if slug exists and make unique if necessary
    let existingSlug = await Product.findOne({ slug });
    if (existingSlug) {
        slug = `${slug}-${Date.now()}`;
    }

    // Auto-generate SKU if not provided
    let sku = validatedData.sku;
    if (!sku || sku.trim() === "") {
        const prefix = validatedData.name.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'PROD');
        let isUnique = false;
        let attempts = 0;
        
        while (!isUnique && attempts < 10) {
            const random = Math.floor(1000 + Math.random() * 9000); // 4 digit random
            sku = `${prefix}-${random}`;
            const existingSku = await Product.findOne({ sku });
            if (!existingSku) {
                isUnique = true;
            }
            attempts++;
        }
    }
    
    const newProduct = new Product({ ...validatedData, slug, sku });
    const savedProduct = await newProduct.save();
    try { revalidatePath('/', 'layout'); revalidatePath('/shop'); } catch {}
    return NextResponse.json(savedProduct, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: "Bad request", error }, { status: 400 });
  }
}
