import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import http from 'http';
import { WebSocketServer } from 'ws';
import db from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');

// Ensure uploads folder exists in public/
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = 'stakeup_jwt_secret_key_2026';

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Create HTTP and WebSocket servers
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const socketSubscriptions = new Map(); // socket -> rollNumber

wss.on('connection', (ws) => {
  console.log('[WebSocket Server] Client connection opened.');
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      if (data.type === 'subscribe' && data.rollNumber) {
        const cleanRoll = data.rollNumber.toUpperCase();
        socketSubscriptions.set(ws, cleanRoll);
        console.log(`[WebSocket Server] Subscribed: ${cleanRoll}`);
      }
    } catch (err) {
      console.error(err);
    }
  });
  ws.on('close', () => {
    socketSubscriptions.delete(ws);
  });
});

// Realtime update broadcast helper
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

// Token authentication middleware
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

// ----------------- AUTHENTICATION -----------------
app.post('/api/auth/login', (req, res) => {
  const { rollNumber, password } = req.body;
  if (!rollNumber || !password) {
    return res.status(400).json({ error: 'Roll number and password are required.' });
  }

  const user = db.prepare('SELECT * FROM Users WHERE rollNumber = ?').get(rollNumber.toUpperCase());
  if (!user) {
    return res.status(401).json({ error: 'Invalid roll number or password.' });
  }

  const validPassword = bcrypt.compareSync(password, user.password);
  if (!validPassword) {
    return res.status(401).json({ error: 'Invalid roll number or password.' });
  }

  const token = jwt.sign({ rollNumber: user.rollNumber, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ token, user: { rollNumber: user.rollNumber, name: user.name, role: user.role } });
});

// ----------------- STUDENT VAULT -----------------
app.get('/api/student', authenticateToken, (req, res) => {
  const user = db.prepare('SELECT * FROM Users WHERE rollNumber = ?').get(req.user.rollNumber);
  if (!user) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  const stats = db.prepare('SELECT * FROM Statistics WHERE userId = ?').get(req.user.rollNumber);
  
  res.json({
    rollNumber: user.rollNumber,
    name: user.name,
    email: user.email,
    role: user.role,
    mockMoneyBalance: stats ? stats.credits : 100, // Derived
    rewardCreditsBalance: stats ? stats.credits : 100, // Derived
    baselineAttendance: 90,
    completedChallenges: stats ? stats.completedChallenges : 0,
    failedChallenges: stats ? stats.failedChallenges : 0,
    currentStreak: stats ? stats.currentStreak : 0,
    credits: stats ? stats.credits : 100
  });
});

app.get('/api/transactions', authenticateToken, (req, res) => {
  const logs = db.prepare('SELECT * FROM ActivityLog WHERE userId = ? ORDER BY timestamp DESC').all(req.user.rollNumber);
  const txs = logs.map(l => {
    let type = 'stake';
    let amount = 0;
    const amountMatch = l.action.match(/(\d+)/);
    if (amountMatch) amount = parseInt(amountMatch[1]);

    if (l.action.toLowerCase().includes('earned') || l.action.toLowerCase().includes('returned') || l.action.toLowerCase().includes('reward')) {
      type = 'credit_earned';
    } else if (l.action.toLowerCase().includes('spent') || l.action.toLowerCase().includes('forfeit') || l.action.toLowerCase().includes('flagged')) {
      type = 'credit_spent';
    }
    return {
      id: l.id,
      studentId: l.userId,
      type,
      amount,
      timestamp: l.timestamp,
      note: l.action
    };
  });
  res.json(txs);
});

// ----------------- CHALLENGES -----------------
app.get('/api/challenges', authenticateToken, (req, res) => {
  const challenges = db.prepare('SELECT * FROM Challenges').all();
  res.json(challenges);
});

