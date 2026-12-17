"""Match pinned local package versions against offline OSV ecosystem archives."""
import json, re, sys
from pathlib import Path
from zipfile import ZipFile
from importlib.metadata import distributions
from packaging.version import Version as PepVersion
from semver import Version as SemVersion
def Version(value):
    return SemVersion.parse(value.lstrip("v"), optional_minor_and_patch=True) if eco=="npm" else PepVersion(value)
from packaging.utils import canonicalize_name

cache=Path('.checks')
report={}
def affected(version, rules):
    if version in rules.get('versions',[]): return True
    for group in rules.get('ranges',[]):
        if group['type'] not in ('ECOSYSTEM','SEMVER'): continue
        active=False
        for e in group['events']:
            key,boundary=next(iter(e.items()))
            if key=='introduced':
                active=boundary=='0' or Version(version)>=Version(boundary)
            elif active:
                if key=='last_affected' and Version(version)<=Version(boundary):return True
                if key in ('fixed','limit') and (boundary=='*' or Version(version)<Version(boundary)):return True
                active=False
        if active:return True
    return False

for eco in ('PyPI','npm'):
    installed={}
    def add(n,v,scope):
        installed.setdefault(n,{}).setdefault(v,set()).add(scope)
    if eco=='npm':
        for loc in ('package-lock.json','.linux/package-lock.json'):
            for path,p in json.loads(Path(loc).read_text())['packages'].items():
                if path and 'version' in p:
                    add(p.get('name') or path.split('node_modules/')[-1],p['version'],loc)
    else:
        for pkg in distributions():
            add(canonicalize_name(pkg.name),pkg.version,'Windows venv')
        for pkg in distributions(path=['.linux/venv/lib/python3.11/site-packages']):
            add(canonicalize_name(pkg.name),pkg.version,'Linux venv')
        for wheel in Path('.linux/wheels').glob('*.whl'):
            n,v,*_=wheel.name.split('-')
            add(canonicalize_name(n),v,'Linux wheels')
    findings=[]
    uncertain=[]
    with ZipFile(cache/(eco+'.zip')) as feed:
        for entry in feed.namelist():
            if not entry.endswith('.json'):continue
            data=json.loads(feed.read(entry))
            if data.get('withdrawn'):continue
            for rule in data.get('affected',[]):
                pkg=rule.get('package',{})
                if pkg.get('ecosystem')!=eco:continue
                n=pkg['name'] if eco=='npm' else canonicalize_name(pkg['name'])
                for version,sources in installed.get(n,{}).items():
                    try:
                        if affected(version,rule):
                            findings.append(dict(id=data['id'],package=n,version=version,scope=sorted(sources),summary=data.get('summary','')[:180]))
                    except ValueError:
                        uncertain.append([data['id'],n,version])
    result=dict(source=json.loads((cache/(eco+'.json')).read_text()),packageVersions=sum(map(len,installed.values())),matches=findings,manualReview=uncertain)
    report[eco]=result
    print(eco,result['packageVersions'],'matches',len(findings),'review',len(uncertain),flush=True)
    Path('evidence/dependency-scan.json').write_text(json.dumps(report,indent=2))
if any(r['matches'] or r['manualReview'] for r in report.values()):sys.exit(1)
