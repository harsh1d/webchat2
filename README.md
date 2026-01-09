# Production-Ready OTP Chat Website (Vercel Deployment)

A modern, serverless chat application built with Next.js 14, Firebase, and optimized for Vercel deployment. Features phone number authentication with OTP verification and real-time messaging.

## 🚀 Features

- **OTP Authentication**: Secure phone number-based authentication with 6-digit OTP codes
- **Real-time Messaging**: Instant message delivery using Firebase Realtime Database
- **Serverless Architecture**: Built for Vercel with Next.js API routes (no traditional server needed)
- **Type-Safe**: Full TypeScript implementation
- **Modern UI**: Beautiful, responsive interface with Tailwind CSS
- **Rate Limiting**: Built-in protection against abuse
- **Online Status**: Real-time user online/offline indicators
- **Read Receipts**: Message read status tracking
- **Production Ready**: Security headers, error handling, and optimizations included

## 📋 Prerequisites

- Node.js 18.17.0 or higher
- npm or yarn
- Firebase account (free tier works fine)
- Vercel account (free tier works fine)

## 🛠️ Setup Instructions

### 1. Install Dependencies

```bash
cd nextjs-chat
npm install
```

### 2. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project (or use existing)
3. Enable **Firestore Database** (Start in production mode)
4. Enable **Realtime Database** (Start in locked mode)
5. Set Realtime Database rules to:

```json
{
  "rules": {
    "messages": {
      "$conversationId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    }
  }
}
```

6. Set Firestore Security Rules to:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    match /conversations/{conversationId} {
      allow read, write: if request.auth != null;
    }
    
    match /otps/{phoneNumber} {
      allow read, write: if request.auth != null;
    }
  }
}
```

7. Go to Project Settings → General → Your apps → Add Web App
8. Copy the Firebase config (you'll need these values)

9. Go to Project Settings → Service Accounts → Generate New Private Key
10. Download the JSON file (you'll need values from this)

### 3. Environment Variables

Create `.env.local` file in `nextjs-chat/` directory:

```bash
# Firebase Client Config (from step 2.7 above)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key_here
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://your_project_id-default-rtdb.firebaseio.com

# Firebase Admin SDK (from service account JSON in step 2.9)
FIREBASE_ADMIN_PROJECT_ID=your_project_id
FIREBASE_ADMIN_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project_id.iam.gserviceaccount.com
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key here\n-----END PRIVATE KEY-----\n"

# JWT Secret (generate a random string)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# OTP Configuration
OTP_EXPIRY_MINUTES=5
OTP_LENGTH=6
OTP_MAX_ATTEMPTS=3

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=10
```

**Important Notes:**
- Replace all `your_*` placeholders with actual values from Firebase
- For `FIREBASE_ADMIN_PRIVATE_KEY`, copy the entire private key including `-----BEGIN/END PRIVATE KEY-----`
- Generate a strong random string for `JWT_SECRET` (at least 32 characters)

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📦 Deployment to Vercel

### Option 1: Vercel CLI (Recommended)

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Deploy:
```bash
cd nextjs-chat
vercel
```

3. Follow the prompts and add environment variables when asked

### Option 2: Vercel Dashboard

1. Push your code to GitHub/GitLab/Bitbucket
2. Go to [Vercel Dashboard](https://vercel.com/dashboard)
3. Click "New Project"
4. Import your repository
5. Configure:
   - **Framework Preset**: Next.js
   - **Root Directory**: `nextjs-chat`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
6. Add all environment variables from `.env.local`
7. Click "Deploy"

### Important Deployment Notes

- ⚠️ **Never commit `.env.local`** to version control
- ✅ Add all environment variables in Vercel Dashboard → Project → Settings → Environment Variables
- ✅ Vercel automatically handles Next.js deployments
- ✅ Your API routes become serverless functions automatically
- ✅ Firebase Realtime Database provides WebSocket alternative

## 📱 SMS Integration (Production)

The app currently uses **console logging** for OTP codes (development mode). For production, integrate a real SMS service:

### Option 1: Twilio

```typescript
// In src/lib/otp.ts, replace sendOTP function:
import twilio from 'twilio';

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

