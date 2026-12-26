const http = require('http');

http.get('http://localhost:5173/api/health', (res) => {
  let data = '';
  res.on('data', (c) => (data += c));
  res.on('end', () => console.log('DEV SERVER HEALTH:', res.statusCode, data));
});
