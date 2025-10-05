
'use client';

import { useState, useRef, type ChangeEvent, useEffect } from 'react';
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
import { Loader2, MapPin, ImageIcon, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { storage, db } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, GeoPoint, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '@/hooks/use-auth';
import Link from 'next/link';

export default function ReportWastePage() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [address, setAddress] = useState<string>('Fetching address...');
  const [loading, setLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setLocation({ lat: latitude, lon: longitude });
          // This is a mock reverse geocoding for display purposes.
          // A real app would use a service like Google's Geocoding API.
          setAddress(`Near ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
          setLocationError(null);
        },
        (error) => {
          setLocationError(`Error getting location: ${error.message}. Please enable location services.`);
          setAddress('Could not determine address.');
        }
      );
    } else {
      setLocationError('Geolocation is not supported by your browser.');
      setAddress('Could not determine address.');
    }
  }, []);

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const resetForm = () => {
    setImagePreview(null);
    setImageFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    if (!imageFile || !location) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please upload a photo and ensure location is enabled.',
      });
      return;
    }

    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: 'You must be logged in to report an issue.',
      });
      return;
    }

    setLoading(true);
    try {
      // 1. Upload image to Firebase Storage
      const storageRef = ref(storage, `issues/${Date.now()}_${imageFile.name}`);
      await uploadBytes(storageRef, imageFile);
      const imageUrl = await getDownloadURL(storageRef);

      // 2. Save issue data to Firestore
      await addDoc(collection(db, 'issues'), {
        imageUrl: imageUrl,
        location: new GeoPoint(location.lat, location.lon),
        timestamp: serverTimestamp(),
        userId: user.uid,
      });

      toast({
        title: 'Issue Reported',
        description: 'Thank you for helping keep our community clean!',
      });
      
      resetForm();

    } catch (error: any) {
      console.error("Error reporting issue:", error);
      toast({
        variant: 'destructive',
        title: 'Report Failed',
        description: error.message || 'Could not report the issue. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-4">
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl font-headline">Report Waste</CardTitle>
          <CardDescription>
            Spotted an issue like illegal dumping or an overflowing bin? Let us know.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>1. Location</Label>
            {locationError ? (
              <Alert variant="destructive">
                <AlertTitle>Location Error</AlertTitle>
                <AlertDescription>{locationError}</AlertDescription>
              </Alert>
            ) : (
            <Card className="bg-muted/50">
                <CardContent className="p-4 flex items-center gap-4">
                    <MapPin className="h-6 w-6 text-primary" />
                    <div>
                        <p className="font-semibold">{address}</p>
                        {location && <p className="text-sm text-muted-foreground">{`Lat: ${location.lat.toFixed(4)}, Lon: ${location.lon.toFixed(4)}`}</p>}
                    </div>
                </CardContent>
            </Card>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="issue-photo">2. Upload Photo</Label>
            <div className="relative flex justify-center items-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer hover:border-primary transition-colors" onClick={() => fileInputRef.current?.click()}>
              {imagePreview ? (
                <Image src={imagePreview} alt="Issue preview" layout="fill" objectFit="contain" className="rounded-lg" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <ImageIcon className="h-10 w-10" />
                  <span className="font-medium">Upload a photo of the issue</span>
                </div>
              )}
              <input ref={fileInputRef} id="issue-photo" type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex-col items-stretch gap-4">
          <Button onClick={handleSubmit} disabled={loading || !imagePreview || !location} className="w-full text-lg py-6">
            {loading ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : 'Submit Report'}
          </Button>
          <Button asChild variant="outline" className="w-full">
            <a href="https://bbmp.sahaaya.in/" target="_blank" rel="noopener noreferrer">
                Report to Namma Bengaluru website <ExternalLink className="ml-2 h-4 w-4" />
            </a>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
