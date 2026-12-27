import dbConnect from '@/lib/db';
import Product from '@/models/Product';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getFullUserFromRequest, isAdmin } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    
    let product;
    
    // Check if id is a valid ObjectId
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
        product = await Product.findById(id).populate({ path: 'category', select: 'name slug', strictPopulate: false }).lean();
    } 
    
    // If not found by ID or invalid ID, try slug
    if (!product) {
        product = await Product.findOne({ slug: id }).populate({ path: 'category', select: 'name slug', strictPopulate: false }).lean();
    }
    
    if (!product) {
      return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }
    
    const { searchParams } = new URL(request.url);
    const isAdminFetch = searchParams.get('admin') === 'true';
    let isAdminUser = false;
    
    if (isAdminFetch) {
      const user = await getFullUserFromRequest(request);
      isAdminUser = !!user && isAdmin(user);
    }
    
    // If the product is disabled and the user is not an admin, return 404
    if (product.isActive === false && !isAdminUser) {
        return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }
    
    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json({ message: "Server Error", error }, { status: 500 });
  }
}

import { productSchema } from '@/lib/validations/product';

export async function PUT(request, { params }) {
  try {
    await dbConnect();
    
    // Auth check
    const user = await getFullUserFromRequest(request);
    if (!isAdmin(user)) {
      return NextResponse.json({ message: "Access denied" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    
    const validation = productSchema.partial().safeParse(body);
    if (!validation.success) {
        return NextResponse.json({ 
            message: "Validation failed", 
            errors: validation.error.format() 
        }, { status: 400 });
    }

    const updateData = { ...validation.data };

    let product;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
        product = await Product.findById(id);
    }
    if (!product) {
        product = await Product.findOne({ slug: id });
    }

    if (!product) {
      return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }

    if (updateData.slug) {
        updateData.slug = updateData.slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
        const collision = await Product.findOne({ slug: updateData.slug, _id: { $ne: product._id } });
        if (collision) {
            updateData.slug = `${updateData.slug}-${Date.now()}`;
        }
    }

    if (updateData.sku) {
        const collision = await Product.findOne({ sku: updateData.sku, _id: { $ne: product._id } });
        if (collision) {
            return NextResponse.json({ message: "SKU already exists" }, { status: 400 });
        }
    }

    const updatedProduct = await Product.findByIdAndUpdate(product._id, updateData, { new: true }).lean();

    try {
      revalidatePath('/', 'layout');
      revalidatePath('/shop');
      if (updatedProduct?.slug) revalidatePath(`/product/${updatedProduct.slug}`);
    } catch {}

    return NextResponse.json(updatedProduct);
  } catch (error) {
    return NextResponse.json({ message: "Bad request", error }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  try {
    await dbConnect();

    // Auth check
    const user = await getFullUserFromRequest(request);
    if (!isAdmin(user)) {
      return NextResponse.json({ message: "Access denied" }, { status: 403 });
    }

    const { id } = await params;
    const deletedProduct = await Product.findByIdAndDelete(id);
    
    if (!deletedProduct) {
      return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }

    try {
      revalidatePath('/', 'layout');
      revalidatePath('/shop');
    } catch {}

    return NextResponse.json({ message: "Product deleted successfully" });
  } catch (error) {
    return NextResponse.json({ message: "Server Error", error }, { status: 500 });
  }
}
