import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DB_DIR, 'database.db');

// Ensure database directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS Users (
    rollNumber TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Challenges (
    id TEXT PRIMARY KEY,
    userId TEXT,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT,
    stakeAmount INTEGER NOT NULL,
    startDate TEXT,
    endDate TEXT,
    status TEXT NOT NULL,
    FOREIGN KEY(userId) REFERENCES Users(rollNumber)
  );

  CREATE TABLE IF NOT EXISTS DailyProgress (
    id TEXT PRIMARY KEY,
    challengeId TEXT,
    date TEXT NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT 0,
    notes TEXT,
    streakFreezeUsed BOOLEAN NOT NULL DEFAULT 0,
    FOREIGN KEY(challengeId) REFERENCES Challenges(id)
  );

  CREATE TABLE IF NOT EXISTS Statistics (
    id TEXT PRIMARY KEY,
    userId TEXT UNIQUE,
    completedChallenges INTEGER DEFAULT 0,
    failedChallenges INTEGER DEFAULT 0,
    currentStreak INTEGER DEFAULT 0,
    credits INTEGER DEFAULT 100,
    FOREIGN KEY(userId) REFERENCES Users(rollNumber)
  );

  CREATE TABLE IF NOT EXISTS ActivityLog (
    id TEXT PRIMARY KEY,
    userId TEXT,
    action TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    FOREIGN KEY(userId) REFERENCES Users(rollNumber)
  );

  CREATE TABLE IF NOT EXISTS QuestProgress (
    id TEXT PRIMARY KEY,
    userId TEXT,
    challengeId TEXT,
    status TEXT NOT NULL,
    proofImageUrl TEXT,
    submittedAt TEXT,
    FOREIGN KEY(userId) REFERENCES Users(rollNumber),
    FOREIGN KEY(challengeId) REFERENCES Challenges(id)
  );
`);

// Seeding function
function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM Users').get();
  if (userCount.count > 0) {
    console.log('[SQLite DB] Database already contains records. Skipping seed.');
    return;
  }

  console.log('[SQLite DB] Seeding database with mock student and faculty data...');
  
  const salt = bcrypt.genSaltSync(10);
  const defaultPasswordHash = bcrypt.hashSync('password123', salt);

  // 1. Insert Users
  const insertUser = db.prepare(`
    INSERT INTO Users (rollNumber, name, email, password, role)
    VALUES (?, ?, ?, ?, ?)
  `);

  const students = [
    { rollNumber: '21A91A0501', name: 'Alex Mercer', email: 'alex@example.com', role: 'student' },
    { rollNumber: '21A91A0502', name: 'Sarah Connor', email: 'sarah@example.com', role: 'student' },
    { rollNumber: '21A91A0503', name: 'James Smith', email: 'james@example.com', role: 'student' },
    { rollNumber: '21A91A0504', name: 'Elena Rostova', email: 'elena@example.com', role: 'student' },
    { rollNumber: '21A91A0505', name: 'Marcus Aurelius', email: 'marcus@example.com', role: 'student' },
    { rollNumber: 'FACULTY01', name: 'Prof. Charles Xavier', email: 'charles@example.com', role: 'faculty' }
  ];

  students.forEach(s => {
    insertUser.run(s.rollNumber, s.name, s.email, defaultPasswordHash, s.role);
  });

  // 2. Insert Statistics
  const insertStats = db.prepare(`
    INSERT INTO Statistics (id, userId, completedChallenges, failedChallenges, currentStreak, credits)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertStats.run('stat-1', '21A91A0501', 8, 0, 5, 145);
  insertStats.run('stat-2', '21A91A0502', 15, 1, 12, 320);
  insertStats.run('stat-3', '21A91A0503', 3, 2, 2, 90);
  insertStats.run('stat-4', '21A91A0504', 22, 0, 18, 410);
  insertStats.run('stat-5', '21A91A0505', 6, 1, 4, 180);

  // 3. Insert Pinned Challenges
  const insertChallenge = db.prepare(`
    INSERT INTO Challenges (id, userId, title, description, category, stakeAmount, startDate, endDate, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = new Date();
  const pastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const futureWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

  // Seed some active challenges
  insertChallenge.run('ch-1', '21A91A0501', 'Complete 5 LeetCode Problems', 'Solve any 5 coding problems (Easy/Medium) to boost engineering speed.', 'coding', 120, pastWeek, futureWeek, 'open');
  insertChallenge.run('ch-2', '21A91A0501', 'Build AI Agent Pipeline', 'Integrate Gemini LLM calls and system prompt testing tools.', 'coding', 750, pastWeek, futureWeek, 'open');
  insertChallenge.run('ch-3', '21A91A0501', 'Attend AI/ML Guest Workshop', 'Join student AI workshop in Auditorium C. Scan code at gate.', 'event', 80, pastWeek, futureWeek, 'open');
  insertChallenge.run('ch-4', '21A91A0501', 'Maintain 85% Attendance Streak', 'Keep class attendance above the 85% safety baseline.', 'attendance', 150, pastWeek, futureWeek, 'open');
  
  // Seed some vault challenges
  insertChallenge.run('ch-5', '21A91A0502', 'Launch SaaS Product MVP', 'Host live demo showing functional payment checkouts.', 'coding', 2500, pastWeek, futureWeek, 'open');

  // 4. Seed DailyProgress history for Alex Mercer to feed heatmap and line chart
  const insertDailyProgress = db.prepare(`
    INSERT INTO DailyProgress (id, challengeId, date, completed, notes, streakFreezeUsed)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  // Generate progress for the last 28 days
  for (let i = 27; i >= 0; i--) {
    const checkDate = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = checkDate.toISOString().slice(0, 10);
    const id = `dp-alex-${i}`;
    
    // completed = 1 (mint), frozen = 0 & freeze = 1 (amber), missed = 0 (red/dim)
    let completed = 1;
    let streakFreezeUsed = 0;
    let notes = 'Solved daily checklist.';

    if (i === 4 || i === 18) {
      completed = 0;
      streakFreezeUsed = 1;
      notes = 'Streak freeze applied.';
    } else if (i === 11 || i === 22) {
      completed = 0;
      streakFreezeUsed = 0;
      notes = 'Missed check-in.';
    }

    insertDailyProgress.run(id, 'ch-1', dateStr, completed, notes, streakFreezeUsed);
  }

  // 5. Seed ActivityLog entries for credit balance sparkline
  const insertLog = db.prepare(`
    INSERT INTO ActivityLog (id, userId, action, timestamp)
    VALUES (?, ?, ?, ?)
  `);

  for (let i = 6; i >= 0; i--) {
    const logDate = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const id = `log-alex-${i}`;
    
    // Alternate credits earned/spent for testing sparkline
    if (i % 2 === 0) {
      insertLog.run(id, '21A91A0501', `Credits earned: +25 for LeetCode Quest`, logDate.toISOString());
    } else {
      insertLog.run(id, '21A91A0501', `Credits spent: -30 for Freeze Shield`, logDate.toISOString());
    }
  }

  console.log('[SQLite DB] Seeding completed successfully.');
}

seedDatabase();

export default db;
