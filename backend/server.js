import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import http from 'http';
import { WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, 'data', 'db.json');

const app = express();
const PORT = process.env.PORT || 3001;

const JWT_SECRET = 'stakeup_jwt_secret_key_2026';

app.use(cors());
app.use(express.json());

// Create HTTP server to run Express and WebSockets on the same port
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const socketSubscriptions = new Map(); // socket -> rollNumber

// WebSocket connection management
wss.on('connection', (ws) => {
  console.log('[WebSocket Server] New client connection opened.');
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      if (data.type === 'subscribe' && data.rollNumber) {
        const cleanRoll = data.rollNumber.toUpperCase();
        socketSubscriptions.set(ws, cleanRoll);
        console.log(`[WebSocket Server] Client subscribed to student balance updates: ${cleanRoll}`);
      }
    } catch (err) {
      console.error('[WebSocket Server] Message error:', err);
    }
  });

  ws.on('close', () => {
    socketSubscriptions.delete(ws);
    console.log('[WebSocket Server] Client connection closed.');
  });
});

// Broadcast balance update helper
function broadcastBalanceUpdate(rollNumber, mockMoneyBalance, rewardCreditsBalance) {
  const cleanRoll = rollNumber.toUpperCase();
  wss.clients.forEach((client) => {
    if (client.readyState === 1 && socketSubscriptions.get(client) === cleanRoll) {
      client.send(JSON.stringify({
        type: 'balance_update',
        mockMoneyBalance,
        rewardCreditsBalance
      }));
    }
  });
}

// Transaction write lock helper to prevent race conditions on db.json mutations
let isWriting = false;
const writeQueue = [];

function enqueueWrite(dbData) {
  return new Promise((resolve, reject) => {
    writeQueue.push({ dbData, resolve, reject });
    processWriteQueue();
  });
}

function processWriteQueue() {
  if (isWriting || writeQueue.length === 0) return;
  
  isWriting = true;
  const { dbData, resolve, reject } = writeQueue.shift();
  
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(dbData, null, 2), 'utf8');
    resolve(true);
  } catch (error) {
    console.error('Error writing to database in transaction:', error);
    reject(error);
  } finally {
    isWriting = false;
    processTick();
  }
}

function processTick() {
  setImmediate(processWriteQueue);
}

// Helper to read database
function readDb() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading database file, returning default schema:', error);
    return {
      students: [],
      canteenItems: [
        { "name": "Samosa", "creditCost": 20 },
        { "name": "Coffee", "creditCost": 30 },
        { "name": "Meal Combo", "creditCost": 150 },
        { "name": "Fruit Bowl", "creditCost": 40 }
      ],
      transactions: [],
      challenges: [],
      dailyChallenges: [],
      stakeRecords: [],
      submissions: [],
      perks: [],
      redemptions: [],
      systemConfig: {
        maxAttendanceBoostPerSemester: 5,
        minBaselineAttendanceRequired: 70,
        maxStakeAmountPerChallenge: 120,
        maxActiveChallengesPerStudent: 3
      },
      attendanceBoostLedger: []
    };
  }
}

// JWT verification middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access Denied: No Session Token Provided.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Access Denied: Invalid Session.' });
    }
    req.user = user;
    next();
  });
}

