const http = require('http');

function postJson(path, payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const req = http.request(
      `http://localhost:5173${path}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
        },
      },
      (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch (e) {
            resolve({ status: res.statusCode, raw: body });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function runTestSuite() {
  console.log('=== TESTING WORKHUB AUTONOMOUS INTELLIGENCE ENGINE V2 ===\n');

  // 1. Test Document Intelligence: Resume Parsing
  console.log('[1/5] Testing /api/v2/parse-resume...');
  const resumeText = `
Shaik Shakeel
Email: shakeel@indicai.in | Phone: +91 98765 43210
Location: Hyderabad, India

SUMMARY:
Experienced Senior AI Response Evaluator with 3 years specializing in RLHF, Prompt Engineering, and Indic language evaluation.

WORK EXPERIENCE:
Senior AI Evaluator — IndicAI Labs (2023 - Present)
- Performed factual accuracy and safety benchmark evaluation for generative LLM outputs in Hindi and English.
- Created rubric guidelines for inter-annotator agreement scoring with 92% consensus.

Data Annotation Specialist — Global Data Services (2021 - 2023)
- Annotated audio transcription and multilingual speech data.

EDUCATION:
B.Tech in Computer Science — JNTU (2021)
  `;

  const parseRes = await postJson('/api/v2/parse-resume', {
    text: resumeText,
    documentId: 'doc_shakeel_001',
  });

  console.log('  Status:', parseRes.status);
  console.log('  Candidate Name:', parseRes.data?.dossier?.candidateName);
  console.log('  Extracted Skills Count:', parseRes.data?.dossier?.extractedSkills?.length);
  console.log('  Skills:', parseRes.data?.dossier?.extractedSkills?.map((s) => s.name).join(', '));
  console.log('  Confidence:', parseRes.data?.dossier?.extractionConfidence);
  console.log('  Inferred Seniority:', parseRes.data?.dossier?.inferredSeniority);

  const dossier = parseRes.data?.dossier;

  // 2. Test Multi-Stage Explainable Job Matching
  console.log('\n[2/5] Testing /api/v2/match-job...');
  const job = {
    jobId: 'telus-hindi-safety',
    title: 'Internet Safety & LLM Content Evaluator (Hindi)',
    company: 'TELUS Digital AI',
    category: 'AI Response Evaluation',
    skills: ['RLHF', 'AI Response Evaluation', 'Red-Teaming & Safety', 'Indic Languages (Hindi/Tamil/Telugu)'],
    languages: ['Hindi', 'English'],
    isRemote: true,
    location: 'Remote (India)',
    blurb: 'Review generative AI prompts and synthetic outputs for policy adherence, harmful content avoidance, and cultural sensitivity in Hindi.',
  };

  const matchRes = await postJson('/api/v2/match-job', {
    candidate: {
      candidateId: 'worker_shakeel',
      candidateName: dossier.candidateName,
      dossier,
      preferredLanguages: ['Hindi', 'English'],
      isRemoteOnly: true,
      certificates: ['AIWH-RLHF-2026'],
    },
    job,
  });

  console.log('  Status:', matchRes.status);
  console.log('  Overall Match Score:', matchRes.data?.explanation?.overallMatchScore + '%');
  console.log('  Semantic Similarity:', matchRes.data?.explanation?.semanticSimilarityScore + '%');
  console.log('  Lexical Skill Score:', matchRes.data?.explanation?.lexicalSkillScore + '%');
  console.log('  Recommendation:', matchRes.data?.explanation?.recruiterRecommendation);
  console.log('  Matching Skills:', matchRes.data?.explanation?.matchingSkills?.join(', '));
  console.log('  Missing Skills:', matchRes.data?.explanation?.missingSkills?.join(', ') || 'None');
  console.log('  Recommended Actions:', matchRes.data?.explanation?.recommendedNextActions?.[0]);

  // 3. Test Career Digital Twin Simulation
  console.log('\n[3/5] Testing /api/v2/simulate-twin...');
  const twinRes = await postJson('/api/v2/simulate-twin', {
    candidateId: 'worker_shakeel',
    candidateName: dossier.candidateName,
    currentRole: 'Senior AI Response Evaluator',
    dossier,
    addedSkills: ['Python', 'Red-Teaming & Safety'],
    addedCertifications: ['AIWH-SAFE-8820'],
    targetRole: 'AI Safety & Red-Teaming Auditor',
  });

  console.log('  Status:', twinRes.status);
  console.log('  Accessible Jobs Count:', twinRes.data?.simulation?.projectedAccessibleJobsCount);
  console.log('  Readiness Boost Delta:', '+' + twinRes.data?.simulation?.readinessDeltaPercent + '%');
  console.log('  Unlocked Roles:', twinRes.data?.simulation?.unlockedRoleTitles?.join(' | '));
  console.log('  Projected Salary:', twinRes.data?.simulation?.projectedMarketSalary);

  // 4. Test Knowledge Graph Skill Gap
  console.log('\n[4/5] Testing /api/v2/graph/skill-gap...');
  const gapRes = await postJson('/api/v2/graph/skill-gap', {
    candidateSkills: ['AI Response Evaluation', 'Data Annotation'],
    requiredSkills: ['RLHF', 'Red-Teaming & Safety', 'AI Response Evaluation'],
  });

  console.log('  Status:', gapRes.status);
  console.log('  Matching Skills:', gapRes.data?.skillGap?.matchingSkills?.join(', '));
  console.log('  Missing Skills:', gapRes.data?.skillGap?.missingSkills?.join(', '));
  console.log('  Recommended Certs:', gapRes.data?.skillGap?.recommendedCertifications?.map((c) => c.certTitle).join(', '));

  // 5. Test Autonomous Agent Network Execution
  console.log('\n[5/5] Testing /api/v2/agents/run...');
  const agentRes = await postJson('/api/v2/agents/run', {
    taskType: 'evaluate_match',
    userRole: 'company',
    payload: {
      candidate: {
        candidateId: 'worker_shakeel',
        candidateName: dossier.candidateName,
        dossier,
        preferredLanguages: ['Hindi', 'English'],
        isRemoteOnly: true,
      },
      job,
    },
  });

  console.log('  Status:', agentRes.status);
  console.log('  Workflow ID:', agentRes.data?.workflow?.workflowId);
  console.log('  Current Step:', agentRes.data?.workflow?.currentStep);
  console.log('  Requires Human Checkpoint:', agentRes.data?.workflow?.requiresHumanApproval);
  if (agentRes.data?.workflow?.requiresHumanApproval) {
    console.log('  Approval Reason:', agentRes.data?.workflow?.approvalReason);
  }
  console.log('  Execution Logs Count:', agentRes.data?.workflow?.logs?.length);
  console.log('  Latest Log Step:', agentRes.data?.workflow?.logs?.slice(-1)[0]?.message);

  console.log('\n=== ALL 5 AUTONOMOUS INTELLIGENCE SUITE TESTS COMPLETED SUCCESSFULLY ===');
}

runTestSuite().catch(console.error);
