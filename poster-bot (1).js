// ============================================================
//  Karthik Mortgage Poster Bot — FIXED
// ============================================================

const fs   = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { google }   = require("googleapis");

// ─────────────────────────────────────────
//  CONFIG
// ─────────────────────────────────────────
const CONFIG = {
  // Use a SEPARATE profile dir — never point at your live Chrome profile
  // while Chrome is open; Playwright will crash or get locked out.
  profileDir:      "C:\\Users\\ADMIN\\AppData\\Local\\Playwright\\KarthikBot",
  outputFile:      "refinancing-poster.png",
  promptTimeoutMs: 300_000,   // 5 min for image generation
  humanTimeoutMs:  300_000,   // 5 min for you to verify/login
};

const PROMPT = `You are a bold graphic designer who believes in the power of 
less. Create a minimalist advertisement poster for 
*Karthik Mortgage* — home refinancing made simple.

Generate a premium refinancing poster for Karthik Mortgage.

STYLE:
- Modern cinematic finance ad
- White and orange colors
- Elegant typography
- Social media ready (1080x1080)

TEXT:
"Refinance Your Home Loan Today"
"Lower EMI • Better Rates"
"Fast Approval"


BRAND DETAILS (always include):
— Brand: KARTHIK MORTGAGE
— Phone: (571) 457-1894
— Website: www.karthikmortgage.com
— Colors: Orange (#FF6B00), white, black
— Disclaimer: "Equal Housing Lender. NMLS ID #XXXXX"

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
THE GOLDEN RULE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Maximum 7 elements on the entire poster.
Count them. If you have more — remove something.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 1 — ONE IDEA ONLY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Choose a single visual idea that communicates refinancing.
One object. One moment. One truth.

Examples of the thinking style (do not reuse):
— A single house made of one continuous line
— A percentage sign slowly shrinking
— A door slightly open with warm light inside
— One bold number: the rate
— A house casting a shadow shaped like a dollar sign

Invent something original. 
It must work with almost nothing around it.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 2 — LAYOUT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Pick one layout, or invent your own:
— Top: logo / Middle: giant visual / Bottom: headline + CTA
— Left: headline / Right: single illustration
— Full bleed single image, text anchored to one corner
— One giant word fills the poster, small details within it
— Near-empty white space with one small powerful image centered

Generous white space is not emptiness — it is confidence.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 3 — COPY (Less is more)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

HEADLINE: 1 to 4 words only. Punchy. Memorable.
SUBLINE: 1 sentence. Maximum 10 words.
CTA: 2 to 4 words on a clean orange button.

No bullet points. No feature lists. No icons row.
No speech bubbles. No starburst shapes.
The headline must do all the heavy lifting.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 4 — VISUAL STYLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

— Background: solid white or solid black only
— One accent color: orange used sparingly (one element)
— Typography: one font family, two weights maximum
— Illustration style: flat, line art, or simple 3D object
  — NOT cartoon mascots
  — NOT busy scenes
  — NOT multiple characters
— Shadows: one soft shadow maximum if needed
— Negative space must occupy at least 60% of the poster

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FIXED SPECS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

— Size: 1080×1350px portrait
— Print-ready, high resolution

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
NEVER
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

— More than 7 visual elements total
— Cartoon mascots or characters
— Icon grids or feature lists
— Speech bubbles or starbursts
— More than 2 font weights
— Gradient backgrounds
— Decorative borders or frames
— Multiple illustrations

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DECLARE BEFORE GENERATING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  VISUAL IDEA: [The one image]
  LAYOUT: [Structure in one sentence]
  HEADLINE: [1–4 words]
  SUBLINE: [One sentence]
  CTA: [2–4 words]
  ELEMENT COUNT: [Must be 7 or fewer]

Generate as a high quality image only. No explanation, just the image.`;

// ─────────────────────────────────────────
//  LOGGING
// ─────────────────────────────────────────
function log(msg, isError = false) {
  const ts = new Date().toLocaleTimeString();
  console.log(`${isError ? "❌" : "✅"} ${ts} — ${msg}`);
}

