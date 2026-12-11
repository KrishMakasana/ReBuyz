-- Normalize Indian PIN-code validation and enforce one-step seller fulfilment.
alter table public.customer_addresses drop constraint if exists customer_addresses_postal_code_check;
alter table public.customer_addresses
  add constraint customer_addresses_postal_code_check
  check (postal_code ~ '^[0-9]{6}$');

create or replace function public.create_delivery_payment_order(
  p_buyer_id uuid, p_payment_method text, p_shipping jsonb, p_items jsonb
) returns table(order_id uuid, order_number text)
language plpgsql security definer set search_path = 'public' as $$
declare item jsonb; listing public.listings%rowtype; new_order public.orders%rowtype; qty integer; subtotal numeric := 0;
begin
  if auth.uid() is null or auth.uid() <> p_buyer_id then raise exception 'Sign in as the customer placing this order'; end if;
  if not exists(select 1 from public.profiles where id=auth.uid() and role='customer' and account_status='active') then raise exception 'Only active customer accounts can order'; end if;
  if p_payment_method not in ('Cash on Delivery','Online Payment') then raise exception 'Choose Cash on Delivery or Online Payment'; end if;
  if p_payment_method = 'Online Payment' then raise exception 'Online payment gateway is not configured yet. Please choose Cash on Delivery.'; end if;
  if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>30 then raise exception 'Invalid cart'; end if;
  if exists(select 1 from jsonb_array_elements(p_items) x group by x->>'productId' having count(*)>1) then raise exception 'Duplicate product in cart'; end if;
  if coalesce(p_shipping->>'recipient','')='' or length(trim(coalesce(p_shipping->>'address','')))<5 or coalesce(p_shipping->>'city','')='' or coalesce(p_shipping->>'state','')='' or coalesce(p_shipping->>'postalCode','') !~ '^[0-9]{6}$' or length(regexp_replace(coalesce(p_shipping->>'phone',''), '[^0-9]', '', 'g')) not between 10 and 15 then raise exception 'Enter a valid recipient, phone number and 6-digit Indian PIN code'; end if;
  for item in select value from jsonb_array_elements(p_items) loop
    qty:=coalesce((item->>'quantity')::integer,0); if qty<1 or qty>10 then raise exception 'Invalid item quantity'; end if;
    select * into listing from public.listings where id=(item->>'productId')::uuid for update;
    if not found or listing.status<>'approved' then raise exception 'A product is no longer available'; end if;
    if listing.stock<qty then raise exception 'Not enough stock for %',listing.title; end if;
    subtotal:=subtotal+(listing.price*qty);
  end loop;
  insert into public.orders(buyer_id,status,currency,subtotal,shipping_amount,total_amount,payment_method,payment_status,shipping_name,shipping_phone,shipping_address_line1,shipping_city,shipping_state,shipping_postal_code,customer_notes)
  values(auth.uid(),'confirmed','INR',subtotal,0,subtotal,p_payment_method,'Pending',p_shipping->>'recipient',regexp_replace(p_shipping->>'phone','[[:space:]-]','','g'),p_shipping->>'address',p_shipping->>'city',p_shipping->>'state',p_shipping->>'postalCode',nullif(left(coalesce(p_shipping->>'notes',''),1000),'')) returning * into new_order;
  for item in select value from jsonb_array_elements(p_items) loop
    qty:=(item->>'quantity')::integer; select * into listing from public.listings where id=(item->>'productId')::uuid for update;
    update public.listings set stock=stock-qty,status=case when stock-qty=0 then 'sold' else status end,updated_at=now() where id=listing.id;
    insert into public.order_items(order_id,listing_id,seller_id,title_snapshot,unit_price,quantity,image_url_snapshot) values(new_order.id,listing.id,listing.seller_id,listing.title,listing.price,qty,listing.images[1]);
  end loop;
  insert into public.order_status_events(order_id,status,description,actor_id) values(new_order.id,'confirmed','Order placed with cash on delivery selected',auth.uid());
  delete from public.cart_items where user_id=auth.uid() and listing_id in (select (value->>'productId')::uuid from jsonb_array_elements(p_items));
  return query select new_order.id,new_order.order_number;
end; $$;

drop function if exists public.admin_update_order_status(uuid,text);

