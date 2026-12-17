create table team(tenant int references org,name text,primary key(tenant,name));
create table membership(tenant int,uid int primary key,team text,foreign key(tenant,team) references team, foreign key(tenant,uid) references member(tenant,id));
create function sync_team() returns trigger language plpgsql as $$
begin
insert into team values(new.tenant,new.team) on conflict do nothing;
insert into membership values(new.tenant,new.id,new.team) on conflict(uid) do update set team=excluded.team;
return new;
end $$;
create trigger membership_sync after insert or update of team on member for each row execute function sync_team();
update member set team=team;
create table policy(tenant int references org,role text,hide_email boolean not null,primary key(tenant,role));
create table field(tenant int references org,label text,primary key(tenant,label));
create table attribute(tenant int,id int,label text,value text not null,primary key(id,label),foreign key(tenant,label) references field,foreign key(tenant,id) references item(tenant,id) on delete cascade);
create table activity_link(tenant int,activity int primary key,parent int,check(activity<>parent),foreign key(tenant,activity) references item(tenant,id) on delete cascade,foreign key(tenant,parent) references item(tenant,id) on delete cascade);
create table stage(name text primary key,position int unique);
insert into stage values('Discovery',1),('Qualified',2),('Proposal',3),('Negotiation',4),('Won',5),('Lost',6);
alter table item add column deal_stage text generated always as (case when kind='Opportunities' then stage end) stored references stage;
alter table item add column closed timestamptz;
alter table item add column pipeline int;
alter table item add foreign key(tenant,pipeline) references item(tenant,id);
alter table item add column phone text;
create unique index lead_phone on item(tenant,phone) where kind='Leads' and phone is not null;
create function validate_item() returns trigger language plpgsql as $$
begin
if new.pipeline is not null and (new.kind<>'Opportunities' or not exists(select id from item where id=new.pipeline and tenant=new.tenant and kind='Pipelines')) then raise check_violation; end if;
if new.kind='Opportunities' then
if new.stage is null then raise check_violation; end if;
if new.stage in ('Won','Lost') then new.closed=coalesce(new.closed,now()); else new.closed=null; end if;
end if;
return new;
end $$;
create trigger item_guard before insert or update on item for each row execute function validate_item();
update item i set pipeline=(select min(id) from item p where p.tenant=i.tenant and p.kind='Pipelines') where kind='Opportunities';
create table import_job(id serial primary key,tenant int,uid int,created timestamptz default now(),foreign key(tenant,uid) references member(tenant,id));
create table import_record(id serial primary key,batch int references import_job,details jsonb,resolved boolean default false);
create table scoring(tenant int primary key references org,points int check(points between 0 and 50));
create table replay(uid int references member,key text,payload text,id int references item on delete cascade,primary key(uid,key));
create index history_tenant on audit(tenant,id);
create index due_jobs on job(status,due);
create index member_team on membership(tenant,team);
create index batch_rows on import_record(batch);
