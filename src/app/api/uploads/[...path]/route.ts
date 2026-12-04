import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif'
};

type RouteContext = { params: Promise<{ path: string[] }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { path } = await params;
  if (!path.length || path.some((part) => part === '.' || part === '..' || part.includes('/') || part.includes('\\'))) {
    return new NextResponse('Not found', { status: 404 });
  }

  const uploadRoot = resolve(process.env.UPLOAD_DIR ?? `${process.cwd()}/storage/uploads`);
  const filePath = resolve(uploadRoot, ...path);
  if (!filePath.startsWith(`${uploadRoot}${sep}`)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const contentType = MIME_TYPES[extname(filePath).toLowerCase()];
  if (!contentType) return new NextResponse('Not found', { status: 404 });

  try {
    const file = await readFile(filePath);
    return new NextResponse(new Uint8Array(file), {
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(file.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
}