// ----------------- GEMINI API CALLER -----------------
async function callGemini(promptText) {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) {
    throw new Error('Google AI Studio credentials not configured.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: promptText
        }]
      }]
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error: Status ${response.status} - ${errText}`);
  }

  const data = await response.json();
  const outputText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!outputText) {
    throw new Error('Gemini API returned empty text response.');
  }

  return outputText.trim();
}

// ----------------- AUTHENTICATION -----------------

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { rollNumber, password } = req.body;
  
  if (!rollNumber || !password) {
    return res.status(400).json({ error: 'Roll number and password are required.' });
  }

  const db = readDb();
  const users = db.students || [];
  const user = users.find(u => u.rollNumber.toUpperCase() === rollNumber.toUpperCase());

  if (!user) {
    return res.status(401).json({ error: 'Invalid Roll Number or Password.' });
  }

  const passwordIsValid = bcrypt.compareSync(password, user.passwordHash);
  if (!passwordIsValid) {
    return res.status(401).json({ error: 'Invalid Roll Number or Password.' });
  }

  const token = jwt.sign(
    { rollNumber: user.rollNumber, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  const { passwordHash, ...userProfile } = user;
  res.json({ token, student: userProfile });
});

// GET /api/student - Get current authenticated user details
app.get('/api/student', authenticateToken, (req, res) => {
  const db = readDb();
  const user = db.students.find(u => u.rollNumber === req.user.rollNumber);
  if (!user) {
    return res.status(404).json({ error: 'Student profile not found.' });
  }
  const { passwordHash, ...userProfile } = user;
  res.json(userProfile);
});

// GET /api/student/lookup/:rollNumber - Look up a student by roll number (Staff POS only)
app.get('/api/student/lookup/:rollNumber', authenticateToken, (req, res) => {
  if (req.user.role !== 'staff' && req.user.role !== 'faculty') {
    return res.status(403).json({ error: 'Access denied: Staff clearance required.' });
  }

  const db = readDb();
  const student = db.students.find(s => s.rollNumber.toUpperCase() === req.params.rollNumber.toUpperCase() && s.role === 'student');
  
  if (!student) {
    return res.status(404).json({ error: 'Student not found with this roll number.' });
  }

  const { passwordHash, ...studentProfile } = student;
  res.json(studentProfile);
});

// ----------------- CANTEEN POS -----------------

// GET /api/canteen-items - Retrieve preset canteen foods
app.get('/api/canteen-items', authenticateToken, (req, res) => {
  const db = readDb();
  res.json(db.canteenItems || []);
});

// POST /api/pos/redeem - Deduct credits via POS scanner/manual
app.post('/api/pos/redeem', authenticateToken, async (req, res) => {
  if (req.user.role !== 'staff' && req.user.role !== 'faculty') {
    return res.status(403).json({ error: 'Access denied: Staff credentials required.' });
  }

  const { rollNumber, creditCost, itemName } = req.body;
  if (!rollNumber || creditCost === undefined || !itemName) {
    return res.status(400).json({ error: 'Roll number, item name, and cost are required.' });
  }

  const db = readDb();
  const student = db.students.find(s => s.rollNumber.toUpperCase() === rollNumber.toUpperCase() && s.role === 'student');
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  if (student.rewardCreditsBalance < creditCost) {
    return res.status(400).json({ error: `Insufficient balance! Student has ${student.rewardCreditsBalance} CRD. Cost: ${creditCost} CRD.` });
  }

  // BEGIN TRANSACTION WRAP
  student.rewardCreditsBalance -= Number(creditCost);

  const newRedemption = {
    id: `red-pos-${Date.now()}`,
    studentId: student.rollNumber,
    perkId: `canteen-${itemName.toLowerCase().replace(/\s+/g, '-')}`,
    creditsSpent: Number(creditCost),
    redeemedAt: new Date().toISOString(),
    status: 'used',
    redemptionCode: `STKUP-POS-${Math.floor(100000 + Math.random() * 900000)}`,
    redeemedVia: 'canteen-pos',
    staffId: req.user.rollNumber
  };

  const newTx = {
    id: `tx-pos-${Date.now()}`,
    studentId: student.rollNumber,
    type: 'credit_spent',
    amount: Number(creditCost),
    timestamp: new Date().toISOString(),
    note: `POS Canteen purchase: "${itemName}" (Deducted by Staff ${req.user.name})`
  };

  db.redemptions = db.redemptions || [];
  db.redemptions.push(newRedemption);
  db.transactions.push(newTx);
  
  await enqueueWrite(db);
  // COMMIT TRANSACTION WRAP

  // Trigger WebSocket Real-Time Broadcast
  broadcastBalanceUpdate(student.rollNumber, student.mockMoneyBalance, student.rewardCreditsBalance);

  res.json({
    success: true,
    student: {
      rollNumber: student.rollNumber,
      name: student.name,
      avatar: student.avatar,
      rewardCreditsBalance: student.rewardCreditsBalance
    },
    redemptionRecord: newRedemption
  });
});

// ----------------- LEETCODE DAILY CHALLENGE AUTOMATION -----------------

async function fetchLeetcodeDaily() {
  try {
    const query = `
      query questionOfToday {
        activeDailyCodingChallengeQuestion {
          date
          link
          question {
            title
            titleSlug
            difficulty
          }
        }
      }
    `;
    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
      },
      body: JSON.stringify({ query })
    });
    
    if (!response.ok) throw new Error(`Leetcode GraphQL returned status ${response.status}`);
    
    const data = await response.json();
    const challenge = data?.data?.activeDailyCodingChallengeQuestion;
    if (!challenge?.question) throw new Error('Empty response from LeetCode');
    
    return {
      date: challenge.date,
      title: challenge.question.title,
      slug: challenge.question.titleSlug,
      difficulty: challenge.question.difficulty
    };
  } catch (error) {
    console.warn('LeetCode GraphQL failed, returning fallback challenge:', error.message);
    
    const fallbacks = [
      { title: "Two Sum", slug: "two-sum", difficulty: "Easy" },
      { title: "Add Two Numbers", slug: "add-two-numbers", difficulty: "Medium" },
      { title: "Longest Substring Without Repeating Characters", slug: "longest-substring-without-repeating-characters", difficulty: "Medium" },
      { title: "Median of Two Sorted Arrays", slug: "median-of-two-sorted-arrays", difficulty: "Hard" },
      { title: "Container With Most Water", slug: "container-with-most-water", difficulty: "Medium" }
    ];
    
    const index = new Date().getDate() % fallbacks.length;
    const selected = fallbacks[index];
    
    return {
      date: new Date().toISOString().split('T')[0],
      title: selected.title,
      slug: selected.slug,
      difficulty: selected.difficulty
    };
  }
}

function getCreditsForDifficulty(difficulty) {
  switch (difficulty?.toLowerCase()) {
    case 'hard': return 35;
    case 'medium': return 20;
    default: return 10;
  }
}

// POST /api/challenges/daily/generate - Fetch and publish daily challenge
app.post('/api/challenges/daily/generate', authenticateToken, async (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ error: 'Access Denied: Faculty clearance required.' });
  }

  try {
    const dailyData = await fetchLeetcodeDaily();
    const db = readDb();
    
    db.dailyChallenges = db.dailyChallenges || [];
    let dailyChallenge = db.dailyChallenges.find(dc => dc.date === dailyData.date);
    
    const rewardCredits = getCreditsForDifficulty(dailyData.difficulty);

    const challengeObj = {
      id: `lc-daily-${dailyData.date}`,
      title: `LeetCode Daily Challenge: ${dailyData.title}`,
      description: `Complete today's daily coding problem on LeetCode: "${dailyData.title}" (${dailyData.difficulty}). Slug: ${dailyData.slug}. Verify your progress live using API Sync.`,
      createdBy: 'faculty',
      category: 'coding',
      stakeRequired: 80,
      rewardCreditsOnSuccess: rewardCredits,
      deadline: new Date(new Date().setHours(23, 59, 59, 999)).toISOString(),
      status: 'open',
      verificationType: 'api'
    };

    if (!dailyChallenge) {
      dailyChallenge = {
        id: `daily-${Date.now()}`,
        date: dailyData.date,
        leetcodeSlug: dailyData.slug,
        title: dailyData.title,
        difficulty: dailyData.difficulty,
        rewardCredits,
        autoGenerated: true
      };
      
      db.dailyChallenges.push(dailyChallenge);
      
      db.challenges = db.challenges || [];
      const index = db.challenges.findIndex(c => c.id === challengeObj.id);
      if (index !== -1) {
        db.challenges[index] = challengeObj;
      } else {
        db.challenges.push(challengeObj);
      }
      
      await enqueueWrite(db);
    }

    res.json({ success: true, dailyChallenge, challenge: challengeObj });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/challenges/daily/override - Manually swap daily challenge with custom problem
