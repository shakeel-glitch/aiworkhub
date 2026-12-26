const http = require('http');

async function testExtraction() {
  const payload = JSON.stringify({
    url: 'https://jobs.telusdigital.com/search/jobs?cfm5=AI%20Community',
    rawText: 'TELUS Digital AI is hiring Internet Safety & LLM Content Evaluators in Hindi and English. Location: Remote India. Pay: $18 - $24 / hr. Direct ATS apply link: https://jobs.telusdigital.com/jobs/18451293-internet-safety-evaluator-hindi',
  });

  const req = http.request(
    'http://localhost:5173/api/extract-job',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    },
    (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        console.log('STATUS:', res.statusCode);
        try {
          const parsed = JSON.parse(data);
          console.log('SUCCESS:', parsed.success);
          console.log('TITLE:', parsed.job?.title);
          console.log('COMPANY:', parsed.job?.company);
          console.log('COMPENSATION:', parsed.job?.compensation);
          console.log('DEEP APPLICATION URL:', parsed.job?.canonicalApplicationUrl);
          console.log('MODEL USED:', parsed.modelUsed);
        } catch (e) {
          console.log('RAW RESPONSE:', data);
        }
      });
    }
  );

  req.on('error', (err) => {
    console.error('REQUEST ERROR:', err.message);
  });

  req.write(payload);
  req.end();
}

testExtraction();
