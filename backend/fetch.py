"""Fetch the official match index and selected feeds to a separate local data directory."""
import csv, os, pathlib, subprocess, concurrent.futures
root=pathlib.Path(os.environ.get("STL_DATA_DIR","../stl-hackathon-2026-grid-starter")).resolve()
if pathlib.Path.cwd() in root.parents or root==pathlib.Path.cwd():
    raise SystemExit("Set STL_DATA_DIR outside this repository.")
base='https://raw.githubusercontent.com/cloud9esports/stl-hackathon-2026-grid-starter/main/'
(root/'lol').mkdir(parents=True,exist_ok=True)
def fetch(path):
    dest=root/path
    if dest.is_file():return
    temp=dest.with_suffix('.download')
    subprocess.run(['curl','-fsSL','--retry','3','--max-time','75',base+path,'-o',str(temp)],check=True)
    temp.replace(dest)
fetch('lol/series.csv')
with (root/'lol/series.csv').open() as f:
    matches=[r['file'] for r in csv.DictReader(f) if any(t in r['teams'] for t in ('FlyQuest','Cloud9'))]
with concurrent.futures.ThreadPoolExecutor(5) as pool:
    list(pool.map(fetch,matches))
print(len(matches),'series available locally')
