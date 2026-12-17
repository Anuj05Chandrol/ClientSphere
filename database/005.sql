create table retired_key(uid int references member,operation text,key text,retired timestamptz default now(),primary key(uid,operation,key));
create function retire_key() returns trigger language plpgsql as $$
begin
if tg_table_name='replay' then
insert into retired_key(uid,operation,key) values(old.uid,'create',old.key) on conflict do nothing;
elsif old.request_key is not null then
insert into retired_key(uid,operation,key) values(old.uid,'import',old.request_key) on conflict do nothing;
end if;
return old;
end $$;
create trigger retire_create before delete on replay for each row execute function retire_key();
create trigger retire_batch before delete on import_job for each row execute function retire_key();
alter table receipt add column fingerprint text;
create index lead_match on item(tenant,email) where kind='Leads';
create index job_source on job(tenant,source);