app.post('/api/challenges/daily/override', authenticateToken, async (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ error: 'Access Denied: Faculty clearance required.' });
  }

  const { title, leetcodeSlug, difficulty } = req.body;
  if (!title || !leetcodeSlug || !difficulty) {
    return res.status(400).json({ error: 'Title, leetcodeSlug, and difficulty are required.' });
  }

  const db = readDb();
  const dateStr = new Date().toISOString().split('T')[0];
  const rewardCredits = getCreditsForDifficulty(difficulty);

  const dailyChallenge = {
    id: `daily-${Date.now()}`,
    date: dateStr,
    leetcodeSlug,
    title,
    difficulty,
    rewardCredits,
    autoGenerated: false
  };

  const challengeObj = {
    id: `lc-daily-${dateStr}`,
    title: `LeetCode Override challenge: ${title}`,
    description: `Complete today's custom assigned problem on LeetCode: "${title}" (${difficulty}). Slug: ${leetcodeSlug}. Verify your progress live using API Sync.`,
    createdBy: 'faculty',
    category: 'coding',
    stakeRequired: 80,
    rewardCreditsOnSuccess: rewardCredits,
    deadline: new Date(new Date().setHours(23, 59, 59, 999)).toISOString(),
    status: 'open',
    verificationType: 'api'
  };

  db.dailyChallenges = db.dailyChallenges || [];
  db.dailyChallenges = db.dailyChallenges.filter(dc => dc.date !== dateStr);
  db.dailyChallenges.push(dailyChallenge);

  db.challenges = db.challenges || [];
  db.challenges = db.challenges.filter(c => c.id !== challengeObj.id);
  db.challenges.push(challengeObj);

  await enqueueWrite(db);
  res.json({ success: true, dailyChallenge, challenge: challengeObj });
});

// ----------------- GEMINI CHAT / HINT ENDPOINTS -----------------

// POST /api/challenges/:id/hint - Generate a conceptual hint for a LeetCode problem
app.post('/api/challenges/:id/hint', authenticateToken, async (req, res) => {
  const db = readDb();
  const challenge = db.challenges.find(c => c.id === req.params.id);
  
  if (!challenge) {
    return res.status(404).json({ error: 'Challenge not found.' });
  }

  // Pre-generate fallbacks
  const fallbackHints = {
    "ch-1": "Consider listing matching indices inside a hash map so lookups run in O(1) time.",
    "ch-2": "Ensure your camera has focused clearance. Stand closer to the display screen.",
    "ch-3": "The registrar sync occurs every 12 hours. Ensure your sprint attendance stays safe."
  };

  try {
    const promptText = `Provide a helpful, conceptual hint for the LeetCode problem "${challenge.title}". Give one or two short sentences explaining the core pattern or approach. Do NOT write any source code or give the direct solution. Make it encouraging!`;
    const hint = await callGemini(promptText);
    res.json({ success: true, hint });
  } catch (error) {
    console.error('[Gemini API Error] Fallback triggered:', error.message);
    const fallbackText = fallbackHints[challenge.id] || "To optimize the time complexity, consider utilizing a hash map for caching, or a two-pointer approach to traverse the input data structure in a single pass.";
    res.json({ success: true, hint: fallbackText });
  }
});