app.post('/api/challenges/join', authenticateToken, (req, res) => {
  const { challengeId } = req.body;
  if (!challengeId) return res.status(400).json({ error: 'challengeId is required.' });

  const challenge = db.prepare('SELECT * FROM Challenges WHERE id = ?').get(challengeId);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found.' });

  // Insert standard active quest record
  const progressId = `qp-${Date.now()}`;
  db.prepare(`
    INSERT INTO QuestProgress (id, userId, challengeId, status, proofImageUrl, submittedAt)
    VALUES (?, ?, ?, 'pending', NULL, NULL)
  `).run(progressId, req.user.rollNumber, challengeId);

  // Write join event log to ActivityLog
  const logId = `act-${Date.now()}`;
  db.prepare(`
    INSERT INTO ActivityLog (id, userId, action, timestamp)
    VALUES (?, ?, ?, ?)
  `).run(logId, req.user.rollNumber, `Staked and joined quest "${challenge.title}" for ${challenge.stakeAmount} CRD`, new Date().toISOString());

  // Deduct credits from user's statistics
  db.prepare('UPDATE Statistics SET credits = credits - ? WHERE userId = ?')
    .run(challenge.stakeAmount, req.user.rollNumber);

  // Read updated details
  const stats = db.prepare('SELECT * FROM Statistics WHERE userId = ?').get(req.user.rollNumber);
  broadcastBalanceUpdate(req.user.rollNumber, stats.credits, stats.credits);

  res.json({
    success: true,
    student: {
      rollNumber: req.user.rollNumber,
      name: req.user.name,
      role: req.user.role,
      mockMoneyBalance: stats.credits,
      rewardCreditsBalance: stats.credits,
      credits: stats.credits
    },
    stakeRecord: {
      id: progressId,
      studentId: req.user.rollNumber,
      challengeId,
      amountStaked: challenge.stakeAmount,
      status: 'locked'
    },
    transaction: {
      id: logId,
      studentId: req.user.rollNumber,
      type: 'stake',
      amount: challenge.stakeAmount,
      timestamp: new Date().toISOString(),
      note: `Staked in challenge: "${challenge.title}"`
    }
  });
});

app.get('/api/stakes', authenticateToken, (req, res) => {
  // Translate QuestProgress into mock Stakes to satisfy frontend Balance cards
  const progress = db.prepare('SELECT qp.*, c.stakeAmount FROM QuestProgress qp JOIN Challenges c ON qp.challengeId = c.id WHERE qp.userId = ?').all(req.user.rollNumber);
  const stakes = progress.map(p => ({
    id: p.id,
    studentId: p.userId,
    challengeId: p.challengeId,
    amountStaked: p.stakeAmount,
    status: p.status === 'approved' ? 'returned' : p.status === 'rejected' ? 'forfeited' : 'locked'
  }));
  res.json(stakes);
});

// ----------------- SUBMISSIONS / SCREENSHOTS -----------------
app.post('/api/submissions/upload-image', authenticateToken, (req, res) => {
  const { base64Data, fileName } = req.body;
  if (!base64Data || !fileName) {
    return res.status(400).json({ error: 'base64Data and fileName are required.' });
  }

  // Sanitize filename
  const cleanName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9.\-_]/g, '')}`;
  const filePath = path.join(UPLOADS_DIR, cleanName);

  try {
    const base64Clean = base64Data.replace(/^data:image\/\w+;base64,/, '');
    fs.writeFileSync(filePath, Buffer.from(base64Clean, 'base64'));
    res.json({ url: `/uploads/${cleanName}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to write uploaded image files to public directory.' });
  }
});

