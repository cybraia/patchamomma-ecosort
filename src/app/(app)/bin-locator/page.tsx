'use client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { List, MapPin, Navigation, Loader2 } from 'lucide-react';
import { APIProvider, Map, Marker, useMap } from '@vis.gl/react-google-maps';
import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface Place {
  place_id: string;
  name: string;
  vicinity: string;
  geometry: {
    location: {
      lat: () => number;
      lng: () => number;
    };
  };
}

const BENGALURU_COORDS = { lat: 13.0181595, lng: 77.575327 };

function MapFeatures() {
  const map = useMap();
  const [centers, setCenters] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!map) return;

    const findNearbyRecyclingCenters = (location: google.maps.LatLng) => {
      const placesService = new google.maps.places.PlacesService(map);
      const request: google.maps.places.PlaceSearchRequest = {
        location: location,
        radius: 10000, // 10km radius
        keyword: 'recycling center',
      };

      placesService.nearbySearch(request, (results, status) => {
        setLoading(false);
        if (status === google.maps.places.PlacesServiceStatus.OK && results) {
          setCenters(results as Place[]);
          if (results.length > 0) {
            const bounds = new google.maps.LatLngBounds();
            results.forEach(place => {
              if (place.geometry?.location) {
                bounds.extend(place.geometry.location);
              }
            });
            map.fitBounds(bounds);
          }
        } else if (status === google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
          setError("No recycling centers found near you. Showing default Bengaluru location.");
          map.setCenter(BENGALURU_COORDS);
          map.setZoom(11);
        } else {
          setError(`Failed to fetch recycling centers: ${status}.`);
          map.setCenter(BENGALURU_COORDS);
           map.setZoom(11);
        }
      });
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLocation = new google.maps.LatLng(
            position.coords.latitude,
            position.coords.longitude
          );
          map.setCenter(userLocation);
          findNearbyRecyclingCenters(userLocation);
        },
        (err) => {
          setError(`Geolocation error: ${err.message}. Defaulting to Bengaluru.`);
          const defaultLocation = new google.maps.LatLng(BENGALURU_COORDS.lat, BENGALURU_COORDS.lng);
          map.setCenter(defaultLocation);
          findNearbyRecyclingCenters(defaultLocation);
        }
      );
    } else {
      setError("Geolocation is not supported by your browser. Defaulting to Bengaluru.");
      const defaultLocation = new google.maps.LatLng(BENGALURU_COORDS.lat, BENGALURU_COORDS.lng);
      map.setCenter(defaultLocation);
      findNearbyRecyclingCenters(defaultLocation);
    }
  }, [map]);

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full">
      <Card className="flex-grow-[2] flex flex-col">
        <CardHeader>
          <CardTitle>Recycling Centers Nearby</CardTitle>
          <CardDescription>Map view of nearby recycling facilities.</CardDescription>
        </CardHeader>
        <CardContent className="flex-grow m-4 p-0 rounded-lg overflow-hidden relative">
          {/* The Map component is now in the parent */}
          {loading && (
            <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-10">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          )}
          {centers.map((center) => (
            <Marker
              key={center.place_id}
              position={{
                lat: center.geometry.location.lat(),
                lng: center.geometry.location.lng(),
              }}
              title={center.name}
            />
          ))}
        </CardContent>
      </Card>

      <Card className="flex-grow-[3]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <List />
            Center List
          </CardTitle>
          {error && (
             <Alert variant="destructive" className="mt-2">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
          )}
        </CardHeader>
        <CardContent className="space-y-4 max-h-[60vh] overflow-y-auto">
          {loading ? (
             <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin" />
             </div>
          ) : centers.length > 0 ? (
            centers.map((center) => (
              <div key={center.place_id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/20">
                <div className="flex items-start gap-4">
                  <div className="bg-primary/10 text-primary p-3 rounded-full">
                    <MapPin className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold">{center.name}</p>
                    <p className="text-sm text-muted-foreground">{center.vicinity}</p>
                  </div>
                </div>
                <Button asChild variant="outline" size="sm">
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${center.geometry.location.lat()},${center.geometry.location.lng()}`} target="_blank" rel="noopener noreferrer">
                    Directions
                    <Navigation className="ml-2 h-4 w-4" />
                  </a>
                </Button>
              </div>
            ))
          ) : (
             <p className="text-muted-foreground text-center">No results found.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function BinLocatorPage() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey || apiKey === "YOUR_API_KEY_HERE") {
    return (
      <div className="flex items-center justify-center h-full">
        <Card className="max-w-lg text-center">
          <CardHeader>
            <CardTitle>Google Maps API Key Missing</CardTitle>
          </CardHeader>
          <CardContent>
            <p>
              Please add your Google Maps API key to the `.env.local` file in the root of your project to see the map.
            </p>
            <code className="block w-full text-left mt-4 p-4 bg-muted rounded-md text-sm whitespace-pre-wrap">
              NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=YOUR_API_KEY_HERE
            </code>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-4">
      <h1 className="text-3xl font-bold font-headline">Bin Locator</h1>
      <APIProvider apiKey={apiKey} libraries={['places']}>
        <div className="flex-grow relative">
          <Map
            defaultCenter={BENGALURU_COORDS}
            defaultZoom={11}
            mapId="EcoSort_map"
            className="w-full h-full absolute top-0 left-0"
            gestureHandling={'greedy'}
            disableDefaultUI={true}
          >
           <MapFeatures />
          </Map>
        </div>
      </APIProvider>
    </div>
  );
}
