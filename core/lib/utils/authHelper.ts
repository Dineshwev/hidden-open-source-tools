import { NextResponse } from 'next/server';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

// Get verified Firebase user from request (Web Crypto / Cloudflare Workers compatible)
export async function getServerUser(req: Request) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    const idToken = authHeader.split(' ')[1];
    if (!idToken || idToken.startsWith('guest:')) {
      return null;
    }

    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!projectId) {
      throw new Error('NEXT_PUBLIC_FIREBASE_PROJECT_ID is not configured');
    }

    const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });

    if (!payload.sub) {
      return null;
    }

    return {
      userId: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      role: typeof payload.role === 'string' ? payload.role : 'USER',
    };
  } catch (err: any) {
    const message = String(err?.message || '');
    if (!message.includes('not configured')) {
      console.error('[AUTH] Firebase token verification failed:', message);
    }
    return null;
  }
}

// Check if user is admin
export async function getServerAdmin(req: Request) {
  const user = await getServerUser(req);
  if (!user) return null;

  // Check ADMIN_SECRET header as fallback for admin routes
  const adminSecret = req.headers.get('x-admin-secret');
  if (adminSecret === process.env.ADMIN_SECRET) {
    return { ...user, role: 'ADMIN' };
  }

  return null;
}

export function unauthorizedResponse() {
  return NextResponse.json(
    { error: 'Unauthorized' },
    { status: 401 }
  );
}

export function errorResponse(error: any) {
  const statusCode = error.statusCode || 500;
  return NextResponse.json(
    { error: error.message || 'Internal Server Error' },
    { status: statusCode }
  );
}
