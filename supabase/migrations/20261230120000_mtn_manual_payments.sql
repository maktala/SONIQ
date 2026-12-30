-- SONIQ MTN Mobile Money manual payment workflow
-- Run in Supabase SQL Editor after the current SONIQ schema.

alter table public.purchases
  add column if not exists payer_phone text;

-- A listener can submit only their own pending MTN payment.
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
  and amount_ugx > 0
);

-- Existing buyer read access remains; admins can also review all payment submissions.
drop policy if exists "SONIQ admins can view all purchases" on public.purchases;
create policy "SONIQ admins can view all purchases"
on public.purchases
for select to authenticated
using (public.is_soniq_admin());

-- Only a Soniq admin can mark a pending payment paid or failed.
drop policy if exists "SONIQ admins can review payments" on public.purchases;
create policy "SONIQ admins can review payments"
on public.purchases
for update to authenticated
using (public.is_soniq_admin() and payment_status = 'pending')
with check (public.is_soniq_admin() and payment_status in ('paid', 'failed'));

create index if not exists purchases_status_created_idx
on public.purchases(payment_status, created_at desc);
