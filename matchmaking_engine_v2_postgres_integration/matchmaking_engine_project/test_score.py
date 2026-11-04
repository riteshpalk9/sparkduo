import json, sys, urllib.request
payload = json.load(open('C:/Users/Ritesh/Downloads/sparkduo/matchmaking_engine_v2_postgres_integration/matchmaking_engine_project/payload.json'))
url = 'http://127.0.0.1:8001/score'
req = urllib.request.Request(url, data=json.dumps(payload).encode('utf-8'), headers={'Content-Type': 'application/json'}, method='POST')
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        print(resp.read().decode())
except Exception as e:
    print('Error:', e)
