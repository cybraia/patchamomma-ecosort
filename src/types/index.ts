import type { GeoPoint, Timestamp as FirestoreTimestamp } from 'firebase/firestore';

export interface AppUser {
  uid: string;
  email: string | null;
  name?: string | null;
  score: number;
  createdAt: Date | FirestoreTimestamp;
}

export interface Article {
  id: string;
  title: string;
  shortDescription: string;
  longDescription: string;
  imageUrl: string;
}

export interface Issue {
  id: string;
  imageUrl: string;
  location: GeoPoint;
  timestamp: FirestoreTimestamp;
  userId: string;
  address?: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  rank: number;
}
