'use client';

import { useState, useRef, type ChangeEvent } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Loader2, Upload, CheckCircle, XCircle, Info, Trophy } from 'lucide-react';
import { classifyWasteFromPhoto } from '@/ai/flows/classify-waste-from-photo';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import Link from 'next/link';

type BinColor = 'green' | 'blue' | 'red';
type ResultState = {
  open: boolean;
  correct: boolean;
  wasteType: string;
  points: number;
};

const wasteTypeMapping: Record<string, string> = {
  green: 'Organic',
  blue: 'Recyclable',
  red: 'Hazardous/Non-recyclable',
  invalid: 'Not Waste',
};

export default function UploadPage() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageData, setImageData] = useState<string | null>(null);
  const [selectedBin, setSelectedBin] = useState<BinColor | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResultState>({
    open: false,
    correct: false,
    wasteType: '',
    points: 0,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, updateUserScore } = useAuth();
  const { toast } = useToast();

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        setImageData(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!imageData || !selectedBin) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please upload an image and select a bin color.',
      });
      return;
    }

    setLoading(true);
    try {
      const aiResult = await classifyWasteFromPhoto({
        photoDataUri: imageData,
        selectedColor: selectedBin,
      });

      const correctBin = aiResult.correctBin as BinColor | 'invalid';

      if (correctBin === 'invalid') {
        toast({
          variant: 'destructive',
          title: 'Invalid Image',
          description: 'The uploaded image does not appear to contain waste. Please try another image.',
        });
        setLoading(false);
        return;
      }
      
      const isCorrect = correctBin === selectedBin;
      const points = isCorrect ? 10 : -10;

      await updateUserScore(points);

      setResult({
        open: true,
        correct: isCorrect,
        wasteType: wasteTypeMapping[correctBin] || 'Unknown',
        points: points,
      });
    } catch (error) {
      console.error('Error classifying waste:', error);
      toast({
        variant: 'destructive',
        title: 'AI Classification Failed',
        description: 'Could not classify the waste. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setImagePreview(null);
    setImageData(null);
    setSelectedBin(null);
    if(fileInputRef.current) fileInputRef.current.value = '';
  };
  
  const handleResultDialogClose = () => {
    setResult({ ...result, open: false });
    resetForm();
  };

  return (
    <div className="container mx-auto py-4">
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl font-headline">Classify Your Waste</CardTitle>
          <CardDescription>Upload a photo of an item to learn how to dispose of it correctly and earn points!</CardDescription>
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 text-lg font-bold text-primary">
              <Trophy className="h-6 w-6" />
              <span>Your Score: {user?.score ?? 0}</span>
            </div>
            <Button asChild variant="link">
                <Link href="/leaderboard">View Leaderboard</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="waste-photo">1. Upload Photo</Label>
            <div className="relative flex justify-center items-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer hover:border-primary transition-colors" onClick={() => fileInputRef.current?.click()}>
              {imagePreview ? (
                <Image src={imagePreview} alt="Waste preview" layout="fill" objectFit="contain" className="rounded-lg" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <Upload className="h-10 w-10" />
                  <span className="font-medium">Click to upload or take a picture</span>
                </div>
              )}
              <input ref={fileInputRef} id="waste-photo" type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
            </div>
          </div>
          <div className="space-y-4">
            <Label>2. Select Bin Color</Label>
            <RadioGroup onValueChange={(value: BinColor) => setSelectedBin(value)} value={selectedBin ?? undefined} className="grid grid-cols-3 gap-4">
              {['green', 'blue', 'red'].map((color) => (
                <div key={color}>
                  <RadioGroupItem value={color} id={color} className="sr-only" />
                  <Label htmlFor={color} className={`flex flex-col items-center justify-center rounded-md border-2 p-4 cursor-pointer transition-all ${selectedBin === color ? 'border-primary ring-2 ring-primary' : ''}`}>
                    <div className={`w-12 h-12 rounded-full bg-${color}-500 mb-2 border-4 border-white shadow-md`} style={{backgroundColor: color}}></div>
                    <span className="font-bold capitalize">{color}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleSubmit} disabled={loading || !imagePreview || !selectedBin} className="w-full text-lg py-6">
            {loading ? (
              <Loader2 className="mr-2 h-6 w-6 animate-spin" />
            ) : (
              'Classify & Earn Points'
            )}
          </Button>
        </CardFooter>
      </Card>
      
      <AlertDialog open={result.open} onOpenChange={handleResultDialogClose}>
        <AlertDialogContent>
          <AlertDialogHeader className="items-center">
            {result.correct ? (
              <CheckCircle className="h-16 w-16 text-green-500 mb-2" />
            ) : (
              <XCircle className="h-16 w-16 text-red-500 mb-2" />
            )}
            <AlertDialogTitle className="text-2xl font-bold">
              {result.correct ? 'Correct!' : 'Incorrect!'}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center">
              The item was identified as: <strong className="text-primary">{result.wasteType}</strong>.
              <br />
              You {result.correct ? 'earned' : 'lost'} <strong className={result.correct ? 'text-green-500' : 'text-red-500'}>{Math.abs(result.points)} points</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={handleResultDialogClose} className="w-full">Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
