const fs = require('fs');
const content = fs.readFileSync('C:/Users/instawork/.gemini/antigravity/brain/771fddff-a9be-4989-8ff6-e5229c0ddefd/workhub_v5_master_transformation_plan.md', 'utf8');
const lines = content.split('\n');
console.log('Total lines:', lines.length);
lines.forEach((l, idx) => {
  if (l.toLowerCase().includes('recruiter desk') || l.toLowerCase().includes('recruiter portal') || l.toLowerCase().includes('siteshell')) {
    console.log(`L${idx+1}: ${l}`);
  }
});
