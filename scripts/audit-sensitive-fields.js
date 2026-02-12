import fs from 'node:fs';

const schema = fs.readFileSync('src/core/db/schema.ts', 'utf8');

const requiredTables = ['wellnessNotes', 'addictionCheckIns', 'weeklyReviews', 'ideas', 'incomeEntries', 'expenseEntries'];
const missing = requiredTables.filter((name) => !schema.includes(name));

if (missing.length) {
  console.error(`❌ Missing sensitive table coverage in schema: ${missing.join(', ')}`);
  process.exit(1);
}

console.log('✅ Sensitive-field table coverage present in schema definitions');
