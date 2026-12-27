import dbConnect from '@/lib/db';
import Product from '@/models/Product';
import '@/models/Category';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('category');
    const excludeId = searchParams.get('exclude');
    
    if (!categoryId) {
        return NextResponse.json({ message: "Category ID required" }, { status: 400 });
    }

    // Find active products in the same category, excluding the current one
    const relatedProducts = await Product.find({
        category: categoryId,
        isActive: { $ne: false },
        _id: { $ne: excludeId }
    })
    .select('-description -reviews')
    .limit(4)
    .populate('category', 'name slug')
    .lean();

    return NextResponse.json(relatedProducts, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (error) {
    console.error("Error fetching related products:", error);
    return NextResponse.json({ message: "Server Error", error: error.message }, { status: 500 });
  }
}
