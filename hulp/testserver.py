"""Lokale webserver plus een kleine PeerJS-server, alleen om te testen.

Starten:  python hulp/testserver.py [poort]      (pip install aiohttp)
Openen:   http://localhost:8123/index.html?peerhost=localhost&peerport=8123&peersecure=0
"""
import json
import pathlib
import sys
import uuid

from aiohttp import WSMsgType, web

ROOT = pathlib.Path(__file__).resolve().parent.parent
clients = {}


async def peer_id(_):
    return web.Response(text=str(uuid.uuid4()), headers={"Access-Control-Allow-Origin": "*"})


async def peer_ws(request):
    ws = web.WebSocketResponse(heartbeat=20)
    await ws.prepare(request)
    pid, token = request.query["id"], request.query.get("token")
    old = clients.get(pid)
    if old and old[1] != token and not old[0].closed:
        await ws.send_json({"type": "ID-TAKEN", "payload": {"msg": "ID is taken"}})
        await ws.close()
        return ws
    clients[pid] = (ws, token)
    await ws.send_json({"type": "OPEN"})
    try:
        async for msg in ws:
            if msg.type != WSMsgType.TEXT:
                continue
            m = json.loads(msg.data)
            if m.get("type") == "HEARTBEAT":
                continue
            dst = clients.get(m.get("dst"))
            if dst and not dst[0].closed:
                await dst[0].send_json({**m, "src": pid})
            elif m.get("type") not in ("LEAVE", "EXPIRE"):
                await ws.send_json({"type": "EXPIRE", "src": m.get("dst"), "dst": pid})
    finally:
        if clients.get(pid, (None,))[0] is ws:
            del clients[pid]
    return ws


@web.middleware
async def no_cache(request, handler):
    r = await handler(request)
    if not isinstance(r, web.WebSocketResponse):
        r.headers["Cache-Control"] = "no-store"
    return r


def app():
    a = web.Application(middlewares=[no_cache])
    a.router.add_get("/peerjs/id", peer_id)
    a.router.add_get("/peerjs", peer_ws)
    a.router.add_static("/", ROOT)
    return a


if __name__ == "__main__":
    web.run_app(app(), host="127.0.0.1", port=int(sys.argv[1]) if len(sys.argv) > 1 else 8123)
