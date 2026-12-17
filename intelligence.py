import csv, io, re
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
app = FastAPI(title="Sphere Intelligence")

class Batch(BaseModel):
    content: str = Field(max_length=500000)
    name: str = "name"
    email: str = "email"
    phone: str = "phone"
    phones: list[str] = []
    existing: list[str] = []
    phone_points: int = Field(default=25, ge=0, le=50)

@app.post("/preview")
def preview(batch: Batch):
    phones = set(batch.phones)
    seen = set(batch.existing)
    result = []
    try:
        for row in csv.DictReader(io.StringIO(batch.content), strict=True):
            name = (row.get(batch.name) or "").strip()
            email = (row.get(batch.email) or "").strip().lower()
            phone = re.sub(r"\D", "", row.get(batch.phone) or "")
            valid = name and re.fullmatch(r"[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}", email)
            state = "Invalid" if not valid else "Duplicate" if email in seen or (len(phone)>=7 and phone in phones) else "Ready"
            if state=="Ready":
                seen.add(email)
                phones.add(phone)
            factors = {"email": 50 if valid else 0, "phone": batch.phone_points if len(phone)>=7 else 0}
            result.append(dict(name=name,email=email,phone=phone,state=state,score=sum(factors.values()),factors=factors))
    except csv.Error:
        raise HTTPException(422,"Malformed CSV")
    if not result:
        raise HTTPException(422,"No records")
    return result

class Deal(BaseModel):
    stage: str
    amount: float = Field(ge=0)
    days: float = Field(gt=0)

@app.post("/forecast")
def forecast(deals: list[Deal]):
    weights = dict(Discovery=.1, Qualified=.3, Proposal=.6, Negotiation=.8, Won=1, Lost=0)
    if any(d.stage not in weights for d in deals):
        raise HTTPException(422,"Unknown stage")
    won = [d for d in deals if d.stage=="Won"]
    return dict(projection=round(sum(d.amount*weights[d.stage] for d in deals),2),
                conversion=len(won)/max(len(deals),1),
                dailyRevenue=sum(d.amount for d in won)/max(sum(d.days for d in won),1),
                stages=[dict(name=k,probability=v,count=sum(d.stage==k for d in deals),
                             amount=sum(d.amount for d in deals if d.stage==k)) for k,v in weights.items()])

class Lead(BaseModel):
    id: int
    email: bool
    phone: bool
    points: int = Field(ge=0,le=50)

@app.post("/priority")
def priority(leads: list[Lead]):
    return sorted([dict(id=l.id, score=50*int(l.email)+l.points*int(l.phone),
                        factors={"email":50*int(l.email),"phone":l.points*int(l.phone)}) for l in leads],
                  key=lambda row: -row["score"])
