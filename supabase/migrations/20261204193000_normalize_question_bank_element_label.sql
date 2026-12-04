-- Normalize a legacy shorthand element label after confirming the item measures
-- mean values from a bar chart (Data and Uncertainty).
UPDATE public.question_bank
SET elemen = 'Data dan Ketidakpastian'
WHERE id = 'a2c4a0cc-796e-409f-86dd-d03a15379ee8'
  AND mapel = 'Matematika'
  AND elemen = 'Data';