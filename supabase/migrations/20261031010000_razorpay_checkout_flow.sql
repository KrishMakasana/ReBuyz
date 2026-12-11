-- Secure Razorpay checkout: create pending orders, then fulfil only after a
-- server-verified and provider-captured payment.

create or replace function public.create_razorpay_pending_order(
  p_buyer_id uuid,
  p_shipping jsonb,
  p_items jsonb
) returns table(order_id uuid, order_number text, total_amount numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  listing public.listings%rowtype;
  new_order public.orders%rowtype;
  qty integer;
  subtotal numeric := 0;
  selected_seller uuid;
begin
  if auth.uid() is null or auth.uid() <> p_buyer_id then
    raise exception 'Sign in as the customer placing this order';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'customer' and account_status = 'active'
  ) then
    raise exception 'Only active customer accounts can order';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Invalid cart';
  end if;
  if exists(select 1 from jsonb_array_elements(p_items) x group by x->>'productId' having count(*) > 1) then
    raise exception 'Duplicate product in cart';
  end if;
  if coalesce(trim(p_shipping->>'recipient'), '') = ''
     or length(trim(coalesce(p_shipping->>'address', ''))) < 5
     or coalesce(trim(p_shipping->>'city'), '') = ''
     or coalesce(trim(p_shipping->>'state'), '') = ''
     or coalesce(p_shipping->>'postalCode', '') !~ '^[0-9]{6}$'
     or length(regexp_replace(coalesce(p_shipping->>'phone', ''), '[^0-9]', '', 'g')) not between 10 and 15 then
    raise exception 'Enter a valid recipient, phone number, full address and 6-digit Indian PIN code';
  end if;

  for item in select value from jsonb_array_elements(p_items) loop
    qty := coalesce((item->>'quantity')::integer, 0);
    if qty < 1 or qty > 10 then raise exception 'Invalid item quantity'; end if;
    select * into listing from public.listings where id = (item->>'productId')::uuid for update;
    if not found or listing.status <> 'approved' then raise exception 'A product is no longer available'; end if;
    if listing.stock < qty then raise exception 'Not enough stock for %', listing.title; end if;
    if selected_seller is null then selected_seller := listing.seller_id;
    elsif selected_seller <> listing.seller_id then raise exception 'Place separate orders for products from different sellers'; end if;
    subtotal := subtotal + (listing.price * qty);
  end loop;

  insert into public.orders(
    buyer_id, status, currency, subtotal, shipping_amount, total_amount,
    payment_method, payment_status, shipping_name, shipping_phone,
    shipping_address_line1, shipping_city, shipping_state, shipping_postal_code,
    shipping_latitude, shipping_longitude, customer_notes
  ) values (
    auth.uid(), 'pending_payment', 'INR', subtotal, 0, subtotal,
    'Razorpay', 'Pending', p_shipping->>'recipient',
    regexp_replace(p_shipping->>'phone', '[[:space:]-]', '', 'g'),
    p_shipping->>'address', p_shipping->>'city', p_shipping->>'state', p_shipping->>'postalCode',
    nullif(p_shipping->>'latitude', '')::double precision,
    nullif(p_shipping->>'longitude', '')::double precision,
    nullif(left(coalesce(p_shipping->>'notes', ''), 1000), '')
  ) returning * into new_order;

  for item in select value from jsonb_array_elements(p_items) loop
    qty := (item->>'quantity')::integer;
    select * into listing from public.listings where id = (item->>'productId')::uuid;
    insert into public.order_items(order_id, listing_id, seller_id, title_snapshot, unit_price, quantity, image_url_snapshot)
    values(new_order.id, listing.id, listing.seller_id, listing.title, listing.price, qty, listing.images[1]);
  end loop;

  insert into public.order_status_events(order_id, status, description, actor_id)
  values(new_order.id, 'pending_payment', 'Order created; waiting for Razorpay payment confirmation', auth.uid());

  return query select new_order.id, new_order.order_number, new_order.total_amount;
end;
$$;

revoke all on function public.create_razorpay_pending_order(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.create_razorpay_pending_order(uuid, jsonb, jsonb) to authenticated;

create or replace function public.confirm_razorpay_payment(
  p_order_id uuid,
  p_provider_order_id text,
  p_provider_payment_id text
) returns table(order_number text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_payment public.payments%rowtype;
  v_item record;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;

  select * into v_payment from public.payments
  where order_id = p_order_id and provider = 'razorpay' and provider_order_id = p_provider_order_id
  for update;
  if not found then raise exception 'Razorpay payment record not found'; end if;

  if v_payment.status = 'captured' then
    if v_payment.provider_payment_id <> p_provider_payment_id then raise exception 'Order was captured with a different payment'; end if;
    return query select v_order.order_number;
    return;
  end if;
  if v_order.status <> 'pending_payment' then raise exception 'This order is no longer awaiting payment'; end if;

  for v_item in
    select oi.listing_id, oi.quantity, l.stock, l.status, l.title
    from public.order_items oi
    join public.listings l on l.id = oi.listing_id
    where oi.order_id = p_order_id
    for update of l
  loop
    if v_item.status <> 'approved' or v_item.stock < v_item.quantity then
      raise exception 'Stock changed before payment confirmation for %', v_item.title;
    end if;
  end loop;

  update public.listings l
  set stock = l.stock - oi.quantity,
      status = case when l.stock - oi.quantity = 0 then 'sold' else l.status end,
      updated_at = now()
  from public.order_items oi
  where oi.order_id = p_order_id and oi.listing_id = l.id;

  update public.payments
  set provider_payment_id = p_provider_payment_id,
      status = 'captured', signature_verified = true,
      updated_at = now()
  where id = v_payment.id;

  update public.orders
  set status = 'paid', payment_status = 'Paid', updated_at = now()
  where id = p_order_id;

  insert into public.order_status_events(order_id, status, description, actor_id)
  values(p_order_id, 'paid', 'Razorpay payment captured and verified', null);

  delete from public.cart_items
  where user_id = v_order.buyer_id
    and listing_id in (select listing_id from public.order_items where order_id = p_order_id);

  return query select v_order.order_number;
end;
$$;

revoke all on function public.confirm_razorpay_payment(uuid, text, text) from public, anon, authenticated;
grant execute on function public.confirm_razorpay_payment(uuid, text, text) to service_role;
