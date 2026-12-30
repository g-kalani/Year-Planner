-- Livelier default colours. A colour the owner has chosen is left alone.

update public.mood_levels m set colour = n.colour
from (values ('joyful', '#D9B9B5', '#F0C05F'), ('good', '#A5A58B', '#9DB685'), ('okay', '#E3CC9F', '#F1DDB0'),
             ('low', '#B99B83', '#9FBFCB'), ('difficult', '#7A6256', '#8C6A8A')) n(id, old, colour)
where m.id = n.id and upper(m.colour) = n.old;

update public.health_levels h set colour = n.colour
from (values ('well', '#B3B896', '#A9C191'), ('tired', '#C4BBC6', '#BDB4DA'), ('sick', '#C9A27E', '#E3A876'),
             ('in_pain', '#9A5F55', '#C0604F'), ('energetic', '#E8C77E', '#F3C95F')) n(id, old, colour)
where h.id = n.id and upper(h.colour) = n.old;

create or replace function public.default_health_levels() returns table (id text, label text, colour text, "position" double precision)
language sql immutable set search_path = '' as $$
  values ('well', 'Well', '#A9C191', 1::double precision),
         ('tired', 'Tired', '#BDB4DA', 2),
         ('sick', 'Sick', '#E3A876', 3),
         ('in_pain', 'In pain', '#C0604F', 4),
         ('energetic', 'Energetic', '#F3C95F', 5)
$$;

create function public.default_mood_levels() returns table (id text, label text, colour text, "position" double precision)
language sql immutable set search_path = '' as $$
  values ('joyful', 'Joyful', '#F0C05F', 1::double precision),
         ('good', 'Good', '#9DB685', 2),
         ('okay', 'Okay', '#F1DDB0', 3),
         ('low', 'Low', '#9FBFCB', 4),
         ('difficult', 'Difficult', '#8C6A8A', 5)
$$;
revoke all on function public.default_mood_levels() from public, anon;
grant execute on function public.default_mood_levels() to authenticated;

create or replace function public.ensure_journal_defaults() returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;

  insert into public.settings (user_id) values (auth.uid()) on conflict do nothing;
  if not found then
    return; -- already prepared; never bring back defaults the owner removed
  end if;

  insert into public.mood_levels (id, label, colour, position)
    select d.id, d.label, d.colour, d.position from public.default_mood_levels() d on conflict do nothing;
  insert into public.health_levels (id, label, colour, position)
    select d.id, d.label, d.colour, d.position from public.default_health_levels() d on conflict do nothing;
  insert into public.habits (id, label, kind, position)
    select d.id, d.label, d.kind, d.position from public.default_habits() d on conflict do nothing;

  insert into public.reset_items (id, label, position) values
    ('space', 'Organise my space', 1),
    ('prepare', 'Prepare for the upcoming week', 2),
    ('review', 'Review unfinished tasks', 3),
    ('priorities', 'Plan my priorities', 4),
    ('personal', 'Personal reset', 5)
  on conflict do nothing;
end $$;