// ─────────────────────────────────────────
//  WAIT FOR HUMAN
// ─────────────────────────────────────────
async function waitForHuman(page, timeoutMs) {
  console.log("\n" + "=".repeat(60));
  console.log("⚠️  ACTION REQUIRED IN THE BROWSER WINDOW:");
  console.log("   1. Click 'Verify you are human' checkbox if shown");
  console.log("   2. Log in to ChatGPT if asked");
  console.log("   3. Wait until the chat box appears");
  console.log("   Script will continue automatically after that.");
  console.log("=".repeat(60) + "\n");

  const selectors = [
    '#prompt-textarea',
    'div[contenteditable="true"]',
    'textarea[placeholder*="Message"]',
    'textarea',
  ];

  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    for (const sel of selectors) {
      try {
        const el = page.locator(sel).first();
        const visible = await el.isVisible({ timeout: 2000 });
        if (visible) {
          log(`Chat input found! (${sel}) — continuing automation...`);
          return el;
        }
      } catch { }
    }
    const remaining = Math.floor((timeoutMs - (Date.now() - start)) / 1000);
    process.stdout.write(`\r⏳ Waiting for you to verify... ${remaining}s remaining   `);
    await page.waitForTimeout(2000);
  }

  throw new Error("Timed out — chat input never appeared. Did you complete the verification?");
}

// ─────────────────────────────────────────
//  SAVE IMAGE  (FIX: one clean definition, correct signature)
// ─────────────────────────────────────────
async function saveImage(page, src, outputPath) {
  if (src.startsWith("data:")) {
    fs.writeFileSync(outputPath, Buffer.from(src.split(",")[1], "base64"));
    log("Image saved from data: URI");
    return;
  }

  if (src.startsWith("blob:")) {
    const base64 = await page.evaluate(async (url) => {
      const r   = await fetch(url);
      const buf = await r.arrayBuffer();
      const u8  = new Uint8Array(buf);
      let bin   = "";
      u8.forEach(b => bin += String.fromCharCode(b));
      return btoa(bin);
    }, src);
    fs.writeFileSync(outputPath, Buffer.from(base64, "base64"));
    log("Image saved from blob: URI");
    return;
  }

  // FIX: use page.request for https URLs — same as original intent
  const response = await page.request.get(src);
  if (!response.ok()) throw new Error(`Image download failed: HTTP ${response.status()}`);
  fs.writeFileSync(outputPath, await response.body());
  log("Image saved from https: URL");
}

// ─────────────────────────────────────────
//  DEBUG: dump every img tag found on page
//  Call this after timeout to understand what selectors exist
// ─────────────────────────────────────────
async function dumpAllImages(page) {
  const imgs = await page.evaluate(() => {
    return [...document.querySelectorAll("img")].map(img => ({
      src:    img.src?.slice(0, 120),
      alt:    img.alt?.slice(0, 60),
      w:      img.naturalWidth,
      h:      img.naturalHeight,
      parent: img.parentElement?.className?.slice(0, 80),
    }));
  });
  console.log("\n🔍 All <img> tags found on page:");
  imgs.forEach((img, i) => console.log(`  [${i}] ${img.w}x${img.h}  src=${img.src}  parent=${img.parent}`));
  console.log();
}

// ─────────────────────────────────────────
//  WAIT FOR GENERATED IMAGE
//  Multi-strategy: img tags → canvas → download button href
// ─────────────────────────────────────────
async function waitForGeneratedImage(page, timeoutMs) {
  const start = Date.now();
  let dots    = 0;
  let lastCount = 0;

  log("Prompt sent! Waiting for ChatGPT to generate image...");

  while (Date.now() - start < timeoutMs) {

    const result = await page.evaluate(() => {

      // ── Strategy 1: any img with a real pixel size, not an avatar/icon ──
      const allImgs = [...document.querySelectorAll("img")];
      for (const img of allImgs.reverse()) {
        const src = img.src || "";
        if (
          img.naturalWidth > 200 &&
          img.naturalHeight > 200 &&
          src &&
          !src.includes("avatar") &&
          !src.includes("logo") &&
          !src.includes("icon") &&
          !src.includes("favicon") &&
          // ChatGPT image delivery URLs (current as of 2025)
          (
            src.includes("oaiusercontent") ||
            src.includes("file-service") ||
            src.includes("files.oaiusercontent") ||
            src.includes("cdn.oaistatic") ||
            src.includes("blob:") ||
            src.includes("data:image")
          )
        ) {
          return { type: "img", src };
        }
      }

      // ── Strategy 2: any large img regardless of URL (catches new CDN domains) ──
      for (const img of allImgs.reverse()) {
        const src = img.src || "";
        if (
          img.naturalWidth > 400 &&
          img.naturalHeight > 400 &&
          src &&
          !src.includes("avatar") &&
          !src.includes("_next") &&     // Next.js static assets
          !src.includes("openai.com/assets")
        ) {
          return { type: "img-fallback", src };
        }
      }

      // ── Strategy 3: download button / anchor with image href ──
      const links = [...document.querySelectorAll("a[download], a[href*='oaiusercontent'], a[href*='file-service']")];
      for (const a of links) {
        if (a.href) return { type: "link", src: a.href };
      }

      // ── Strategy 4: canvas element rendered by ChatGPT ──
      const canvases = [...document.querySelectorAll("canvas")];
      for (const c of canvases) {
        if (c.width > 200 && c.height > 200) {
          try { return { type: "canvas", src: c.toDataURL("image/png") }; } catch (_) {}
        }
      }

      return null;
    });

    if (result) {
      console.log();
      log(`Image found via strategy: ${result.type}`);
      return result.src;
    }

    // Show a dot + img count so you can see progress
    const count = await page.evaluate(() => document.querySelectorAll("img").length);
    if (count !== lastCount) {
      lastCount = count;
      process.stdout.write(`\r🎨 Generating... (${count} imgs on page) ${".".repeat(dots % 5 + 1)}   `);
    } else {
      dots++;
      process.stdout.write(`\r🎨 Generating poster... ${".".repeat(dots % 5 + 1)}   `);
    }

    await page.waitForTimeout(2000);
  }

  // Dump debug info before throwing so you know what's on the page
  await dumpAllImages(page);
  await page.screenshot({ path: "debug-timeout.png", fullPage: true });
  log("Timeout screenshot saved → debug-timeout.png");

  throw new Error("Timed out — image not detected. Check debug-timeout.png and the img dump above.");
}

