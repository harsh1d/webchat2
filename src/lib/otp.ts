// OTP generation and verification utilities
import { adminDb } from './firebase-admin';

const OTP_EXPIRY = parseInt(process.env.OTP_EXPIRY_MINUTES || '5') * 60 * 1000;
const OTP_LENGTH = parseInt(process.env.OTP_LENGTH || '6');
const MAX_OTP_ATTEMPTS = parseInt(process.env.OTP_MAX_ATTEMPTS || '3');

export function generateOTP(): string {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < OTP_LENGTH; i++) {
    otp += digits[Math.floor(Math.random() * 10)];
  }
  return otp;
}

export async function saveOTP(phoneNumber: string, code: string): Promise<void> {
  const otpRef = adminDb.collection('otps').doc(phoneNumber);
  
  await otpRef.set({
    phoneNumber,
    code,
    expiresAt: Date.now() + OTP_EXPIRY,
    attempts: 0,
    createdAt: Date.now(),
  });
}

export async function verifyOTP(phoneNumber: string, code: string): Promise<{ valid: boolean; message: string }> {
  const otpRef = adminDb.collection('otps').doc(phoneNumber);
  const otpDoc = await otpRef.get();

  if (!otpDoc.exists) {
    return { valid: false, message: 'OTP not found. Please request a new one.' };
  }

  const otpData = otpDoc.data()!;

  // Check if OTP expired
  if (Date.now() > otpData.expiresAt) {
    await otpRef.delete();
    return { valid: false, message: 'OTP has expired. Please request a new one.' };
  }

  // Check max attempts
  if (otpData.attempts >= MAX_OTP_ATTEMPTS) {
    await otpRef.delete();
    return { valid: false, message: 'Maximum attempts exceeded. Please request a new OTP.' };
  }

  // Verify OTP code
  if (otpData.code !== code) {
    await otpRef.update({ attempts: otpData.attempts + 1 });
    return { valid: false, message: 'Invalid OTP code.' };
  }

  // OTP is valid, delete it
  await otpRef.delete();
  return { valid: true, message: 'OTP verified successfully.' };
}

export async function sendOTP(phoneNumber: string, code: string): Promise<boolean> {
  // Mock SMS sending (integrate with Twilio/AWS SNS in production)
  console.log(`📱 SMS to ${phoneNumber}: Your OTP is ${code}. Valid for ${OTP_EXPIRY / 60000} minutes.`);
  
  // In production, integrate with SMS gateway:
  // - Twilio: https://www.twilio.com/docs/sms
  // - AWS SNS: https://docs.aws.amazon.com/sns/
  // - Firebase Phone Auth: https://firebase.google.com/docs/auth/web/phone-auth
  
  return true;
}
