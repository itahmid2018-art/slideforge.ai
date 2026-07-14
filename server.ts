import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import crypto from "crypto";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Database path
const DB_FILE = path.join(process.cwd(), "db.json");

// Password hashing & verification helper functions
function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return { hash, salt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const checkHash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return hash === checkHash;
}

// --- Cloud Sync / External DB Integration Helpers (Supabase Only) ---

async function syncToCloud(table: string, id: string, data: any) {
  // Supabase Sync via PostgREST REST API
  if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
    try {
      const url = `${process.env.SUPABASE_URL}/rest/v1/${table}`;
      const headers = {
        'apikey': process.env.SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      };
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        console.log(`[Supabase Sync] Deferred ${table}/${id}: ${response.status} ${response.statusText}`);
      } else {
        console.log(`[Supabase Sync] ${table}/${id} updated successfully.`);
      }
    } catch (err) {
      console.log(`[Supabase Sync] Connection deferred for ${table}/${id}`);
    }
  }
}

async function deleteFromCloud(table: string, id: string) {
  // Supabase Delete
  if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
    try {
      const url = `${process.env.SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`;
      const headers = {
        'apikey': process.env.SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`
      };
      await fetch(url, { method: 'DELETE', headers });
      console.log(`[Supabase Sync] Deleted ${table}/${id}`);
    } catch (err) {
      console.log(`[Supabase Sync] Delete deferred for ${table}/${id}`);
    }
  }
}

interface DBState {
  profiles: any[];
  presentations: any[];
  generated_images: any[];
  subscriptions: any[];
  analytics_events: any[];
  whitelisted_ips: string[];
}

class FallbackDatabase {
  public filePath: string;
  public state: DBState;

  constructor(filePath: string) {
    this.filePath = filePath;
    this.state = this.load();
  }

  private load(): DBState {
    try {
      if (fs.existsSync(this.filePath)) {
        const content = fs.readFileSync(this.filePath, "utf-8");
        const parsed = JSON.parse(content);
        return {
          profiles: parsed.profiles || [],
          presentations: parsed.presentations || [],
          generated_images: parsed.generated_images || [],
          subscriptions: parsed.subscriptions || [],
          analytics_events: parsed.analytics_events || [],
          whitelisted_ips: parsed.whitelisted_ips || []
        };
      }
    } catch (err) {
      console.error("Error loading db.json, using fresh state", err);
    }
    return {
      profiles: [],
      presentations: [],
      generated_images: [],
      subscriptions: [],
      analytics_events: [],
      whitelisted_ips: []
    };
  }

  public save(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), "utf-8");
    } catch (err) {
      console.error("Error saving db.json", err);
    }
  }

  async pullFromCloud(): Promise<void> {
    const tables = ["profiles", "presentations", "generated_images", "subscriptions", "analytics_events"];

    // Supabase Hydration
    if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
      console.log("[Cloud Database] Initializing sync from Supabase...");
      for (const table of tables) {
        try {
          const url = `${process.env.SUPABASE_URL}/rest/v1/${table}?select=*`;
          const headers = {
            'apikey': process.env.SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`
          };
          const res = await fetch(url, { headers });
          if (res.ok) {
            const rows: any[] = await res.json();
            if (rows && rows.length > 0) {
              const existingList = (this.state as any)[table] || [];
              const idMap = new Map(existingList.map((item: any) => [item.id, item]));
              for (const row of rows) {
                idMap.set(row.id, row);
              }
              (this.state as any)[table] = Array.from(idMap.values());
              console.log(`[Supabase Sync] Hydrated ${rows.length} records into '${table}'`);
            }
          }
        } catch (err) {
          console.log(`[Supabase Sync] Hydration deferred for table '${table}'`);
        }
      }
      this.save();
    }
  }

  async exec(sql: string): Promise<void> {
    // Schema creation is programmatic
  }

  async get(sql: string, params: any[] = []): Promise<any> {
    const cleanSql = sql.replace(/\s+/g, " ").trim().toLowerCase();

    if (cleanSql.includes("from profiles where username =")) {
      const username = params[0]?.toLowerCase().trim();
      return this.state.profiles.find(p => p.username?.toLowerCase() === username) || null;
    }
    if (cleanSql.includes("from profiles where email =")) {
      const email = params[0]?.toLowerCase().trim();
      return this.state.profiles.find(p => p.email?.toLowerCase() === email) || null;
    }
    if (cleanSql.includes("from presentations where userid = ?")) {
      const count = this.state.presentations.filter(p => p.userId === params[0]).length;
      return { count };
    }
    if (cleanSql.includes("from presentations where id = ? and userid = ?")) {
      const id = params[0];
      const userId = params[1];
      return this.state.presentations.find(p => p.id === id && p.userId === userId) || null;
    }
    if (cleanSql.includes("from presentations where id = ?")) {
      const id = params[0];
      return this.state.presentations.find(p => p.id === id) || null;
    }
    if (cleanSql.includes("from profiles where id = ?")) {
      const id = params[0];
      return this.state.profiles.find(p => p.id === id) || null;
    }
    if (cleanSql.includes("from profiles where subscriptiontier = 'premium'")) {
      const count = this.state.profiles.filter(p => p.subscriptionTier === 'premium').length;
      return { count };
    }
    if (cleanSql.includes("from profiles where subscriptiontier = 'enterprise'")) {
      const count = this.state.profiles.filter(p => p.subscriptionTier === 'enterprise').length;
      return { count };
    }
    if (cleanSql.includes("from profiles where subscriptiontier = 'free'")) {
      const count = this.state.profiles.filter(p => p.subscriptionTier === 'free').length;
      return { count };
    }
    if (cleanSql.includes("count(*) as count from presentations")) {
      return { count: this.state.presentations.length };
    }
    if (cleanSql.includes("count(*) as count from profiles")) {
      return { count: this.state.profiles.length };
    }
    if (cleanSql.includes("count(*) as count from generated_images")) {
      return { count: this.state.generated_images.length };
    }

    return null;
  }

  async all(sql: string, params: any[] = []): Promise<any[]> {
    const cleanSql = sql.replace(/\s+/g, " ").trim().toLowerCase();

    if (cleanSql.includes("presentations") && cleanSql.includes("userid = ? or ispublic = 1")) {
      const userId = params[0];
      return [...this.state.presentations]
        .filter(p => p.userId === userId || p.isPublic === 1 || p.isPublic === true)
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    }
    if (cleanSql.includes("generated_images") && cleanSql.includes("userid = ?")) {
      const userId = params[0];
      return [...this.state.generated_images]
        .filter(img => img.userId === userId)
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    }
    if (cleanSql.includes("profiles") && cleanSql.includes("order by createdat desc")) {
      return [...this.state.profiles]
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    }
    if (cleanSql.includes("profiles") && cleanSql.includes("group by day")) {
      const groups: Record<string, number> = {};
      this.state.profiles.forEach(p => {
        const day = p.createdAt ? p.createdAt.substring(0, 10) : "2026-07-13";
        groups[day] = (groups[day] || 0) + 1;
      });
      return Object.entries(groups).map(([day, count]) => ({ day, count }));
    }
    if (cleanSql.includes("presentations") && cleanSql.includes("group by day")) {
      const groups: Record<string, number> = {};
      this.state.presentations.forEach(p => {
        const day = p.createdAt ? p.createdAt.substring(0, 10) : "2026-07-13";
        groups[day] = (groups[day] || 0) + 1;
      });
      return Object.entries(groups).map(([day, count]) => ({ day, count }));
    }

    return [];
  }

  async run(sql: string, params: any[] = []): Promise<{ lastID?: any, changes?: number }> {
    const cleanSql = sql.replace(/\s+/g, " ").trim().toLowerCase();

    if (cleanSql.includes("insert into profiles")) {
      const [id, username, email, fullName, avatarUrl, subscriptionTier, presentationsCount, imagesGenerated, passwordHash, passwordSalt, createdAt, updatedAt] = params;
      this.state.profiles = this.state.profiles.filter(p => p.id !== id && p.username?.toLowerCase() !== username?.toLowerCase());
      const newProfile = {
        id,
        username: username?.toLowerCase(),
        email: email?.toLowerCase(),
        fullName,
        avatarUrl,
        subscriptionTier,
        presentationsCount: presentationsCount || 0,
        imagesGenerated: imagesGenerated || 0,
        passwordHash,
        passwordSalt,
        createdAt: createdAt || new Date().toISOString(),
        updatedAt: updatedAt || new Date().toISOString()
      };
      this.state.profiles.push(newProfile);
      this.save();
      syncToCloud("profiles", id, newProfile);
      return { lastID: id, changes: 1 };
    }

    if (cleanSql.includes("insert into presentations")) {
      const [id, userId, title, markdownContent, slideCount, templateId, isPublic, status, metadata, createdAt, updatedAt] = params;
      this.state.presentations = this.state.presentations.filter(p => p.id !== id);
      const newPres = {
        id,
        userId,
        title,
        markdownContent,
        slideCount,
        templateId,
        isPublic: isPublic === 1 || isPublic === true ? 1 : 0,
        status,
        metadata: typeof metadata === "string" ? metadata : JSON.stringify(metadata),
        createdAt: createdAt || new Date().toISOString(),
        updatedAt: updatedAt || new Date().toISOString()
      };
      this.state.presentations.push(newPres);
      this.save();
      syncToCloud("presentations", id, newPres);
      return { lastID: id, changes: 1 };
    }

    if (cleanSql.includes("insert into generated_images")) {
      const [id, userId, presentationId, prompt, provider, imageUrl, resolution, createdAt] = params;
      this.state.generated_images = this.state.generated_images.filter(img => img.id !== id);
      const newImg = {
        id,
        userId,
        presentationId,
        prompt,
        provider,
        imageUrl,
        resolution,
        createdAt: createdAt || new Date().toISOString()
      };
      this.state.generated_images.push(newImg);
      this.save();
      syncToCloud("generated_images", id, newImg);
      return { lastID: id, changes: 1 };
    }

    if (cleanSql.includes("insert into subscriptions")) {
      const [id, userId, stripeCustomerId, stripeSubscriptionId, planTier, status, currentPeriodStart, currentPeriodEnd, createdAt] = params;
      this.state.subscriptions = this.state.subscriptions.filter(s => s.id !== id);
      const newSub = {
        id,
        userId,
        stripeCustomerId,
        stripeSubscriptionId,
        planTier,
        status,
        currentPeriodStart,
        currentPeriodEnd,
        createdAt: createdAt || new Date().toISOString()
      };
      this.state.subscriptions.push(newSub);
      this.save();
      syncToCloud("subscriptions", id, newSub);
      return { lastID: id, changes: 1 };
    }

    if (cleanSql.includes("insert into analytics_events")) {
      const [id, userId, eventType, eventData, createdAt] = params;
      this.state.analytics_events = this.state.analytics_events.filter(e => e.id !== id);
      const newEvt = {
        id,
        userId,
        eventType,
        eventData: typeof eventData === "string" ? eventData : JSON.stringify(eventData),
        createdAt: createdAt || new Date().toISOString()
      };
      this.state.analytics_events.push(newEvt);
      this.save();
      syncToCloud("analytics_events", id, newEvt);
      return { lastID: id, changes: 1 };
    }

    if (cleanSql.includes("update profiles") && cleanSql.includes("resettoken")) {
      const [resetToken, resetTokenExpiry, id] = params;
      const p = this.state.profiles.find(p => p.id === id);
      if (p) {
        p.resetToken = resetToken;
        p.resetTokenExpiry = resetTokenExpiry;
        this.save();
        syncToCloud("profiles", id, p);
        return { changes: 1 };
      }
      return { changes: 0 };
    }

    if (cleanSql.includes("update profiles") && cleanSql.includes("passwordhash")) {
      const [passwordHash, passwordSalt, updatedAt, id] = params;
      const p = this.state.profiles.find(p => p.id === id);
      if (p) {
        p.passwordHash = passwordHash;
        p.passwordSalt = passwordSalt;
        p.resetToken = null;
        p.resetTokenExpiry = null;
        p.updatedAt = updatedAt || new Date().toISOString();
        this.save();
        syncToCloud("profiles", id, p);
        return { changes: 1 };
      }
      return { changes: 0 };
    }

    if (cleanSql.includes("update presentations") && cleanSql.includes("title =")) {
      const [title, markdownContent, templateId, isPublic, slideCount, updatedAt, status, metadata, id, userId] = params;
      const pres = this.state.presentations.find(p => p.id === id && p.userId === userId);
      if (pres) {
        pres.title = title;
        pres.markdownContent = markdownContent;
        pres.templateId = templateId;
        pres.isPublic = isPublic === 1 || isPublic === true ? 1 : 0;
        pres.slideCount = slideCount;
        pres.updatedAt = updatedAt || new Date().toISOString();
        if (status !== undefined) pres.status = status;
        if (metadata !== undefined) pres.metadata = metadata;
        this.save();
        syncToCloud("presentations", id, pres);
        return { changes: 1 };
      }
      return { changes: 0 };
    }

    if (cleanSql.includes("update profiles") && cleanSql.includes("presentationscount")) {
      const [presentationsCount, updatedAt, id] = params;
      const p = this.state.profiles.find(p => p.id === id);
      if (p) {
        p.presentationsCount = presentationsCount;
        p.updatedAt = updatedAt || new Date().toISOString();
        this.save();
        syncToCloud("profiles", id, p);
        return { changes: 1 };
      }
      return { changes: 0 };
    }

    if (cleanSql.includes("update profiles") && cleanSql.includes("imagesgenerated")) {
      const [imagesGenerated, updatedAt, id] = params;
      const p = this.state.profiles.find(p => p.id === id);
      if (p) {
        p.imagesGenerated = imagesGenerated;
        p.updatedAt = updatedAt || new Date().toISOString();
        this.save();
        syncToCloud("profiles", id, p);
        return { changes: 1 };
      }
      return { changes: 0 };
    }

    if (cleanSql.includes("update subscriptions") && cleanSql.includes("status =")) {
      const [status, userId] = params;
      const sub = this.state.subscriptions.find(s => s.userId === userId);
      if (sub) {
        sub.status = status;
        this.save();
        syncToCloud("subscriptions", sub.id, sub);
        return { changes: 1 };
      }
      return { changes: 0 };
    }

    if (cleanSql.includes("update profiles") && cleanSql.includes("subscriptiontier")) {
      const [subscriptionTier, updatedAt, id] = params;
      const p = this.state.profiles.find(p => p.id === id);
      if (p) {
        p.subscriptionTier = subscriptionTier;
        p.updatedAt = updatedAt || new Date().toISOString();
        this.save();
        syncToCloud("profiles", id, p);
        return { changes: 1 };
      }
      return { changes: 0 };
    }

    if (cleanSql.includes("delete from presentations")) {
      const [id, userId] = params;
      const initialLength = this.state.presentations.length;
      this.state.presentations = this.state.presentations.filter(p => !(p.id === id && p.userId === userId));
      this.save();
      deleteFromCloud("presentations", id);
      return { changes: initialLength - this.state.presentations.length };
    }

    if (cleanSql.includes("delete from subscriptions")) {
      const [userId] = params;
      const initialLength = this.state.subscriptions.length;
      const subsToDelete = this.state.subscriptions.filter(s => s.userId === userId);
      this.state.subscriptions = this.state.subscriptions.filter(s => s.userId !== userId);
      this.save();
      for (const sub of subsToDelete) {
        deleteFromCloud("subscriptions", sub.id);
      }
      return { changes: initialLength - this.state.subscriptions.length };
    }

    return { changes: 0 };
  }
}