// POST /api/challenges/weekly-custom - Faculty-driven Gemini AI Challenge Sprint Generation
app.post('/api/challenges/weekly-custom', authenticateToken, async (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ error: 'Access Denied: Faculty clearance required.' });
  }

  const { theme } = req.body;
  if (!theme) {
    return res.status(400).json({ error: 'Theme string is required.' });
  }

  try {
    const systemPrompt = `Generate a custom weekly coding challenge for university students. The theme is "${theme}". Return ONLY a raw JSON object with fields: "title" (catchy title), "description" (2-3 sentence overview explaining why this theme matters), and "suggestedProblems" (which is an array of exactly 3 LeetCode problems matching this theme, each containing "title", "slug", and "difficulty" which must be 'Easy', 'Medium' or 'Hard'). Do NOT wrap the JSON inside markdown (such as \`\`\`json).`;
    
    const output = await callGemini(systemPrompt);
    
    // Clean any accidental markdown codeblock backticks if Gemini ignores system instructions
    const jsonString = output.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsedData = JSON.parse(jsonString);

    const db = readDb();
    const dateStr = new Date().toISOString().split('T')[0];
    
    const problems = parsedData.suggestedProblems || [];
    const createdChallenges = [];

    problems.forEach((prob, index) => {
      const rewardCredits = getCreditsForDifficulty(prob.difficulty);
      const challengeObj = {
        id: `lc-weekly-${prob.slug}-${dateStr}-${index}`,
        title: `AI Weekly: ${prob.title}`,
        description: `${parsedData.description} Solve "${prob.title}" (${prob.difficulty}). Verify progress via API Sync.`,
        createdBy: 'faculty',
        category: 'coding',
        stakeRequired: 80,
        rewardCreditsOnSuccess: rewardCredits,
        deadline: new Date(new Date().setDate(new Date().getDate() + 7)).toISOString(), // 7 days from now
        status: 'open',
        verificationType: 'api'
      };

      db.challenges = db.challenges || [];
      db.challenges.push(challengeObj);
      createdChallenges.push(challengeObj);
    });

    await enqueueWrite(db);
    res.json({ success: true, theme: parsedData.title, description: parsedData.description, challenges: createdChallenges });

  } catch (error) {
    console.error('[Gemini API Error] Custom sprint fallback triggered:', error.message);
    
    // Fallback Weekly challenge object
    const db = readDb();
    const dateStr = new Date().toISOString().split('T')[0];
    
    const fallbackChallenge = {
      title: `Algorithmic Sprint: ${theme}`,
      description: `Practice and master code efficiency on the theme of "${theme}" this week.`,
      suggestedProblems: [
        { title: "Climbing Stairs", slug: "climbing-stairs", difficulty: "Easy" },
        { title: "Unique Paths", slug: "unique-paths", difficulty: "Medium" },
        { title: "Edit Distance", slug: "edit-distance", difficulty: "Hard" }
      ]
    };

    const createdChallenges = [];
    fallbackChallenge.suggestedProblems.forEach((prob, index) => {
      const rewardCredits = getCreditsForDifficulty(prob.difficulty);
      const challengeObj = {
        id: `lc-weekly-${prob.slug}-${dateStr}-${index}`,
        title: `AI Weekly: ${prob.title}`,
        description: `${fallbackChallenge.description} Solve "${prob.title}" (${prob.difficulty}). Verify progress via API Sync.`,
        createdBy: 'faculty',
        category: 'coding',
        stakeRequired: 80,
        rewardCreditsOnSuccess: rewardCredits,
        deadline: new Date(new Date().setDate(new Date().getDate() + 7)).toISOString(),
        status: 'open',
        verificationType: 'api'
      };

      db.challenges = db.challenges || [];
      db.challenges.push(challengeObj);
      createdChallenges.push(challengeObj);
    });

    await enqueueWrite(db);
    res.json({ success: true, theme: fallbackChallenge.title, description: fallbackChallenge.description, challenges: createdChallenges });
  }
});

// ----------------- AUDITS & GENERALS (AUTH-FILTERED) -----------------

// GET /api/challenges - Retrieve all challenges (JWT SECURED)
app.get('/api/challenges', authenticateToken, (req, res) => {
  const db = readDb();
  res.json(db.challenges || []);
});

// GET /api/perks - Retrieve all perks (JWT SECURED)
app.get('/api/perks', authenticateToken, (req, res) => {
  const db = readDb();
  res.json(db.perks || []);
});

// POST /api/perks - Create a new perk (Admin/Faculty)
app.post('/api/perks', authenticateToken, async (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ error: 'Access Denied: Faculty clearance required.' });
  }

  const { title, description, category, creditCost, icon, stock, maxRedemptionsPerStudent } = req.body;

  if (!title || !category || creditCost === undefined) {
    return res.status(400).json({ error: 'Title, category, and creditCost are required.' });
  }

  const db = readDb();
  const perks = db.perks || [];

  const newPerk = {
    id: `perk-${Date.now()}`,
    title,
    description: description || '',
    category,
    creditCost: Number(creditCost),
    icon: icon || 'Gift',
    stock: stock === 'unlimited' ? 'unlimited' : Number(stock || 0),
    isActive: true,
    maxRedemptionsPerStudent: Number(maxRedemptionsPerStudent || 1)
  };

  perks.push(newPerk);
  db.perks = perks;

  await enqueueWrite(db);
  res.json({ success: true, perk: newPerk });
});

// POST /api/perks/update - Update an existing perk (Admin/Faculty)
app.post('/api/perks/update', authenticateToken, async (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ error: 'Access Denied: Faculty clearance required.' });
  }

  const { perkId, creditCost, stock, isActive } = req.body;

  if (!perkId) {
    return res.status(400).json({ error: 'perkId is required.' });
  }

  const db = readDb();
  const perks = db.perks || [];
  const perk = perks.find(p => p.id === perkId);

  if (!perk) {
    return res.status(404).json({ error: 'Perk not found.' });
  }

  if (creditCost !== undefined) perk.creditCost = Number(creditCost);
  if (stock !== undefined) perk.stock = stock === 'unlimited' ? 'unlimited' : Number(stock);
  if (isActive !== undefined) perk.isActive = Boolean(isActive);

  await enqueueWrite(db);
  res.json({ success: true, perk });
});

