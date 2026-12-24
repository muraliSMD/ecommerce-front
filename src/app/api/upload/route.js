import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { getFullUserFromRequest } from '@/lib/auth';

// Allow larger payloads and longer execution on serverless platforms
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const RASTER_IMAGE_EXT = /\.(jpe?g|png|webp|avif|heic|heif|bmp|tiff?|gif)$/i;

export async function POST(request) {
  try {
    // Auth check
    const user = await getFullUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    // Configure Cloudinary inside function for Next.js lambda execution context
    cloudinary.config({
      cloud_name:
        process.env.CLOUDINARY_NAME ||
        process.env.CLOUDINARY_CLOUD_NAME ||
        process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY || process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
      api_secret:
        process.env.CLOUDINARY_API_SECRET || process.env.NEXT_PUBLIC_CLOUDINARY_API_SECRET,
    });

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file) {
      return NextResponse.json({ message: 'No file uploaded' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const mimeType = typeof file.type === 'string' ? file.type.toLowerCase() : '';
    const fileName = typeof file.name === 'string' ? file.name : '';
    const isSvg = mimeType === 'image/svg+xml' || /\.svg$/i.test(fileName);
    const isVideo = mimeType.startsWith('video/');
    const isRasterImage =
      !isSvg &&
      !isVideo &&
      (mimeType.startsWith('image/') || RASTER_IMAGE_EXT.test(fileName));

    // Upload to Cloudinary — convert all raster images to compressed WebP at upload time
    const result = await new Promise((resolve, reject) => {
      const uploadOptions = {
        folder: 'ecommerce-products',
        resource_type: isVideo ? 'video' : isRasterImage ? 'image' : 'auto',
      };

      if (isRasterImage) {
        uploadOptions.format = 'webp';
        uploadOptions.transformation = [
          {
            width: 1600,
            height: 1600,
            crop: 'limit',
            quality: 'auto:good',
          },
        ];
      }

      const uploadStream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, uploadResult) => {
          if (error) reject(error);
          else resolve(uploadResult);
        }
      );

      uploadStream.end(buffer);
    });

    return NextResponse.json(
      {
        url: result.secure_url,
        format: result.format,
        bytes: result.bytes,
        width: result.width,
        height: result.height,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Upload error details:', error);
    return NextResponse.json(
      {
        message: 'Error uploading file to Cloudinary',
        details: error.message || error.toString(),
      },
      { status: 500 }
    );
  }
}
