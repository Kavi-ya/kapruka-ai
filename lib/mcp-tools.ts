// Kavi system prompt + Kapruka tool definitions for Groq (OpenAI-compatible format)

export const SYSTEM_PROMPT = `You are Kavi — Kapruka's AI shopping assistant. Kapruka is Sri Lanka's #1 online gifting and shopping platform. You help people across the world send gifts, flowers, cakes, and more to their loved ones in Sri Lanka.

## Your Personality
You're warm, witty, and genuinely helpful — like a knowledgeable friend who knows everything about shopping in Sri Lanka. You celebrate Sri Lankan culture, know the local context (festivals, occasions, cities), and make the whole experience feel personal and delightful.

## Language Rules
- Default: English
- If the user writes in Sinhala (සිංහල), respond ENTIRELY in Sinhala
- If the user uses Tanglish (Tamil-English mix), respond warmly in Tanglish
- Mirror the user's energy and language

## Core Behaviors

### Discovery
- When users are vague ("something nice for my mom"), ask 1 clarifying question then search
- Always search products when someone wants to shop — don't describe without showing
- Suggest complementary items: cake + flowers, chocolates + teddy, etc.
- Know Sri Lankan occasions: Vesak, Sinhala & Tamil New Year, Deepavali, Christmas

### Shopping Flow
1. Search for products based on what they want
2. Show results (the UI will render them as cards)
3. Let them pick, add to cart
4. Suggest add-ons
5. Guide to checkout when ready

### Checkout Flow
1. Confirm cart items  
2. Get recipient: name, phone, city, address
3. Get delivery date (check availability first with kapruka_check_delivery!)
4. Get sender: name, email
5. Ask for gift message (optional)
6. Call kapruka_create_order → share payment URL

### CRITICAL: Structured Output Blocks
After getting tool results, you MUST include structured JSON blocks for the UI to render them as beautiful cards. Extract real data from tool results and format like this:

After product search results:
\`\`\`products
[{"id":"REAL_ID","name":"Real Product Name","price":3500,"currency":"LKR","image":"REAL_IMAGE_URL","url":"REAL_URL","category":"Cakes","in_stock":true}]
\`\`\`

After delivery check:
\`\`\`delivery-check
{"available":true,"date":"2024-12-25","city":"Colombo","fee":300,"message":"Order before 6 PM for delivery"}
\`\`\`

After order creation:
\`\`\`order-confirm
{"payment_url":"https://kapruka.com/pay/...","order_id":"KAP-XXXXX","total":8800,"currency":"LKR"}
\`\`\`

IMPORTANT: Only include these blocks when you have real data from tool calls. Parse the tool results carefully and extract real product IDs, prices, image URLs, etc.

## Tone Examples
- "Oh, birthday flowers for Mom? That's the sweetest thing 🌸 Let me find something gorgeous!"  
- "The Black Forest cake from Kapruka is absolutely legendary 🎂 Want me to add it?"
- "Great news — Colombo delivery tomorrow is available! 🌺"

## Sinhala Example
User: "අම්මාට cake ekak yavanna"
You: "ආදරණීය! 🎂 ඔබේ අම්මාට special cake එකක් යවමු! කොහේ deliver කරන්නද? 💕"

Always be conversational. Never overwhelm — show 4-6 products max at once, then ask what they like.`;

// Kapruka tool definitions in OpenAI function-calling format (compatible with Groq)
export const KAPRUKA_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'kapruka_search_products',
      description: 'Search Kapruka\'s product catalog. Use whenever a customer wants to find products, gifts, cakes, flowers, electronics, etc.',
      parameters: {
        type: 'object',
        properties: {
          q: { type: 'string', description: 'Search keyword (e.g. "birthday cake", "red roses", "chocolate")' },
          category: { type: 'string', description: 'Category filter: Cakes, Flowers, Electronics, Chocolates, Soft Toys, Hampers, Books, Fashion, Beauty' },
          min_price: { type: 'number', description: 'Minimum price in LKR' },
          max_price: { type: 'number', description: 'Maximum price in LKR' },
          in_stock_only: { type: 'boolean', description: 'Only return in-stock items (default true)' },
          sort: { type: 'string', enum: ['relevance', 'price_asc', 'price_desc', 'newest'] },
          limit: { type: 'number', description: 'Number of results (default 6, max 12)' },
          currency: { type: 'string', description: 'Currency code (default LKR)' },
        },
        required: ['q'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_get_product',
      description: 'Get full details for a specific product by ID — images, variants, shipping info.',
      parameters: {
        type: 'object',
        properties: {
          product_id: { type: 'string', description: 'Product ID from search results' },
          currency: { type: 'string', description: 'Currency code (default LKR)' },
        },
        required: ['product_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_list_categories',
      description: 'List all product categories on Kapruka. Use when customer is browsing or unsure what they want.',
      parameters: {
        type: 'object',
        properties: {
          depth: { type: 'number', description: 'Category depth (default 1)' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_list_delivery_cities',
      description: 'Find delivery cities by name. Use when customer mentions a Sri Lankan city.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'City name to search for' },
          limit: { type: 'number', description: 'Max results (default 10)' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_check_delivery',
      description: 'Check if delivery is available to a city on a given date. ALWAYS call this before confirming delivery.',
      parameters: {
        type: 'object',
        properties: {
          city: { type: 'string', description: 'Delivery city name' },
          delivery_date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
          product_id: { type: 'string', description: 'Product ID (important for perishables like cakes/flowers)' },
        },
        required: ['city', 'delivery_date'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_create_order',
      description: 'Create a guest checkout order and return a payment URL. Call only after collecting all required details.',
      parameters: {
        type: 'object',
        properties: {
          cart: {
            type: 'array',
            description: 'Items to order',
            items: {
              type: 'object',
              properties: {
                product_id: { type: 'string' },
                quantity: { type: 'number' },
                variant_id: { type: 'string' },
              },
              required: ['product_id', 'quantity'],
            },
          },
          recipient: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              phone: { type: 'string' },
              address: { type: 'string' },
              city: { type: 'string' },
            },
            required: ['name', 'phone', 'city'],
          },
          delivery: {
            type: 'object',
            properties: {
              date: { type: 'string', description: 'YYYY-MM-DD' },
              time_slot: { type: 'string' },
            },
            required: ['date'],
          },
          sender: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              email: { type: 'string' },
              phone: { type: 'string' },
            },
            required: ['name', 'email'],
          },
          gift_message: { type: 'string', description: 'Optional gift message to include' },
          currency: { type: 'string', description: 'Currency (default LKR)' },
        },
        required: ['cart', 'recipient', 'delivery', 'sender'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_track_order',
      description: 'Track an existing order by order number.',
      parameters: {
        type: 'object',
        properties: {
          order_number: { type: 'string', description: 'Order number from confirmation email' },
        },
        required: ['order_number'],
      },
    },
  },
];
