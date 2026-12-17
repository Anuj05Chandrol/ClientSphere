from fastapi.testclient import TestClient
from intelligence import app
import json, time, pathlib
client = TestClient(app)

def test_import():
    data = {"content":pathlib.Path("sample.csv").read_text(),"existing":["leads1@example.test"]}
    result = client.post("/preview",json=data).json()
    assert [r["state"] for r in result]==["Ready","Duplicate","Invalid","Duplicate"]
    assert result[0]["score"]==75
    pathlib.Path("evidence/preview.json").write_text(json.dumps(result,indent=2))

def test_forecast():
    values = [{"stage":"Won","amount":500,"days":5},{"stage":"Proposal","amount":200,"days":2}]
    result = client.post("/forecast",json=values).json()
    assert result["projection"]==620 and result["conversion"]==.5 and result["dailyRevenue"]==100
    assert client.post("/forecast",json=[dict(values[0],amount=-1)]).status_code==422
    pathlib.Path("evidence/forecast.json").write_text(json.dumps(result,indent=2))

def test_malformed():
    for text in ('', 'name,email\n"unclosed'):
        assert client.post('/preview',json={'content':text}).status_code==422
    assert client.post('/forecast',json=[dict(amount=4,stage='Unknown',days=1)]).status_code==422

def test_priority():
    result = client.post('/priority',json=[dict(id=1,email=False,phone=False,points=0),dict(id=2,email=True,phone=True,points=40)]).json()
    assert result[0]['id']==2 and result[0]['score']==90
    assert result[1]['score']==0

def test_benchmark():
    start=time.perf_counter()
    data={"content":"name,email\n"+"".join(f"A,a{i}@example.test\n" for i in range(5000))}
    assert len(client.post("/preview",json=data).json())==5000
    print("5000 CSV rows, seconds",time.perf_counter()-start)
