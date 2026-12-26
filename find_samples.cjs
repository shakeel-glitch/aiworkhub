const fs = require('fs');

const content = fs.readFileSync('C:\\Users\\instawork\\Downloads\\ai-workhub-master-f5ee278\\src\\pages\\Dashboard.tsx', 'utf8');
const lines = content.split('\n');
lines.forEach((line, idx) => {
  if (line.includes('Sample figures') || line.includes('sample figures') || line.includes('4,820') || line.includes('4820')) {
    console.log(`Line ${idx + 1}: ${line}`);
  }
});
