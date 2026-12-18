"""
Move channel liquidity back from the recipient node to the owner node.

Kivo's live demo uses two local fnn nodes that share one Fiber channel. Every
live send in the app flows owner -> recipient, so repeated demo and test runs
slowly drain the owner's side of the channel. Paying an invoice from the
recipient node to the owner node is an ordinary Fiber payment in the other
direction: it restores owner-side liquidity on the same channel and nothing
leaves the pair.

Testnet CKB only. Standard library, no secrets. RPC URLs match README defaults.

Usage:
    python scripts/rebalance_local_channel.py [amount_ckb]   (default 240)
"""
import io
import json
import sys
import time
import urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

OWNER = 'http://127.0.0.1:8227'
RECIPIENT = 'http://127.0.0.1:8237'
_id = 0


def rpc(url, method, params=None, timeout=20):
    global _id
    _id += 1
    data = json.dumps({'jsonrpc': '2.0', 'id': _id, 'method': method, 'params': params or []}).encode()
    req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=timeout) as r:
        out = json.loads(r.read().decode())
    if out.get('error'):
        raise RuntimeError(f'{method}: {out["error"]}')
    return out.get('result')


def to_ckb(value):
    return int(value, 16) / 1e8 if isinstance(value, str) else int(value) / 1e8


def balances():
    ch = rpc(OWNER, 'list_channels', [{}])['channels'][0]
    return to_ckb(ch['local_balance']), to_ckb(ch['remote_balance'])


amount_ckb = float(sys.argv[1]) if len(sys.argv) > 1 else 240.0
local0, remote0 = balances()
print(f'before: owner local {local0:.2f} CKB, remote {remote0:.2f} CKB')
if remote0 < amount_ckb + 5:
    print('recipient side does not have enough to rebalance; aborting')
    sys.exit(1)

inv = rpc(OWNER, 'new_invoice', [{
    'amount': hex(int(round(amount_ckb * 1e8))),
    'currency': 'Fibt',
    'description': 'Kivo channel rebalance (recipient -> owner)',
    'expiry': hex(3600),
}])
address = inv.get('invoice_address') or inv.get('invoice', {}).get('invoice_address')
if not address:
    print('unexpected new_invoice result:', json.dumps(inv)[:400])
    sys.exit(1)
print('invoice created on owner node, paying from recipient node...')

pay = rpc(RECIPIENT, 'send_payment', [{'invoice': address}], timeout=60)
print('send_payment:', json.dumps({k: pay.get(k) for k in ('payment_hash', 'status', 'fee', 'failed_error')}))
ph = pay.get('payment_hash')

for i in range(40):
    time.sleep(1.5)
    st = rpc(RECIPIENT, 'get_payment', [{'payment_hash': ph}])
    status = st.get('status')
    print(f'poll {i}: {status}')
    if status == 'Success':
        break
    if status == 'Failed':
        print('payment failed:', json.dumps(st)[:500])
        sys.exit(1)

local1, remote1 = balances()
print(f'after: owner local {local1:.2f} CKB, remote {remote1:.2f} CKB (moved {local1 - local0:.2f})')
