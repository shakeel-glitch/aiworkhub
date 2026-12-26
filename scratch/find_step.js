const fs = require('fs');
const readline = require('readline');

async function search() {
  const fileStream = fs.createReadStream('C:/Users/instawork/.gemini/antigravity/brain/771fddff-a9be-4989-8ff6-e5229c0ddefd/.system_generated/logs/transcript.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });
  
  for await (const line of rl) {
    if (line.includes('"step_index":406') || line.includes('"step_index":407')) {
      const j = JSON.parse(line);
      console.log(j.step_index, j.type, j.source, j.content ? j.content.slice(0, 100) : '');
      if (j.media) console.log('  MEDIA:', j.media);
    }
  }
}
search();
