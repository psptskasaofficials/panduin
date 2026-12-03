-- Nonaktifkan 3 butir soal duplikat di public.question_bank secara aman (tanpa memutus referensi riwayat sesi lama)
UPDATE public.question_bank
SET is_active = FALSE
WHERE id IN (
  'dddd4ba5-f73b-4d48-be1a-7c342c8ea173',
  'dfe0cedc-02a6-4744-95b0-470417083c19',
  '81657f6a-ef6b-42a6-ae8e-61c20a832be0'
);
