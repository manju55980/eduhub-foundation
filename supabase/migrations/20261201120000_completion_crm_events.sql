-- Lets the completion webhook claim one CRM write per completed enrollment.
-- Adds no table and no column. Does not send mail and does not call HubSpot.

alter table public.email_events
  drop constraint email_events_kind_status_check;

alter table public.email_events
  add constraint email_events_kind_status_check check (
    (
      kind = 'outbound'
      and student_id is not null
      and status in ('pending', 'sent')
    )
    or (
      kind = 'delivery'
      and student_id is null
      and status in ('sent', 'delivered', 'opened', 'bounced', 'failed')
    )
    or (
      kind = 'completion'
      and student_id is not null
      and status in ('pending', 'sent')
    )
  );

grant update (status, provider_email_id) on table public.email_events to service_role;
grant delete on table public.email_events to service_role;
