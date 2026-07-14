# SlideForge AI - Presentation & Slide Generator

SlideForge AI is a responsive full-stack web application designed to automatically convert Markdown content into professional-grade, styled presentation slides. Powered by the Gemini API, it provides intelligent visual prompt synthesis, automatic layout rendering, and beautiful inline AI artwork.

---

## 🚀 Key Features

*   **Markdown-to-Presentation Engine**: Input simple Markdown structures to generate beautiful slide decks in seconds.
*   **Markdown Importer & Drag-and-Drop**: Upload `.md` / `.txt` files directly or drag-and-drop them into a secure file parser to automatically generate fully-structured slide outlines in real-time.
*   **Gemini AI Art Injection**: Smartly detects and extracts image annotations to automatically synthesize custom generative visual artwork directly embedded in slides.
*   **Slide-Specific Image Captioning & Accessibility Metadata Editor**: A brand new addition enabling users to override or define custom image descriptions, alt text, and captions slide-by-slide. Fully synchronized to real-time previews and exported seamlessly to PowerPoint (.pptx) altText, PDF/HTML figure captions, Word documents, and text files.
*   **Interactive Design Themes**: Formatted in a gorgeous **Sleek Interface** design theme featuring rich contrast, smooth hover transitions, and robust flex/grid alignment.
*   **Fully Responsive Layout**: Built with a desktop-first precision and mobile-friendly adaptation via Tailwind CSS.
*   **Secure Authentication Suite**: Multi-user registration, secure login, and password reset supported by secure, salted PBKDF2 cryptography.
*   **Hybrid Cloud Database Engine**: Implements local database state management with automatic, zero-dependency synchronization to **Supabase** whenever cloud variables are active.

---

## 🛠️ Local Setup & Development

