import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user ID from headers (set by middleware)
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Get current user data
    const userDoc = await adminDb.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    const currentUser = userDoc.data()!;

    // Get all users (simpler query without composite index requirement)
    const usersSnapshot = await adminDb.collection('users')
      .orderBy('lastSeen', 'desc')
      .limit(100)
      .get();

    // Filter out current user in code
    const users = usersSnapshot.docs
      .filter(doc => doc.id !== userId)
      .map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          phoneNumber: data.phoneNumber,
          displayName: data.displayName || data.phoneNumber,
          avatar: data.avatar,
          isOnline: data.isOnline || false,
          lastSeen: data.lastSeen,
        };
      });

    return NextResponse.json({
      success: true,
      users,
    });

  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}
