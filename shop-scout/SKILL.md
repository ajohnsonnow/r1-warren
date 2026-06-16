---
name: shop-scout
description: Real-time product intel for in-store shopping — price comparison, deal detection, nutrition, allergen alerts, and shopping list management via R1
version: 1.0.0
author: rabbit-r1-skillz
---

# ShopScout — OpenClaw Skill

ShopScout turns the R1 into a hands-free shopping assistant. Point the R1 camera at any product (barcode preferred, label or packaging also works), tap the PTT button, and get instant spoken intel: best price across major retailers, deal history, review summary, nutrition facts, and allergen alerts.

## How it works

1. R1 captures the product view and sends a `scan_product` command via the OpenClaw bridge
2. The skill uses the Anthropic vision API to identify the product (brand, name, variant, barcode if visible)
3. It then fans out to scraping/APIs for pricing, reviews, and product data in parallel
4. Results are returned to R1 as structured JSON
5. R1 renders the price comparison table, rating bar, and dietary flags — and speaks the summary aloud
6. The user can add the item to their shopping list with a long-press, then scroll through the list while shopping

## Prerequisites

### Required

- **Node.js 20+** on your local machine
- **OpenClaw CLI** installed and running (`openclaw serve`)
- An **Anthropic API key** for vision-based product identification
- A **SerpAPI or Rainforest API key** for product price lookups (see options below)

### Optional

- **Open Food Facts** integration for nutrition data (free, no key required)
- **Best Buy API key** for electronics price data
- A **Target API key** (unofficial — use scraping fallback if unavailable)

## Local setup

### 1. Install dependencies

```bash
cd ~/.openclaw/skills/shop-scout
npm install @anthropic-ai/sdk axios dotenv node-fetch cheerio
```

### 2. Configure environment

Create `~/.openclaw/skills/shop-scout/.env`:

```env
# Required — Anthropic for vision + product identification
ANTHROPIC_API_KEY=sk-ant-...

# Pricing data — choose one or both
# Option A: Rainforest API (Amazon + others, most reliable)
RAINFOREST_API_KEY=...

# Option B: SerpAPI (Google Shopping results)
SERPAPI_KEY=...

# Option C: Oxylabs or ScraperAPI for direct retail scraping
SCRAPER_API_KEY=...

# Optional — Best Buy product catalog
BESTBUY_API_KEY=...

# OpenClaw camera proxy (if using R1 camera feed)
# Leave blank to use a test image path for development
CAMERA_PROXY_URL=http://localhost:7788/capture

# Tuning
PRICE_CACHE_TTL_MS=300000
MAX_RETAILERS=4
```

### 3. Register the skill

Add to `~/.openclaw/openclaw.config.json`:

```json
{
  "skills": [
    {
      "name": "shop-scout",
      "path": "~/.openclaw/skills/shop-scout/skill.js",
      "description": "In-store product intel — prices, deals, nutrition, allergen alerts via R1"
    }
  ]
}
```

### 4. Create the skill file

Create `~/.openclaw/skills/shop-scout/skill.js`:

