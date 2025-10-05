import Image from 'next/image';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import type { Article } from '@/types';
import { collection, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { unstable_noStore as noStore } from 'next/cache';

async function getArticles(): Promise<Article[]> {
  noStore();
  const articlesCollection = collection(db, 'articles');
  const articlesSnapshot = await getDocs(articlesCollection);
  const articlesList = articlesSnapshot.docs.map(doc => ({
    id: doc.id,
    ...(doc.data() as Omit<Article, 'id'>),
  }));
  return articlesList;
}

export default async function EducationPage() {
  const articles = await getArticles();

  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold font-headline">Education Hub</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <Card key={article.id} className="flex flex-col overflow-hidden transition-transform hover:scale-105 hover:shadow-lg">
            <div className="relative h-48 w-full">
              <Image
                src={article.imageUrl}
                alt={article.title}
                fill
                objectFit="cover"
                data-ai-hint="recycling guide"
              />
            </div>
            <CardHeader>
              <CardTitle className="font-headline">{article.title}</CardTitle>
              <CardDescription>{article.shortDescription}</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow"></CardContent>
            <CardFooter>
              <Button asChild className="w-full">
                <Link href={`/education/${article.id}`}>
                  Read More <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