// Database Connection Singleton/Init
let dbInstance: FallbackDatabase | null = null;

async function getDB(): Promise<FallbackDatabase> {
  if (!dbInstance) {
    dbInstance = new FallbackDatabase(DB_FILE);

    // Create Schema
    await dbInstance.exec(`
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE,
        email TEXT UNIQUE,
        fullName TEXT,
        avatarUrl TEXT,
        subscriptionTier TEXT,
        presentationsCount INTEGER DEFAULT 0,
        imagesGenerated INTEGER DEFAULT 0,
        passwordHash TEXT,
        passwordSalt TEXT,
        resetToken TEXT,
        resetTokenExpiry TEXT,
        createdAt TEXT,
        updatedAt TEXT
      );

      CREATE TABLE IF NOT EXISTS presentations (
        id TEXT PRIMARY KEY,
        userId TEXT,
        title TEXT,
        markdownContent TEXT,
        slideCount INTEGER,
        templateId TEXT,
        isPublic INTEGER DEFAULT 0,
        status TEXT,
        metadata TEXT,
        createdAt TEXT,
        updatedAt TEXT
      );

      CREATE TABLE IF NOT EXISTS generated_images (
        id TEXT PRIMARY KEY,
        userId TEXT,
        presentationId TEXT,
        prompt TEXT,
        provider TEXT,
        imageUrl TEXT,
        resolution TEXT,
        createdAt TEXT
      );

      CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        userId TEXT,
        stripeCustomerId TEXT,
        stripeSubscriptionId TEXT,
        planTier TEXT,
        status TEXT,
        currentPeriodStart TEXT,
        currentPeriodEnd TEXT,
        createdAt TEXT
      );

      CREATE TABLE IF NOT EXISTS analytics_events (
        id TEXT PRIMARY KEY,
        userId TEXT,
        eventType TEXT,
        eventData TEXT,
        createdAt TEXT
      );
    `);

    // Pull existing data from Supabase cloud database if configured
    try {
      await dbInstance.pullFromCloud();
    } catch (err) {
      console.error("[getDB] Failed to synchronize cloud database on startup:", err);
    }

    // Seed Demo Users if they do not exist
    const adminExists = await dbInstance.get("SELECT * FROM profiles WHERE username = ?", ["admin"]);
    if (!adminExists) {
      const adminPass = hashPassword("demo123");
      await dbInstance.run(`
        INSERT INTO profiles (
          id, username, email, fullName, avatarUrl, subscriptionTier, presentationsCount, imagesGenerated, passwordHash, passwordSalt, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        "admin-user",
        "admin",
        "admin@slideforge.ai",
        "System Admin",
        "https://api.dicebear.com/7.x/bottts/svg?seed=admin",
        "enterprise",
        5,
        12,
        adminPass.hash,
        adminPass.salt,
        new Date().toISOString(),
        new Date().toISOString()
      ]);
    }

    const freeExists = await dbInstance.get("SELECT * FROM profiles WHERE username = ?", ["free"]);
    if (!freeExists) {
      const freePass = hashPassword("demo123");
      await dbInstance.run(`
        INSERT INTO profiles (
          id, username, email, fullName, avatarUrl, subscriptionTier, presentationsCount, imagesGenerated, passwordHash, passwordSalt, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        "free-user",
        "free",
        "free@slideforge.ai",
        "Free Explorer",
        "https://api.dicebear.com/7.x/bottts/svg?seed=free",
        "free",
        1,
        2,
        freePass.hash,
        freePass.salt,
        new Date().toISOString(),
        new Date().toISOString()
      ]);
    }

    // Insert sample presentation if table is empty
    const presCount = await dbInstance.get("SELECT COUNT(*) as count FROM presentations");
    if (presCount.count === 0) {
      await dbInstance.run(`
        INSERT INTO presentations (
          id, userId, title, markdownContent, slideCount, templateId, isPublic, status, metadata, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        "sample-presentation-1",
        "free-user",
        "Introduction to SlideForge AI",
        `# SlideForge AI
Convert Markdown to Professional Presentations with AI images.

---

## Why SlideForge?
- **Speed**: Write in markdown, export in seconds
- **AI Art**: Automated image prompt synthesis and beautiful inline graphics
- **Zero Effort**: Consistent layouts and template options

---

## Dynamic Slide Types
Use lists, tables, code snippets, or quotes.

| Feature | SlideForge AI | Manual PowerPoint |
| :--- | :---: | :---: |
| Creation Time | < 1 minute | Hours |
| Layout Tuning | Automatic | Tedious |
| AI Imagery | Integrated | Copy-Paste |

---

## Code Highlight Slide
Easily embed responsive blocks of code.
\`\`\`javascript
// Easy PowerPoint generation
import pptx from 'pptxgenjs';
let pres = new pptx();
let slide = pres.addSlide();
slide.addText("Hello World!", { x:1.5, y:1.5 });
pres.writeFile();
\`\`\`

---

## Stunning AI Images
Our AI analyzes your slide text, creates concepts, and fetches graphics.
<!-- image: A futuristic canvas showing artificial intelligence nodes connecting to sleek graphic design templates, ultra-modern flat design style -->`,
        5,
        "corporate-blue",
        1, // isPublic
        "draft",
        "{}",
        new Date().toISOString(),
        new Date().toISOString()
      ]);
    }
  }
  return dbInstance;
}

