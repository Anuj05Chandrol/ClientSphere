from pathlib import Path
import re
E=Path("evidence")
def put(path,body):
    Path(path).write_text(body.strip()+"\n",encoding="utf8")
def read(path):
    return Path(path).read_text(encoding="utf8")
brief=read('brief.txt').split('Objective: ')[1:]
assert len(brief)==15
tables=read('docs/assessment-results.txt').strip().splitlines()
pics=sorted(E.glob('assessment-*/screenshots/*.png'))
import json
indices=['screenshot-index.md','api-screenshot-index.md','incident-screenshot-index.md','tablet-index.md','docker-index.md','demo-index.md','browser-index.md']
inventory='\n\n'.join(read(E/p) for p in indices)
links=re.findall(r'\]\(([^)]+\.png)\)',inventory)
assert len(links)==len(set(links))==len(pics)
assert set(links)=={p.relative_to(E).as_posix() for p in pics}
assert 'Decoded successfully' in read(E/'recording.log')
assert all(not entry['violations'] for entry in json.loads(read(E/'accessibility.json')))
assert read(E/'compose-status.log').count('(healthy)')>=6
assert 'TLSv1.3 true' in read(E/'observability.log')
assert 'pass 56' in read(E/'backend-coverage.log')
assert 'Recovered baseline' in read(E/'rollback.log')
extended=json.loads(read(E/'endurance.json'))
assert extended['seconds']>=300 and not extended['failures'] and extended['requests']>=100
assert len(extended['snapshots'])>=10 and extended['concurrency']==8
assert 'PASS authenticated session survived' in read(E/'recovery.log') and 'health 503' in read(E/'recovery.log')
assert read(E/'proof-status.log').count(' healthy')==6
for service,log in [('node','build-final.log'),('python','build-python.log')]:
    assert 'clientsphere-proof-'+service+':local' in read(E/log)
keyboard=json.loads(read(E/'keyboard.json'))
assert {r['engine'] for r in keyboard}=={'chromium','firefox','webkit'}
assert all(r['focusRestored'] and r['width']<=320 and not r['violations'] and not r['review'] for r in keyboard)
for section in json.loads(read(E/'accessibility.json')):
    assert section['incomplete']==len(section['review'])
    for issue in section['review']:
        assert issue['id']=='color-contrast' and all(n['visible'] and n['ratio']>=4.5 for n in issue['nodes'])
load=json.loads(read(E/'load.json'))
assert load['seconds']>=120 and not load['failures']
assert len(load['snapshots'])==4 and all(s['encoding']=='gzip' and s['transferBytes']<s['bytes'] for s in load['snapshots'])
assert {b['name'] for b in json.loads(read(E/'browsers.json')) if b['passed']}=={'chromium','webkit','firefox'}
scan=json.loads(read(E/'dependency-scan.json'))
assert all(scan[k]['packageVersions'] and not scan[k]['matches'] and not scan[k]['manualReview'] for k in ['npm','PyPI'])
for p in pics:
    assert p.read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
for name,n in [('api',7),('extended',8),('sandbox',7),('governance',8),('incidents',3),('collection',22),('tls',1)]:
    log=read(E/(name+'.log'))
    assert f'pass {n}\n' in log and 'fail 0' in log
