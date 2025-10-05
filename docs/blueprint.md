# **App Name**: EcoSort

## Core Features:

- User Authentication: Firebase Authentication to support anonymous, email/password sign-in and registration, with initial score setup. User data saved on firestore, and the score updates
- Photo Upload & Waste Classification: Upload photos via camera or gallery, prompt bin color selection, and classify waste using Gemini AI tool, updating user score (+10/-10) and storing score in Firestore
- Educational Articles: Fetch articles from Firestore, display in a list, and show a detailed view on selection.
- Bin Locator: Use Google Maps API to display a map centered on Bengaluru (lat: 13.0181595, lng: 77.575327) and display Recycling Centers.
- Issue Reporting: Upload image, get user location, display address using reverse geocoding, and submit to Firestore 'issues' collection. Redirect user to https://nammabengaluru.org.in/
- Leaderboard: Fetch and display users from 'leaderboard' collection sorted by score. Show current user's position.
- Profile Management: Allow editing display name, viewing current score, and sign out functionality.

## Style Guidelines:

- Primary color: Saturated indigo (#6366F1) for a modern and engaging feel.
- Background color: Very light gray (#F8FAFC) to provide a clean and airy interface.
- Accent color: Violet (#8B5CF6) for interactive elements and highlights to draw attention.
- Body and headline font: 'Inter', a grotesque-style sans-serif, for a neutral and modern look.
- Use Material Design icons to maintain consistency.
- Mobile-first, responsive design adapting to different screen sizes.
- Subtle animations for transitions and feedback to improve user experience.