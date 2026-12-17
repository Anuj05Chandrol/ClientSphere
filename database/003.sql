create function guard_edges() returns trigger language plpgsql as $$
begin
if tg_table_name='link' then
 if not exists(select 1 from item where tenant=new.tenant and id=new.a and kind='Contacts') or not exists(select 1 from item where tenant=new.tenant and id=new.b and kind='Companies') then raise check_violation; end if;
elsif tg_table_name='collaborator' then
 if not exists(select 1 from item where tenant=new.tenant and id=new.a and kind='Opportunities') then raise check_violation; end if;
elsif tg_table_name='activity_link' then
 if not exists(select 1 from item where tenant=new.tenant and id=new.activity and kind in ('Calls','Tasks','Calendar','Emails','Activities')) then raise check_violation; end if;
end if;
return new;
end $$;
create trigger check_contact_company before insert or update on link for each row execute function guard_edges();
create trigger check_deal before insert or update on collaborator for each row execute function guard_edges();
create trigger check_activity before insert or update on activity_link for each row execute function guard_edges();
create function immutable_kind() returns trigger language plpgsql as $$
begin
if new.kind<>old.kind then raise check_violation; end if;
return new;
end $$;
create trigger kind_guard before update of kind on item for each row execute function immutable_kind();
alter table job add column source_version int not null default 1;
alter table job drop constraint job_source_rule_key;
alter table job add unique(source,rule,source_version);
create table execution(tenant int references org, source int, rule int, version int, action text, created timestamptz default now(),primary key(source,rule,version));
create index execution_history on execution(tenant,created);
create table business_role(name text primary key);
insert into business_role values('admin'),('manager'),('sales'),('marketing'),('support');
alter table member add foreign key(role) references business_role;
alter table policy add foreign key(role) references business_role;
create index team_shares on collaborator(uid,a);
