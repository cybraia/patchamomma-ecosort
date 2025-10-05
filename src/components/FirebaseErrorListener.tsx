'use client';

import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

// This component is responsible for listening to Firestore permission errors
// and displaying them in a more user-friendly way during development.
export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handlePermissionError = (error: FirestorePermissionError) => {
      console.error(
        'Firestore Permission Error:',
        error.toDetailedString()
      );
      if (process.env.NODE_ENV === 'development') {
        // In development, we show a detailed toast.
        toast({
          variant: 'destructive',
          title: 'Firestore Security Rule Error',
          description: (
            <pre className="mt-2 w-full rounded-md bg-slate-950 p-4">
              <code className="text-white">{error.toDetailedString()}</code>
            </pre>
          ),
          duration: Infinity,
        });
      } else {
        // In production, we show a generic error.
        toast({
          variant: 'destructive',
          title: 'Uh oh! Something went wrong.',
          description: 'You do not have permission to perform this action.',
        });
      }
    };

    errorEmitter.on('permission-error', handlePermissionError);

    return () => {
      errorEmitter.off('permission-error', handlePermissionError);
    };
  }, [toast]);

  // This component does not render anything itself.
  return null;
}