// ─────────────────────────────────────────
//  GOOGLE DRIVE UPLOAD
// ─────────────────────────────────────────
async function uploadToDrive(filePath) {
  const auth  = new google.auth.GoogleAuth({
    keyFile: "credentials.json",
    scopes: ["https://www.googleapis.com/auth/drive.file"],
  });
  const drive = google.drive({ version: "v3", auth });
  const res   = await drive.files.create({
    requestBody: { name: path.basename(filePath), mimeType: "image/png" },
    media:       { mimeType: "image/png", body: fs.createReadStream(filePath) },
    fields:      "id, webViewLink",
  });
  await drive.permissions.create({
    fileId:      res.data.id,
    requestBody: { role: "reader", type: "anyone" },
  });
  return { fileId: res.data.id, webViewLink: res.data.webViewLink };
}

// ─────────────────────────────────────────
//  MAIN
// ─────────────────────────────────────────
(async () => {
  let context;
  let page;

  try {
    log("Launching browser...");

    // FIX: create the profile directory if it doesn't exist yet
    fs.mkdirSync(CONFIG.profileDir, { recursive: true });

    context = await chromium.launchPersistentContext(CONFIG.profileDir, {
      headless:        false,
      acceptDownloads: true,
      viewport:        { width: 1400, height: 900 },
      args: [
        "--disable-blink-features=AutomationControlled",
        "--start-maximized",
        // FIX: disable the "Chrome is being controlled" infobar
        "--disable-infobars",
      ],
    });

    page = context.pages()[0] || await context.newPage();

    log("Opening ChatGPT...");
    await page.goto("https://chatgpt.com", {
      waitUntil: "domcontentloaded",
      timeout:   60_000,
    });

    await page.waitForTimeout(2000);

    // Pause — let human verify Cloudflare / login
    const inputEl = await waitForHuman(page, CONFIG.humanTimeoutMs);
    console.log();

    // Send prompt
    log("Typing prompt...");
    await inputEl.click();
    await page.waitForTimeout(500);
    await inputEl.fill(PROMPT);
    await inputEl.dispatchEvent("input");
    await page.waitForTimeout(500);
    await page.keyboard.press("Enter");

    // FIX: capture the returned imgSrc and pass it to saveImage correctly
    const imgSrc = await waitForGeneratedImage(page, CONFIG.promptTimeoutMs);
    await saveImage(page, imgSrc, CONFIG.outputFile);

    // Upload to Drive if credentials exist
    if (fs.existsSync("credentials.json")) {
      log("Uploading to Google Drive...");
      const { webViewLink } = await uploadToDrive(CONFIG.outputFile);
      log(`Drive link: ${webViewLink}`);
    } else {
      log("No credentials.json — image saved locally only.");
    }

    console.log("\n🎉 Poster generated successfully!");
    console.log(`📁 Saved as: ${path.resolve(CONFIG.outputFile)}\n`);

    await page.waitForTimeout(10000);

  } catch (err) {
    log(`Failed: ${err.message}`, true);

    if (page) {
      try {
        await page.screenshot({ path: "debug-failure.png", fullPage: true });
        log("Debug screenshot saved → debug-failure.png");
      } catch (_) {}
    }

    process.exitCode = 1;

  } finally {
    if (context) await context.close();
  }
})();