export async function sendOTP(phoneNumber: string, code: string): Promise<boolean> {
  try {
    await client.messages.create({
      body: `Your OTP code is ${code}. Valid for 5 minutes.`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phoneNumber,
    });
    return true;
  } catch (error) {
    console.error('Failed to send SMS:', error);
    return false;
  }
}
```

Add to `.env.local`:
```bash
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

### Option 2: AWS SNS

```typescript
import { SNS } from '@aws-sdk/client-sns';

const sns = new SNS({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export async function sendOTP(phoneNumber: string, code: string): Promise<boolean> {
  try {
    await sns.publish({
      Message: `Your OTP code is ${code}. Valid for 5 minutes.`,
      PhoneNumber: phoneNumber,
    });
    return true;
  } catch (error) {
    console.error('Failed to send SMS:', error);
    return false;
  }
}
```

## 🏗️ Project Structure

```
nextjs-chat/
├── src/
│   ├── app/
│   │   ├── api/              # Serverless API routes
│   │   │   ├── auth/         # Authentication endpoints
│   │   │   ├── messages/     # Messaging endpoints
│   │   │   └── users/        # User management
│   │   ├── chat/[userId]/    # Individual chat page
│   │   ├── chats/            # Conversations list
│   │   ├── verify/           # OTP verification page
│   │   ├── page.tsx          # Login page
│   │   ├── layout.tsx        # Root layout
│   │   └── globals.css       # Global styles
│   ├── lib/
│   │   ├── firebase.ts       # Firebase client config
│   │   ├── firebase-admin.ts # Firebase Admin SDK
│   │   ├── jwt.ts            # JWT utilities
│   │   ├── otp.ts            # OTP generation/verification
│   │   └── rate-limiter.ts   # Rate limiting
│   ├── contexts/
│   │   └── AuthContext.tsx   # Authentication context
│   ├── hooks/
│   │   ├── useMessages.ts    # Real-time messages hook
│   │   └── useConversations.ts # Conversations hook
│   ├── types/
│   │   └── index.ts          # TypeScript interfaces
│   └── middleware.ts         # Next.js middleware
├── package.json
├── next.config.js
├── tsconfig.json
├── tailwind.config.ts
└── vercel.json
```

## 🔒 Security Features

- ✅ HTTP-only cookies for JWT tokens
- ✅ Rate limiting on all sensitive endpoints
- ✅ OTP expiration (5 minutes)
- ✅ Maximum OTP attempts (3)
- ✅ Security headers (CSP, XSS protection)
- ✅ Input validation with Zod
- ✅ Firebase security rules
- ✅ CORS configuration

## 🧪 Testing

Test the application locally:

1. **Login Flow**:
   - Enter phone number (format: +1234567890)
   - Check console for OTP code (development mode)
   - Enter OTP to verify
   - Should redirect to /chats

2. **Messaging**:
   - Create multiple users with different phone numbers
   - Start conversations
   - Send messages
   - Verify real-time delivery
   - Check read receipts

3. **Rate Limiting**:
   - Try requesting multiple OTPs quickly (should be limited to 3/minute)

## 📊 API Endpoints

- `POST /api/auth/request-otp` - Request OTP code
- `POST /api/auth/verify-otp` - Verify OTP and login
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Check authentication status
- `GET /api/users` - List all users
- `GET /api/conversations` - Get user's conversations
- `POST /api/messages/send` - Send a message
- `POST /api/messages/[conversationId]/mark-read` - Mark messages as read

## 🐛 Troubleshooting

**Issue**: "Firebase not initialized" error
- **Solution**: Verify all Firebase environment variables are set correctly

**Issue**: OTP not received in production
- **Solution**: Implement real SMS service (Twilio/AWS SNS) as shown above

**Issue**: Messages not updating in real-time
- **Solution**: Check Firebase Realtime Database rules and ensure proper authentication

**Issue**: Vercel deployment fails
- **Solution**: Ensure `nextjs-chat` is set as root directory in Vercel settings

## 📝 License

MIT License - feel free to use this for personal or commercial projects.

## 🤝 Contributing

Contributions welcome! Feel free to open issues or submit pull requests.

## 🔗 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Firebase Documentation](https://firebase.google.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript](https://www.typescriptlang.org/docs)