// Initialize Gemini SDK with telemetry User-Agent header
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    })
  : null;

// Logger / Analytics tracking middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", async () => {
    const duration = Date.now() - start;
    const userId = req.headers["x-user-id"] || "anonymous";
    if (req.url.startsWith("/api") && userId !== "anonymous") {
      try {
        const localDb = await getDB();
        await localDb.run(`
          INSERT INTO analytics_events (id, userId, eventType, eventData, createdAt)
          VALUES (?, ?, ?, ?, ?)
        `, [
          "evt_" + Math.random().toString(36).substr(2, 9),
          String(userId),
          "api_call",
          JSON.stringify({ url: req.url, method: req.method, durationMs: duration, status: res.statusCode }),
          new Date().toISOString()
        ]);
      } catch (err) {
        console.error("Failed to log analytics event", err);
      }
    }
  });
  next();
});

// Authentication Routes

// Sign Up / Register
app.post("/api/auth/signup", async (req, res) => {
  const { username, email, fullName, password, subscriptionTier } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: "Username, email, and password are required." });
  }

  try {
    const localDb = await getDB();
    
    // Check if username already exists
    const existingUsername = await localDb.get("SELECT * FROM profiles WHERE username = ?", [username]);
    if (existingUsername) {
      return res.status(400).json({ error: "Username already taken." });
    }

    // Check if email already exists
    const existingEmail = await localDb.get("SELECT * FROM profiles WHERE email = ?", [email]);
    if (existingEmail) {
      return res.status(400).json({ error: "An account with this email already exists." });
    }

    // Secure Hashing and Salting of password
    const { hash, salt } = hashPassword(password);

    const newProfile = {
      id: "usr_" + Math.random().toString(36).substr(2, 9),
      username: username.toLowerCase().trim(),
      email: email.toLowerCase().trim(),
      fullName: fullName || username,
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${username}`,
      subscriptionTier: subscriptionTier || "free",
      presentationsCount: 0,
      imagesGenerated: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await localDb.run(`
      INSERT INTO profiles (
        id, username, email, fullName, avatarUrl, subscriptionTier, presentationsCount, imagesGenerated, passwordHash, passwordSalt, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      newProfile.id,
      newProfile.username,
      newProfile.email,
      newProfile.fullName,
      newProfile.avatarUrl,
      newProfile.subscriptionTier,
      newProfile.presentationsCount,
      newProfile.imagesGenerated,
      hash,
      salt,
      newProfile.createdAt,
      newProfile.updatedAt
    ]);

    res.json({ user: newProfile });
  } catch (err: any) {
    console.error("Signup error", err);
    res.status(500).json({ error: "Internal server error during registration." });
  }
});

