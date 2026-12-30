-- Tighten pending-payment inserts: submitted amount must match the published song price.
drop policy if exists "Buyers can submit pending MTN payments" on public.purchases;
create policy "Buyers can submit pending MTN payments"
on public.purchases
for insert to authenticated
with check (
  auth.uid() = buyer_id
  and payment_status = 'pending'
  and payment_provider = 'MTN Mobile Money'
  and payer_phone is not null
  and length(trim(payer_phone)) between 10 and 13
  and exists (
    select 1 from public.tracks t
    where t.id = purchases.track_id
      and t.status = 'published'
      and t.price_ugx = purchases.amount_ugx
      and t.price_ugx > 0
  )
);
