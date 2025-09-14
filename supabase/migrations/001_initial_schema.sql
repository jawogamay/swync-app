-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Create enum for swipe direction
create type swipe_direction as enum ('left', 'right');

-- Users table
create table public.users (
  id uuid references auth.users(id) on delete cascade primary key,
  full_name text not null,
  headline text,
  bio text,
  skills text[],
  industry text,
  location text,
  profile_image_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Swipes table
create table public.swipes (
  id uuid default gen_random_uuid() primary key,
  swiper_id uuid references public.users(id) on delete cascade not null,
  swiped_id uuid references public.users(id) on delete cascade not null,
  direction swipe_direction not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  
  -- Prevent users from swiping on the same person twice
  unique(swiper_id, swiped_id)
);

-- Matches table (created when two users swipe right on each other)
create table public.matches (
  id uuid default gen_random_uuid() primary key,
  user1_id uuid references public.users(id) on delete cascade not null,
  user2_id uuid references public.users(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  
  -- Ensure user1_id is always less than user2_id to prevent duplicates
  constraint matches_user_order check (user1_id < user2_id),
  unique(user1_id, user2_id)
);

-- Messages table for chat functionality
create table public.messages (
  id uuid default gen_random_uuid() primary key,
  match_id uuid references public.matches(id) on delete cascade not null,
  sender_id uuid references public.users(id) on delete cascade not null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Function to automatically create a match when mutual right swipes occur
create or replace function create_match_on_mutual_swipe()
returns trigger as $$
begin
  -- Only proceed if this is a right swipe
  if NEW.direction = 'right' then
    -- Check if the swiped user also swiped right on the swiper
    if exists (
      select 1 from public.swipes 
      where swiper_id = NEW.swiped_id 
        and swiped_id = NEW.swiper_id 
        and direction = 'right'
    ) then
      -- Create a match (ensure consistent ordering)
      insert into public.matches (user1_id, user2_id)
      values (
        least(NEW.swiper_id, NEW.swiped_id),
        greatest(NEW.swiper_id, NEW.swiped_id)
      )
      on conflict (user1_id, user2_id) do nothing;
    end if;
  end if;
  
  return NEW;
end;
$$ language plpgsql;

-- Trigger to create matches on mutual swipes
create trigger create_match_trigger
  after insert on public.swipes
  for each row execute function create_match_on_mutual_swipe();

-- Function to update updated_at timestamp
create or replace function update_updated_at_column()
returns trigger as $$
begin
  NEW.updated_at = timezone('utc'::text, now());
  return NEW;
end;
$$ language plpgsql;

-- Trigger for updating updated_at on users table
create trigger update_users_updated_at
  before update on public.users
  for each row execute function update_updated_at_column();

-- Row Level Security (RLS) Policies

-- Enable RLS on all tables
alter table public.users enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;

-- Users policies
create policy "Users can view other users' profiles"
  on public.users for select
  using (true);

create policy "Users can update own profile"
  on public.users for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.users for insert
  with check (auth.uid() = id);

-- Swipes policies
create policy "Users can view their own swipes"
  on public.swipes for select
  using (auth.uid() = swiper_id);

create policy "Users can create swipes"
  on public.swipes for insert
  with check (auth.uid() = swiper_id);

-- Matches policies
create policy "Users can view their matches"
  on public.matches for select
  using (auth.uid() = user1_id or auth.uid() = user2_id);

-- Messages policies
create policy "Users can view messages in their matches"
  on public.messages for select
  using (
    exists (
      select 1 from public.matches 
      where matches.id = messages.match_id 
        and (auth.uid() = matches.user1_id or auth.uid() = matches.user2_id)
    )
  );

create policy "Users can send messages in their matches"
  on public.messages for insert
  with check (
    auth.uid() = sender_id and
    exists (
      select 1 from public.matches 
      where matches.id = messages.match_id 
        and (auth.uid() = matches.user1_id or auth.uid() = matches.user2_id)
    )
  );

-- Indexes for better performance
create index idx_swipes_swiper_id on public.swipes(swiper_id);
create index idx_swipes_swiped_id on public.swipes(swiped_id);
create index idx_matches_user1_id on public.matches(user1_id);
create index idx_matches_user2_id on public.matches(user2_id);
create index idx_messages_match_id on public.messages(match_id);
create index idx_messages_created_at on public.messages(created_at desc);

-- Function to get potential matches for a user (users they haven't swiped on)
create or replace function get_potential_matches(user_id uuid)
returns setof public.users as $$
begin
  return query
  select u.* 
  from public.users u
  where u.id != user_id
    and u.id not in (
      select s.swiped_id 
      from public.swipes s 
      where s.swiper_id = user_id
    )
  order by u.created_at desc
  limit 10;
end;
$$ language plpgsql security definer;

-- Function to get matches for a user
create or replace function get_user_matches(user_id uuid)
returns table(
  match_id uuid,
  matched_user_id uuid,
  matched_user_name text,
  matched_user_image text,
  matched_user_headline text,
  created_at timestamp with time zone,
  last_message_content text,
  last_message_time timestamp with time zone
) as $$
begin
  return query
  select 
    m.id as match_id,
    case 
      when m.user1_id = user_id then m.user2_id 
      else m.user1_id 
    end as matched_user_id,
    case 
      when m.user1_id = user_id then u2.full_name 
      else u1.full_name 
    end as matched_user_name,
    case 
      when m.user1_id = user_id then u2.profile_image_url 
      else u1.profile_image_url 
    end as matched_user_image,
    case 
      when m.user1_id = user_id then u2.headline 
      else u1.headline 
    end as matched_user_headline,
    m.created_at,
    latest_msg.content as last_message_content,
    latest_msg.created_at as last_message_time
  from public.matches m
  join public.users u1 on u1.id = m.user1_id
  join public.users u2 on u2.id = m.user2_id
  left join lateral (
    select content, created_at
    from public.messages msg
    where msg.match_id = m.id
    order by msg.created_at desc
    limit 1
  ) latest_msg on true
  where m.user1_id = user_id or m.user2_id = user_id
  order by 
    case when latest_msg.created_at is not null then latest_msg.created_at else m.created_at end desc;
end;
$$ language plpgsql security definer;

