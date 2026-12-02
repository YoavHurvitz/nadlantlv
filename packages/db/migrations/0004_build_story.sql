-- Let the worker queue a build_story job.
-- FamilySearch records are not a table. people and journey_stops stay the intake tables.

alter type public.job_step add value if not exists 'build_story';
