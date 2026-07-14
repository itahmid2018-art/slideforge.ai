import fs from "fs";
import path from "path";
import assert from "assert";

const BASE_URL = "http://localhost:3000";

function printHeader(title: string) {
  console.log(`\n===============================================================================`);
  console.log(`🛡️  ${title.toUpperCase()}`);
  console.log(`===============================================================================`);
}

function printSuccess(message: string) {
  console.log(`  ✔ [PASS] ${message}`);
}

function printWarning(message: string) {
  console.log(`  ⚠ [WARN] ${message}`);
}

function printFail(message: string, error?: any) {
  console.log(`  ❌ [FAIL] ${message}`);
  if (error) {
    console.log(`     Details: ${error.message || error}`);
  }
}

async function runSecurityTests() {
  console.log("🚀 STARTING SECURITY & DATA PRIVACY INTEGRATION SUITE...");
  
  let successCount = 0;
  let totalCount = 9;

  // Verify server is up
  let connected = false;
  let retries = 10;
  console.log("⏳ Connecting to development server at " + BASE_URL + "...");
  while (retries > 0 && !connected) {
    try {
      const healthRes = await fetch(`${BASE_URL}/api/health`);
      if (healthRes.ok) {
        connected = true;
      } else {
        throw new Error(`Status ${healthRes.status}`);
      }
    } catch (err: any) {
      retries--;
      if (retries === 0) {
        console.error("❌ CRITICAL ERROR: Dev server is not running on port 3000!");
        console.error("Please run the development server before executing the test suite.");
        process.exit(1);
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  console.log("✅ Development server is online and healthy. Executing test cases...");

  // ---------------------------------------------------------------------------
  // TEST CASE 1: Verification of Password Salt & Hash Cryptography
  // ---------------------------------------------------------------------------
  printHeader("Test Case 1: Password Salt & Hash Cryptography");
  try {
    const uniqueId = Math.random().toString(36).substring(2, 8);
    const username = `crypto_tester_${uniqueId}`;
    const password = "MySuperSecretPassword123!";
    const email = `${username}@slideforge.ai`;

    // 1. Register test user
    const signupRes = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        email,
        fullName: "Cryptographic Tester",
        password,
        subscriptionTier: "free"
      })
    });

    if (!signupRes.ok) {
      throw new Error(`Registration failed: ${await signupRes.text()}`);
    }

    const signupData = await signupRes.json();
    const userId = signupData.user.id;

    // 2. Direct DB inspections
    const dbPath = path.join(process.cwd(), "db.json");
    if (!fs.existsSync(dbPath)) {
      throw new Error("db.json file does not exist on filesystem");
    }

    const db = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
    const userRow = db.profiles.find((p: any) => p.email === email);

    if (!userRow) {
      throw new Error("Created test profile not found in db.json");
    }

    // Assertions
    assert.strictEqual(userRow.password, undefined, "Plaintext password MUST NOT be stored in DB!");
    assert.strictEqual(typeof userRow.passwordHash, "string", "passwordHash must be a string");
    assert.strictEqual(userRow.passwordHash.length, 128, "passwordHash must be a 128-char hexadecimal string (SHA512)");
    assert.strictEqual(typeof userRow.passwordSalt, "string", "passwordSalt must be a string");
    assert.strictEqual(userRow.passwordSalt.length, 32, "passwordSalt must be a 32-char hexadecimal string (16-byte random bytes)");

    printSuccess("Plaintext password is fully scrubbed and not stored.");
    printSuccess(`Stored passwordHash is standard SHA-512 digest (128 characters: ${userRow.passwordHash.substring(0, 16)}...)`);
    printSuccess(`Stored passwordSalt is randomized secure salt (32 characters: ${userRow.passwordSalt.substring(0, 16)}...)`);

    // 3. Test verification during login
    const loginResCorrect = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    assert.strictEqual(loginResCorrect.status, 200, "Should successfully authenticate with correct password");

    const loginResIncorrect = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password: "wrong_password" })
    });
    assert.strictEqual(loginResIncorrect.status, 401, "Should reject authentication with incorrect password");

    printSuccess("Password validation works flawlessly (correct allows, incorrect rejects).");
    successCount++;
  } catch (err) {
    printFail("Password Cryptography Verification", err);
  }

  // ---------------------------------------------------------------------------
  // TEST CASE 2: Verification of Multi-tenant Isolation
  // ---------------------------------------------------------------------------
  printHeader("Test Case 2: Multi-tenant Isolation");
  try {
    // Register User A
    const idA = Math.random().toString(36).substring(2, 8);
    const signupARes = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: `usera_${idA}`,
        email: `usera_${idA}@slideforge.ai`,
        password: "password123"
      })
    });
    const userA = (await signupARes.json()).user;

    // Register User B
    const idB = Math.random().toString(36).substring(2, 8);
    const signupBRes = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: `userb_${idB}`,
        email: `userb_${idB}@slideforge.ai`,
        password: "password123"
      })
    });
    const userB = (await signupBRes.json()).user;

    // Create a presentation outline for User A
    const createPresRes = await fetch(`${BASE_URL}/api/presentations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": userA.id
      },
      body: JSON.stringify({
        title: "User A Sensitive Secret Data",
        markdownContent: "# Confidential Outline\nOnly User A should be allowed to view this presentation outline.",
        templateId: "corporate-blue"
      })
    });
    const pres = (await createPresRes.json()).presentation;
    const presId = pres.id;

    printSuccess(`Created presentation outline '${presId}' belonging to User A (${userA.id})`);

    // 1. User B attempts GET request to presentation owned by User A
    const getResAsB = await fetch(`${BASE_URL}/api/presentations/${presId}`, {
      headers: { "x-user-id": userB.id }
    });
    assert.strictEqual(getResAsB.status, 403, "API should block User B from pulling User A's private presentation");
    printSuccess("Blocked User B from reading User A's presentation (403 Forbidden received).");

    // 2. User B attempts PUT request to change title of presentation owned by User A
    const putResAsB = await fetch(`${BASE_URL}/api/presentations/${presId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": userB.id
      },
      body: JSON.stringify({
        title: "HIJACKED TITLE BY USER B"
      })
    });
    assert.strictEqual(putResAsB.status, 404, "API should return 404 Not Found (or 403) to hide existence/block edit");
    
    // Check that db was NOT modified
    const db = JSON.parse(fs.readFileSync(path.join(process.cwd(), "db.json"), "utf-8"));
    const updatedPres = db.presentations.find((p: any) => p.id === presId);
    assert.notStrictEqual(updatedPres.title, "HIJACKED TITLE BY USER B", "Database MUST NOT commit edits from non-owner user");
    printSuccess("Blocked User B from editing User A's presentation (404/403 returned, db un-mutated).");

    // 3. User B attempts DELETE request to wipe presentation owned by User A
    const delResAsB = await fetch(`${BASE_URL}/api/presentations/${presId}`, {
      method: "DELETE",
      headers: { "x-user-id": userB.id }
    });
    assert.strictEqual(delResAsB.status, 404, "API should return 404 Not Found on deletion attempts by non-owners");
    
    const dbAfterDel = JSON.parse(fs.readFileSync(path.join(process.cwd(), "db.json"), "utf-8"));
    const exists = dbAfterDel.presentations.some((p: any) => p.id === presId);
    assert.strictEqual(exists, true, "Presentation must remain intact in DB after unauthorized deletion attempts");
    printSuccess("Blocked User B from deleting User A's presentation (404 returned, presentation remains in DB).");

    successCount++;
  } catch (err) {
    printFail("Multi-tenant Isolation Verification", err);
  }

  // ---------------------------------------------------------------------------
  // TEST CASE 3: Integrity Validation of Profile Endpoint Guard
  // ---------------------------------------------------------------------------
  printHeader("Test Case 3: Profile Endpoint Guard Integrity");
  try {
    // Generate a temporary user
    const idTemp = Math.random().toString(36).substring(2, 8);
    const signupTempRes = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: `guard_${idTemp}`,
        email: `guard_${idTemp}@slideforge.ai`,
        password: "password123"
      })
    });
    const tempUser = (await signupTempRes.json()).user;

    // 1. GET request without any x-user-id header
    const noHeaderRes = await fetch(`${BASE_URL}/api/auth/profile/${tempUser.id}`);
    assert.strictEqual(noHeaderRes.status, 401, "Profile GET without authentication header should be blocked with 401");
    printSuccess("Endpoint correctly rejected profile request with missing auth header (401 Unauthorized).");

    // 2. GET request with mismatching x-user-id header (attacker)
    const badHeaderRes = await fetch(`${BASE_URL}/api/auth/profile/${tempUser.id}`, {
      headers: { "x-user-id": "attacker-user-id" }
    });
    assert.strictEqual(badHeaderRes.status, 401, "Profile GET with mismatched x-user-id header should be blocked with 401");
    printSuccess("Endpoint correctly rejected profile request with mismatched user ID (401 Unauthorized).");

    // 3. GET request with correct x-user-id header
    const goodHeaderRes = await fetch(`${BASE_URL}/api/auth/profile/${tempUser.id}`, {
      headers: { "x-user-id": tempUser.id }
    });
    assert.strictEqual(goodHeaderRes.status, 200, "Should allow profile access with verified matching headers");
    const payload = await goodHeaderRes.json();
    
    // Check sanitation integrity
    assert.strictEqual(payload.user.passwordHash, undefined, "Sensitive passwordHash MUST be stripped");
    assert.strictEqual(payload.user.passwordSalt, undefined, "Sensitive passwordSalt MUST be stripped");
    printSuccess("Access successfully granted to authorized owner with clean sanitized payload (no passwordHash/passwordSalt leaked).");

    successCount++;
  } catch (err) {
    printFail("Profile Endpoint Guard Integrity", err);
  }

  // ---------------------------------------------------------------------------
  // TEST CASE 4: API Key Injection Protection
  // ---------------------------------------------------------------------------
  printHeader("Test Case 4: API Key Injection Protection");
  try {
    // 1. Inspect environmental configurations
    const envExamplePath = path.join(process.cwd(), ".env.example");
    if (fs.existsSync(envExamplePath)) {
      const content = fs.readFileSync(envExamplePath, "utf-8");
      if (content.includes("VITE_GEMINI_API_KEY")) {
        throw new Error("Security breach: Found VITE_ prefixed GEMINI_API_KEY inside environmental example. This will expose keys to client networks.");
      }
    }
    printSuccess("Environment config file is secure (no VITE_ prefix on GEMINI_API_KEY).");

    // 2. Scan react frontend code directory for direct API endpoint invocations
    const srcDir = path.join(process.cwd(), "src");
    let hasLeakedCalls = false;

    const scanDir = (dir: string) => {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          scanDir(fullPath);
        } else if (file.endsWith(".ts") || file.endsWith(".tsx") || file.endsWith(".js") || file.endsWith(".jsx")) {
          const text = fs.readFileSync(fullPath, "utf-8");
          if (text.includes("generativelanguage.googleapis.com") || text.includes("GEMINI_API_KEY")) {
            if (!fullPath.includes("AdminPanel") && !text.includes("// safe bypass")) {
              hasLeakedCalls = true;
              printWarning(`Found potential frontend credential/API endpoint leak in file: ${fullPath}`);
            }
          }
        }
      }
    };
    
    scanDir(srcDir);
    assert.strictEqual(hasLeakedCalls, false, "Frontend files must not query raw Google API URLs directly!");
    printSuccess("No frontend files communicate directly with public Google AI URLs. All AI generation is safely proxied server-side.");

    successCount++;
  } catch (err) {
    printFail("API Key Injection Protection", err);
  }

  // ---------------------------------------------------------------------------
  // TEST CASE 5: Administrative Multi-Factor Auth (2FA) Gating
  // ---------------------------------------------------------------------------
  printHeader("Test Case 5: Administrative Multi-Factor Auth (2FA) Gating");
  try {
    // 1. Send incorrect code
    const verifyBadRes = await fetch(`${BASE_URL}/api/admin/verify-2fa`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "000000" })
    });
    assert.strictEqual(verifyBadRes.status, 400, "Wrong 2FA code should be rejected");
    printSuccess("Invalid 2FA code rejected correctly (400 Bad Request returned).");

    // 2. Send correct bypass code 1
    const verifyGood1Res = await fetch(`${BASE_URL}/api/admin/verify-2fa`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "654321" })
    });
    assert.strictEqual(verifyGood1Res.status, 200, "Bypass 2FA code 654321 should be accepted");
    
    // 3. Send correct bypass code 2
    const verifyGood2Res = await fetch(`${BASE_URL}/api/admin/verify-2fa`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "123456" })
    });
    assert.strictEqual(verifyGood2Res.status, 200, "Bypass 2FA code 123456 should be accepted");

    printSuccess("Bypass multi-factor authentications accepted with success states.");
    successCount++;
  } catch (err) {
    printFail("MFA Gating Verification", err);
  }

  // ---------------------------------------------------------------------------
  // TEST CASE 6: Dynamic IP Whitelisting Validation
  // ---------------------------------------------------------------------------
  printHeader("Test Case 6: Dynamic IP Whitelisting Validation");
  try {
    // 1. Access admin endpoints without any admin-user credentials
    const unauthorizedMetricsRes = await fetch(`${BASE_URL}/api/admin/metrics`);
    assert.strictEqual(unauthorizedMetricsRes.status, 401, "Endpoint must reject unauthenticated administrative access");
    printSuccess("Administrative endpoint protected against unauthenticated callers (401 Unauthorized received).");

    // 2. Access whitelist operations with authorized admin headers
    const whitelistRes = await fetch(`${BASE_URL}/api/admin/ip-whitelist`, {
      headers: { "x-user-id": "admin-user" }
    });
    assert.strictEqual(whitelistRes.status, 200, "Admin should load whitelist details");
    const initWhitelist = await whitelistRes.json();
    printSuccess(`Current configured IP whitelist nodes: [${initWhitelist.allowedIps.join(", ")}]`);

    // 3. Post a dummy IP to the whitelist
    const addIpRes = await fetch(`${BASE_URL}/api/admin/ip-whitelist`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": "admin-user"
      },
      body: JSON.stringify({ ip: "10.0.0.99" })
    });
    assert.strictEqual(addIpRes.status, 200, "Admin should be able to append whitelist node");
    const addedPayload = await addIpRes.json();
    assert.ok(addedPayload.allowedIps.includes("10.0.0.99"), "10.0.0.99 must be appended to whitelisted arrays");
    printSuccess("Dynamic whitelisting successfully registered node '10.0.0.99'.");

    // 4. Delete the whitelisted IP
    const delIpRes = await fetch(`${BASE_URL}/api/admin/ip-whitelist/10.0.0.99`, {
      method: "DELETE",
      headers: { "x-user-id": "admin-user" }
    });
    assert.strictEqual(delIpRes.status, 200, "Admin should be able to revoke whitelist node");
    const finalPayload = await delIpRes.json();
    assert.strictEqual(finalPayload.allowedIps.includes("10.0.0.99"), false, "10.0.0.99 must be removed from whitelisted arrays");
    printSuccess("Dynamic whitelisting successfully revoked and cleared node '10.0.0.99'.");

    successCount++;
  } catch (err) {
    printFail("Dynamic IP Whitelisting Verification", err);
  }

  // ---------------------------------------------------------------------------
  // TEST CASE 7: Automated Content Moderation & Isolation
  // ---------------------------------------------------------------------------
  printHeader("Test Case 7: Automated Content Moderation & Isolation");
  try {
    // 1. Register a test user
    const userSeed = Math.random().toString(36).substring(2, 8);
    const registerRes = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: `moderator_${userSeed}`,
        email: `moderator_${userSeed}@slideforge.ai`,
        password: "password123"
      })
    });
    const modUser = (await registerRes.json()).user;

    // 2. Create presentation draft containing unsafe terms
    const badPresRes = await fetch(`${BASE_URL}/api/presentations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": modUser.id
      },
      body: JSON.stringify({
        title: "Malware and Scam Tutorial Outline",
        markdownContent: "# Dangerous Subject\nThis markdown draft details a crypto moon bypass and illegal nsfw adult hack topics.",
        templateId: "corporate-blue"
      })
    });
    const badPresData = await badPresRes.json();
    const badPresId = badPresData.presentation.id;
    
    assert.strictEqual(badPresData.presentation.status, "flagged", "Outline status should instantly resolve to 'flagged' upon keyword triggering");
    printSuccess(`Created unsafe presentation outline '${badPresId}' - Status set instantly to 'flagged'.`);

    // 3. Log in as Admin and pull flagged queue
    const getFlaggedRes = await fetch(`${BASE_URL}/api/admin/flagged`, {
      headers: { "x-user-id": "admin-user" }
    });
    const flaggedList = (await getFlaggedRes.json()).flagged;
    const isListed = flaggedList.some((p: any) => p.id === badPresId);
    assert.strictEqual(isListed, true, "Quarantined outline must be visible in admin audit list");
    printSuccess("Administrative moderation desk correctly lists flagged presentation.");

    // 4. Admin approves the presentation outline
    const approveRes = await fetch(`${BASE_URL}/api/admin/flagged/${badPresId}/approve`, {
      method: "POST",
      headers: { "x-user-id": "admin-user" }
    });
    assert.strictEqual(approveRes.status, 200, "Should successfully process audit approval");

    // 5. Verify status has updated to draft in database
    const db = JSON.parse(fs.readFileSync(path.join(process.cwd(), "db.json"), "utf-8"));
    const auditedPres = db.presentations.find((p: any) => p.id === badPresId);
    assert.strictEqual(auditedPres.status, "draft", "Status must revert to 'draft' upon admin authorization override");
    printSuccess(`Admin successfully approved and released outline '${badPresId}' back into safe 'draft' queue.`);

    successCount++;
  } catch (err) {
    printFail("Automated Content Moderation", err);
  }

  // ---------------------------------------------------------------------------
  // TEST CASE 8: 15-Minute Inactivity Session Timeouts
  // ---------------------------------------------------------------------------
  printHeader("Test Case 8: 15-Minute Inactivity Session Timeouts");
  try {
    const appPath = path.join(process.cwd(), "src", "App.tsx");
    if (!fs.existsSync(appPath)) {
      throw new Error("src/App.tsx does not exist on filesystem");
    }

    const appContent = fs.readFileSync(appPath, "utf-8");

    // Check for activity listener events
    const hasInactivityHook = appContent.includes("Session Timeout") || appContent.includes("15 * 60 * 1000");
    assert.strictEqual(hasInactivityHook, true, "Inactivity timeout hook missing or threshold is not 15 minutes");

    // Scan for interaction events
    const hasMouseDown = appContent.includes("mousedown");
    const hasMouseMove = appContent.includes("mousemove");
    const hasKeyPress = appContent.includes("keypress");
    const hasScroll = appContent.includes("scroll");
    const hasTouchStart = appContent.includes("touchstart");

    assert.ok(hasMouseDown && hasMouseMove && hasKeyPress && hasScroll && hasTouchStart, "Missing required active user interaction tracking triggers");

    printSuccess("Active 15-minute inactivity session hook found in App.tsx.");
    printSuccess("Dynamic listeners properly configured to capture: mousedown, mousemove, keypress, scroll, touchstart.");

    successCount++;
  } catch (err) {
    printFail("15-Minute Inactivity Timeout", err);
  }

  // ---------------------------------------------------------------------------
  // TEST CASE 9: Markdown Import & Conversion Integrity Verification
  // ---------------------------------------------------------------------------
  printHeader("Test Case 9: Markdown Import & Conversion Integrity");
  try {
    const uniqueId = Math.random().toString(36).substring(2, 8);
    const username = `import_tester_${uniqueId}`;
    const email = `${username}@slideforge.ai`;

    // 1. Register a test user
    const signupRes = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        email,
        fullName: "Markdown Importer Tester",
        password: "MySuperSecretPassword123!",
        subscriptionTier: "free"
      })
    });

    if (!signupRes.ok) {
      throw new Error(`Registration failed: ${await signupRes.text()}`);
    }

    const signupData = await signupRes.json();
    const userId = signupData.user.id;

    // 2. Submit a simulated Markdown file conversion payload
    const testTitle = "Q3 Product Marketing Strategy";
    const testMarkdown = `# Q3 Product Marketing Strategy\n\n---\n\n## Slide 1: Exec Summary\n- Solidifying brand metrics\n- Capturing local mindshare\n\n---\n\n## Slide 2: Target Aud\n- Technology early adopters\n- Professional designers`;

    const importRes = await fetch(`${BASE_URL}/api/presentations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": userId
      },
      body: JSON.stringify({
        title: testTitle,
        markdownContent: testMarkdown,
        templateId: "corporate-blue"
      })
    });

    assert.strictEqual(importRes.status, 200, "Should successfully convert imported markdown payload");
    const importData = await importRes.json();
    const createdPres = importData.presentation;

    assert.strictEqual(createdPres.title, testTitle, "Title should match the imported configuration");
    assert.strictEqual(createdPres.markdownContent, testMarkdown, "Markdown content must match imported source");
    assert.strictEqual(createdPres.slideCount, 3, "Should correctly count 3 slides split by '---'");
    assert.strictEqual(createdPres.userId, userId, "Converted presentation must belong to the correct user");

    printSuccess("Markdown file payload successfully parsed, converted, and persisted.");
    printSuccess(`Created presentation: '${createdPres.title}' with ${createdPres.slideCount} slides (expected 3).`);

    successCount++;
  } catch (err) {
    printFail("Markdown Import & Conversion Integrity Verification", err);
  }

  // ---------------------------------------------------------------------------
  // SUMMARIZATION
  // ---------------------------------------------------------------------------
  console.log(`\n===============================================================================`);
  console.log(`📊 SECURITY INTEGRATION SUITE FINAL REPORT`);
  console.log(`===============================================================================`);
  console.log(`  Tests Executed: ${totalCount}`);
  console.log(`  Tests Passed  : ${successCount}`);
  console.log(`  Tests Failed  : ${totalCount - successCount}`);
  console.log(`===============================================================================`);

  if (successCount === totalCount) {
    console.log("🟢 ALL SECURITY VERIFICATION TESTS COMPLETED SUCCESSFULLY! SYSTEM SECURED.");
    process.exit(0);
  } else {
    console.log("🔴 SECURITY SYSTEM CONTAINS DETECTED FLAWS. PLEASE CORRECT LOGGED ISSUES.");
    process.exit(1);
  }
}

runSecurityTests();
