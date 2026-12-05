/*
# Seed 15 real Samarkand places

Inserts 15 real places with coordinates, phone numbers, ratings, categories, moods, and Russian descriptions.
All places are set to status='approved' so they're visible immediately.
Uses ON CONFLICT DO NOTHING to be idempotent.
*/

INSERT INTO places (name, description, address, district, hours, phone, latitude, longitude, category, moods, price_level, image_urls, rating_avg, rating_count, status) VALUES

-- COFFEE
('Doppio Specialty Coffee', 'Спешелти-кофейня в центре города с авторской обжаркой и уютной атмосферой для работы и встреч.', 'Registanская 38А', 'Центр', 'Ежедневно · 08:00–22:00', '+998 91 530 74 71', 39.652925, 66.971345, 'Coffee', ARRAY['Cozy','Aesthetic','Study'], '$$', ARRAY['https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.9, 12, 'approved'),

('Smash Coffee', 'Модная кофейня с flavour-кофе и дружелюбной командой — лучшее место для утреннего ритуала.', 'Registon 9', 'Центр', 'Ежедневно · 08:00–22:00', '+998 90 452 52 50', 39.652689, 66.971705, 'Coffee', ARRAY['Cozy','Aesthetic'], '$', ARRAY['https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 5.0, 8, 'approved'),

('COFFEEOLE', 'Кофейня с широким выбором напитков и спокойной атмосферой для встреч с друзьями.', 'O''zbekiston 29', 'Центр', 'Ежедневно · 09:00–21:00', '+998 91 545 49 43', 39.647342, 66.954185, 'Coffee', ARRAY['Cozy','Friends'], '$', ARRAY['https://images.pexels.com/photos/683039/pexels-photo-683039.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 5.0, 6, 'approved'),

('Bon!', 'Стильная кофейня-пекарня с десертами и завтраками в сердце Самарканда.', 'Amir Temur 24', 'Центр', 'Ежедневно · 08:00–23:00', '+998 77 736 36 87', 39.653179, 66.957408, 'Coffee', ARRAY['Cozy','Romantic','Aesthetic'], '$$', ARRAY['https://images.pexels.com/photos/1855214/pexels-photo-1855214.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.6, 15, 'approved'),

('Braer', 'Кофейня и кондитерская с авторскими десертами и премиальной обжаркой зерна.', 'Почтовая 9', 'Центр', 'Ежедневно · 08:00–22:00', '+998 55 707 07 77', 39.654120, 66.958396, 'Coffee', ARRAY['Luxury','Aesthetic','Romantic'], '$$', ARRAY['https://images.pexels.com/photos/2074130/pexels-photo-2074130.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 5.0, 10, 'approved'),

-- FOOD
('Cafe Ula Gevalia', 'Уютное кафе с европейской и национальной кухней, идеальное для семейного обеда.', 'Amir Temur 54', 'Центр', 'Ежедневно · 10:00–23:00', '+998 90 280 33 33', 39.651088, 66.949728, 'Food', ARRAY['Cozy','Friends'], '$$', ARRAY['https://images.pexels.com/photos/958545/pexels-photo-958545.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.9, 14, 'approved'),

('Boulevard Restaurant & Bakery', 'Ресторан и пекарня с европейской кухней и свежей выпечкой на террасе.', 'Universitet xiyoboni', 'Центр', 'Ежедневно · 09:00–23:00', '+998 93 341 01 01', 39.649495, 66.965198, 'Food', ARRAY['Aesthetic','Friends','Luxury'], '$$$', ARRAY['https://images.pexels.com/photos/262978/pexels-photo-262978.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.8, 11, 'approved'),

('Ruhobod Osh', 'Легендарный плов-центр Самарканда — настоящий узбекский плов по семейному рецепту.', 'Кызыл Юлдуз 14', 'Центр', 'Ежедневно · 09:00–21:00', '+998 99 220 20 26', 39.649863, 66.968257, 'Food', ARRAY['Friends','Cozy'], '$', ARRAY['https://images.pexels.com/photos/5409010/pexels-photo-5409010.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.9, 20, 'approved'),

('Life Garden Restaurant', 'Ресторан в саду с живой музыкой и авторским меню восточной и европейской кухни.', 'Самарканд', 'Пригород', 'Ежедневно · 11:00–00:00', '+998 91 552 00 08', 39.634645, 67.011505, 'Food', ARRAY['Romantic','Luxury','Night'], '$$$', ARRAY['https://images.pexels.com/photos/1581384/pexels-photo-1581384.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.6, 9, 'approved'),

('Sogdiana Cafe', 'Классическое кафе с национальной кухней в тихом районе города.', 'Alisher Navoiy 62', 'Центр', 'Ежедневно · 10:00–22:00', '+998 97 926 00 08', 39.647967, 66.960274, 'Food', ARRAY['Cozy','Friends'], '$$', ARRAY['https://images.pexels.com/photos/958545/pexels-photo-958545.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.2, 7, 'approved'),

('Merci ресторан', 'Современный ресторан с европейским меню и стильным интерьером для особых вечеров.', 'Орзу Махмудов 14', 'Центр', 'Ежедневно · 11:00–23:00', '+998 95 508 00 02', 39.644495, 66.954813, 'Food', ARRAY['Luxury','Romantic','Aesthetic'], '$$$', ARRAY['https://images.pexels.com/photos/1581384/pexels-photo-1581384.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.6, 8, 'approved'),

-- PHOTO SPOT
('Marupov Agency', 'Профессиональная фотостудия и фотограф для семейных, свадебных и портретных съёмок.', 'Mirzo Ulug''bek 57', 'Центр', 'Пн–Сб · 10:00–19:00', '+998 90 477 00 47', 39.660107, 66.939711, 'Photo spot', ARRAY['Aesthetic','Luxury'], '$$', ARRAY['https://images.pexels.com/photos/2697786/pexels-photo-2697786.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 5.0, 5, 'approved'),

-- LUXURY / TOURIST
('Tourist Village Konigil', 'Туристическая деревня в Конигиле с традиционной атмосферой, ремёслами и гостевыми домами.', 'Конигил, Самарканд', 'Пригород', 'Ежедневно · 09:00–20:00', '', 39.666724, 67.033930, 'Shopping', ARRAY['Aesthetic','Friends','Luxury'], '$$', ARRAY['https://images.pexels.com/photos/3278215/pexels-photo-3278215.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.2, 6, 'approved'),

('Amir Temur Monument', 'Величественный памятник Амиру Тимуру на площади — обязательная точка для фото в Самарканде.', 'Universitet xiyoboni', 'Центр', 'Открыто круглосуточно', '', 39.650448, 66.964931, 'Photo spot', ARRAY['Aesthetic','Luxury'], '$', ARRAY['https://images.pexels.com/photos/12716176/pexels-photo-12716176.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.7, 18, 'approved'),

('Musical Fountain Silk Road', 'Поющий фонтан на территории Silk Road Samarkand — световое и музыкальное шоу вечером.', 'Silk Road Samarkand', 'Пригород', 'Ежедневно · 19:00–23:00', '', 39.660855, 67.048295, 'Photo spot', ARRAY['Night','Aesthetic','Romantic'], '$', ARRAY['https://images.pexels.com/photos/3573555/pexels-photo-3573555.jpeg?auto=compress&cs=tinysrgb&h=400&w=600'], 4.7, 13, 'approved')
ON CONFLICT DO NOTHING;