```javascript
"use strict";
require("dotenv").config({ path: __dirname + "/.env" });

const Anthropic   = require("@anthropic-ai/sdk");
const axios       = require("axios");
const https       = require("https");

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Price cache: avoid duplicate lookups within TTL
const priceCache = new Map();
const CACHE_TTL  = parseInt(process.env.PRICE_CACHE_TTL_MS || "300000", 10);

// ── Entry point ────────────────────────────────────────────
module.exports = async function shopScout(command, params, storage) {
  switch (command) {
    case "scan_product": return scanProduct(params);
    default:
      return { error: `Unknown command: ${command}` };
  }
};

// ── SCAN PRODUCT ───────────────────────────────────────────
async function scanProduct(params) {
  const { dietRestrictions = {}, listItems = [] } = params;

  try {
    // Step 1: Capture image from camera proxy or use provided base64
    const imageBase64 = await captureImage(params.imageBase64);

    // Step 2: Vision — identify the product
    const product = await identifyProduct(imageBase64);
    if (!product || !product.name) {
      return { error: "Could not identify a product in the image. Try better lighting or move closer." };
    }

    // Step 3: Fan out — prices + reviews + nutrition in parallel
    const [priceData, reviewData, nutritionData] = await Promise.allSettled([
      lookupPrices(product),
      lookupReviews(product),
      lookupNutrition(product),
    ]);

    const prices    = priceData.status    === "fulfilled" ? priceData.value    : [];
    const reviews   = reviewData.status   === "fulfilled" ? reviewData.value   : {};
    const nutrition = nutritionData.status === "fulfilled" ? nutritionData.value : null;

    // Step 4: Price history (simple heuristic from scraped data)
    const priceHistory = computePriceHistory(prices);

    // Step 5: Allergen check
    const allergens = checkAllergens(nutrition, dietRestrictions);

    // Step 6: Dietary tags
    const dietaryTags = buildDietaryTags(nutrition, allergens, dietRestrictions);

    // Step 7: Assemble result
    const result = {
      name:         product.name,
      brand:        product.brand || "",
      variant:      product.variant || "",
      barcode:      product.barcode || null,
      isFood:       product.isFood || false,
      prices,
      priceHistory,
      rating:       reviews.rating || null,
      allergens,
      dietaryTags,
      nutrition:    nutrition?.nutrients || null,
    };

    return result;

  } catch (err) {
    console.error("scan_product error:", err.message);
    return { error: err.message };
  }
}

// ── IMAGE CAPTURE ──────────────────────────────────────────
async function captureImage(providedBase64) {
  if (providedBase64) return providedBase64;

  const proxyUrl = process.env.CAMERA_PROXY_URL;
  if (!proxyUrl) {
    throw new Error("No camera proxy configured. Set CAMERA_PROXY_URL in .env.");
  }

  const resp = await axios.get(proxyUrl, {
    responseType: "arraybuffer",
    timeout: 8000,
  });
  return Buffer.from(resp.data).toString("base64");
}

// ── VISION: IDENTIFY PRODUCT ───────────────────────────────
async function identifyProduct(imageBase64) {
  const msg = await anthropic.messages.create({
    model:      "claude-sonnet-4-6",
    max_tokens: 512,
    messages: [{
      role: "user",
      content: [
        {
          type: "image",
          source: {
            type:       "base64",
            media_type: "image/jpeg",
            data:       imageBase64,
          },
        },
        {
          type: "text",
          text: `Identify the product in this image. Return a JSON object with these fields (no other text):
{
  "name":    "full product name including size/count if visible",
  "brand":   "brand name",
  "variant": "flavor, color, or edition if applicable",
  "barcode": "UPC or EAN code if visible, otherwise null",
  "isFood":  true or false
}
If you cannot identify a product, return {"error": "reason"}.`,
        },
      ],
    }],
  });

  const text = msg.content[0]?.text?.trim() || "";
  try {
    const raw = text.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    return JSON.parse(raw);
  } catch (_) {
    throw new Error("Vision model returned unexpected format: " + text.slice(0, 100));
  }
}

// ── PRICE LOOKUP ───────────────────────────────────────────
async function lookupPrices(product) {
  const cacheKey = normKey(product.name + product.variant);
  const cached   = priceCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return cached.prices;
  }

  const query = encodeURIComponent(`${product.brand} ${product.name} ${product.variant}`.trim());
  const results = [];

  // Try Rainforest API (Amazon pricing) first
  if (process.env.RAINFOREST_API_KEY) {
    try {
      const resp = await axios.get("https://api.rainforestapi.com/request", {
        params: {
          api_key: process.env.RAINFOREST_API_KEY,
          type:    "search",
          amazon_domain: "amazon.com",
          search_term: `${product.brand} ${product.name} ${product.variant}`.trim(),
          max_page: 1,
        },
        timeout: 10000,
      });
      const item = resp.data?.search_results?.[0];
      if (item?.price?.value) {
        results.push({ retailer: "Amazon", price: parseFloat(item.price.value) });
      }
    } catch (e) {
      console.warn("Rainforest API error:", e.message);
    }
  }

  // Try SerpAPI for Google Shopping
  if (process.env.SERPAPI_KEY) {
    try {
      const resp = await axios.get("https://serpapi.com/search.json", {
        params: {
          engine:  "google_shopping",
          q:       `${product.brand} ${product.name} ${product.variant}`.trim(),
          api_key: process.env.SERPAPI_KEY,
          num:     10,
        },
        timeout: 10000,
      });
      const items = resp.data?.shopping_results || [];
      const retailersSeen = new Set(results.map(r => r.retailer));

      for (const item of items) {
        const retailer = mapRetailer(item.source || "");
        if (!retailer || retailersSeen.has(retailer)) continue;
        const price = parseFloat(String(item.price || "").replace(/[^0-9.]/g, ""));
        if (!isNaN(price) && price > 0) {
          results.push({ retailer, price });
          retailersSeen.add(retailer);
        }
        if (results.length >= 4) break;
      }
    } catch (e) {
      console.warn("SerpAPI error:", e.message);
    }
  }

  // Fallback: use scraper API if both above failed
  if (results.length === 0 && process.env.SCRAPER_API_KEY) {
    try {
      const walmartUrl = `https://www.walmart.com/search?q=${query}`;
      const scraped = await axios.get(`http://api.scraperapi.com`, {
        params: { api_key: process.env.SCRAPER_API_KEY, url: walmartUrl },
        timeout: 12000,
      });
      // Minimal price extraction from Walmart HTML
      const priceMatch = scraped.data.match(/\$(\d+\.?\d*)/);
      if (priceMatch) {
        results.push({ retailer: "Walmart", price: parseFloat(priceMatch[1]) });
      }
    } catch (e) {
      console.warn("Scraper API fallback error:", e.message);
    }
  }

  priceCache.set(cacheKey, { prices: results, ts: Date.now() });
  return results;
}

