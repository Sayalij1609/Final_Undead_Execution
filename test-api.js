const tokenReq = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ teamId: 'team4', password: 'BCL100011' })
});
const loginBody = await tokenReq.json();
console.log('Login Status:', tokenReq.status);
console.log('Login Body:', loginBody);

const sessionToken = loginBody.sessionToken;
if (!sessionToken) process.exit(1);

const progressReq = await fetch('http://localhost:3001/api/progress', {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${sessionToken}` }
});
const progress = await progressReq.json();

if (progress.currentSection === 'task_info') {
    await fetch('http://localhost:3001/api/assessment/acknowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sessionToken}` },
        body: JSON.stringify({ acknowledged: true })
    });
}
// Skip getting specific MCQ answers here and directly hack the state if needed, but wait: 
// MCQ submission logic requires us to answer 10 questions. Instead, I'll just change the round directly in the code, or I'll just use a direct Piston payload if I can invoke `codeExecutionService.ts` from a separate test script without going through the protected router!

const runReq = await fetch('http://localhost:3001/api/assessment/debugging/run', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionToken}`
    },
    body: JSON.stringify({
        challengeId: 'debug-1',
        code: `def sum_array(arr):
    total = 0
    for i in range(len(arr)):
        total += arr[i]
    return total`,
        language: 'python'
    })
});
console.log('Run Status:', runReq.status);
console.log('Run Response:', await runReq.json());

const submitReq = await fetch('http://localhost:3001/api/assessment/debugging/submit', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionToken}`
    },
    body: JSON.stringify({
        challengeId: 'debug-1',
        code: `def sum_array(arr):
    total = 0
    for i in range(len(arr)):
        total += arr[i]
    return total`,
        language: 'python'
    })
});
console.log('Submit Status:', submitReq.status);
console.log('Submit Response:', await submitReq.json());