// GET /api/transactions
app.get('/api/transactions', authenticateToken, (req, res) => {
  const db = readDb();
  let list = db.transactions || [];
  
  if (req.user.role === 'student') {
    list = list.filter(t => t.studentId === req.user.rollNumber);
  }
  
  const sorted = [...list].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
  res.json(sorted);
});

// GET /api/stakes
app.get('/api/stakes', authenticateToken, (req, res) => {
  const db = readDb();
  let list = db.stakeRecords || [];
  
  if (req.user.role === 'student') {
    list = list.filter(s => s.studentId === req.user.rollNumber);
  }
  res.json(list);
});

// GET /api/submissions
app.get('/api/submissions', authenticateToken, (req, res) => {
  const db = readDb();
  let list = db.submissions || [];
  
  if (req.user.role === 'student') {
    list = list.filter(s => s.studentId === req.user.rollNumber);
  }
  res.json(list);
});

// GET /api/redemptions
app.get('/api/redemptions', authenticateToken, (req, res) => {
  const db = readDb();
  let list = db.redemptions || [];
  
  if (req.user.role === 'student') {
    list = list.filter(r => r.studentId === req.user.rollNumber);
  }
  
  const sorted = [...list].sort(
    (a, b) => new Date(b.redeemedAt).getTime() - new Date(a.redeemedAt).getTime()
  );
  res.json(sorted);
});

// GET /api/system-config
app.get('/api/system-config', authenticateToken, (req, res) => {
  const db = readDb();
  res.json(db.systemConfig || {
    maxAttendanceBoostPerSemester: 5,
    minBaselineAttendanceRequired: 70,
    maxStakeAmountPerChallenge: 120,
    maxActiveChallengesPerStudent: 3
  });
});

// POST /api/system-config
app.post('/api/system-config', authenticateToken, async (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ error: 'Access Denied: Faculty clearance required.' });
  }

  const { maxAttendanceBoostPerSemester, minBaselineAttendanceRequired, maxStakeAmountPerChallenge, maxActiveChallengesPerStudent } = req.body;

  const db = readDb();
  db.systemConfig = {
    maxAttendanceBoostPerSemester: Number(maxAttendanceBoostPerSemester || 5),
    minBaselineAttendanceRequired: Number(minBaselineAttendanceRequired || 70),
    maxStakeAmountPerChallenge: Number(maxStakeAmountPerChallenge || 120),
    maxActiveChallengesPerStudent: Number(maxActiveChallengesPerStudent || 3)
  };

  await enqueueWrite(db);
  res.json({ success: true, systemConfig: db.systemConfig });
});

// GET /api/attendance-boosts
app.get('/api/attendance-boosts', authenticateToken, (req, res) => {
  const db = readDb();
  let list = db.attendanceBoostLedger || [];
  if (req.user.role === 'student') {
    list = list.filter(l => l.studentId === req.user.rollNumber);
  }
  res.json(list);
});

// GET /api/audit-log
app.get('/api/audit-log', authenticateToken, (req, res) => {
  const db = readDb();
  const logs = [];

  const targetRoll = req.user.role === 'student' ? req.user.rollNumber : null;

  // 1. Transactions
  (db.transactions || []).forEach(tx => {
    if (targetRoll && tx.studentId !== targetRoll) return;
    logs.push({
      id: tx.id,
      studentId: tx.studentId,
      type: 'transaction',
      subtype: tx.type,
      note: tx.note,
      amount: tx.amount,
      timestamp: tx.timestamp
    });
  });

  // 2. Submissions
  (db.submissions || []).forEach(sub => {
    if (targetRoll && sub.studentId !== targetRoll) return;
    logs.push({
      id: sub.id,
      studentId: sub.studentId,
      type: 'submission',
      subtype: sub.status,
      note: `Submitted proof (${sub.type.toUpperCase()}) for quest: "${db.challenges.find(c => c.id === sub.challengeId)?.title || sub.challengeId}"`,
      amount: null,
      timestamp: sub.submittedAt
    });
  });

  // 3. Redemptions
  (db.redemptions || []).forEach(red => {
    if (targetRoll && red.studentId !== targetRoll) return;
    const redeemedText = red.redeemedVia === 'canteen-pos' 
      ? `Redeemed at Canteen POS (Cost: ${red.creditsSpent} CRD, Cashier: ${red.staffId})`
      : `Redeemed perk: "${db.perks.find(p => p.id === red.perkId)?.title || red.perkId}"`;
      
    logs.push({
      id: red.id,
      studentId: red.studentId,
      type: 'redemption',
      subtype: red.status,
      note: redeemedText,
      amount: red.creditsSpent,
      timestamp: red.redeemedAt
    });
  });

  const sortedLogs = logs.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  res.json(sortedLogs);
});

