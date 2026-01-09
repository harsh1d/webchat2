import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { adminDb, adminRealtimeDb } from '@/lib/firebase-admin';
import { rateLimit, rateLimitConfigs } from '@/lib/rate-limiter';

const messageSchema = z.object({
  receiverId: z.string().min(1),
  content: z.string().min(1).max(5000),
  type: z.enum(['text', 'image', 'file']).optional().default('text'),
});

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user ID
    const senderId = request.headers.get('x-user-id');

    if (!senderId) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Rate limiting - 30 messages per minute per user
    const rateLimitResult = rateLimit(`message:${senderId}`, rateLimitConfigs.message);
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { 
          success: false, 
          message: `Too many messages. Please wait ${rateLimitResult.resetIn} seconds.` 
        },
        { status: 429 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validation = messageSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, message: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { receiverId, content, type } = validation.data;

    // Verify receiver exists
    const receiverDoc = await adminDb.collection('users').doc(receiverId).get();
    if (!receiverDoc.exists) {
      return NextResponse.json(
        { success: false, message: 'Receiver not found' },
        { status: 404 }
      );
    }

    // Create or get conversation ID (sorted user IDs for consistency)
    const conversationId = [senderId, receiverId].sort().join('_');

    // Create message in Realtime Database for real-time updates
    const messagesRef = adminRealtimeDb.ref(`messages/${conversationId}`);
    const newMessageRef = messagesRef.push();

    const messageData = {
      id: newMessageRef.key,
      conversationId,
      senderId,
      receiverId,
      content,
      type,
      timestamp: Date.now(),
      read: false,
    };

    await newMessageRef.set(messageData);

    // Update or create conversation in Firestore
    const conversationRef = adminDb.collection('conversations').doc(conversationId);
    const conversationDoc = await conversationRef.get();

    if (conversationDoc.exists) {
      // Update existing conversation
      const currentUnreadCount = conversationDoc.data()!.unreadCount || {};
      currentUnreadCount[receiverId] = (currentUnreadCount[receiverId] || 0) + 1;

      await conversationRef.update({
        lastMessage: {
          content,
          timestamp: Date.now(),
          senderId,
        },
        unreadCount: currentUnreadCount,
        updatedAt: Date.now(),
      });
    } else {
      // Create new conversation
      await conversationRef.set({
        id: conversationId,
        participants: [senderId, receiverId],
        lastMessage: {
          content,
          timestamp: Date.now(),
          senderId,
        },
        unreadCount: { [receiverId]: 1 },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Message sent successfully',
      data: messageData,
    });

  } catch (error) {
    console.error('Error sending message:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to send message' },
      { status: 500 }
    );
  }
}
