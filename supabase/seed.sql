-- =====================================================================
-- Seed do Supabase LOCAL (supabase db reset). Só dados falsos.
-- Não roda no projeto da nuvem (db push não aplica seed).
--
-- Usuários (login local por e-mail/senha não está ligado; estes usuários
-- existem para os testes de RLS em supabase/tests e para o SQL Editor local):
--   treinador@exemplo.test  → treinador mestre (admin), como os e-mails que já existiam
--   aluno@exemplo.test      → aluno convidado e ativo (recebe a semana de exemplo)
--   inativo@exemplo.test    → aluno convidado e desativado
-- =====================================================================

insert into public.treinadores_autorizados (email, admin) values ('treinador@exemplo.test', true);

insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, raw_app_meta_data, email_confirmed_at, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated',
        'treinador@exemplo.test', '{"full_name":"Treinador Demo"}', '{"provider":"google","providers":["google"]}', now(), now(), now());

-- Convites feitos pelo treinador (antes do 1º login dos alunos).
insert into public.alunos (treinador_id, nome, email_convite, categoria)
values ('11111111-1111-1111-1111-111111111111', 'Aluno Demo', 'aluno@exemplo.test', '83kg'),
       ('11111111-1111-1111-1111-111111111111', 'Aluno Inativo', 'inativo@exemplo.test', '74kg');

insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, raw_app_meta_data, email_confirmed_at, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated',
        'aluno@exemplo.test', '{"full_name":"Aluno Demo"}', '{"provider":"google","providers":["google"]}', now(), now(), now()),
       ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated',
        'inativo@exemplo.test', '{"full_name":"Aluno Inativo"}', '{"provider":"google","providers":["google"]}', now(), now(), now());

update public.alunos set ativo = false where email_convite = 'inativo@exemplo.test';
