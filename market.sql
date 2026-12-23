create schema if not exists np_orders;
revoke all on schema np_orders from public, anon, authenticated;
grant usage on schema np_orders to anon, authenticated;
create table np_orders.receipts(
 token uuid primary key, code text unique not null, guest text not null, room text not null,
 payment text not null, state text not null, lines jsonb not null, total numeric not null,
 created_at timestamptz not null default now(), changed_at timestamptz, changed_by uuid, reason text
);
alter table np_orders.receipts enable row level security;
revoke all on np_orders.receipts from public,anon,authenticated;
create index receipts_latest on np_orders.receipts(created_at desc);
alter table public.market_sales add column guest_order uuid, add column voided_at timestamptz;
create index market_sale_receipts on public.market_sales(guest_order) where guest_order is not null;

create function np_orders.checkout(k uuid, guest_name text, bedroom text, method text, cart jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r np_orders.receipts%rowtype; p public.market_products%rowtype;
 item record; purchase_cost numeric; amount numeric:=0; detail jsonb:='[]'; ref text;
begin
 if k is null or guest_name is null or length(trim(guest_name)) not between 2 and 80 or guest_name ~ '[[:cntrl:]*_~`<>]'
 or bedroom is null or bedroom not in ('Sunset','Breeze','Fresca','Japonesa','Twins','Piso completo')
 or method is null or method not in ('room','transfer','cash')
 or cart is null or jsonb_typeof(cart)<>'array' or jsonb_array_length(cart) not between 1 and 20
 then raise exception 'NP_INPUT'; end if;
 perform pg_advisory_xact_lock(hashtextextended(k::text, 0));
 select * into r from np_orders.receipts where token=k;
 if found then
   if r.state='void' then raise exception 'NP_VOID'; end if;
   if r.guest<>trim(guest_name) or r.room<>bedroom or r.payment<>method or
     (select jsonb_agg(x - 'name' order by x->>'id') from jsonb_array_elements(r.lines) x) is distinct from
     (select jsonb_agg(x order by x->>'id') from jsonb_array_elements(cart) x) then raise exception 'NP_CONFLICT'; end if;
   return jsonb_build_object('code',r.code,'lines',r.lines,'total',r.total,'at',r.created_at);
 end if;
 if (select count(distinct x->>'id') from jsonb_array_elements(cart) x)<>jsonb_array_length(cart) then raise exception 'NP_INPUT'; end if;
 perform pg_advisory_xact_lock(hashtextextended(bedroom,1));
 if (select count(*) from np_orders.receipts where room=bedroom and created_at>now()-interval '5 minutes')>=8 then raise exception 'NP_WAIT'; end if;
 for item in select * from jsonb_to_recordset(cart) as t(id uuid, units int, price numeric) order by id loop
   if item.units is null or item.units not between 1 and 50 then raise exception 'NP_INPUT'; end if;
   select * into p from public.market_products where id=item.id for update;
   if not found or not coalesce(p.active,false) or coalesce(p.stock_paused,false) or coalesce(p.quantity,0)<item.units
   then raise exception 'NP_STOCK:%',item.id; end if;
   if p.price is distinct from item.price or coalesce(p.price,0)<=0 then raise exception 'NP_PRICE:%',item.id; end if;
   select unit_cost into purchase_cost from public.market_product_costs where product_id=p.id::text;
   purchase_cost:=coalesce(purchase_cost,nullif(p.cost,0));
   if purchase_cost is null then raise exception 'NP_COST'; end if;
   insert into public.market_sales(id,product_id,product_name,sold_on,units,unit_cost,unit_price,guest_order)
    values(gen_random_uuid(),p.id::text,p.name,(now() at time zone 'America/Santo_Domingo')::date,item.units,purchase_cost,p.price,k);
   update public.market_products set quantity=quantity-item.units where id=p.id;
   detail:=detail||jsonb_build_array(jsonb_build_object('id',p.id,'units',item.units,'price',p.price,'name',p.name));
   amount:=amount+p.price*item.units;
 end loop;
 ref:='NP-'||upper(left(replace(gen_random_uuid()::text,'-',''),12));
 insert into np_orders.receipts(token,code,guest,room,payment,state,lines,total)
 values(k,ref,trim(guest_name),bedroom,method,case when method='cash' then 'verify' else 'pending' end,detail,amount);
 return jsonb_build_object('code',ref,'lines',detail,'total',amount,'at',now());
end $$;
create function public.np_checkout(k uuid,guest_name text,bedroom text,method text,cart jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select np_orders.checkout(k,guest_name,bedroom,method,cart) $$;
revoke all on function np_orders.checkout,public.np_checkout from public,anon,authenticated;
grant execute on function np_orders.checkout,public.np_checkout to anon,authenticated;

create function np_orders.manage(action text, receipt text, note text, page_start int, filter_state text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r np_orders.receipts%rowtype; s record; result jsonb;
begin
 if not exists(select 1 from public.market_admins where user_id=auth.uid()) then raise exception 'NP_AUTH'; end if;
 if action='list' then
   select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc,t.code),'[]') into result from
    (select code,guest,room,payment,state,lines,total,created_at,reason from np_orders.receipts
     where filter_state='all' or state=filter_state or (filter_state='open' and state in ('pending','verify'))
     order by created_at desc,code limit 30 offset greatest(0,page_start)) t;
   return result;
 end if;
 select * into r from np_orders.receipts where code=receipt for update;
 if not found or r.state='void' then raise exception 'NP_CHANGED'; end if;
 if action='void' then
   if length(trim(coalesce(note,''))) not between 3 and 200 then raise exception 'NP_REASON'; end if;
   for s in select * from public.market_sales where guest_order=r.token and voided_at is null order by product_id for update loop
     update public.market_products set quantity=quantity+s.units where id=s.product_id::uuid;
     if not found then raise exception 'NP_REMOVED'; end if;
   end loop;
   update public.market_sales set voided_at=now() where guest_order=r.token and voided_at is null;
   if not found then raise exception 'NP_CHANGED'; end if;
 elsif action is distinct from 'paid' or r.state='paid' then raise exception 'NP_CHANGED'; end if;
 update np_orders.receipts set state=action,changed_at=now(),changed_by=auth.uid(),reason=case when action='void' then trim(note) end where token=r.token;
 return jsonb_build_object('state',action);
end $$;
create function public.np_manage_orders(action text,receipt text default null,note text default null,page_start int default 0,filter_state text default 'all') returns jsonb
 language sql security invoker set search_path='' as $$ select np_orders.manage(action,receipt,note,page_start,filter_state) $$;
revoke all on function np_orders.manage,public.np_manage_orders from public,anon,authenticated;
grant execute on function np_orders.manage,public.np_manage_orders to authenticated;
notify pgrst,'reload schema';
