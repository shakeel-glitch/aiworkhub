const testExtract = async () => {
  try {
    const res = await fetch('http://localhost:5173/api/extract-job', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://jobs.telusdigital.com/search/jobs?cfm5=AI%20Community' }),
    });
    const data = await res.json();
    console.log('SUCCESS:', data.success);
    console.log('MODEL:', data.modelUsed);
    console.log('JOB:', data.job ? `${data.job.title} at ${data.job.company} -> ${data.job.canonicalApplicationUrl}` : 'None');
  } catch (err) {
    console.error('ERROR:', err);
  }
};
testExtract();
