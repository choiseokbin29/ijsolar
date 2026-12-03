"""Install a pinned upstream static release; preserve upstream license notices."""
import hashlib, io, pathlib, urllib.request, zipfile
VERSION='0.21.0'
SHA256='196dcb94489b088079790378ee331765d7abf4738da262563ceb08019b408ee3'
url=f'https://github.com/storytold/cadcraft/releases/download/v{VERSION}/cadcraft-web-{VERSION}.zip'
with urllib.request.urlopen(url,timeout=90) as response: data=response.read()
if hashlib.sha256(data).hexdigest()!=SHA256: raise RuntimeError('CADCraft release checksum mismatch')
root=pathlib.Path('public/cadcraft');root.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(io.BytesIO(data)) as archive:
 for entry in archive.infolist():
  path=pathlib.PurePosixPath(entry.filename)
  relative=pathlib.PurePosixPath(*path.parts[1:])
  if entry.is_dir() or not relative.parts: continue
  if relative.is_absolute() or '..' in relative.parts: raise RuntimeError('Invalid archive path')
  target=root.joinpath(*relative.parts);target.parent.mkdir(parents=True,exist_ok=True)
  target.write_bytes(archive.read(entry))
print('CADCraft web',VERSION,'verified and prepared')
