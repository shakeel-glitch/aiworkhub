const fs = require('fs');

const content = fs.readFileSync('C:\\Users\\instawork\\Downloads\\ai-workhub-master-f5ee278\\src\\pages\\Auth.tsx', 'utf8');
const lines = content.split('\n');
console.log('Total lines in Auth.tsx:', lines.length);
lines.forEach((line, idx) => {
  if (line.includes('handleSubmit') || line.includes('recruiter') || line.includes('company') || line.includes('signIn') || line.includes('demo') || line.includes('role')) {
    console.log(`Line ${idx + 1}: ${line.slice(0, 100)}`);
  }
});
