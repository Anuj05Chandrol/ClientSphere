"""Download only public browser builds and advisory feeds, never upload project data."""
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile
from shutil import copyfileobj
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import json
root=Path(".checks")
root.mkdir(exist_ok=True)
def download(pair):
    name,url=pair
    archive=root/(name+".zip")
    with urlopen(url,timeout=120) as response,archive.open("wb") as out:
        copyfileobj(response,out)
        info=dict(url=url,size=out.tell(),modified=response.headers.get("Last-Modified"),checked=str(datetime.now(timezone.utc)))
    with ZipFile(archive) as z:
        info["entries"]=len(z.namelist())
        if name in ("firefox","webkit"):
            z.extractall(root/name)
    (root/(name+".json")).write_text(json.dumps(info))
    print(name,info,flush=True)
if __name__=="__main__":
    feeds={n:f"https://storage.googleapis.com/osv-vulnerabilities/{n}/all.zip" for n in ("npm","PyPI")}
    for n,v in (("firefox","1586"),("webkit","2405")):
        feeds[n]=f"https://cdn.playwright.dev/dbazure/download/playwright/builds/{n}/{v}/{n}-win64.zip"
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(download,feeds.items()))
