# Xevora — Social Network, Search & AI

Xevora is a social network web app wired to your Firebase project (`xevora-cf13b`) with:

- Google Sign-In & Email/Password Sign-Up / Login
- User Profiles (edit name, handle, bio, photo URL, location)
- Friend Requests (send, accept, decline, cancel, unfriend)
- Real-Time 1-on-1 Chat (Firestore `onSnapshot`)
- Posts Feed with Likes, Comments & Media URLs
- Vertical Reels Video Feed with Likes, Comments & Post Reel
- Community Q&A with Instant AI Answers & Member Replies
- Smart Web-Grounded Search Engine & Xevora AI Assistant

## 1. Firebase Console Setup (`xevora-cf13b`)

Open [Firebase Console](https://console.firebase.google.com/project/xevora-cf13b) and complete these 3 quick steps:

1. **Authentication -> Sign-in method**:
   - Enable **Google**
   - Enable **Email/Password**
2. **Authentication -> Settings -> Authorized domains**:
   - Add your live domain (for example, `your-username.github.io` or your Cloud Run / Render / Vercel domain).
3. **Firestore Database**:
   - Create a database (Production mode or Test mode).
   - Open the **Rules** tab and paste the contents of `firestore.rules` from this repository, then click **Publish**.

> Please review and tighten `firestore.rules` as needed before launching publicly.

## 2. Run Locally

```bash
npm install
npm run dev
```

Set `GEMINI_API_KEY` in `.env` for the `/api/ai/*` search, instant Q&A, and AI assistant routes.

## 3. GitHub & Deployment

- **GitHub Pages (static frontend)**: Run `npm run build` and deploy the `dist/` folder. Firebase Authentication, Firestore, Profiles, Friends, Chat, Posts, and Reels work directly from GitHub Pages.
- **Full-Stack Hosting (recommended for Search Engine & AI routes)**: Deploy the repository to a Node host (AI Studio Publish, Render, Railway, or Cloud Run) with `GEMINI_API_KEY` set as an environment variable, build command `npm run build`, and start command `npm start`.