assert 'Quality checks passed' in read(E/'quality.log')
assert '5 passed' in read(E/'python.log') and '1 passed' in read(E/'frontend.log')
score=['# Local assessment scorecard','Estimates only. Each row links to the requirement, evidence, method, observed result and deductions. F is working behavior, A is architecture and integrity, Q is code quality, T is testing and failure handling, D is documentation and demonstration. Simulations are evaluated against the local-only request. No external grading or independent approval is implied.','|Assessment|F /30|A /25|Q /15|T /15|D /15|Total|Status|','|---|---:|---:|---:|---:|---:|---:|---|']
index=['# Evidence directory','[Scorecard](assessment-scorecard.md) · [Tests](test-execution-summary.md) · [Screenshots](all-screenshots.md) · [Checklist](learner-completion-checklist.md) · [Gaps](known-limitations.md)']
checks=['# Learner checklist','Each report maps the handbook objective and learner requirements to local verification. Manual evaluation and remote publishing are excluded.']
limits=['# Boundaries and follow-up']
overview=[]
total=0
for i,line in enumerate(tables,1):
    slug,title,files,logs,verified,limit,pts=line.split('|')
    folder=f'assessment-{i:02}-{slug}'
    directory=E/folder
    status='Local simulation' if i in [8,10,11,14,15] else 'Core verified'
    points=sum(map(int,pts.split()))
    total+=points
    link=folder+'/completion-report.md'
    score.append(f'|[{i:02} {slug}]({link})|'+pts.replace(' ','|')+f'|{points}|{status}|')
    overview.append(f'|{i:02} {slug}|{status}|{points}|')
    index.append(f'- [{i:02} {title}]({link}) — {status}')
    limits.append(f'- **{i:02}** {limit}')
    for p in files.split():assert Path(p).is_file(),p
    for p in logs.split():assert (E/p).stat().st_size>0,p
    sources=' · '.join(f'[{p}](../../{p})' for p in files.split())
    evidence=' · '.join(f'[{p}](../{p})' for p in logs.split())
    screenshots=' · '.join(f'[{p.stem}](screenshots/{p.name})' for p in pics if directory in p.parents)
    raw=brief[i-1].split('Required evidence and deliverables')[0]
    raw=re.sub(r'TECHNICAL SKILLS EVALUATION COHORT.*?Page \d+','',raw,flags=re.S)
    raw=' '.join(raw.split()).replace('','\n- ').replace('Learner implementation checklist','\n\n## Handbook checklist\n').replace('Acceptance criteria','\n\n## Acceptance criteria\n')
    checks.extend([f'\n## [{i:02} {slug}]({link})',f'- [x] Inspect {sources.replace("../../","../")}',f'- [x] Review {evidence.replace("](../","](")}',f'- Scope boundary. {limit}'])
    put(directory/'completion-report.md',f"""# {i:02} · {title}

**{status} · {points}/100 estimated**. Functional, architecture, quality, testing and documentation marks respectively are {pts.replace(' ', ' / ')}.

## Objective

{raw}

## Implementation and verification

{sources}

{verified}

{evidence}

{screenshots or 'Log-based verification. No separate visual capture was made for this assessment.'}

## Reproduction and scope

[Windows setup](../../README.md) · [Data model](../../docs/design.md) · [REST and service flows](../../docs/flows.md) · [Test inventory](../test-execution-summary.md)

{limit}

The recorded status covers the demonstrated scenarios. A live learner explanation and independent review remain for the evaluator. Remote Git, publishing and deployment are excluded by request.""")
score.append(f'\n**Estimated total {total}/1500**. Previous estimate 1276/1500. Core verified means the principal local scenarios have evidence. It does not mean every acceptance criterion passed.')
put(E/'assessment-scorecard.md','\n'.join(score))
put(E/'learner-completion-checklist.md','\n'.join(checks))
put(E/'known-limitations.md','\n'.join(limits))
put(E/'master-evidence-index.md','\n'.join(index))
put(E/'all-screenshots.md',f'# Playwright inventory · {len(pics)} captures\n\n[Recorded tour](demo-recordings/walkthrough.mp4)\n\n'+inventory)
summary=f"""# ClientSphere · Local assessment report

**62 automated tests passed. {len(pics)} Playwright screenshots. Estimated {total}/1500.** All 15 areas have local evidence. Independent grading remains open. The score is a self-assessment. See [scorecard](evidence/assessment-scorecard.md), [test results](evidence/test-execution-summary.md), [screenshots](evidence/all-screenshots.md) and [remaining gaps](evidence/known-limitations.md).

Run start.bat, open http://127.0.0.1:3000 and sign in as admin@atlas1.test with LocalSphere!26. Run quality.bat while services are running. See [README](README.md) for all roles, setup, checks and screenshot regeneration. The capture script adds synthetic organizations for isolated import and callback exercises.

Users can manage contacts, leads and deals, link activities, move opportunities between stages, preview CSV imports, review duplicates and explore forecasts. Administrators can configure team access, channel consent, scoring and automation rules. Signed provider callbacks run locally.

The [load exercise](evidence/load.json) completed {load['requests']:,} requests with {len(load['failures'])} failures and p95 latency of {load['p95ms']} ms. [Browser scenarios](evidence/browsers.json) passed on three engines. [API tests](evidence/collection.log) covered 22 collection scenarios. See the [evidence directory](evidence/master-evidence-index.md) for all 15 assessment reports.

Next.js, React, TypeScript, Tailwind and TanStack Query serve the CRM. Express and Zod enforce scoped SQL operations. Windows uses embedded PostgreSQL with direct job polling. FastAPI calculates forecasts, priorities and CSV previews. The [offline stack](docs/offline-stack.md) ran Next, Express, FastAPI, PostgreSQL 16, Redis 7 and BullMQ. A test record persisted across restart. The nginx TLS and Prometheus overlay returned verified readings. Migrations add memberships, role policies, custom fields, contact and deal relationships, import history, stages, audit and execution records. See [service flows](docs/flows.md).

|Area|Verification|Estimate /100|
|---|---|---:|
"""+'\n'.join(overview)+f"""

The app is for trusted local synthetic data. Session tokens live in browser storage and demo credentials are shared. Migration 004 adds team grants, resource permissions, import replay and channel consent. Avoid real data. Migration 005 retires replay keys and binds callback IDs to payloads. Offline OSV checks covered npm and Python packages. The [five-minute run](evidence/endurance.json) completed {extended['requests']:,} requests with zero failures and p95 of {extended['p95ms']} ms. Both standalone images passed [six-service checks](evidence/proof-status.log) and [fault recovery](evidence/recovery.log). [Keyboard checks](evidence/keyboard.json) covered the record editor in three engines. OS packages, longer endurance and assistive technology user studies fall outside these measurements. See the [35-second tour](evidence/demo-recordings/walkthrough.mp4). No remote Git operation, publication or production deployment was performed."""
put('PROJECT_COMPLETION_REPORT.md',summary)
put(E/'overall-completion-report.md',summary.replace('](evidence/','](').replace('](README.md)','](../README.md)').replace('](docs/','](../docs/'))
print(total)
