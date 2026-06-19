-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Users table
create table if not exists public.users (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  username text not null,
  current_level int not null default 1 check (current_level between 1 and 9),
  created_at timestamptz default now()
);

-- Situations table
create table if not exists public.situations (
  id uuid primary key default uuid_generate_v4(),
  level int not null check (level between 1 and 9),
  title text not null,
  description text not null,
  context text not null,
  key_expressions jsonb not null default '[]',
  created_at timestamptz default now()
);

-- Chat sessions table
create table if not exists public.chat_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users on delete cascade not null,
  situation_id uuid references public.situations on delete set null,
  messages jsonb not null default '[]',
  completed boolean not null default false,
  session_type text not null default 'situation' check (session_type in ('diagnosis', 'situation')),
  created_at timestamptz default now()
);

-- Feedback table
create table if not exists public.feedback (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users on delete cascade not null,
  session_id uuid references public.chat_sessions on delete cascade not null,
  original_text text not null,
  better_text text not null,
  explanation text,
  created_at timestamptz default now()
);

-- Progress table
create table if not exists public.progress (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users on delete cascade not null,
  level int not null,
  situation_id uuid references public.situations on delete cascade not null,
  passed boolean not null default false,
  score float not null default 0,
  created_at timestamptz default now(),
  unique(user_id, situation_id)
);

-- RLS Policies
alter table public.users enable row level security;
alter table public.situations enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.feedback enable row level security;
alter table public.progress enable row level security;

-- Users: own data only
create policy "Users can view own profile" on public.users for select using (auth.uid() = id);
create policy "Users can update own profile" on public.users for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.users for insert with check (auth.uid() = id);

-- Situations: anyone can read
create policy "Anyone can read situations" on public.situations for select using (true);

-- Chat sessions: own data only
create policy "Users can manage own sessions" on public.chat_sessions for all using (auth.uid() = user_id);

-- Feedback: own data only
create policy "Users can manage own feedback" on public.feedback for all using (auth.uid() = user_id);

-- Progress: own data only
create policy "Users can manage own progress" on public.progress for all using (auth.uid() = user_id);

-- Seed situations data
insert into public.situations (level, title, description, context, key_expressions) values
-- Level 1: Toddler
(1, 'I want a snack! 🍪', 'Tell someone you want a cookie or juice', 'A toddler is hungry and wants a snack from their caregiver', '["I want", "More please", "Cookie!", "Juice please", "No!"]'),
(1, 'No! I don''t want to! 😤', 'Say no when you don''t want to do something', 'A toddler refuses to take a nap or eat vegetables', '["No!", "I don''t want to", "Stop it", "Go away", "Mine!"]'),
(1, 'I need help 🙏', 'Ask for help when something is too hard', 'A toddler can''t open a jar or reach something high', '["Help me!", "I can''t", "Too hard", "Please help", "Mommy/Daddy!"]'),

-- Level 2: Kid
(2, 'Wanna play? 🎮', 'Ask your friend to play with you', 'Two kids at the playground deciding what game to play', '["Wanna play?", "Let''s go!", "My turn!", "That''s not fair!", "Tag, you''re it!"]'),
(2, 'What''s your favorite? ⭐', 'Talk about your favorite things', 'Friends chatting about favorite colors, foods, and cartoons', '["My favorite is", "I like", "What about you?", "Me too!", "No way, I hate that!"]'),
(2, 'I''m hungry! 🍕', 'Say what you want to eat for lunch', 'Kids deciding what to have for lunch', '["I''m starving!", "Can we have pizza?", "I don''t like that", "Yummy!", "Can I have more?"]'),

-- Level 3: Elementary
(3, 'How was school? 📚', 'Talk about your day at school', 'Friends catching up after school about classes and teachers', '["It was okay", "So boring!", "My teacher is nice/mean", "I got an A!", "We had a substitute"]'),
(3, 'Do you like...? 🎵', 'Share what you like and dislike', 'Classmates bonding over shared interests like music and sports', '["I totally love", "Not really my thing", "That''s so cool!", "Have you tried?", "You should try it!"]'),
(3, 'Let''s study together 📖', 'Plan a study date with a friend', 'Classmates planning to study for a test together', '["Want to study together?", "I don''t get it", "Can you help me?", "Good luck!", "What page are we on?"]'),

