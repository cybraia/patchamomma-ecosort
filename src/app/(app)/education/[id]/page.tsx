import Image from 'next/image';
import type { Article } from '@/types';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { unstable_noStore as noStore } from 'next/cache';

async function getArticle(id: string): Promise<Article | undefined> {
  noStore();
  const articleDoc = await getDoc(doc(db, 'articles', id));
  if (!articleDoc.exists()) {
    return undefined;
  }
  return { id: articleDoc.id, ...articleDoc.data() } as Article;
}

export default async function ArticleDetailPage({ params }: { params: { id: string } }) {
  const article = await getArticle(params.id);

  if (!article) {
    notFound();
  }

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <Button asChild variant="outline">
          <Link href="/education">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Articles
          </Link>
        </Button>
      </div>
      <Card className="w-full max-w-4xl mx-auto overflow-hidden">
        <CardHeader className="p-0">
          <div className="relative h-64 md:h-80 w-full">
            <Image
              src={article.imageUrl}
              alt={article.title}
              fill
              objectFit="cover"
              data-ai-hint="recycling guide"
            />
          </div>
          <div className="p-6">
            <CardTitle className="text-3xl md:text-4xl font-headline tracking-tight">
              {article.title}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-6 pt-0">
          <div className="prose max-w-none text-foreground/90">
             <p className="text-lg">{article.longDescription}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export async function generateStaticParams() {
  const articlesCollection = collection(db, 'articles');
  const articlesSnapshot = await getDocs(articlesCollection);
  return articlesSnapshot.docs.map((doc) => ({
    id: doc.id,
  }));
}
