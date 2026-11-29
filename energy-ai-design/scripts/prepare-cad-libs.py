"""Bundle pinned Debian runtime libraries; no privileged package installation."""
from pathlib import Path
import io,json,hashlib,tarfile,urllib.request,concurrent.futures
root=Path(__file__).resolve().parent.parent
out=root/'cad_kernel'/'native';out.mkdir(exist_ok=True)
lock=json.loads((root/'scripts'/'cad-libs-lock.json').read_text())

def extract(item):
    data=urllib.request.urlopen(item['url'],timeout=45).read()
    if hashlib.sha256(data).hexdigest()!=item['sha256']:raise RuntimeError('Runtime library checksum mismatch')
    if not data.startswith(b'!<arch>\n'):raise RuntimeError('Invalid Debian archive')
    offset=8;payload=None
    while offset+60<=len(data):
        header=data[offset:offset+60];size=int(header[48:58]);name=header[:16].decode().strip().rstrip('/')
        value=data[offset+60:offset+60+size]
        if name.startswith('data.tar'):payload=value;break
        offset+=60+size+size%2
    if payload is None:raise RuntimeError('No package payload')
    with tarfile.open(fileobj=io.BytesIO(payload),mode='r:*') as tar:
        for m in tar.getmembers():
            name=Path(m.name).name
            if name.startswith('lib') and '.so' in name:
                dest=out/name
                if m.isfile():dest.write_bytes(tar.extractfile(m).read())
                elif m.issym():
                    if dest.is_symlink() or dest.exists():dest.unlink()
                    dest.symlink_to(Path(m.linkname).name)
            elif m.isfile() and name=='copyright':
                package=m.name.split('/')[-2];(out/(package+'-copyright.txt')).write_bytes(tar.extractfile(m).read())
    return item['url'].split('/')[-1]
for name in concurrent.futures.ThreadPoolExecutor(max_workers=4).map(extract,lock):print('CAD native runtime:',name)
(out/'SOURCES.json').write_text(json.dumps(lock,indent=2))
