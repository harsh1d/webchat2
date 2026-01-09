// TypeScript types and interfaces

export interface User {
  id: string;
  phoneNumber: string;
  displayName?: string;
  avatar?: string;
  isOnline: boolean;
  lastSeen: number;
  createdAt: number;
}

export interface OTP {
  phoneNumber: string;
  code: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: number;
  read: boolean;
  type: 'text' | 'image' | 'file';
}

export interface Conversation {
  id: string;
  participants: string[]; // Array of user IDs
  lastMessage?: {
    content: string;
    timestamp: number;
    senderId: string;
  };
  unreadCount: { [userId: string]: number };
  createdAt: number;
  updatedAt: number;
}

export interface TypingStatus {
  userId: string;
  conversationId: string;
  isTyping: boolean;
  timestamp: number;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user?: User;
  token?: string;
}

export interface ApiError {
  success: false;
  message: string;
  error?: string;
}
