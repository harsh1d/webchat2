import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyOTP } from '@/lib/otp';
import { signToken } from '@/lib/jwt';
import { adminDb } from '@/lib/firebase-admin';
import { rateLimit, rateLimitConfigs } from '@/lib/rate-limiter';

const verifySchema = z.object({
  phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
  code: z.string().length(6, 'OTP must be 6 digits'),
});

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const validation = verifySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, message: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { phoneNumber, code } = validation.data;

    // Rate limiting - 10 verify attempts per 15 minutes per phone number
    const rateLimitResult = rateLimit(`verify:${phoneNumber}`, rateLimitConfigs.auth);
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { 
          success: false, 
          message: `Too many verification attempts. Please try again in ${Math.ceil(rateLimitResult.resetIn! / 60)} minutes.` 
        },
        { status: 429 }
      );
    }

    // Verify OTP
    const verification = await verifyOTP(phoneNumber, code);

    if (!verification.valid) {
      return NextResponse.json(
        { success: false, message: verification.message },
        { status: 400 }
      );
    }

    // Check if user exists, if not create new user
    const usersRef = adminDb.collection('users');
    const userQuery = await usersRef.where('phoneNumber', '==', phoneNumber).limit(1).get();

    let userId: string;
    let userData: any;

    if (userQuery.empty) {
      // Create new user
      const newUserRef = usersRef.doc();
      userId = newUserRef.id;
      userData = {
        id: userId,
        phoneNumber,
        displayName: phoneNumber,
        isOnline: true,
        lastSeen: Date.now(),
        createdAt: Date.now(),
      };
      await newUserRef.set(userData);
    } else {
      // Update existing user
      const userDoc = userQuery.docs[0];
      userId = userDoc.id;
      userData = userDoc.data();
      await userDoc.ref.update({
        isOnline: true,
        lastSeen: Date.now(),
      });
    }

    // Generate JWT token
    const token = await signToken({
      userId,
      phoneNumber,
    });

    // Create response with HTTP-only cookie
    const response = NextResponse.json({
      success: true,
      message: 'Authentication successful',
      user: {
        id: userId,
        phoneNumber: userData.phoneNumber,
        displayName: userData.displayName,
        avatar: userData.avatar,
        isOnline: true,
      },
    });

    // Set HTTP-only cookie with JWT token
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: '/',
    });

    return response;

  } catch (error) {
    console.error('Error in verify-otp:', error);
    return NextResponse.json(
      { success: false, message: 'An error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