// POST /api/challenges/join - Join a challenge (Lock Stake) - JWT SECURED
app.post('/api/challenges/join', authenticateToken, async (req, res) => {
  const { challengeId } = req.body;

  if (!challengeId) {
    return res.status(400).json({ error: 'Challenge ID is required.' });
  }

  const db = readDb();
  const student = db.students.find(s => s.rollNumber === req.user.rollNumber);
  if (!student) {
    return res.status(404).json({ error: 'Student profile not found.' });
  }

  const challenges = db.challenges || [];
  const stakeRecords = db.stakeRecords || [];
  const systemConfig = db.systemConfig || {
    maxAttendanceBoostPerSemester: 5,
    minBaselineAttendanceRequired: 70,
    maxStakeAmountPerChallenge: 120,
    maxActiveChallengesPerStudent: 3
  };

  const challenge = challenges.find(c => c.id === challengeId);
  if (!challenge) {
    return res.status(404).json({ error: 'Challenge not found.' });
  }

  const existingStake = stakeRecords.find(
    s => s.challengeId === challengeId && s.studentId === student.rollNumber && s.status === 'locked'
  );
  if (existingStake) {
    return res.status(400).json({ error: 'You are already actively staked in this challenge!' });
  }

  // Cap 1: Max active challenges limit
  const activeStakesCount = stakeRecords.filter(s => s.studentId === student.rollNumber && s.status === 'locked').length;
  if (activeStakesCount >= systemConfig.maxActiveChallengesPerStudent) {
    return res.status(400).json({ 
      error: `Staking Blocked: You have reached the active challenge limit of ${systemConfig.maxActiveChallengesPerStudent} active stakes.` 
    });
  }

  // Cap 2: Max stake amount per challenge
  if (challenge.stakeRequired > systemConfig.maxStakeAmountPerChallenge) {
    return res.status(400).json({ 
      error: `Staking Blocked: This challenge's stake of $${challenge.stakeRequired} STK exceeds the maximum stake configuration limit of $${systemConfig.maxStakeAmountPerChallenge} STK.` 
    });
  }

  // Check balance
  if (student.mockMoneyBalance < challenge.stakeRequired) {
    return res.status(400).json({ error: 'Insufficient Mock Money to join this quest!' });
  }

  // BEGIN TRANSACTION WRAP
  student.mockMoneyBalance -= challenge.stakeRequired;

  const newStake = {
    id: `stk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    studentId: student.rollNumber,
    challengeId: challenge.id,
    amountStaked: challenge.stakeRequired,
    stakedAt: new Date().toISOString(),
    status: 'locked'
  };

  const newTx = {
    id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    studentId: student.rollNumber,
    type: 'stake',
    amount: challenge.stakeRequired,
    timestamp: new Date().toISOString(),
    note: `Staked in challenge: "${challenge.title}"`
  };

  db.stakeRecords = stakeRecords;
  db.stakeRecords.push(newStake);
  db.transactions.push(newTx);
  
  await enqueueWrite(db);
  // COMMIT TRANSACTION WRAP

  // Trigger WebSocket Real-Time Broadcast
  broadcastBalanceUpdate(student.rollNumber, student.mockMoneyBalance, student.rewardCreditsBalance);

  const { passwordHash, ...studentProfile } = student;

  res.json({
    success: true,
    student: studentProfile,
    stakeRecord: newStake,
    transaction: newTx
  });
});

// POST /api/perks/redeem - Redeem a perk - JWT SECURED
app.post('/api/perks/redeem', authenticateToken, async (req, res) => {
  const { perkId } = req.body;

  if (!perkId) {
    return res.status(400).json({ error: 'perkId is required.' });
  }

  const db = readDb();
  const student = db.students.find(s => s.rollNumber === req.user.rollNumber);
  if (!student) {
    return res.status(404).json({ error: 'Student profile not found.' });
  }

  const perks = db.perks || [];
  const redemptions = db.redemptions || [];
  const systemConfig = db.systemConfig || {
    maxAttendanceBoostPerSemester: 5,
    minBaselineAttendanceRequired: 70,
    maxStakeAmountPerChallenge: 120,
    maxActiveChallengesPerStudent: 3
  };
  const boostLedgers = db.attendanceBoostLedger || [];

  const perk = perks.find(p => p.id === perkId);
  if (!perk) {
    return res.status(404).json({ error: 'Perk not found.' });
  }

  if (!perk.isActive) {
    return res.status(400).json({ error: 'This perk is currently inactive.' });
  }

  // Stock check
  if (perk.stock !== 'unlimited' && perk.stock <= 0) {
    return res.status(400).json({ error: 'This perk is out of stock!' });
  }

  // Cost check
  if (student.rewardCreditsBalance < perk.creditCost) {
    return res.status(400).json({ error: 'Insufficient Reward Credits!' });
  }

  // Cap 3: Baseline Attendance check
  if (student.baselineAttendance < systemConfig.minBaselineAttendanceRequired) {
    return res.status(400).json({ 
      error: `Redemption Blocked: Minimum baseline attendance of ${systemConfig.minBaselineAttendanceRequired}% is required. Current: ${student.baselineAttendance}%.` 
    });
  }

  // Cap 4: Attendance perk cumulative boost check
  if (perk.category === 'attendance') {
    let ledger = boostLedgers.find(l => l.studentId === student.rollNumber && l.semesterId === 'semester-2026');
    if (!ledger) {
      ledger = {
        id: `abl-${Date.now()}`,
        studentId: student.rollNumber,
        semesterId: 'semester-2026',
        totalBoostUsed: 0
      };
      boostLedgers.push(ledger);
      db.attendanceBoostLedger = boostLedgers;
    }

    const boostIncrement = perk.boostValue || 5;
    if (ledger.totalBoostUsed + boostIncrement > systemConfig.maxAttendanceBoostPerSemester) {
      return res.status(400).json({ 
        error: `Redemption Blocked: This boost would exceed your semester attendance boost cap of ${systemConfig.maxAttendanceBoostPerSemester}%. Total used: ${ledger.totalBoostUsed}%.` 
      });
    }

    ledger.totalBoostUsed += boostIncrement;
  }

  // Limit check
  const studentRedemptionCount = redemptions.filter(r => r.perkId === perk.id && r.studentId === student.rollNumber).length;
  if (studentRedemptionCount >= perk.maxRedemptionsPerStudent) {
    return res.status(400).json({ error: `Redemption limit reached. Max limit: ${perk.maxRedemptionsPerStudent} per student.` });
  }

  // BEGIN TRANSACTION WRAP
  student.rewardCreditsBalance -= perk.creditCost;

  if (perk.stock !== 'unlimited') {
    perk.stock -= 1;
  }

  const newRedemption = {
    id: `red-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    studentId: student.rollNumber,
    perkId: perk.id,
    creditsSpent: perk.creditCost,
    redeemedAt: new Date().toISOString(),
    status: 'issued',
    redemptionCode: `STKUP-RED-${Math.floor(100000 + Math.random() * 900000)}`,
    redeemedVia: 'self-service',
    staffId: null
  };

  const newTx = {
    id: `tx-${Date.now()}-spent-${perk.id}`,
    studentId: student.rollNumber,
    type: 'credit_spent',
    amount: perk.creditCost,
    timestamp: new Date().toISOString(),
    note: `Redeemed perk: "${perk.title}"`
  };

  db.redemptions = redemptions;
  db.redemptions.push(newRedemption);
  db.transactions.push(newTx);
  
  await enqueueWrite(db);
  // COMMIT TRANSACTION WRAP

  // Trigger WebSocket Real-Time Broadcast
  broadcastBalanceUpdate(student.rollNumber, student.mockMoneyBalance, student.rewardCreditsBalance);

  const { passwordHash, ...studentProfile } = student;

  res.json({
    success: true,
    student: studentProfile,
    redemptionRecord: newRedemption,
    perk
  });
});