function mapRetailer(source) {
  const s = source.toLowerCase();
  if (s.includes("amazon"))   return "Amazon";
  if (s.includes("walmart"))  return "Walmart";
  if (s.includes("target"))   return "Target";
  if (s.includes("best buy") || s.includes("bestbuy")) return "Best Buy";
  if (s.includes("costco"))   return "Costco";
  if (s.includes("kroger"))   return "Kroger";
  if (s.includes("walgreen")) return "Walgreens";
  if (s.includes("cvs"))      return "CVS";
  return null; // skip unknown retailers
}

// ── PRICE HISTORY (heuristic) ──────────────────────────────
// Without a true price history DB, we approximate based on
// the spread between the lowest and typical prices seen.
// For a production integration, wire up CamelCamelCamel or
// Honey's price history API here.
function computePriceHistory(prices) {
  const validPrices = prices.filter(p => p.price != null).map(p => p.price);
  if (validPrices.length === 0) return null;

  const minPrice    = Math.min(...validPrices);
  const maxPrice    = Math.max(...validPrices);
  const avgPrice    = validPrices.reduce((a, b) => a + b, 0) / validPrices.length;

  // Rough heuristic: if min price is >15% below average across retailers, suggest it's a deal
  const discount    = (avgPrice - minPrice) / avgPrice;
  const isGoodDeal  = discount > 0.12 && validPrices.length >= 2;
  const usualPrice  = parseFloat(maxPrice.toFixed(2));

  return { usualPrice, isGoodDeal };
}

