import urllib.request
import json

base_url = "http://localhost:8080"

def test_chat():
    print("=== Testing POST /chat (Multi-Agent JSON Response) ===")
    chat_payload = json.dumps({
        "message": "Recommend training for a front desk receptionist."
    }).encode("utf-8")

    req = urllib.request.Request(
        f"{base_url}/chat",
        data=chat_payload,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as resp:
        res = json.loads(resp.read().decode("utf-8"))
        print("\n=== Structured Agent Response JSON ===")
        print(json.dumps(res, indent=2))
        assert "agent" in res, "Missing 'agent' field in JSON response"
        assert "intent" in res, "Missing 'intent' field in JSON response"
        assert "confidence" in res, "Missing 'confidence' field in JSON response"
        assert "sources" in res, "Missing 'sources' field in JSON response"
        assert "answer" in res, "Missing 'answer' field in JSON response"
        print(f"\n[OK] Executed Agent: {res['agent']} | Intent: {res['intent']} | Confidence: {res['confidence']}")

if __name__ == "__main__":
    test_chat()
