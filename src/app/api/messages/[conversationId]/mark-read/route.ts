import { NextRequest, NextResponse } from 'next/server';
import { adminRealtimeDb } from '@/lib/firebase-admin';

export async function POST(
  request: NextRequest,
  { params }: { params: { conversationId: string } }
) {
  try {
    const conversationId = params.conversationId;
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Get all messages in conversation
    const messagesRef = adminRealtimeDb.ref(`messages/${conversationId}`);
    const snapshot = await messagesRef.once('value');
    const messages = snapshot.val();

    if (!messages) {
      return NextResponse.json({
        success: true,
        data: { updated: 0 },
      });
    }

    // Mark all messages sent to current user as read
    const updates: { [key: string]: any } = {};
    let updatedCount = 0;

    Object.entries(messages).forEach(([messageId, message]: [string, any]) => {
      if (message.receiverId === userId && !message.read) {
        updates[`${messageId}/read`] = true;
        updatedCount++;
      }
    });

    if (Object.keys(updates).length > 0) {
      await messagesRef.update(updates);
    }

    return NextResponse.json({
      success: true,
      data: { updated: updatedCount },
    });

  } catch (error) {
    console.error('Error marking messages as read:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to mark messages as read' },
      { status: 500 }
    );
  }
}