app.post('/api/submissions', authenticateToken, (req, res) => {
  const { stakeRecordId, type, proofData } = req.body;
  
  // Find matching QuestProgress
  const questProgress = db.prepare('SELECT qp.*, c.stakeAmount, c.rewardCreditsOnSuccess, c.title FROM QuestProgress qp JOIN Challenges c ON qp.challengeId = c.id WHERE qp.id = ?').get(stakeRecordId);
  if (!questProgress) {
    return res.status(404).json({ error: 'Active quest progress not found.' });
  }

  // Self-report checkbox logic: Mark quest as immediately approved (completed)
  // Save imageUrl if submitting a screenshot
  const isImage = proofData && (proofData.startsWith('/uploads/') || proofData.startsWith('data:'));
  const proofImageUrl = isImage ? proofData : null;

  db.prepare(`
    UPDATE QuestProgress 
    SET status = 'approved', proofImageUrl = ?, submittedAt = ? 
    WHERE id = ?
  `).run(proofImageUrl, new Date().toISOString(), stakeRecordId);

  // Return staked credits + reward credits to stats
  const totalRefund = questProgress.stakeAmount + questProgress.rewardCreditsOnSuccess;
  db.prepare(`
    UPDATE Statistics 
    SET credits = credits + ?, completedChallenges = completedChallenges + 1, currentStreak = currentStreak + 1
    WHERE userId = ?
  `).run(totalRefund, req.user.rollNumber);

  // Create logs in ActivityLog
  db.prepare(`
    INSERT INTO ActivityLog (id, userId, action, timestamp)
    VALUES (?, ?, ?, ?)
  `).run(`act-ret-${Date.now()}`, req.user.rollNumber, `Stake returned: +${questProgress.stakeAmount} for "${questProgress.title}"`, new Date().toISOString());

  db.prepare(`
    INSERT INTO ActivityLog (id, userId, action, timestamp)
    VALUES (?, ?, ?, ?)
  `).run(`act-rew-${Date.now()}`, req.user.rollNumber, `Credits earned: +${questProgress.rewardCreditsOnSuccess} for "${questProgress.title}"`, new Date().toISOString());

  // Insert DailyProgress entry for today
  db.prepare(`
    INSERT INTO DailyProgress (id, challengeId, date, completed, notes, streakFreezeUsed)
    VALUES (?, ?, ?, 1, ?, 0)
  `).run(`dp-${Date.now()}`, questProgress.challengeId, new Date().toISOString().slice(0, 10), `Completed: "${questProgress.title}"`);

  const stats = db.prepare('SELECT * FROM Statistics WHERE userId = ?').get(req.user.rollNumber);
  broadcastBalanceUpdate(req.user.rollNumber, stats.credits, stats.credits);

  res.json({
    success: true,
    student: {
      rollNumber: req.user.rollNumber,
      name: req.user.name,
      role: req.user.role,
      mockMoneyBalance: stats.credits,
      rewardCreditsBalance: stats.credits,
      credits: stats.credits
    },
    stakeRecord: {
      id: stakeRecordId,
      studentId: req.user.rollNumber,
      challengeId: questProgress.challengeId,
      amountStaked: questProgress.stakeAmount,
      status: 'returned'
    },
    challenge: {
      id: questProgress.challengeId,
      title: questProgress.title,
      status: 'completed'
    },
    submission: {
      id: `sub-${Date.now()}`,
      stakeRecordId,
      studentId: req.user.rollNumber,
      challengeId: questProgress.challengeId,
      type: 'photo',
      submittedAt: new Date().toISOString(),
      status: 'approved',
      proofData: proofData || 'Self-Report solved'
    }
  });
});

app.get('/api/submissions', authenticateToken, (req, res) => {
  // Get all completed submissions for Admin/Faculty verification queue
  const submissions = db.prepare(`
    SELECT qp.*, c.title, c.description, u.name as studentName 
    FROM QuestProgress qp
    JOIN Challenges c ON qp.challengeId = c.id
    JOIN Users u ON qp.userId = u.rollNumber
  `).all();

  const formatted = submissions.map(s => ({
    id: s.id,
    stakeRecordId: s.id,
    studentId: s.userId,
    studentName: s.studentName,
    challengeId: s.challengeId,
    type: s.proofImageUrl ? 'photo' : 'api',
    submittedAt: s.submittedAt || new Date().toISOString(),
    status: s.status, // approved, pending, rejected
    proofData: s.proofImageUrl || 'Self-Report verified'
  }));

  res.json(formatted);
});

