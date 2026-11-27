-- 0004_seed_taxonomy.sql
-- Initial controlled vocabularies for subjects and tags in en, ml, ar.

insert into subjects (slug, name_en, name_ml, name_ar, position) values
  ('aqidah', 'Aqidah', 'അഖീദ', 'العقيدة', 1),
  ('fiqh', 'Fiqh', 'ഫിഖ്ഹ്', 'الفقه', 2),
  ('usul-al-fiqh', 'Usul al-Fiqh', 'ഉസൂലുൽ ഫിഖ്ഹ്', 'أصول الفقه', 3),
  ('hadith', 'Hadith', 'ഹദീസ്', 'الحديث', 4),
  ('mustalah', 'Mustalah al-Hadith', 'മുസ്തലഹുൽ ഹദീസ്', 'مصطلح الحديث', 5),
  ('tafsir', 'Tafsir', 'തഫ്സീർ', 'التفسير', 6),
  ('quran-tajweed', 'Quran and Tajweed', 'ഖുർആൻ, തജ്‌വീദ്', 'القرآن والتجويد', 7),
  ('seerah', 'Seerah', 'സീറ', 'السيرة', 8),
  ('tazkiyah', 'Tazkiyah', 'തസ്കിയ', 'التزكية', 9),
  ('arabic', 'Arabic Language', 'അറബി ഭാഷ', 'اللغة العربية', 10),
  ('history', 'History', 'ചരിത്രം', 'التاريخ', 11)
on conflict (slug) do nothing;

insert into tags (slug, label_en, label_ml, label_ar) values
  ('prayer', 'Prayer', 'നമസ്കാരം', 'الصلاة'),
  ('purification', 'Purification', 'ശുദ്ധി', 'الطهارة'),
  ('ramadan', 'Ramadan', 'റമദാൻ', 'رمضان'),
  ('zakat', 'Zakat', 'സകാത്ത്', 'الزكاة'),
  ('family', 'Family', 'കുടുംബം', 'الأسرة'),
  ('beginners', 'For beginners', 'തുടക്കക്കാർക്ക്', 'للمبتدئين')
on conflict (slug) do nothing;
