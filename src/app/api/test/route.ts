import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET() {
  try {
    // Test Firebase Admin connection
    const testRef = adminDb.collection('_test');
    await testRef.doc('test').set({
      timestamp: Date.now(),
      message: 'Firebase connection successful',
    });

    // Get all users
    const usersSnapshot = await adminDb.collection('users').get();
    const users = usersSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json({
      success: true,
      message: 'Firebase is connected',
      usersCount: users.length,
      users: users,
      env: {
        hasApiKey: !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        hasProjectId: !!process.env.FIREBASE_ADMIN_PROJECT_ID,
        hasPrivateKey: !!process.env.FIREBASE_ADMIN_PRIVATE_KEY,
        databaseUrl: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
      },
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message,
      stack: error.stack,
    }, { status: 500 });
  }
}
