"""Synthetic MCP request envelopes and response parser."""
import json

ACCEPT = {"Accept": "application/json, text/event-stream"}

INITIALIZE = {
    "jsonrpc": "2.0", "id": 1, "method": "initialize",
    "params": {"protocolVersion": "2025-06-18", "capabilities": {},
               "clientInfo": {"name": "stateless-test", "version": "1"}},
}

def _parse_sse(text: str) -> list[dict]:
    """从 text/event-stream 响应体里取出 JSON-RPC 消息。"""
    messages = []
    for line in text.splitlines():
        if line.startswith("data:"):
            messages.append(json.loads(line[5:].strip()))
    return messages
