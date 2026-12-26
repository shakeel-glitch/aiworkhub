const fs = require('fs');

const content = fs.readFileSync('C:\\Users\\instawork\\Downloads\\ai-workhub-master-f5ee278\\src\\contexts\\AuthContext.tsx', 'utf8');
const lines = content.split('\n');
lines.forEach((line, idx) => {
  if (line.includes('Shaik') || line.includes('Shakeel') || line.includes('demo') || line.includes('guest') || line.includes('worker') || line.includes('initial') || line.includes('signInAsGuest')) {
    console.log(`Line ${idx + 1}: ${line}`);
  }
});