### 1. Prerequisites
Ensure you have the following installed on your machine:
*   [Node.js](https://nodejs.org/) (Version 18+ or 20+ recommended)
*   npm (packaged with Node.js)

### 2. Installation
Clone your workspace files or export the ZIP package, and run the following command in the project root directory:
```bash
npm install
```

### 3. Environment Variables
Copy the template `.env.example` file to `.env` in the root directory:
```bash
cp .env.example .env
```
Open `.env` and fill in your configurations:
*   `GEMINI_API_KEY`: Enter your Gemini AI key to enable automated text analysis and slide conceptualization.
*   `SUPABASE_URL` & `SUPABASE_ANON_KEY`: (Optional) Add your Supabase project credentials for instant cloud syncing.

### 4. Running the App locally
To start the full-stack server and watch client code changes in development:
```bash
npm run dev
```
The application will be accessible at [http://localhost:3000](http://localhost:3000).

### 5. Building for Production
To build the static React assets and compile the Express backend into a CJS-bundled package:
```bash
npm run build
```
To run the production build server locally:
```bash
npm run start
```

---

## 🗄️ Cloud Database Configuration

Our **Hybrid Database Adapter** provides seamless support for syncing with cloud databases out of the box.

### A. Supabase Integration Setup
To use Supabase, configure your `.env` credentials and execute the following SQL scripts in your Supabase **SQL Editor** to initialize the database tables:

```sql
-- Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE,
  email TEXT UNIQUE,
  "fullName" TEXT,
  "avatarUrl" TEXT,
  "subscriptionTier" TEXT,
  "presentationsCount" INTEGER DEFAULT 0,
  "imagesGenerated" INTEGER DEFAULT 0,
  "passwordHash" TEXT,
  "passwordSalt" TEXT,
  "resetToken" TEXT,
  "resetTokenExpiry" TEXT,
  "createdAt" TEXT,
  "updatedAt" TEXT
);

-- Presentations Table
CREATE TABLE IF NOT EXISTS presentations (
  id TEXT PRIMARY KEY,
  "userId" TEXT,
  title TEXT,
  "markdownContent" TEXT,
  "slideCount" INTEGER,
  "templateId" TEXT,
  "isPublic" INTEGER DEFAULT 0,
  status TEXT,
  metadata TEXT,
  "createdAt" TEXT,
  "updatedAt" TEXT
);

-- Generated Images Table
CREATE TABLE IF NOT EXISTS generated_images (
  id TEXT PRIMARY KEY,
  "userId" TEXT,
  "presentationId" TEXT,
  prompt TEXT,
  provider TEXT,
  "imageUrl" TEXT,
  resolution TEXT,
  "createdAt" TEXT
);

-- Subscriptions Table
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  "userId" TEXT,
  "stripeCustomerId" TEXT,
  "stripeSubscriptionId" TEXT,
  "planTier" TEXT,
  status TEXT,
  "currentPeriodStart" TEXT,
  "currentPeriodEnd" TEXT,
  "createdAt" TEXT
);

-- Analytics Events Table
CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  "userId" TEXT,
  "eventType" TEXT,
  "eventData" TEXT,
  "createdAt" TEXT
);
```
---

## 🚢 GitHub Repository Integration Steps

To add SlideForge to a new GitHub repository, follow these quick and easy steps:

1. **Initialize Git Repository locally**:
   ```bash
   git init
   ```
2. **Add Files and Create Initial Commit**:
   ```bash
   git add .
   git commit -m "feat: initial commit of SlideForge presentation generator with Supabase integration"
   ```
3. **Create a Remote Repository on GitHub**:
   * Navigate to [GitHub](https://github.com) and create a new repository (do not initialize with README or license).
4. **Link local repository and push**:
   ```bash
   git branch -M main
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/YOUR_REPO_NAME.git
   git push -u origin main
   ```

---

## 🚢 Cloud Deployment Guides

### A. Deploying to Google Cloud Platform (GCP) / Cloud Run (Recommended for Full-Stack)
Google Cloud Run is the perfect host for SlideForge because it executes the custom bundled Express API server and serves client assets seamlessly from a single container.

1. **Containerize the Application**: Ensure your project contains a standard Dockerfile (or buildpack setup) running Node.js.
2. **Submit to Google Artifact Registry**:
   ```bash
   gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/slideforge:latest
   ```
3. **Deploy Container to Cloud Run**:
   ```bash
   gcloud run deploy slideforge \
     --image gcr.io/YOUR_PROJECT_ID/slideforge:latest \
     --platform managed \
     --allow-unauthenticated \
     --port 3000 \
     --set-env-vars GEMINI_API_KEY="YOUR_GEMINI_KEY",SUPABASE_URL="YOUR_SUPABASE_URL",SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"
   ```

### B. Deploying to Vercel (Front-End SPA or Full-Stack Serverless)
To host the frontend visual slides as a serverless static site on Vercel:

1. **Connect Repository to Vercel**: Sign in to Vercel, select **Add New > Project**, and select your GitHub repository.
2. **Configure Build Settings**:
   * **Framework Preset**: Other / Vite
   * **Build Command**: `npm run build`
   * **Output Directory**: `dist`
3. **Environment Variables**:
   * Add any public parameters prefixed with `VITE_` (e.g., `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
   * *Note for Serverless Full-Stack*: If you want to port server.ts to Vercel serverless functions, create a `/api` folder with a Vercel-compatible router or keep the API hosted on an external server and point the client base URL to it.

### C. Deploying to Netlify (Front-End SPA)
To deploy the client application as a high-speed Single Page Application on Netlify:

1. **Import Project to Netlify**:
   * Sign in to the Netlify Dashboard.
   * Click **Add new site** and choose **Import an existing project** from GitHub.
2. **Configure Site Build Settings**:
   * **Build Command**: `npm run build`
   * **Publish Directory**: `dist`
3. **Handle SPA Routing Fallbacks**:
   * To prevent 404 errors when reloading the app on internal routes, create a file named `_redirects` inside your static assets directory or `dist` folder with the following content:
     ```text
     /*    /index.html   200
     ```
4. **Configure Environment Variables**:
   * Add your configuration parameters under **Site Settings > Environment variables**.

### D. Deploying to Virtual Private Servers (VPS - DigitalOcean, AWS EC2, Linode)
Deploy and run SlideForge on an Ubuntu VPS with PM2 and Nginx:

1. **Clone the repository on the server**:
   ```bash
   git clone https://github.com/YOUR_GITHUB_USERNAME/YOUR_REPO_NAME.git
   cd YOUR_REPO_NAME
   ```
2. **Install production dependencies**:
   ```bash
   npm install --omit=dev
   ```
3. **Install PM2 process manager**:
   ```bash
   npm install -g pm2
   ```
4. **Boot Up & Cluster the App**:
   ```bash
   pm2 start dist/server.cjs --name "slideforge"
   ```
5. **Configure Nginx Reverse Proxy**:
   Configure a virtual host configuration to route incoming port 80/443 traffic to port 3000:
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```


---

## 🔒 Security & Data Privacy Verification Tests

To prioritize security and absolute data privacy before going live, execute this detailed verification checklist.

### Test Case 1: Verification of Password Salt & Hash Cryptography
*   **Goal**: Ensure raw passwords are never stored in plaintext and that rainbow-table brute-forcing is mitigated.
*   **Action Checklist**:
    1.  Create a test user inside the signup route.
    2.  Open `/db.json` (or your Supabase database) and inspect the `profiles` table.
    3.  Verify the `passwordHash` field is a 128-character hexadecimal string.
    4.  Verify the `passwordSalt` field contains a randomized cryptographically secure sequence.
    5.  Assert that sending a plaintext password in the database queries fails directly.

### Test Case 2: Verification of Multi-tenant Isolation (Anti-Privilege Escalation)
*   **Goal**: Prevent any logged-in user from reading, modifying, or deleting another user's presentations via API query manipulations.
*   **Action Checklist**:
    1.  Create User A and User B.
    2.  Log in as User A and generate a presentation ID `pres_123`.
    3.  Log in as User B and attempt to access `/api/presentations/pres_123` via tools/Postman.
    4.  Assert that the API returns `404 Not Found` or `403 Forbidden` to User B.
    5.  Attempt to send a `PUT` or `DELETE` request to `/api/presentations/pres_123` authenticated as User B. Assert that the request is blocked and returns `403` or `404`.

### Test Case 3: Integrity Validation of Profile Endpoint Guard
*   **Goal**: Prevent unauthorized actors from pulling sensitive user details (e.g. emails, full names) without verified authentication tokens/headers.
*   **Action Checklist**:
    1.  Send a `GET` request to `/api/auth/profile/:id` with no `x-user-id` or standard header set.
    2.  Assert that the backend refuses access or redirects to a signup prompt.
    3.  Verify that `passwordHash` and `passwordSalt` fields are completely stripped from any returning JSON payloads on profile lookups.

### Test Case 4: API Key Injection Protection
*   **Goal**: Ensure your proprietary Gemini API key is never exposed to public frontend browser networks.
*   **Action Checklist**:
    1.  Load the SlideForge application in Google Chrome / Mozilla Firefox.
    2.  Open the **Network Tab** inside Browser DevTools.
    3.  Trigger an AI slide generation or image creation.
    4.  Examine the HTTP request payloads. Verify that no requests are sent directly to Google AI endpoints with your API key. All generative operations must run securely proxied behind `/api/ai/*` server-side endpoints.

### Test Case 5: Administrative Multi-Factor Auth (2FA) Gating
*   **Goal**: Verify that access to administrative stats and user controls remains locked behind authenticator verification.
*   **Action Checklist**:
    1.  Authenticate as an admin profile (e.g., username 'admin').
    2.  Open the Admin Dashboard. Observe that a 2FA Verification input is displayed.
    3.  Attempt to fetch administrative data from `/api/admin/metrics` with no 2FA session verification. Verify that the request fails or is blocked.
    4.  Submit an invalid TOTP code. Confirm the UI returns an appropriate error state.
    5.  Enter a valid bypass emergency code (`654321` or `123456`) and verify that access to user administration tables and system logs is unlocked.

### Test Case 6: Dynamic IP Whitelisting Validation
*   **Goal**: Ensure that when an IP whitelist is configured, non-whitelisted IP addresses are blocked from calling administrative route endpoints.
*   **Action Checklist**:
    1.  Verify that when the IP whitelist is empty, any client node can connect to admin endpoints.
    2.  Configure a single IP in the whitelist that does not match your active client IP (e.g. `10.0.0.99`).
    3.  Attempt to fetch the admin metrics dashboard from your machine.
    4.  Confirm that the Express server returns `403 Forbidden` and blocks the administrative API call.
    5.  Add your exact client IP to the whitelist and confirm that access is immediately restored.

### Test Case 7: Automated Content Moderation & Isolation
*   **Goal**: Verify that presentations containing flagged terms are isolated and restricted in real-time.
*   **Action Checklist**:
    1.  Create a new presentation outline with content containing a restricted keyword (e.g. `adult-bypass-spam` or standard unsafe markers).
    2.  Wait for auto-save to execute, or trigger a manual save.
    3.  Observe that the editor instantly displays an amber warning banner: **Content Moderation Flagged**.
    4.  Verify that this presentation's status is set to `flagged` inside the database.
    5.  Log in as Admin, enter the safety audit panel, and verify that the presentation is listed under Safety and Moderation Audit with corresponding triage actions (**Approve** or **Block**).

### Test Case 8: 15-Minute Inactivity Session Timeouts
*   **Goal**: Verify that user sessions are cleanly flushed after 15 minutes of inactivity to prevent physical terminal hijacking.
*   **Action Checklist**:
    1.  Sign in with any user account.
    2.  Allow the application to remain completely idle without moving the mouse, clicking, or pressing keys.
    3.  Mock or simulate a 15-minute time advancement in the browser, or wait for the timer to elapse.
    4.  Verify that the application automatically executes `handleLogout()`, clears active tokens from `localStorage`, returns the viewport to the landing page, and displays a secure timeout notice.

### Test Case 9: Markdown Import & Conversion Integrity Verification
*   **Goal**: Verify that uploaded `.md` files or pasted Markdown inputs are safely processed, mapped to slides split by `---`, and persisted securely without multi-tenant cross-talk.
*   **Action Checklist**:
    1.  Create a test user and log in.
    2.  Prepare a multi-slide Markdown payload split by the separator `---`.
    3.  Upload the `.md` file or paste it inside the "Convert MD" modal text area.
    4.  Assert that the backend parses the file correctly, creates a new presentation with correct slide counts, and limits database visibility to the authenticated creator.

### Test Case 10: Slide-Specific Accessibility Captions & Metadata Integrity
*   **Goal**: Ensure custom-defined image captions and screen-reader alt text are properly generated, synchronized, and successfully encoded in all document export streams.
*   **Action Checklist**:
    1.  Select or create a slide layout containing an image (e.g., `image-left` or `image-right`).
    2.  Open the **Slide-Specific Image Caption** collapsible panel under the slide viewport.
    3.  Enter a custom descriptive alt-text caption (e.g., "A modern infographic detailing machine learning network nodes").
    4.  Verify that the slide preview updates in real-time, showing the custom caption below the image and embedding it inside the `<img>` tag `alt` attribute.
    5.  Trigger a PowerPoint (.pptx) download and open/inspect the generated slides to ensure the image object contains the `altText` property matching the user's custom text.
    6.  Trigger a printable HTML/PDF export, and verify that the output renders the styling box andcaption text correctly.

