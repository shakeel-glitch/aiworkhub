const http = require('http');

async function testAtsExtraction() {
  const payload = JSON.stringify({
    url: 'https://job-boards.greenhouse.io/anthropic/jobs/4321987001',
    rawText: 'Anthropic is hiring AI Safety & RLHF Evaluator. Apply directly at https://job-boards.greenhouse.io/anthropic/jobs/4321987001. Pay: $45 - $60 / hr.',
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
        try {
          const parsed = JSON.parse(data);
          console.log('SUCCESS:', parsed.success);
          console.log('TITLE:', parsed.job?.title);
          console.log('COMPANY:', parsed.job?.company);
          console.log('DEEP APPLICATION URL:', parsed.job?.canonicalApplicationUrl);
          console.log('MODEL USED:', parsed.modelUsed);
        } catch (e) {
          console.log('RAW RESPONSE:', data);
        }
      });
    }
  );
  req.write(payload);
  req.end();
}

testAtsExtraction();