// Admin flag endpoint
app.post('/api/submissions/flag', authenticateToken, (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ error: 'Access Denied: Faculty clearance required.' });
  }

  const { submissionId, note } = req.body;
  if (!submissionId) return res.status(400).json({ error: 'submissionId is required.' });

  const quest = db.prepare('SELECT qp.*, c.title FROM QuestProgress qp JOIN Challenges c ON qp.challengeId = c.id WHERE qp.id = ?').get(submissionId);
  if (!quest) return res.status(404).json({ error: 'Quest progress not found.' });

  // Write Flag review to ActivityLog
  db.prepare(`
    INSERT INTO ActivityLog (id, userId, action, timestamp)
    VALUES (?, ?, ?, ?)
  `).run(`act-flag-${Date.now()}`, quest.userId, `Flagged submission: ${quest.challengeId} - "${quest.title}". Note: ${note || 'Suspicious screenshot'}`, new Date().toISOString());

  res.json({ success: true, message: 'Quest flagged in user ActivityLog.' });
});

// ----------------- HEATMAP & LEADERBOARD -----------------
app.get('/api/daily-progress', authenticateToken, (req, res) => {
  // Find all DailyProgress for student joined via challenges
  const progress = db.prepare(`
    SELECT dp.* 
    FROM DailyProgress dp
    JOIN Challenges c ON dp.challengeId = c.id
    WHERE c.userId = ?
  `).all(req.user.rollNumber);
  res.json(progress);
});

app.get('/api/students/leaderboard', authenticateToken, (req, res) => {
  const leaderboard = db.prepare(`
    SELECT u.rollNumber, u.name, u.role, s.currentStreak, s.completedChallenges, s.credits
    FROM Users u
    LEFT JOIN Statistics s ON u.rollNumber = s.userId
    WHERE u.role = 'student'
    ORDER BY s.completedChallenges DESC, s.currentStreak DESC
  `).all();
  res.json(leaderboard);
});

// ----------------- AUDITS & GENERALS (MOCK/COMPATIBILITY) -----------------
app.get('/api/audit-log', authenticateToken, (req, res) => {
  const logs = db.prepare(`
    SELECT l.*, u.name as studentName 
    FROM ActivityLog l
    JOIN Users u ON l.userId = u.rollNumber
    ORDER BY l.timestamp DESC
  `).all();

  const formatted = logs.map(l => ({
    id: l.id,
    studentId: l.userId,
    studentName: l.studentName,
    type: 'activity',
    subtype: l.action.includes('Flagged') ? 'flagged' : 'general',
    note: l.action,
    amount: null,
    timestamp: l.timestamp
  }));
  res.json(formatted);
});

app.get('/api/perks', authenticateToken, (req, res) => {
  res.json([]);
});

app.get('/api/redemptions', authenticateToken, (req, res) => {
  res.json([]);
});

app.get('/api/system-config', authenticateToken, (req, res) => {
  res.json({
    maxAttendanceBoostPerSemester: 5,
    minBaselineAttendanceRequired: 70,
    maxStakeAmountPerChallenge: 10000,
    maxActiveChallengesPerStudent: 3
  });
});

app.post('/api/stakes/check-deadlines', async (req, res) => {
  res.json({ success: true });
});

app.post('/api/challenges/daily/generate', authenticateToken, async (req, res) => {
  res.json({ success: true });
});

// Consult hint Gemini dummy to avoid errors
app.post('/api/challenges/:id/hint', authenticateToken, async (req, res) => {
  res.json({ hint: 'Break down the problem and write clean tests first.' });
});

// Start server
server.listen(PORT, () => {
  console.log(`StakeUp Server listening at http://localhost:${PORT}`);
});
