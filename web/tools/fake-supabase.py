# A stand-in Supabase (auth + PostgREST) with canned data, so the app's signed-in pages render locally.
import json, sys, re, datetime as dt
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

MODE = sys.argv[1] if len(sys.argv) > 1 else "eve"
now = dt.datetime.now(dt.timezone.utc)
iso = lambda d: d.isoformat().replace("+00:00", "Z")
starts = now + dt.timedelta(days=1 if MODE == "eve" else 9)
club = {"id": "c1", "name": "OG Book Club", "description": "", "link_token": "tok", "timezone": "America/Los_Angeles", "link_shared_at": None}
club2 = {**club, "id": "c2", "name": "Work Reads"}
M = [("m1","Sarah","a02"),("m2","Jenna","a03"),("m3","Priya","a05"),("m4","Ana","a06")]
members = [{"id": i, "name": n, "avatar_key": a, "hosting_position": k+1, "joined_at": iso(now - dt.timedelta(days=300-k)), "left_at": None} for k,(i,n,a) in enumerate(M)]
def book(i, t, a, c=None): return {"id": i, "title": t, "author": a, "cover_url": f"/assets/covers/{c}" if c else None, "pages": 300, "genre": "Literary Fiction", "description": "A short description of the book, long enough to look real in the card.", "source_url": None}
B = {
 "b1": book("b1", "The God of the Woods", "Liz Moore", "woods.webp"),
 "b2": book("b2", "James", "Percival Everett", "james.webp"),
 "b3": book("b3", "Martyr!", "Kaveh Akbar", "martyr.webp"),
 "b4": book("b4", "Orbital", "Samantha Harvey"),
 "b5": book("b5", "Intermezzo", "Sally Rooney"),
 "b6": book("b6", "The Ministry of Time", "Kaliane Bradley", "ministry.webp"),
}
short = lambda b: {k: b[k] for k in ("id","title","author","cover_url")}
meeting = {"id": "mt1", "club_id": "c1", "starts_at": iso(starts), "created_at": iso(now - dt.timedelta(days=20)), "place": "Priya’s place", "status": "upcoming", "host_member_id": "m3", "decide_together": False, "book": short(B["b1"])}
mem = lambda i: next({"name": m["name"], "avatar_key": m["avatar_key"]} for m in members if m["id"] == i)
notes = [
 {"id":"n1","book_id":"b1","kind":"insight","page":None,"text":"The way the camp itself feels like a character. I keep thinking about the counselors.","tags":["book"],"member_id":"m2","created_at":iso(now-dt.timedelta(hours=3))},
 {"id":"n2","book_id":"b1","kind":"quote","page":112,"text":"Every family has a story it tells about itself.","tags":[],"member_id":"m4","created_at":iso(now-dt.timedelta(hours=9))},
 {"id":"n3","book_id":"b2","kind":"insight","page":None,"text":"","tags":["cry","mind"],"member_id":"m3","created_at":iso(now-dt.timedelta(days=20))},
 {"id":"n4","book_id":"b2","kind":"insight","page":None,"text":"Jim’s two voices. Brilliant.","tags":["fire"],"member_id":"m1","created_at":iso(now-dt.timedelta(days=22))},
]
for n in notes: n["member"] = mem(n["member_id"]); n["reactions"] = [{"sticker_key":"heart","member_id":"m3"},{"sticker_key":"heart","member_id":"m1"}] if n["id"]=="n1" else []
past = [("b2","2026-11-01"),("b3","2026-10-01"),("b4","2026-09-01"),("b5","2026-08-01"),("b6","2026-07-01")]
past_reads = [{"read_on": d, "created_at": iso(now), "added_by_hand": False, "host": {"name": "Jenna"}, "book": short(B[b])} for b,d in past]
options = [{"id": f"o{k}", "note": "Everyone I know who read it loves it." if k==1 else None, "position": k, "created_at": iso(now), "added_by": None, "book": B[b]} for k,b in enumerate(["b5","b6","b4"],1)]
DATA = {
 "memberships": [{"sort_order": 1, "person_id": "p1", "member_id": "m1", "member": {**{k: members[0][k] for k in ("id","name","avatar_key","hosting_position","left_at")}, "club": club}},
                 {"sort_order": 2, "person_id": "p1", "member_id": "x1", "member": {"id":"x1","name":"Sarah","avatar_key":"a02","hosting_position":1,"left_at":None, "club": club2}}],
 "members": members,
 "meetings": [{**meeting, "options": [{"position": o["position"], "book": short(o["book"]), "by": None} for o in options], "counts": None}],
 "rsvps": [{"member_id":"m2","answer":"in"},{"member_id":"m3","answer":"in"}],
 "options": options,
 "ballots": [],
 "counts": [],
 "claims": [{"member_id":"m1","text":"Red, Cheese","updated_at":iso(now),"member":{"name":"Sarah"}},{"member_id":"m2","text":"Bread","updated_at":iso(now),"member":{"name":"Jenna"}}],
 "past_reads": past_reads,
 "notes": notes,
 "note_reactions": [],
 "ratings": [{"book_id":"b2","stars":5},{"book_id":"b3","stars":3}],
 "option_reads": [{"option_id":"o1","member_id":"m2","member":{"name":"Jenna"}}],
 "option_comments": [{"id":"oc1","option_id":"o1","member_id":"m4","text":"Heard it’s slow, but the ending is worth it.","member":{"name":"Ana","avatar_key":"a06"}}],
 "person_settings": [{"dietary": [], "remind": ["day"]}],
 "favorites": [],
 "push_subscriptions": [],
}
RPC = {"settle_club": None, "ballot_count": 2, "dietary_summary": [], "my_member_ids": ["m1"],
       "club_ratings": [{"book_id":"b2","average":4.5,"n":4},{"book_id":"b3","average":3.25,"n":4},{"book_id":"b4","average":2.0,"n":3}]}
