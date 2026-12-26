const fs = require('fs');
const readline = require('readline');

async function findDashboardFn() {
  const fileStream = fs.createReadStream('C:\\Users\\instawork\\Downloads\\ai-workhub-master-f5ee278\\src\\pages\\Dashboard.tsx');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let lineNo = 0;
  for await (const line of rl) {
    lineNo++;
    if (line.includes('export default function Dashboard')) {
      console.log(`export default function Dashboard is at line ${lineNo}`);
    }
    if (line.includes('const [activeTab') || line.includes('const [view') || line.includes('const activeRole') || line.includes('Shaik Shakeel')) {
      console.log(`Line ${lineNo}: ${line.slice(0, 100)}`);
    }
  }
}

findDashboardFn();
