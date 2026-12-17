from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen

from pbs_installer import get_download_link

url, checksum = get_download_link("3.11.18", platform="linux", arch="x86_64")[1]
with urlopen(url, timeout=60) as response:
    archive = response.read()
if sha256(archive).hexdigest() != checksum:
    raise RuntimeError("Python runtime checksum mismatch")
Path(".linux/python.tar.gz").write_bytes(archive)