-- Ensure only active, verified sellers who own an order can advance it.
create or replace function public.seller_update_shipment(
  p_order_id uuid, p_carrier text, p_tracking_number text, p_tracking_url text, p_status text default 'packed'
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders%rowtype; v_shipment_id uuid; v_expected text; v_order_status text; v_existing_carrier text;
begin
  if auth.uid() is null or not exists(
    select 1 from public.profiles p join public.order_items oi on oi.seller_id=p.id
    where p.id=auth.uid() and p.role='seller' and p.seller_verified=true and p.account_status='active' and oi.order_id=p_order_id
  ) then raise exception 'Only the verified seller for this order can update fulfilment'; end if;
  select * into v_order from public.orders where id=p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.status in ('cancelled','refunded','refund_pending','delivered') then raise exception 'This order can no longer be advanced'; end if;
  if v_order.payment_method in ('Online Payment','Razorpay') and coalesce(v_order.payment_status,'Pending') <> 'Paid' then raise exception 'Waiting for the customer payment. Fulfilment is locked until payment is received.'; end if;
  select carrier into v_existing_carrier from public.shipments where order_id=p_order_id;
  v_expected:=case when v_order.status in ('confirmed','paid') or (v_order.status='pending_payment' and v_order.payment_status='Paid') then 'packed' when v_order.status='processing' then 'shipped' when v_order.status='shipped' then 'out_for_delivery' when v_order.status='out_for_delivery' then 'delivered' else null end;
  if v_expected is null or p_status<>v_expected then raise exception 'Invalid fulfilment step. Complete the previous step first.'; end if;
  if p_status='packed' and coalesce(nullif(trim(p_carrier),''),'')='' then raise exception 'Choose courier delivery or seller delivery before packing the order'; end if;
  if p_status<>'packed' and coalesce(nullif(trim(p_carrier),''),v_existing_carrier,'')='' then raise exception 'Delivery method must be selected when packing the order'; end if;
  v_order_status:=case when p_status='packed' then 'processing' when p_status='shipped' then 'shipped' when p_status='out_for_delivery' then 'out_for_delivery' when p_status='delivered' then 'delivered' end;
  insert into public.shipments(order_id,carrier,tracking_number,tracking_url,status,shipped_at,delivered_at)
  values(p_order_id,coalesce(nullif(trim(p_carrier),''),v_existing_carrier),nullif(trim(coalesce(p_tracking_number,'')),''),nullif(trim(coalesce(p_tracking_url,'')),''),p_status,case when p_status in ('shipped','out_for_delivery','delivered') then now() end,case when p_status='delivered' then now() end)
  on conflict(order_id) do update set carrier=coalesce(nullif(trim(excluded.carrier),''),public.shipments.carrier),tracking_number=coalesce(nullif(trim(excluded.tracking_number),''),public.shipments.tracking_number),tracking_url=coalesce(nullif(trim(excluded.tracking_url),''),public.shipments.tracking_url),status=excluded.status,shipped_at=coalesce(public.shipments.shipped_at,excluded.shipped_at),delivered_at=excluded.delivered_at,updated_at=now()
  returning id into v_shipment_id;
  insert into public.tracking_events(shipment_id,status,description) values(v_shipment_id,p_status,case p_status when 'packed' then 'Seller packed the order' when 'shipped' then 'Order dispatched' when 'out_for_delivery' then 'Order is out for delivery' else 'Order delivered' end);
  update public.orders set status=v_order_status,updated_at=now() where id=p_order_id;
  insert into public.order_status_events(order_id,status,description,actor_id) values(p_order_id,v_order_status,'Seller advanced fulfilment to '||replace(p_status,'_',' '),auth.uid());
end; $$;

create or replace function public.seller_confirm_collection(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_method text; v_status text; v_payment_status text;
begin
  if auth.uid() is null or not exists(
    select 1 from public.profiles p join public.order_items oi on oi.seller_id=p.id
    where p.id=auth.uid() and p.role='seller' and p.seller_verified=true and p.account_status='active' and oi.order_id=p_order_id
  ) then raise exception 'Only the verified seller for this order can confirm collection'; end if;
  select payment_method,status,payment_status into v_method,v_status,v_payment_status from public.orders where id=p_order_id for update;
  if v_method<>'Cash on Delivery' then raise exception 'Only cash-on-delivery orders can be marked as collected by the seller'; end if;
  if v_status<>'delivered' then raise exception 'Confirm collection only after the order is delivered'; end if;
  if v_payment_status='Paid' then raise exception 'This order is already marked as paid'; end if;
  update public.orders set payment_status='Paid',updated_at=now() where id=p_order_id;
  insert into public.order_status_events(order_id,status,description,actor_id) values(p_order_id,'payment_received','Seller confirmed cash-on-delivery collection',auth.uid());
end; $$;

revoke all on function public.create_delivery_payment_order(uuid,text,jsonb,jsonb) from public, anon;
grant execute on function public.create_delivery_payment_order(uuid,text,jsonb,jsonb) to authenticated;
revoke all on function public.seller_update_shipment(uuid,text,text,text,text) from public, anon;
grant execute on function public.seller_update_shipment(uuid,text,text,text,text) to authenticated;
revoke all on function public.seller_confirm_collection(uuid) from public, anon;
grant execute on function public.seller_confirm_collection(uuid) to authenticated;
drop function if exists public.seller_update_fulfilment(uuid,text,text,text,text);

create index if not exists idx_order_items_seller_order on public.order_items(seller_id,order_id);
create index if not exists idx_order_events_order_created on public.order_status_events(order_id,created_at desc);
create index if not exists idx_customer_addresses_user_default on public.customer_addresses(user_id,is_default);
create index if not exists idx_wishlists_user_created on public.wishlists(user_id,created_at desc);