USER = {"id": "u1", "aud": "authenticated", "role": "authenticated", "is_anonymous": True, "app_metadata": {}, "user_metadata": {}, "created_at": iso(now)}

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send(self, code, body, extra=None):
        b = json.dumps(body).encode()
        self.send_response(code); self.send_header("content-type", "application/json"); self.send_header("content-length", str(len(b)))
        for k, v in (extra or {}).items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(b)
    def rows(self):
        u = urlparse(self.path); q = parse_qs(u.query)
        table = u.path.split("/")[-1]
        rs = list(DATA.get(table, []))
        for k, vs in q.items():
            if k in ("select","order","limit","offset","on_conflict","columns"): continue
            for v in vs:
                m = re.match(r"eq\.(.*)", v)
                if m and rs and k in rs[0]: rs = [r for r in rs if str(r.get(k)) == m.group(1)]
                m = re.match(r"in\.\((.*)\)", v)
                if m and rs and k in rs[0]: allowed = set(x.strip('"') for x in m.group(1).split(",")); rs = [r for r in rs if str(r.get(k)) in allowed]
        return rs
    def do_GET(self):
        p = urlparse(self.path).path
        if p.startswith("/auth/v1/user"): return self.send(200, USER)
        if p.startswith("/rest/v1/"):
            rs = self.rows()
            if "vnd.pgrst.object" in (self.headers.get("accept") or ""):
                if not rs: return self.send(406, {"code": "PGRST116", "details": "The result contains 0 rows", "hint": None, "message": "JSON object requested, multiple (or no) rows returned"})
                return self.send(200, rs[0])
            return self.send(200, rs, {"content-range": f"0-{max(0,len(rs)-1)}/{len(rs)}"})
        self.send(404, {})
    def do_HEAD(self): self.do_GET()
    def do_POST(self):
        n = int(self.headers.get("content-length") or 0); self.rfile.read(n)
        p = urlparse(self.path).path
        if p.startswith("/rest/v1/rpc/"): return self.send(200, RPC.get(p.split("/")[-1]))
        if p.startswith("/auth/v1/token"): return self.send(200, {})
        return self.send(201, [])
    do_PATCH = do_POST
    def do_DELETE(self): self.send(204, None)

ThreadingHTTPServer(("127.0.0.1", int(sys.argv[2]) if len(sys.argv) > 2 else 54329), H).serve_forever()