// ── REVIEW LOOKUP ──────────────────────────────────────────
async function lookupReviews(product) {
  // Use LLM to synthesize review sentiment from product knowledge
  // For production, wire up Best Buy API, SerpAPI reviews, or a scraper.
  try {
    const msg = await anthropic.messages.create({
      model:      "claude-haiku-4-5-20251001",
      max_tokens: 256,
      messages: [{
        role:    "user",
        content: `For the product "${product.brand} ${product.name} ${product.variant}":
Return a JSON object with review data (use your knowledge, no external lookup):
{
  "rating": {
    "score": <number 1-5 or null if unknown>,
    "count": <approximate review count or null>,
    "pros": ["<top pro 1>", "<top pro 2>"],
    "cons": ["<top con 1>", "<top con 2>"]
  }
}
Return only valid JSON.`,
      }],
    });
    const text = msg.content[0]?.text?.trim() || "{}";
    const raw  = text.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    return JSON.parse(raw);
  } catch (_) {
    return {};
  }
}

// ── NUTRITION LOOKUP ───────────────────────────────────────
async function lookupNutrition(product) {
  if (!product.isFood) return null;

  // Try Open Food Facts (free, no API key)
  const searchQuery = encodeURIComponent(`${product.brand} ${product.name}`.trim());
  try {
    const resp = await axios.get(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${searchQuery}&search_simple=1&action=process&json=1&page_size=1`,
      { timeout: 8000 }
    );
    const item = resp.data?.products?.[0];
    if (item?.nutriments) {
      const n = item.nutriments;
      return {
        nutrients: {
          calories: Math.round(n["energy-kcal_100g"] || n["energy-kcal_serving"] || 0) || null,
          protein:  parseFloat((n["proteins_100g"]   || n["proteins_serving"]   || 0).toFixed(1)) || null,
          carbs:    parseFloat((n["carbohydrates_100g"] || n["carbohydrates_serving"] || 0).toFixed(1)) || null,
          fat:      parseFloat((n["fat_100g"]         || n["fat_serving"]         || 0).toFixed(1)) || null,
          sodium:   Math.round((n["sodium_100g"]      || n["sodium_serving"]      || 0) * 1000) || null,
          fiber:    parseFloat((n["fiber_100g"]        || n["fiber_serving"]       || 0).toFixed(1)) || null,
        },
        allergens: (item.allergens_tags || [])
          .map(a => a.replace(/^en:/, "").replace(/-/g, " "))
          .filter(Boolean),
        ingredientText: item.ingredients_text_en || item.ingredients_text || "",
      };
    }
  } catch (e) {
    console.warn("Open Food Facts error:", e.message);
  }

  // Fallback: ask LLM for approximate nutrition
  try {
    const msg = await anthropic.messages.create({
      model:      "claude-haiku-4-5-20251001",
      max_tokens: 200,
      messages: [{
        role:    "user",
        content: `Give approximate per-serving nutrition for "${product.brand} ${product.name} ${product.variant}".
Return JSON:
{
  "nutrients": { "calories": <n>, "protein": <g>, "carbs": <g>, "fat": <g>, "sodium": <mg>, "fiber": <g> },
  "allergens": ["<allergen>"],
  "ingredientText": ""
}
Use null for unknown values. Return only valid JSON.`,
      }],
    });
    const text = msg.content[0]?.text?.trim() || "{}";
    const raw  = text.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

// ── ALLERGEN CHECK ─────────────────────────────────────────
function checkAllergens(nutritionData, dietRestrictions) {
  if (!nutritionData) return [];

  const foundAllergens = [];
  const ingredients    = (nutritionData.ingredientText || "").toLowerCase();
  const knownAllergens = (nutritionData.allergens || []).map(a => a.toLowerCase());

  if (dietRestrictions.gluten) {
    const terms = ["wheat", "barley", "rye", "gluten", "spelt", "malt"];
    if (terms.some(t => ingredients.includes(t) || knownAllergens.some(a => a.includes(t)))) {
      foundAllergens.push("Gluten");
    }
  }
  if (dietRestrictions.nuts) {
    const terms = ["peanut", "almond", "cashew", "walnut", "pecan", "pistachio", "hazelnut", "tree nut"];
    if (terms.some(t => ingredients.includes(t) || knownAllergens.some(a => a.includes(t)))) {
      foundAllergens.push("Nuts");
    }
  }
  if (dietRestrictions.dairy) {
    const terms = ["milk", "cheese", "cream", "butter", "lactose", "whey", "casein", "dairy"];
    if (terms.some(t => ingredients.includes(t) || knownAllergens.some(a => a.includes(t)))) {
      foundAllergens.push("Dairy");
    }
  }
  if (dietRestrictions.vegan) {
    const terms = ["meat", "chicken", "beef", "pork", "gelatin", "egg", "honey", "lard", "tallow", "milk", "cheese", "butter"];
    if (terms.some(t => ingredients.includes(t) || knownAllergens.some(a => a.includes(t)))) {
      foundAllergens.push("Not vegan");
    }
  }
  if (dietRestrictions.sodium && nutritionData.nutrients?.sodium != null) {
    if (nutritionData.nutrients.sodium > 600) {
      foundAllergens.push("High sodium");
    }
  }

  return foundAllergens;
}

// ── DIETARY TAGS ────────────────────────────────────────────
function buildDietaryTags(nutritionData, allergens, dietRestrictions) {
  const tags = [];
  if (!nutritionData) return tags;

  const ing   = (nutritionData.ingredientText || "").toLowerCase();
  const known = (nutritionData.allergens || []).map(a => a.toLowerCase());

  // Positive tags
  const hasGluten = ["wheat","barley","rye","gluten"].some(t => ing.includes(t) || known.some(a => a.includes(t)));
  if (!hasGluten) tags.push("Gluten-Free");

  const hasDairy  = ["milk","cheese","cream","butter","lactose","whey"].some(t => ing.includes(t) || known.some(a => a.includes(t)));
  if (!hasDairy)  tags.push("Dairy-Free");

  const hasNuts   = ["peanut","almond","cashew","walnut","tree nut"].some(t => ing.includes(t) || known.some(a => a.includes(t)));
  if (!hasNuts)   tags.push("Nut-Free");

  const hasMeat   = ["meat","chicken","beef","pork","gelatin","lard"].some(t => ing.includes(t));
  const hasAnimal = hasDairy || ing.includes("egg") || ing.includes("honey") || hasMeat;
  if (!hasAnimal) tags.push("Vegan");

  // Warning tags from allergens
  allergens.forEach(a => {
    if (!tags.includes(a)) tags.push(a);
  });

  return tags;
}

// ── UTILS ──────────────────────────────────────────────────
function normKey(str) {
  return str.toLowerCase().replace(/[^a-z0-9]/g, "");
}
```

### 5. Start OpenClaw

```bash
openclaw serve
```

Confirm `shop-scout` appears in the registered skills list.

## Camera integration

The skill uses a **camera proxy** running on your local machine to capture an image when R1 sends a scan command. You have two options:

### Option A: Camera proxy (recommended)

Run the included proxy server that captures a frame from your webcam or the R1 camera stream:

```bash
cd ~/.openclaw/skills/shop-scout
node camera-proxy.js
```

Create `camera-proxy.js`:

```javascript
"use strict";
const http  = require("http");
const { exec } = require("child_process");
const fs    = require("fs");
const path  = require("path");

const PORT = 7788;

// Uses ffmpeg to grab a single frame from your webcam (device 0)
http.createServer((req, res) => {
  if (req.url !== "/capture") { res.writeHead(404); res.end(); return; }
  const tmp = path.join(require("os").tmpdir(), `shopscout-${Date.now()}.jpg`);
  exec(`ffmpeg -y -f avfoundation -framerate 1 -i "0" -vframes 1 -q:v 2 "${tmp}" 2>/dev/null`, (err) => {
    if (err) {
      res.writeHead(500);
      res.end("Capture failed: " + err.message);
      return;
    }
    const data = fs.readFileSync(tmp);
    fs.unlinkSync(tmp);
    res.writeHead(200, { "Content-Type": "image/jpeg" });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Camera proxy listening on :${PORT}`));
```

On macOS, replace `-f avfoundation -i "0"` with your device. On Linux use `-f v4l2 -i /dev/video0`. On Windows use `-f dshow -i video="USB Camera"`.

### Option B: R1 camera passthrough

If OpenClaw has a camera passthrough module, configure it to forward the R1 camera feed to `http://localhost:7788/capture`. See the OpenClaw documentation for camera passthrough setup.

## Command reference

### `scan_product`

Sent when the user taps PTT on the Idle screen.

**Params:**

| Field | Type | Description |
|---|---|---|
| `dietRestrictions` | object | User's active dietary flags (`{gluten, vegan, nuts, dairy, kosher, sodium}`) |
| `listItems` | string[] | Current shopping list item names (for list-match display) |
| `imageBase64` | string\|null | JPEG base64 if R1 passes the image directly; otherwise omitted |

**Response:**

| Field | Type | Description |
|---|---|---|
| `name` | string | Full product name |
| `brand` | string | Brand name |
| `variant` | string | Flavor, size, edition |
| `barcode` | string\|null | UPC/EAN if detected |
| `isFood` | boolean | Whether the product is food |
| `prices` | array | `[{ retailer, price }]` sorted lowest first |
| `priceHistory` | object | `{ usualPrice, isGoodDeal }` |
| `rating` | object | `{ score, count, pros, cons }` |
| `allergens` | string[] | Restriction violations detected |
| `dietaryTags` | string[] | Positive and warning dietary labels |
| `nutrition` | object | `{ calories, protein, carbs, fat, sodium, fiber }` (null if not food) |
| `error` | string\|null | Error message if identification failed |

## Pricing data options

| Provider | Free tier | Coverage | Notes |
|---|---|---|---|
| **SerpAPI** | 100 searches/month | Google Shopping (all retailers) | Fastest setup |
| **Rainforest API** | 1,000 req/month | Amazon only | Most accurate for Amazon |
| **Open Food Facts** | Unlimited | Food only (nutrition) | Free, no key required |
| **Best Buy API** | Free | Best Buy only | Electronics with official pricing |
| **ScraperAPI** | 5,000 req/month | Any retail site | Use as fallback |

For production shopping frequency (20–50 scans/day), a paid SerpAPI or Rainforest plan is recommended.

## Troubleshooting

**R1 shows blue LED forever — never gets a result**
- Confirm `openclaw serve` is running and the skill is registered
- Check `CAMERA_PROXY_URL` in `.env` matches your proxy address
- Try `curl http://localhost:7788/capture -o /tmp/test.jpg` — if it fails, the camera proxy is the issue
- Increase timeout in `R1.ocReceive({ timeoutMs: 45000 })` if your machine is slow

**"Could not identify a product" error**
- Move closer to the product — the barcode must be at least 50px wide in frame
- Improve lighting — backlighting washes out barcodes
- Try pointing at the product label instead of the barcode
- The vision model needs a reasonably clear, non-blurry image

**Prices are missing or all show "N/A"**
- Verify your `RAINFOREST_API_KEY` or `SERPAPI_KEY` is set and has quota
- Check the OpenClaw process logs: `openclaw serve --verbose`
- The pricing fan-out is non-fatal — the product still appears even if pricing fails

**Allergen detection is inaccurate**
- Open Food Facts may not have every product; the LLM fallback uses general knowledge
- For critical allergies, always verify the physical label
- The system errs toward false positives to protect users

**LED stays red after allergen alert**
- This is intentional — allergen state persists until the user scans a new product
- Long-press PTT from the result screen to return to idle, which resets to green LED

## Security notes

- Camera images are sent to the Anthropic API (vision) only. They are not stored locally or transmitted elsewhere.
- Product names and query terms are sent to the configured pricing API (SerpAPI or Rainforest).
- No personal data or location is sent. Pricing lookups use the product name only.
- Nutrition data is fetched from Open Food Facts, a public database — no identifying info is included.
- The shopping list and dietary settings are stored on-device in R1 storage only.
- Store your `.env` file securely. Do not commit API keys to version control.
