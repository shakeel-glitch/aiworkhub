const http = require('http');

const routesToTest = [
  '/',
  '/find-jobs',
  '/become-trainer',
  '/hire-trainers',
  '/academy',
  '/solutions',
  '/pricing',
  '/trust',
  '/help',
  '/login',
  '/signup',
  '/login/trainer',
  '/signup/trainer',
  '/login/recruiter',
  '/signup/recruiter',
  '/login/admin',
  '/dashboard',
  '/dashboard?portal=worker',
  '/dashboard?portal=company',
  '/dashboard?portal=admin',
  '/api/health',
];

async function checkRoute(route) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:5173${route}`, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        resolve({
          route,
          status: res.statusCode,
          contentType: res.headers['content-type'],
          length: data.length,
          hasBody: data.length > 0,
        });
      });
    });
    req.on('error', (err) => {
      resolve({ route, error: err.message });
    });
  });
}

async function runAudit() {
  console.log('--- STARTING COMPREHENSIVE ROUTE & API AUDIT ---');
  for (const r of routesToTest) {
    const res = await checkRoute(r);
    if (res.error) {
      console.log(`❌ ${r} -> ERROR: ${res.error}`);
    } else if (res.status === 200) {
      console.log(`✅ ${r} -> ${res.status} (${res.contentType}, ${res.length} bytes)`);
    } else {
      console.log(`⚠️ ${r} -> ${res.status}`);
    }
  }
}

runAudit();
