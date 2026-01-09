import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Get all conversations for the current user
    const conversationsSnapshot = await adminDb.collection('conversations')
      .where('participants', 'array-contains', userId)
      .orderBy('updatedAt', 'desc')
      .limit(50)
      .get();

    const conversations = await Promise.all(
      conversationsSnapshot.docs.map(async (doc) => {
        const data = doc.data();
        
        // Get the other participant's info
        const otherParticipantId = data.participants.find((id: string) => id !== userId);
        const otherUserDoc = await adminDb.collection('users').doc(otherParticipantId).get();
        const otherUser = otherUserDoc.data();

        return {
          id: doc.id,
          participant: {
            id: otherParticipantId,
            phoneNumber: otherUser?.phoneNumber,
            displayName: otherUser?.displayName || otherUser?.phoneNumber,
            avatar: otherUser?.avatar,
            isOnline: otherUser?.isOnline || false,
            lastSeen: otherUser?.lastSeen,
          },
          lastMessage: data.lastMessage,
          unreadCount: data.unreadCount?.[userId] || 0,
          updatedAt: data.updatedAt,
        };
      })
    );

    return NextResponse.json({
      success: true,
      conversations,
    });

  } catch (error) {
    console.error('Error fetching conversations:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch conversations' },
      { status: 500 }
    );
  }
}
