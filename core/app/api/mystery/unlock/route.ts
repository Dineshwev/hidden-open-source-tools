import { NextResponse } from 'next/server';
import { AppError } from '@/lib/utils/appError';
import * as mysteryService from '@/lib/services/mystery.service.js';
import { getServerUser } from '@/lib/utils/authHelper';
import { getAdmin } from '@/lib/backend_lib/supabase-server';

export async function POST(req: Request) {
  try {
    const ANON_UUID = '00000000-0000-0000-0000-000000000000';
    let userId = ANON_UUID;

    // Verify Firebase token via lightweight Web Crypto helper
    const verifiedUser = await getServerUser(req);
    if (verifiedUser?.userId) {
      try {
        const firebaseUid = verifiedUser.userId;
        const supabase = getAdmin();

        // 1. Look up Supabase user by firebase_uid
        const { data: supabaseUser } = await supabase
          .from('users')
          .select('id')
          .eq('firebase_uid', firebaseUid)
          .single();

        const supabaseUserId = typeof supabaseUser?.id === 'string' ? supabaseUser.id : null;

        if (supabaseUserId) {
          userId = supabaseUserId;
        } else {
          // 2. If user not found, create new user
          const { data: newUser, error: insertError } = await supabase
            .from('users')
            .insert({
              firebase_uid: firebaseUid,
              username: `user_${firebaseUid.slice(0, 8)}`,
              email: verifiedUser.email || '',
              role: 'USER'
            })
            .select('id')
            .single();

          if (insertError) {
            console.error('[UNLOCK] Failed to create new user:', insertError.message);
            userId = ANON_UUID;
          } else {
            const newUserId = typeof newUser?.id === 'string' ? newUser.id : null;
            if (newUserId) {
              userId = newUserId;
            }
          }
        }
      } catch (firebaseError: any) {
        console.warn('[UNLOCK] User lookup failed, using anonymous:', firebaseError.message);
      }
    }

    // Call mystery service - passing true Supabase UUID
    const data = await mysteryService.unlockMysteryFile(userId);
    return NextResponse.json({ data }, { status: 200 });

  } catch (error: any) {
    console.error('[UNLOCK] Unexpected Failure:', error);

    if (error instanceof AppError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode || 500 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