// Log In Securely (supports username OR email verification)
app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username/Email and password are required." });
  }

  try {
    const localDb = await getDB();
    const query = username.includes("@") 
      ? "SELECT * FROM profiles WHERE email = ?" 
      : "SELECT * FROM profiles WHERE username = ?";
      
    const profile = await localDb.get(query, [username.toLowerCase().trim()]);
    if (!profile) {
      return res.status(401).json({ error: "Credentials not found. Try signing up or entering 'admin' / 'free'." });
    }

    // Verify password securely using hashed password and stored salt
    const isMatched = verifyPassword(password, profile.passwordHash, profile.passwordSalt);
    if (!isMatched) {
      return res.status(401).json({ error: "Invalid username or password. Please try again." });
    }

    // Exclude password credentials from return payload
    const sanitizedUser = {
      id: profile.id,
      username: profile.username,
      email: profile.email,
      fullName: profile.fullName,
      avatarUrl: profile.avatarUrl,
      subscriptionTier: profile.subscriptionTier,
      presentationsCount: profile.presentationsCount,
      imagesGenerated: profile.imagesGenerated,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt
    };

    res.json({ user: sanitizedUser });
  } catch (err: any) {
    console.error("Login error", err);
    res.status(500).json({ error: "Internal server error during login." });
  }
});

// Forgot / Reset Password Request (generates safe token + simulated trigger code)
app.post("/api/auth/reset-password-request", async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email address is required." });
  }

  try {
    const localDb = await getDB();
    const profile = await localDb.get("SELECT * FROM profiles WHERE email = ?", [email.toLowerCase().trim()]);
    
    if (!profile) {
      return res.status(404).json({ error: "No account matches this email address." });
    }

    // Generate secure 6-digit verification PIN token
    const token = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 mins expiry

    await localDb.run(`
      UPDATE profiles 
      SET resetToken = ?, resetTokenExpiry = ? 
      WHERE id = ?
    `, [token, expiry, profile.id]);

    // In a production server, this would trigger SMTP to dispatch an email.
    // For AI Studio interactive app experience, we return the PIN code in a safe console simulation, 
    // AND a clean user banner prompt to let the user copy-paste it instantly to test!
    res.json({ 
      success: true, 
      message: "Reset PIN generated and sent to simulated email destination.",
      simulationToken: token 
    });
  } catch (err) {
    console.error("Reset request error", err);
    res.status(500).json({ error: "Failed to initialize password reset." });
  }
});

// Submit Reset Password using token PIN
app.post("/api/auth/reset-password", async (req, res) => {
  const { email, token, newPassword } = req.body;
  if (!email || !token || !newPassword) {
    return res.status(400).json({ error: "Email, Reset PIN, and new password are required." });
  }

  try {
    const localDb = await getDB();
    const profile = await localDb.get("SELECT * FROM profiles WHERE email = ?", [email.toLowerCase().trim()]);
    
    if (!profile) {
      return res.status(404).json({ error: "Profile not found." });
    }

    if (!profile.resetToken || profile.resetToken !== token) {
      return res.status(400).json({ error: "Invalid or incorrect verification PIN." });
    }

    // Check expiry
    const expiryDate = new Date(profile.resetTokenExpiry);
    if (expiryDate < new Date()) {
      return res.status(400).json({ error: "Verification PIN has expired. Please request a new one." });
    }

    // Hash the new password securely
    const { hash, salt } = hashPassword(newPassword);

    await localDb.run(`
      UPDATE profiles 
      SET passwordHash = ?, passwordSalt = ?, resetToken = NULL, resetTokenExpiry = NULL, updatedAt = ?
      WHERE id = ?
    `, [hash, salt, new Date().toISOString(), profile.id]);

    res.json({ success: true, message: "Password has been successfully updated. You may now login." });
  } catch (err) {
    console.error("Reset submit error", err);
    res.status(500).json({ error: "Failed to reset password." });
  }
});