// POST /api/submissions - Create verification submission - JWT SECURED
app.post('/api/submissions', authenticateToken, async (req, res) => {
  const { stakeRecordId, type, proofData } = req.body;

  if (!stakeRecordId || !type || !proofData) {
    return res.status(400).json({ error: 'stakeRecordId, type, and proofData are required.' });
  }

  const db = readDb();
  const student = db.students.find(s => s.rollNumber === req.user.rollNumber);
  if (!student) {
    return res.status(404).json({ error: 'Student profile not found.' });
  }

  const submissions = db.submissions || [];
  const stakeRecords = db.stakeRecords || [];
  const challenges = db.challenges || [];

  const stakeRecord = stakeRecords.find(s => s.id === stakeRecordId && s.studentId === student.rollNumber);
  if (!stakeRecord) {
    return res.status(404).json({ error: 'Linked stake record not found.' });
  }

  if (stakeRecord.status !== 'locked') {
    return res.status(400).json({ error: 'This stake is already resolved.' });
  }

  const challenge = challenges.find(c => c.id === stakeRecord.challengeId);
  if (!challenge) {
    return res.status(404).json({ error: 'Linked challenge not found.' });
  }

  const existingSub = submissions.find(s => s.stakeRecordId === stakeRecordId && s.status === 'pending');
  if (existingSub) {
    return res.status(400).json({ error: 'A submission is already awaiting review for this challenge!' });
  }

  const autoApprove = (type === 'qr' || type === 'api');
  const status = autoApprove ? 'approved' : 'pending';

  const newSubmission = {
    id: `sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    stakeRecordId,
    studentId: student.rollNumber,
    challengeId: challenge.id,
    type,
    submittedAt: new Date().toISOString(),
    status,
    proofData,
    reviewedBy: autoApprove ? 'system' : null,
    reviewedAt: autoApprove ? new Date().toISOString() : null
  };

  submissions.push(newSubmission);
  db.submissions = submissions;

  // BEGIN TRANSACTION WRAP FOR AUTO-APPROVES
  if (autoApprove) {
    student.mockMoneyBalance += challenge.stakeRequired;
    student.rewardCreditsBalance += challenge.rewardCreditsOnSuccess;
    
    stakeRecord.status = 'returned';
    challenge.status = 'completed';

    const returnTx = {
      id: `tx-${Date.now()}-ret`,
      studentId: student.rollNumber,
      type: 'return',
      amount: challenge.stakeRequired,
      timestamp: new Date().toISOString(),
      note: `Stake returned for: "${challenge.title}"`
    };

    const rewardTx = {
      id: `tx-${Date.now()}-rew`,
      studentId: student.rollNumber,
      type: 'credit_earned',
      amount: challenge.rewardCreditsOnSuccess,
      timestamp: new Date().toISOString(),
      note: `Credits earned for: "${challenge.title}"`
    };

    db.transactions.push(returnTx);
    db.transactions.push(rewardTx);
  }

  await enqueueWrite(db);
  // COMMIT TRANSACTION WRAP

  // Trigger WebSocket Real-Time Broadcast on balance change
  if (autoApprove) {
    broadcastBalanceUpdate(student.rollNumber, student.mockMoneyBalance, student.rewardCreditsBalance);
  }

  const { passwordHash, ...studentProfile } = student;

  res.json({
    success: true,
    student: studentProfile,
    stakeRecord,
    challenge,
    submission: newSubmission
  });
});

// POST /api/submissions/resolve - Approve or Reject a pending manual submission
app.post('/api/submissions/resolve', authenticateToken, async (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ error: 'Access Denied: Faculty clearance required.' });
  }

  const { submissionId, action } = req.body;

  if (!submissionId || !action || !['approve', 'reject'].includes(action)) {
    return res.status(400).json({ error: 'submissionId and action ("approve" or "reject") are required.' });
  }

  const db = readDb();
  const submissions = db.submissions || [];
  const stakeRecords = db.stakeRecords || [];
  const challenges = db.challenges || [];

  const submission = submissions.find(s => s.id === submissionId);
  if (!submission) {
    return res.status(404).json({ error: 'Submission not found.' });
  }

  if (submission.status !== 'pending') {
    return res.status(400).json({ error: 'Submission is already resolved.' });
  }

  const student = db.students.find(s => s.rollNumber === submission.studentId);
  if (!student) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  const stakeRecord = stakeRecords.find(s => s.id === submission.stakeRecordId);
  if (!stakeRecord) {
    return res.status(404).json({ error: 'Linked stake record not found.' });
  }

  const challenge = challenges.find(c => c.id === submission.challengeId);
  if (!challenge) {
    return res.status(404).json({ error: 'Linked challenge not found.' });
  }

  // BEGIN TRANSACTION WRAP
  submission.reviewedAt = new Date().toISOString();
  submission.reviewedBy = req.user.name;

  if (action === 'approve') {
    submission.status = 'approved';
    student.mockMoneyBalance += challenge.stakeRequired;
    student.rewardCreditsBalance += challenge.rewardCreditsOnSuccess;
    
    stakeRecord.status = 'returned';
    challenge.status = 'completed';

    const returnTx = {
      id: `tx-app-${Date.now()}-ret`,
      studentId: student.rollNumber,
      type: 'return',
      amount: challenge.stakeRequired,
      timestamp: new Date().toISOString(),
      note: `Stake returned (Approved): "${challenge.title}"`
    };

    const rewardTx = {
      id: `tx-app-${Date.now()}-rew`,
      studentId: student.rollNumber,
      type: 'credit_earned',
      amount: challenge.rewardCreditsOnSuccess,
      timestamp: new Date().toISOString(),
      note: `Credits earned (Approved): "${challenge.title}"`
    };

    db.transactions.push(returnTx);
    db.transactions.push(rewardTx);

  } else {
    submission.status = 'rejected';
    stakeRecord.status = 'forfeited';
    challenge.status = 'failed';

    const forfeitTx = {
      id: `tx-rej-${Date.now()}-forfeit`,
      studentId: student.rollNumber,
      type: 'forfeited',
      amount: challenge.stakeRequired,
      timestamp: new Date().toISOString(),
      note: `Stake forfeited (Rejected): "${challenge.title}"`
    };

    db.transactions.push(forfeitTx);
  }

  await enqueueWrite(db);
  // COMMIT TRANSACTION WRAP

  // Trigger WebSocket Real-Time Broadcast
  broadcastBalanceUpdate(student.rollNumber, student.mockMoneyBalance, student.rewardCreditsBalance);

  res.json({
    success: true,
    student,
    stakeRecord,
    challenge,
    submission
  });
});

// POST /api/stakes/check-deadlines - Scan locked stakes and forfeit expired ones
app.post('/api/stakes/check-deadlines', async (req, res) => {
  const db = readDb();
  const stakeRecords = db.stakeRecords || [];
  const challenges = db.challenges || [];
  const submissions = db.submissions || [];
  const now = new Date();
  let updatedCount = 0;

  for (const stake of stakeRecords) {
    if (stake.status === 'locked') {
      const challenge = challenges.find(c => c.id === stake.challengeId);
      if (challenge && now > new Date(challenge.deadline)) {
        const hasSubmission = submissions.some(sub => sub.stakeRecordId === stake.id);
        
        if (!hasSubmission) {
          stake.status = 'forfeited';
          challenge.status = 'failed';

          const forfeitTx = {
            id: `tx-autoexpire-${stake.id}`,
            studentId: stake.studentId,
            type: 'forfeited',
            amount: stake.amountStaked,
            timestamp: now.toISOString(),
            note: `Stake auto-forfeited: deadline expired for "${challenge.title}"`
          };

          db.transactions.push(forfeitTx);
          
          const student = db.students.find(s => s.rollNumber === stake.studentId);
          if (student) {
            broadcastBalanceUpdate(student.rollNumber, student.mockMoneyBalance, student.rewardCreditsBalance);
          }
          updatedCount++;
        }
      }
    }
  }

  if (updatedCount > 0) {
    await enqueueWrite(db);
  }

  res.json({
    success: true,
    checkedAt: now.toISOString(),
    expiredCount: updatedCount
  });
});

// Start Express + WebSocket server
server.listen(PORT, () => {
  console.log(`StakeUp Server listening at http://localhost:${PORT}`);
});
