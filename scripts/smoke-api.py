import urllib.request, urllib.error, json, time, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
base = 'http://127.0.0.1:3000'

for _ in range(40):
    try:
        r = urllib.request.urlopen(base + '/api/fiber/status', timeout=5)
        print('STATUS', r.status, r.read().decode()[:700])
        break
    except Exception:
        time.sleep(0.5)
else:
    print('server not up'); sys.exit(1)

def post(path, body):
    req = urllib.request.Request(base + path, data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'}, method='POST')
    try:
        r = urllib.request.urlopen(req, timeout=20)
        return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())

print('PAY owner', post('/api/fiber/pay', {'amountUsd': 2, 'payee': 'Ada', 'ownerBalanceUsd': 45}))
print('PAY owner over balance', post('/api/fiber/pay', {'amountUsd': 100, 'payee': 'Ada', 'ownerBalanceUsd': 45}))
rules = {'globalMaxPerTapUsd': 50, 'defaultWeeklyAllowanceUsd': 30, 'requirePasskeyAboveUsd': 25, 'panicFreezeAll': False, 'restrictToAllowlist': True, 'allowedPayees': ['Campus Cafe', "Mia's Bakery", 'Transit', 'Bookshop']}
key = {'id': 'key_sam_seed', 'kind': 'allowance', 'label': 'Sam (Uni Brother)', 'period': 'weekly', 'periodLimitUsd': 30, 'spentInPeriodUsd': 1.5, 'maxPerTapUsd': 10, 'expiresAt': '2026-12-31T23:59:59.000Z', 'frozen': False, 'keyFingerprint': 'kivo_key_9f2a7c41d', 'createdAt': '2026-12-15T00:00:00.000Z'}
print('PAY key allowed', post('/api/fiber/pay', {'amountUsd': 1.5, 'payee': 'Campus Cafe', 'keyId': 'key_sam_seed', 'key': key, 'rules': rules, 'ownerBalanceUsd': 45}))
print('PAY key over tap', post('/api/fiber/pay', {'amountUsd': 12, 'payee': 'Sneaker Store', 'keyId': 'key_sam_seed', 'key': key, 'rules': rules, 'ownerBalanceUsd': 45}))
print('PAY key bad payee', post('/api/fiber/pay', {'amountUsd': 2, 'payee': 'Quick Mart', 'keyId': 'key_sam_seed', 'key': key, 'rules': rules, 'ownerBalanceUsd': 45}))
print('PAY key frozen', post('/api/fiber/pay', {'amountUsd': 1.5, 'payee': 'Campus Cafe', 'keyId': 'key_sam_seed', 'key': {**key, 'frozen': True}, 'rules': rules, 'ownerBalanceUsd': 45}))
print('PAY key panic', post('/api/fiber/pay', {'amountUsd': 1.5, 'payee': 'Campus Cafe', 'keyId': 'key_sam_seed', 'key': key, 'rules': {**rules, 'panicFreezeAll': True}, 'ownerBalanceUsd': 45}))
agent = {**key, 'id': 'key_agent_seed', 'kind': 'agent', 'label': 'Claude Research Agent', 'period': 'daily', 'periodLimitUsd': 10, 'spentInPeriodUsd': 0, 'maxPerTapUsd': 2}
print('PAY agent allowed (allowlist bypass)', post('/api/fiber/pay', {'amountUsd': 1, 'payee': 'Research API', 'keyId': 'key_agent_seed', 'key': agent, 'rules': rules, 'ownerBalanceUsd': 45}))
print('PAY agent over tap', post('/api/fiber/pay', {'amountUsd': 5, 'payee': 'Research API', 'keyId': 'key_agent_seed', 'key': agent, 'rules': rules, 'ownerBalanceUsd': 45}))
print('INVOICE', post('/api/fiber/invoice', {'amountUsd': 10, 'description': 'Kivo receive request'}))
print('PAGES', [urllib.request.urlopen(base + p).status for p in ['/', '/activity', '/pay', '/keys', '/faucet', '/me', '/me/rules']])