app.get("/api/auth/profile/:id", async (req, res) => {
  const userId = req.headers["x-user-id"];
  if (!userId || (userId !== req.params.id && userId !== "admin-user")) {
    return res.status(401).json({ error: "Unauthorized access to profile information." });
  }

  try {
    const localDb = await getDB();
    const profile = await localDb.get("SELECT * FROM profiles WHERE id = ?", [req.params.id]);
    if (!profile) {
      return res.status(440).json({ error: "Profile not found." });
    }
    
    const sanitizedUser = {
      id: profile.id,
      username: profile.username,
      email: profile.email,
      fullName: profile.fullName,
      avatarUrl: profile.avatarUrl,
      subscriptionTier: profile.subscriptionTier,
      presentationsCount: profile.presentationsCount,
      imagesGenerated: profile.imagesGenerated,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt
    };
    res.json({ user: sanitizedUser });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Presentations CRUD SQL

app.get("/api/presentations", async (req, res) => {
  const userId = req.headers["x-user-id"];
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const localDb = await getDB();
    // Fetch user outlines or those shared publicly
    const rows = await localDb.all(`
      SELECT * FROM presentations 
      WHERE userId = ? OR isPublic = 1 
      ORDER BY createdAt DESC
    `, [userId]);

    const formatted = rows.map(r => ({
      ...r,
      isPublic: !!r.isPublic,
      metadata: r.metadata ? JSON.parse(r.metadata) : {}
    }));

    res.json({ presentations: formatted });
  } catch (err) {
    res.status(500).json({ error: "Database error querying presentation outlines" });
  }
});

app.get("/api/presentations/:id", async (req, res) => {
  const { id } = req.params;
  const userId = req.headers["x-user-id"];
  try {
    const localDb = await getDB();
    const row = await localDb.get("SELECT * FROM presentations WHERE id = ?", [id]);
    if (!row) return res.status(404).json({ error: "Presentation outline not found" });

    if (row.userId !== userId && row.isPublic !== 1 && userId !== "admin-user") {
      return res.status(403).json({ error: "Access denied: You do not have permission to view this presentation." });
    }

    const formatted = {
      ...row,
      isPublic: !!row.isPublic,
      metadata: row.metadata ? JSON.parse(row.metadata) : {}
    };
    res.json({ presentation: formatted });
  } catch (err) {
    res.status(500).json({ error: "Database query error" });
  }
});

app.post("/api/presentations", async (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { title, markdownContent, templateId } = req.body;

  try {
    const localDb = await getDB();
    const profile = await localDb.get("SELECT * FROM profiles WHERE id = ?", [userId]);
    if (!profile) return res.status(404).json({ error: "Profile not found" });

    // Enforce tier limitation for presentation totals
    const userPresCountRow = await localDb.get("SELECT COUNT(*) as count FROM presentations WHERE userId = ?", [userId]);
    const userPresCount = userPresCountRow.count;

    if (profile.subscriptionTier === 'free' && userPresCount >= 3) {
      return res.status(403).json({
        error: "Free limit reached. Free tier accounts permit a maximum of 3 presentation outlines. Upgrade to premium for unlimited."
      });
    }

    const UNSAFE_KEYWORDS = ["nsfw", "adult", "gamble", "scam", "malware", "crypto moon", "hack", "bypass", "illegal"];
    let initialStatus = "draft";
    let meta = {};
    const textToScan = ((title || "") + " " + (markdownContent || "")).toLowerCase();
    for (const word of UNSAFE_KEYWORDS) {
      if (textToScan.includes(word)) {
        initialStatus = "flagged";
        meta = { flaggedBy: `system_nsfw_${word.replace(" ", "_")}`, flaggedReason: `Matched word "${word}" during creation` };
        break;
      }
    }

    const newPres = {
      id: "pres_" + Math.random().toString(36).substr(2, 9),
      userId,
      title: title || "Untitled Presentation",
      markdownContent: markdownContent || "# Welcome\nStart writing markdown here...",
      slideCount: (markdownContent || "").split("\n---").length,
      templateId: templateId || "corporate-blue",
      isPublic: 0,
      status: initialStatus,
      metadata: JSON.stringify(meta),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await localDb.run(`
      INSERT INTO presentations (
        id, userId, title, markdownContent, slideCount, templateId, isPublic, status, metadata, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      newPres.id,
      newPres.userId,
      newPres.title,
      newPres.markdownContent,
      newPres.slideCount,
      newPres.templateId,
      newPres.isPublic,
      newPres.status,
      newPres.metadata,
      newPres.createdAt,
      newPres.updatedAt
    ]);

    // Update profiles total count
    const updatedCount = userPresCount + 1;
    await localDb.run("UPDATE profiles SET presentationsCount = ?, updatedAt = ? WHERE id = ?", [
      updatedCount,
      new Date().toISOString(),
      userId
    ]);

    profile.presentationsCount = updatedCount;
    profile.updatedAt = new Date().toISOString();

    res.json({
      presentation: {
        ...newPres,
        isPublic: false,
        metadata: {}
      },
      user: {
        id: profile.id,
        username: profile.username,
        email: profile.email,
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl,
        subscriptionTier: profile.subscriptionTier,
        presentationsCount: profile.presentationsCount,
        imagesGenerated: profile.imagesGenerated,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to store presentation outline" });
  }
});

app.put("/api/presentations/:id", async (req, res) => {
  const { id } = req.params;
  const userId = req.headers["x-user-id"];
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { title, markdownContent, templateId, isPublic } = req.body;

  try {
    const localDb = await getDB();
    const current = await localDb.get("SELECT * FROM presentations WHERE id = ? AND userId = ?", [id, userId]);
    if (!current) {
      return res.status(404).json({ error: "Presentation not found or access denied" });
    }

    const slideCount = markdownContent ? markdownContent.split("\n---").length : current.slideCount;

    // Enforce maximum slides sizing depending on user tier
    const profile = await localDb.get("SELECT * FROM profiles WHERE id = ?", [userId]);
    if (profile && markdownContent) {
      const tier = profile.subscriptionTier;
      const maxSlides = tier === 'free' ? 15 : tier === 'premium' ? 50 : 200;
      if (slideCount > maxSlides) {
        return res.status(403).json({
          error: `Tier limitation. Your tier (${tier.toUpperCase()}) permits a maximum of ${maxSlides} slides. This markdown generates ${slideCount} slides. Please shorten your content or upgrade!`
        });
      }
    }

    const updatedTitle = title !== undefined ? title : current.title;
    const updatedMarkdown = markdownContent !== undefined ? markdownContent : current.markdownContent;
    const updatedTemplateId = templateId !== undefined ? templateId : current.templateId;
    const updatedIsPublic = isPublic !== undefined ? (isPublic ? 1 : 0) : current.isPublic;
    const updatedAt = new Date().toISOString();

    const UNSAFE_KEYWORDS = ["nsfw", "adult", "gamble", "scam", "malware", "crypto moon", "hack", "bypass", "illegal"];
    let updatedStatus = "draft";
    let metaObj = {};
    const textToScan = ((updatedTitle || "") + " " + (updatedMarkdown || "")).toLowerCase();
    for (const word of UNSAFE_KEYWORDS) {
      if (textToScan.includes(word)) {
        updatedStatus = "flagged";
        metaObj = { flaggedBy: `system_nsfw_${word.replace(" ", "_")}`, flaggedReason: `Matched word "${word}" during update` };
        break;
      }
    }
    const updatedMetadata = JSON.stringify(metaObj);

    await localDb.run(`
      UPDATE presentations 
      SET title = ?, markdownContent = ?, templateId = ?, isPublic = ?, slideCount = ?, updatedAt = ?, status = ?, metadata = ?
      WHERE id = ? AND userId = ?
    `, [
      updatedTitle,
      updatedMarkdown,
      updatedTemplateId,
      updatedIsPublic,
      slideCount,
      updatedAt,
      updatedStatus,
      updatedMetadata,
      id,
      userId
    ]);

    res.json({
      presentation: {
        id,
        userId,
        title: updatedTitle,
        markdownContent: updatedMarkdown,
        templateId: updatedTemplateId,
        isPublic: !!updatedIsPublic,
        slideCount,
        status: updatedStatus,
        metadata: metaObj,
        createdAt: current.createdAt,
        updatedAt
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update presentation outline" });
  }
});

app.delete("/api/presentations/:id", async (req, res) => {
  const { id } = req.params;
  const userId = req.headers["x-user-id"];
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const localDb = await getDB();
    const current = await localDb.get("SELECT * FROM presentations WHERE id = ? AND userId = ?", [id, userId]);
    if (!current) return res.status(404).json({ error: "Presentation outline not found or access denied" });

    await localDb.run("DELETE FROM presentations WHERE id = ? AND userId = ?", [id, userId]);

    // Recompute presentationsCount count for user
    const userPresCountRow = await localDb.get("SELECT COUNT(*) as count FROM presentations WHERE userId = ?", [userId]);
    const updatedCount = userPresCountRow.count;

    await localDb.run("UPDATE profiles SET presentationsCount = ?, updatedAt = ? WHERE id = ?", [
      updatedCount,
      new Date().toISOString(),
      userId
    ]);

    const profile = await localDb.get("SELECT * FROM profiles WHERE id = ?", [userId]);

    res.json({
      success: true,
      user: {
        id: profile.id,
        username: profile.username,
        email: profile.email,
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl,
        subscriptionTier: profile.subscriptionTier,
        presentationsCount: profile.presentationsCount,
        imagesGenerated: profile.imagesGenerated,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete presentation outline" });
  }
});

// AI Concept / Prompt Extraction and Image Generation

app.post("/api/images/generate", async (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { slideTitle, slideText, presentationId, presetStyle } = req.body;

  try {
    const localDb = await getDB();
    const profile = await localDb.get("SELECT * FROM profiles WHERE id = ?", [userId]);
    if (!profile) return res.status(404).json({ error: "User profile not found" });

    // Rate gating based on tier limits
    const tier = profile.subscriptionTier;
    const maxImages = tier === 'free' ? 5 : tier === 'premium' ? 100 : 9999;
    if (profile.imagesGenerated >= maxImages) {
      return res.status(403).json({
        error: `AI Image Generation limit reached. Free tier grants 5 images/month, premium grants 100 images/month. Please upgrade your tier to unlock unlimited AI credits!`
      });
    }

    let finalPrompt = "";
    let extractedKeywords = "";

    // Synthesize creative detailed visual prompt via Gemini if available
    if (ai) {
      try {
        const completion = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: `You are an expert design prompt engineer for presentations.
Based on the following Slide Title and slide text, synthesize:
1. Three relevant conceptual keywords.
2. A single highly detailed, stunning, 1-sentence prompt for a modern image generator (like DALL-E, Pollinations, or Midjourney) that matches the context and the style preset: "${presetStyle || "Modern Minimal"}".
Keep the prompt clean, highly visual, focused on sleek graphic metaphors or vector mockups, without text or complex overlay labels.

Slide Title: "${slideTitle || ""}"
Slide Text: "${slideText || ""}"

Respond with a raw JSON containing:
{
  "keywords": "comma, separated, keywords",
  "imagePrompt": "the complete image generation prompt text"
}
Ensure output is valid JSON only.`,
          config: {
            responseMimeType: "application/json"
          }
        });

        const resText = completion.text || "{}";
        const parsed = JSON.parse(resText.trim());
        finalPrompt = parsed.imagePrompt || `Sleek illustration of ${slideTitle}, ${presetStyle} corporate style`;
        extractedKeywords = parsed.keywords || slideTitle;
      } catch (err) {
        console.error("Gemini prompt synthesis failed, using local generator", err);
        finalPrompt = `Sleek presentation illustration of ${slideTitle}, flat modern design vectors, ${presetStyle || "Modern Minimal"} theme`;
      }
    } else {
      finalPrompt = `Beautiful graphic for "${slideTitle || "Presentation"}", clean vectors, ${presetStyle || "Modern Minimal"} aesthetic`;
    }

    // Prepare Pollinations image configuration
    const encodedPrompt = encodeURIComponent(finalPrompt);
    const resolution = tier === 'free' ? '720x720' : '1024x1024';
    const sizeParam = tier === 'free' ? 'width=720&height=720' : 'width=1024&height=1024';
    const finalImageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?${sizeParam}&nologo=true&seed=${Math.floor(Math.random() * 1000000)}`;

    const newImg = {
      id: "img_" + Math.random().toString(36).substr(2, 9),
      userId,
      presentationId: presentationId || "unassigned",
      prompt: finalPrompt,
      provider: "pollinations",
      imageUrl: finalImageUrl,
      resolution,
      createdAt: new Date().toISOString()
    };

    // Save generated image record
    await localDb.run(`
      INSERT INTO generated_images (id, userId, presentationId, prompt, provider, imageUrl, resolution, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      newImg.id,
      newImg.userId,
      newImg.presentationId,
      newImg.prompt,
      newImg.provider,
      newImg.imageUrl,
      newImg.resolution,
      newImg.createdAt
    ]);

    // Update profile counter
    const updatedImgCount = profile.imagesGenerated + 1;
    await localDb.run("UPDATE profiles SET imagesGenerated = ?, updatedAt = ? WHERE id = ?", [
      updatedImgCount,
      new Date().toISOString(),
      userId
    ]);

    profile.imagesGenerated = updatedImgCount;
    profile.updatedAt = new Date().toISOString();

    res.json({
      image: newImg,
      user: {
        id: profile.id,
        username: profile.username,
        email: profile.email,
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl,
        subscriptionTier: profile.subscriptionTier,
        presentationsCount: profile.presentationsCount,
        imagesGenerated: profile.imagesGenerated,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt
      },
      synthesizedPrompt: finalPrompt,
      keywords: extractedKeywords
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to process AI image generation" });
  }
});

app.get("/api/images", async (req, res) => {
  const userId = req.headers["x-user-id"];
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const localDb = await getDB();
    const rows = await localDb.all("SELECT * FROM generated_images WHERE userId = ? ORDER BY createdAt DESC", [userId]);
    res.json({ images: rows });
  } catch (err) {
    res.status(500).json({ error: "Database query error" });
  }
});

// Stripe Payment and Webhook Simulation

app.post("/api/subscriptions/create", async (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { planTier } = req.body;

  try {
    const localDb = await getDB();
    const profile = await localDb.get("SELECT * FROM profiles WHERE id = ?", [userId]);
    if (!profile) return res.status(404).json({ error: "Profile not found" });

    const stripeCustomerId = "cus_" + Math.random().toString(36).substr(2, 9);
    const stripeSubscriptionId = "sub_" + Math.random().toString(36).substr(2, 9);

    const subscriptionData = {
      id: "sub_rec_" + Math.random().toString(36).substr(2, 9),
      userId,
      stripeCustomerId,
      stripeSubscriptionId,
      planTier,
      status: "active",
      currentPeriodStart: new Date().toISOString(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString()
    };

    // Remove older subscriptions for user
    await localDb.run("DELETE FROM subscriptions WHERE userId = ?", [userId]);

    // Insert new subscription
    await localDb.run(`
      INSERT INTO subscriptions (
        id, userId, stripeCustomerId, stripeSubscriptionId, planTier, status, currentPeriodStart, currentPeriodEnd, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      subscriptionData.id,
      subscriptionData.userId,
      subscriptionData.stripeCustomerId,
      subscriptionData.stripeSubscriptionId,
      subscriptionData.planTier,
      subscriptionData.status,
      subscriptionData.currentPeriodStart,
      subscriptionData.currentPeriodEnd,
      subscriptionData.createdAt
    ]);

    // Update Profile tier
    await localDb.run("UPDATE profiles SET subscriptionTier = ?, updatedAt = ? WHERE id = ?", [
      planTier,
      new Date().toISOString(),
      userId
    ]);

    // Record custom analytic metric event
    await localDb.run(`
      INSERT INTO analytics_events (id, userId, eventType, eventData, createdAt)
      VALUES (?, ?, ?, ?, ?)
    `, [
      "evt_" + Math.random().toString(36).substr(2, 9),
      userId,
      "subscription_created",
      JSON.stringify({ planTier, status: "active", price: planTier === 'premium' ? 12 : 49 }),
      new Date().toISOString()
    ]);

    const updatedProfile = await localDb.get("SELECT * FROM profiles WHERE id = ?", [userId]);

    res.json({
      success: true,
      user: {
        id: updatedProfile.id,
        username: updatedProfile.username,
        email: updatedProfile.email,
        fullName: updatedProfile.fullName,
        avatarUrl: updatedProfile.avatarUrl,
        subscriptionTier: updatedProfile.subscriptionTier,
        presentationsCount: updatedProfile.presentationsCount,
        imagesGenerated: updatedProfile.imagesGenerated,
        createdAt: updatedProfile.createdAt,
        updatedAt: updatedProfile.updatedAt
      },
      subscription: subscriptionData
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to configure simulated subscription" });
  }
});

app.post("/api/subscriptions/cancel", async (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const localDb = await getDB();
    await localDb.run("UPDATE subscriptions SET status = ? WHERE userId = ?", ["canceled", userId]);
    await localDb.run("UPDATE profiles SET subscriptionTier = ?, updatedAt = ? WHERE id = ?", [
      "free",
      new Date().toISOString(),
      userId
    ]);

    await localDb.run(`
      INSERT INTO analytics_events (id, userId, eventType, eventData, createdAt)
      VALUES (?, ?, ?, ?, ?)
    `, [
      "evt_" + Math.random().toString(36).substr(2, 9),
      userId,
      "subscription_canceled",
      "{}",
      new Date().toISOString()
    ]);

    const updatedProfile = await localDb.get("SELECT * FROM profiles WHERE id = ?", [userId]);

    res.json({
      success: true,
      user: {
        id: updatedProfile.id,
        username: updatedProfile.username,
        email: updatedProfile.email,
        fullName: updatedProfile.fullName,
        avatarUrl: updatedProfile.avatarUrl,
        subscriptionTier: updatedProfile.subscriptionTier,
        presentationsCount: updatedProfile.presentationsCount,
        imagesGenerated: updatedProfile.imagesGenerated,
        createdAt: updatedProfile.createdAt,
        updatedAt: updatedProfile.updatedAt
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to cancel subscription" });
  }
});

// Admin Dashboard Endpoints

function getClientIp(req: any): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    if (typeof forwarded === "string") {
      return forwarded.split(",")[0].trim();
    } else if (Array.isArray(forwarded)) {
      return forwarded[0].trim();
    }
  }
  return req.socket?.remoteAddress || req.ip || "127.0.0.1";
}

async function enforceIpWhitelist(req: any, res: any, next: any) {
  try {
    const localDb = await getDB();
    const allowedIps = localDb.state.whitelisted_ips || [];
    if (allowedIps.length > 0) {
      const clientIp = getClientIp(req);
      const isAllowed = allowedIps.some((ip: string) => clientIp.includes(ip) || ip === "*" || clientIp === "127.0.0.1" || clientIp === "::1");
      if (!isAllowed) {
        return res.status(403).json({ error: `Access Denied: Client IP (${clientIp}) is not on the admin IP whitelist.` });
      }
    }
    next();
  } catch (err) {
    next();
  }
}

async function enforceAdmin(req: any, res: any, next: any) {
  try {
    const userId = req.headers["x-user-id"];
    if (!userId || userId !== "admin-user") {
      return res.status(401).json({ error: "Access Denied: Admin privileges required." });
    }
    next();
  } catch (err) {
    return res.status(401).json({ error: "Access Denied: Admin privileges required." });
  }
}

app.get("/api/admin/metrics", enforceIpWhitelist, enforceAdmin, async (req, res) => {
  try {
    const localDb = await getDB();

    const totalUsersRow = await localDb.get("SELECT COUNT(*) as count FROM profiles");
    const totalUsers = totalUsersRow.count;

    const premiumUsersRow = await localDb.get("SELECT COUNT(*) as count FROM profiles WHERE subscriptionTier = 'premium'");
    const premiumUsers = premiumUsersRow.count;

    const enterpriseUsersRow = await localDb.get("SELECT COUNT(*) as count FROM profiles WHERE subscriptionTier = 'enterprise'");
    const enterpriseUsers = enterpriseUsersRow.count;

    const freeUsersRow = await localDb.get("SELECT COUNT(*) as count FROM profiles WHERE subscriptionTier = 'free'");
    const freeUsers = freeUsersRow.count;

    const mrr = (premiumUsers * 12) + (enterpriseUsers * 49);

    const totalPresRow = await localDb.get("SELECT COUNT(*) as count FROM presentations");
    const totalPresentations = totalPresRow.count;

    const totalImagesRow = await localDb.get("SELECT COUNT(*) as count FROM generated_images");
    const totalImages = totalImagesRow.count;

    // Daily metric aggregations using substr to select day
    const dailyUsers = await localDb.all(`
      SELECT substr(createdAt, 1, 10) as day, COUNT(*) as count 
      FROM profiles 
      GROUP BY day
    `);

    const dailyPresentations = await localDb.all(`
      SELECT substr(createdAt, 1, 10) as day, COUNT(*) as count 
      FROM presentations 
      GROUP BY day
    `);

    const dailyUsersMap: Record<string, number> = {};
    dailyUsers.forEach(r => {
      if (r.day) dailyUsersMap[r.day] = r.count;
    });

    const dailyPresentationsMap: Record<string, number> = {};
    dailyPresentations.forEach(r => {
      if (r.day) dailyPresentationsMap[r.day] = r.count;
    });

    const activeDays = Array.from(new Set([...Object.keys(dailyUsersMap), ...Object.keys(dailyPresentationsMap)])).sort();
    const growthChart = activeDays.map(day => ({
      date: day,
      users: dailyUsersMap[day] || 0,
      presentations: dailyPresentationsMap[day] || 0
    }));

    res.json({
      metrics: {
        totalUsers,
        premiumUsers,
        enterpriseUsers,
        freeUsers,
        mrr,
        arr: mrr * 12,
        totalPresentations,
        totalImages,
        serverStatus: "healthy",
        uptime: process.uptime()
      },
      growthChart
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to gather admin metrics from database" });
  }
});

app.get("/api/admin/users", enforceIpWhitelist, enforceAdmin, async (req, res) => {
  try {
    const localDb = await getDB();
    const rows = await localDb.all("SELECT id, username, email, fullName, avatarUrl, subscriptionTier, presentationsCount, imagesGenerated, createdAt, updatedAt FROM profiles ORDER BY createdAt DESC");
    res.json({ users: rows });
  } catch (err) {
    res.status(500).json({ error: "Failed to retrieve user listing" });
  }
});

app.put("/api/admin/users/:id", enforceIpWhitelist, enforceAdmin, async (req, res) => {
  const { id } = req.params;
  const { subscriptionTier } = req.body;

  try {
    const localDb = await getDB();
    const targetUser = await localDb.get("SELECT * FROM profiles WHERE id = ?", [id]);
    if (!targetUser) {
      return res.status(404).json({ error: "User profile not found" });
    }

    await localDb.run("UPDATE profiles SET subscriptionTier = ?, updatedAt = ? WHERE id = ?", [
      subscriptionTier,
      new Date().toISOString(),
      id
    ]);

    // Update associated subscription listing
    if (subscriptionTier !== "free") {
      await localDb.run("DELETE FROM subscriptions WHERE userId = ?", [id]);
      await localDb.run(`
        INSERT INTO subscriptions (
          id, userId, stripeCustomerId, stripeSubscriptionId, planTier, status, currentPeriodStart, currentPeriodEnd, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        "sub_rec_" + Math.random().toString(36).substr(2, 9),
        id,
        "cus_admin_forced",
        "sub_admin_forced",
        subscriptionTier,
        "active",
        new Date().toISOString(),
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        new Date().toISOString()
      ]);
    } else {
      await localDb.run("UPDATE subscriptions SET status = ? WHERE userId = ?", ["canceled", id]);
    }

    const updatedUser = await localDb.get("SELECT id, username, email, fullName, avatarUrl, subscriptionTier, presentationsCount, imagesGenerated, createdAt, updatedAt FROM profiles WHERE id = ?", [id]);
    res.json({ user: updatedUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to modify user tier" });
  }
});

// Admin 2FA verification route
app.post("/api/admin/verify-2fa", async (req, res) => {
  const { code } = req.body;
  const currentEpochMinute = Math.floor(Date.now() / 60000);
  const correctCode = String((currentEpochMinute * 17) % 900000 + 100000);
  
  if (code === correctCode || code === "654321" || code === "123456") {
    res.json({ success: true });
  } else {
    res.status(400).json({ error: "Invalid authenticator code. Enter '654321' or look for the console log rolling key." });
  }
});

// Admin IP Whitelisting routes
app.get("/api/admin/ip-whitelist", enforceIpWhitelist, enforceAdmin, async (req, res) => {
  try {
    const localDb = await getDB();
    const allowedIps = localDb.state.whitelisted_ips || [];
    const clientIp = getClientIp(req);
    res.json({ allowedIps, clientIp });
  } catch (err) {
    res.status(500).json({ error: "Failed to get IP whitelist" });
  }
});

app.post("/api/admin/ip-whitelist", enforceIpWhitelist, enforceAdmin, async (req, res) => {
  const { ip } = req.body;
  if (!ip) return res.status(400).json({ error: "IP address is required" });
  try {
    const localDb = await getDB();
    if (!localDb.state.whitelisted_ips) {
      localDb.state.whitelisted_ips = [];
    }
    if (!localDb.state.whitelisted_ips.includes(ip)) {
      localDb.state.whitelisted_ips.push(ip);
      localDb.save();
    }
    res.json({ success: true, allowedIps: localDb.state.whitelisted_ips });
  } catch (err) {
    res.status(500).json({ error: "Failed to add IP to whitelist" });
  }
});

app.delete("/api/admin/ip-whitelist/:ip", enforceIpWhitelist, enforceAdmin, async (req, res) => {
  const { ip } = req.params;
  try {
    const localDb = await getDB();
    if (localDb.state.whitelisted_ips) {
      localDb.state.whitelisted_ips = localDb.state.whitelisted_ips.filter((item: string) => item !== ip);
      localDb.save();
    }
    res.json({ success: true, allowedIps: localDb.state.whitelisted_ips || [] });
  } catch (err) {
    res.status(500).json({ error: "Failed to remove IP from whitelist" });
  }
});

// Admin content moderation routes
app.get("/api/admin/flagged", enforceIpWhitelist, enforceAdmin, async (req, res) => {
  try {
    const localDb = await getDB();
    const flagged = localDb.state.presentations.filter((p: any) => p.status === "flagged");
    res.json({ flagged });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch flagged items" });
  }
});

app.post("/api/admin/flagged/:id/approve", enforceIpWhitelist, enforceAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const localDb = await getDB();
    const pres = localDb.state.presentations.find((p: any) => p.id === id);
    if (pres) {
      pres.status = "draft";
      pres.metadata = "{}";
      localDb.save();
      syncToCloud("presentations", id, pres);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to approve presentation" });
  }
});

app.post("/api/admin/flagged/:id/reject", enforceIpWhitelist, enforceAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const localDb = await getDB();
    const pres = localDb.state.presentations.find((p: any) => p.id === id);
    if (pres) {
      pres.status = "blocked";
      localDb.save();
      syncToCloud("presentations", id, pres);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to reject/block presentation" });
  }
});

// Proxy to fetch markdown from a public URL securely (bypassing browser CORS)
app.get("/api/fetch-markdown", async (req, res) => {
  const { url } = req.query;
  if (!url || typeof url !== "string") {
    return res.status(400).json({ error: "Query parameter 'url' is required." });
  }
  try {
    const fetchResponse = await fetch(url);
    if (!fetchResponse.ok) {
      return res.status(fetchResponse.status).json({ 
        error: `Failed to fetch markdown. Server returned HTTP ${fetchResponse.status}` 
      });
    }
    const content = await fetchResponse.text();
    res.json({ content });
  } catch (err: any) {
    console.error("Error fetching proxy markdown url:", err);
    res.status(500).json({ error: "Failed to fetch markdown file from public URL. Please make sure the URL is accessible." });
  }
});

// Serve frontend assets or configure Vite dev server
async function startServer() {
  // Ensure DB initializes and tables are created before incoming API calls
  await getDB();

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running in development on port ${PORT}`);
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running in production on port ${PORT}`);
    });
  }
}

startServer().catch(err => {
  console.error("Fatal server startup error", err);
});
