import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { getFullUserFromRequest } from '@/lib/auth';

// Add configuration to allow for larger payloads and longer execution on Vercel
export const maxDuration = 60; // 60 seconds
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    // Auth check
    const user = await getFullUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    // Configure Cloudinary inside function for Next.js lambda execution context
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_NAME || process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY || process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET || process.env.NEXT_PUBLIC_CLOUDINARY_API_SECRET,
    });

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file) {
      return NextResponse.json(
        { message: 'No file uploaded' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const isImage = typeof file.type === 'string' && file.type.startsWith('image/');

    // Upload to Cloudinary using a stream with automatic optimization for images
    const result = await new Promise((resolve, reject) => {
      const uploadOptions = {
        folder: 'ecommerce-products',
        resource_type: 'auto',
      };

      if (isImage) {
        uploadOptions.transformation = [
          { width: 2000, height: 2000, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' },
        ];
      }

      const uploadStream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      
      // End the stream with the file buffer
      uploadStream.end(buffer);
    });

    return NextResponse.json({ url: result.secure_url }, { status: 201 });
  } catch (error) {
    console.error('Upload error details:', error);
    return NextResponse.json(
      { message: 'Error uploading file to Cloudinary', details: error.message || error.toString() },
      { status: 500 }
    );
  }
}
