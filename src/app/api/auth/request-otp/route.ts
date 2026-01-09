import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateOTP, saveOTP, sendOTP } from '@/lib/otp';
import { rateLimit, rateLimitConfigs } from '@/lib/rate-limiter';

const requestSchema = z.object({
  phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
});

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const validation = requestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, message: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { phoneNumber } = validation.data;

    // Rate limiting - 3 OTP requests per minute per phone number
    const rateLimitResult = rateLimit(`otp:${phoneNumber}`, rateLimitConfigs.otp);
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { 
          success: false, 
          message: `Too many OTP requests. Please try again in ${rateLimitResult.resetIn} seconds.` 
        },
        { status: 429 }
      );
    }

    // Generate OTP
    const otpCode = generateOTP();

    // Save OTP to database
    await saveOTP(phoneNumber, otpCode);

    // Send OTP via SMS
    const smsSent = await sendOTP(phoneNumber, otpCode);

    if (!smsSent) {
      return NextResponse.json(
        { success: false, message: 'Failed to send OTP. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully to your phone number.',
    });

  } catch (error) {
    console.error('Error in request-otp:', error);
    return NextResponse.json(
      { success: false, message: 'An error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
