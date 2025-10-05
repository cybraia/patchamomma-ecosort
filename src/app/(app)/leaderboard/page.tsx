import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AppUser, LeaderboardEntry } from '@/types';
import { Crown, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { collection, getDocs, orderBy, limit, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { getAuth } from 'firebase/auth'; // We need a way to get current user on server
import { auth } from '@/lib/firebase';
import { unstable_noStore as noStore } from 'next/cache';


async function getLeaderboard(): Promise<{ rankedUsers: LeaderboardEntry[], currentUserEntry: LeaderboardEntry | null }> {
  noStore();
  // Note: This won't get the current user on the server without a session management solution.
  // We will simulate it by finding a user named 'You' if it exists, otherwise we'll have no current user.
  const leaderboardCollection = collection(db, 'leaderboard');
  const q = query(leaderboardCollection, orderBy('score', 'desc'));
  const leaderboardSnapshot = await getDocs(q);

  let currentUserEntry: LeaderboardEntry | null = null;
  // The current user from server-side auth is not easily available here
  // const currentUserId = auth.currentUser?.uid;

  const rankedUsers: LeaderboardEntry[] = leaderboardSnapshot.docs.map((doc, index) => {
    const user = doc.data() as Omit<AppUser, 'uid' | 'createdAt'> & {name: string};
    const entry = {
      id: doc.id,
      name: user.name || 'Anonymous User',
      score: user.score,
      rank: index + 1,
    };
    
    // This is a temporary workaround to show 'Your Position'
    // if (doc.id === currentUserId) {
    //   currentUserEntry = entry;
    // }
    return entry;
  });

  // Since we can't reliably get the current user, we'll leave currentUserEntry as null for now
  // on the server. The client-side could potentially fetch and display this.

  return { rankedUsers, currentUserEntry };
}

const getInitials = (name?: string | null) => {
    if (!name) return '..';
    const names = name.split(' ');
    if (names.length > 1) {
      return names[0][0] + names[names.length - 1][0];
    }
    return name.substring(0, 2);
  }

export default async function LeaderboardPage() {
  const { rankedUsers, currentUserEntry } = await getLeaderboard();

  const getRankColor = (rank: number) => {
    if (rank === 1) return 'text-amber-400';
    if (rank === 2) return 'text-slate-400';
    if (rank === 3) return 'text-amber-600';
    return 'text-muted-foreground';
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold font-headline">Leaderboard</h1>
      
      {currentUserEntry && (
        <Card className="bg-primary/10 border-primary">
          <CardHeader>
            <CardTitle>Your Position</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-xl font-semibold">
              <div className="flex items-center gap-4">
                <span className={cn('font-bold w-10 text-center text-2xl', getRankColor(currentUserEntry.rank))}>#{currentUserEntry.rank}</span>
                <span>{currentUserEntry.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className={getRankColor(currentUserEntry.rank)} />
                <span>{currentUserEntry.score} pts</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Top Players</CardTitle>
          <CardDescription>See who's leading the charge for a greener planet.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px] text-center">Rank</TableHead>
                <TableHead>Player</TableHead>
                <TableHead className="text-right">Score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rankedUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-bold text-center text-lg">
                    <span className={getRankColor(user.rank)}>{user.rank}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                            <AvatarImage src={`https://avatar.vercel.sh/${user.id}.png`} />
                            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{user.name}</span>
                        {user.rank === 1 && <Crown className="h-5 w-5 text-amber-400" />}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold">{user.score}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
