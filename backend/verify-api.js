const http = require('http');

const BASE = 'http://localhost:5000';

function req(method, urlPath, body, token) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlPath, BASE);
    const opts = {
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (token) opts.headers['Authorization'] = `Bearer ${token}`;
    const r = http.request(opts, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    r.on('error', reject);
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

let passed = 0;
let failed = 0;
function check(label, cond, detail = '') {
  if (cond) {
    console.log(`  [PASS] ${label}`);
    passed++;
  } else {
    console.log(`  [FAIL] ${label} ${detail}`);
    failed++;
  }
}

async function main() {
  console.log('\n=== VERIFYING SEMESTER 5 G2 (AFS) CURRICULUM ===\n');

  // Login as G2 student
  let r = await req('POST', '/api/auth/login', {
    loginId: 'CSE2401',
    password: 'Student@123',
  });
  check('G2 student login succeeds (200)', r.status === 200 && !!r.body.token);
  check(
    'Login response includes Class G2 & AFS Specialization',
    r.body.data?.classGroup?.name === 'G2' &&
      r.body.data?.classGroup?.semester === 5 &&
      r.body.data?.classGroup?.specialization?.code === 'AFS'
  );
  const token = r.body.token;

  // Verify 7 official subjects + 24 credits + demo faculty
  r = await req('GET', '/api/attendance/subjects', null, token);
  const subjects = r.body.data || [];
  check('Exactly 7 subjects returned for G2', subjects.length === 7, `got ${subjects.length}`);

  const totalCredits = subjects.reduce((sum, s) => sum + s.credits, 0);
  check('Total credits equals 24', totalCredits === 24, `got ${totalCredits}`);

  const expected = [
    ['Programming Abstractions using Java', '24CSE0302', 4, 'Dr. Meera Khanna'],
    ['Numerical Aptitude & Logical Reasoning-I', '25UNI0110', 3, 'Prof. Ritu Malhotra'],
    ['Back End Engineering-II', '24CSE0305', 4, 'Prof. Aarav Sharma'],
    ['Artificial Intelligence and Machine Learning', '24CSE0301', 3, 'Dr. Nisha Kapoor'],
    ['Algorithm Design & Implementation', '24CSE0303', 4, 'Prof. Karan Mehta'],
    ['System Design', '24CSE0306', 3, 'Dr. Ishita Verma'],
    ['Business and Professional Communication / Art of Communication-II', '24UNI0133 / 25UNI0113', 3, 'Prof. Ananya Sethi'],
  ];

  for (const [name, code, credits, faculty] of expected) {
    const match = subjects.find((s) => s.code === code);
    check(
      `Subject ${code} matches name, ${credits} credits, and faculty ${faculty}`,
      !!match && match.name === name && match.credits === credits && match.teacher?.name === faculty
    );
  }

  // Smart Bunk Planner check on below-75% subject (24CSE0301 = 58.33%)
  const aiml = subjects.find((s) => s.code === '24CSE0301');
  r = await req('GET', `/api/attendance/bunk-planner/${aiml._id}`, null, token);
  check('Smart Bunk Planner identifies 24CSE0301 below 75%', r.status === 200 && r.body.data.status === 'BELOW_THRESHOLD' && r.body.data.classesToAttend > 0);

  // Assignments, Materials, Performance use updated subjects
  r = await req('GET', '/api/assignments', null, token);
  check('Assignments all map to official Sem 5 AFS subjects', r.status === 200 && r.body.data.length === 4 && r.body.data.every((a) => expected.some((e) => e[1] === a.subject?.code)));

  r = await req('GET', '/api/materials', null, token);
  check('Study materials all map to official Sem 5 AFS subjects', r.status === 200 && r.body.data.length === 4 && r.body.data.every((m) => expected.some((e) => e[1] === m.subject?.code)));

  r = await req('GET', '/api/performance/subjects', null, token);
  check('Performance subjects all map to official Sem 5 AFS subjects', r.status === 200 && r.body.data.length === 5 && r.body.data.every((p) => expected.some((e) => e[1] === p.subjectCode)));

  console.log(`\n=== RESULTS: ${passed} passed, ${failed} failed ===\n`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
