from http.server import BaseHTTPRequestHandler
import json

class handler(BaseHTTPRequestHandler):
    def reply(self,status,data):
        raw=json.dumps(data,ensure_ascii=False,allow_nan=False).encode('utf-8')
        if len(raw)>4_000_000:
            status=422;raw=json.dumps({'error':'Result is too large; reduce model length.'}).encode()
        self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(raw)
    def do_GET(self):
        try:
            from cad_kernel.bootstrap import prepare
            prepare()
            import OCP
            from cad_kernel.service import run
            self.reply(200,{'ready':True,'engine':'OpenCASCADE/OCP','version':getattr(OCP,'__version__','unknown'),'max_parts':32,'units':'mm'})
        except (ImportError, OSError) as e:
            print('CAD import failed:', type(e).__name__, str(e), flush=True)
            self.reply(503,{'ready':False,'error':'CAD engine unavailable'})
    def do_POST(self):
        try:
            if 'application/json' not in self.headers.get('Content-Type',''):return self.reply(415,{'error':'application/json required'})
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=3_500_000:return self.reply(413,{'error':'Request limit 3.5 MB'})
            data=json.loads(self.rfile.read(length))
            from cad_kernel.bootstrap import prepare
            prepare()
            from cad_kernel.service import run
            self.reply(200,run(data))
        except (ValueError,KeyError,TypeError) as e:self.reply(400,{'error':str(e)[:300]})
        except Exception as e:
            print('CAD request failed:',type(e).__name__,str(e)[:200])
            self.reply(422,{'error':'CAD operation failed; check solid validity and simplify the assembly.'})