-- Level 4: Preteen
(4, 'Did you see that? 👀', 'React to something funny or dramatic that happened', 'Preteens gossiping about something that happened at school', '["No cap", "That''s fire", "Lowkey weird", "I can''t even", "Bet"]'),
(4, 'What are you into lately? 🎮', 'Talk about current interests and trends', 'Friends chatting about games, YouTube, and music they''re into', '["I''ve been obsessed with", "It''s kinda mid", "Slaps so hard", "You have to check it out", "It''s giving..."]'),
(4, 'Weekend plans? 🏈', 'Make plans for the weekend with friends', 'Preteens figuring out what to do on the weekend', '["What''s the vibe?", "I''m down", "That sounds fun", "My parents won''t let me", "Let''s link up"]'),

-- Level 5: Teenager
(5, 'How are you actually feeling? 💭', 'Have an honest conversation about feelings', 'Teenagers opening up to each other about stress and anxiety', '["Honestly", "I feel like", "It''s complicated", "I don''t know", "That really hit different"]'),
(5, 'What do you think about...? 🤔', 'Share opinions on a topic', 'Teens debating about a movie, social issue, or school topic', '["In my opinion", "I disagree because", "That''s a good point", "I see where you''re coming from", "Actually though"]'),
(5, 'Drama at school 🎭', 'Talk about friend group drama', 'Teenagers navigating social situations and conflicts', '["Did you hear?", "It''s literally so dramatic", "I feel bad for", "It''s none of my business but", "They need to chill"]'),

-- Level 6: Young Adult
(6, 'College talk 🎓', 'Talk about university plans and stress', 'Young adults discussing college applications and future plans', '["I''m applying to", "I have no idea what I want", "It''s so stressful", "Follow your passion", "What''s your major?"]'),
(6, 'Weekend plans 🎉', 'Plan social activities for the weekend', 'Friends making plans for a party or hangout', '["What''s the move?", "I''m so down", "Who else is coming?", "Pre-game at mine", "Let''s keep it lowkey"]'),
(6, 'Talking to your crush 💕', 'Strike up a conversation with someone you like', 'Making small talk with someone you''re interested in', '["Hey, haven''t seen you around before", "What''re you into?", "No way, me too!", "We should hang sometime", "I had fun talking to you"]'),

-- Level 7: Adult
(7, 'Work vent session 💼', 'Vent about work frustrations with a friend', 'Adults complaining about work stress over lunch', '["My boss is so...", "I''m burned out", "The meeting could''ve been an email", "TGIF", "I need a vacation"]'),
(7, 'Adulting is hard 😅', 'Talk about the struggles of adult life', 'Friends joking about bills, cooking, and responsibilities', '["Rent is due again", "I forgot to meal prep", "Being an adult sucks", "Remember when we were kids?", "I''m adulting so hard right now"]'),
(7, 'Lunch plans 🍜', 'Decide where to eat with coworkers', 'Coworkers figuring out where to go for lunch', '["What are you feeling?", "I could go for", "I''m good with anything", "Let''s just go to that place", "My treat this time"]'),

-- Level 8: Fluent Adult
(8, 'Between you and me... 🤫', 'Have a nuanced conversation about something tricky', 'Adults having a sophisticated conversation about a dilemma', '["For what it''s worth", "At the end of the day", "Reading between the lines", "Take it with a grain of salt", "It''s a double-edged sword"]'),
(8, 'Office politics 🏢', 'Navigate a tricky workplace situation', 'Adults discussing how to handle a difficult coworker or boss', '["I''m treading carefully", "Don''t rock the boat", "Play the long game", "Pick your battles", "It''s not what you know..."]'),
(8, 'Life advice 🌿', 'Give or receive genuine life advice', 'Friends having a deep conversation about life choices', '["In hindsight", "If I were in your shoes", "There''s no easy answer", "Trust your gut", "It''s not black and white"]'),

-- Level 9: Native
(9, 'Banter session 😏', 'Have sharp, witty back-and-forth banter', 'Close friends with quick wit going back and forth', '["Oh you did not just", "Bold of you to assume", "I can''t with you", "The audacity", "That tracks actually"]'),
(9, 'Deep dive 🌊', 'Discuss complex ideas casually', 'Friends casually discussing philosophy, culture, or current events', '["It''s more nuanced than that", "Unpopular opinion but", "That''s kind of a stretch", "I feel like that''s apples and oranges", "It''s a spectrum"]'),
(9, 'Culture and context 🎭', 'Reference cultural moments naturally', 'Friends making pop culture references and callbacks', '["That''s such a very specific energy", "It gives very much", "That''s so 2010s of you", "We don''t talk about that era", "That aged poorly"]');
