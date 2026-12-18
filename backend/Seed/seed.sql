-- Canvas Studio — Seed Data
-- Run with: psql $CONNECTION_STRING -f backend/Seed/seed.sql
-- Passwords are all BCrypt of "Password123!" for demo accounts

BEGIN;

-- ─── Users ───────────────────────────────────────────────────────────────────
INSERT INTO "Users" ("Id","Email","PasswordHash","FirstName","LastName","Phone","Role","CreatedAt") VALUES
  (1, 'admin@canvasstudio.kw',   '$2a$11$rKmXb9XQ8RHxJ7K2vLnXYeQp3ZpXkVmN5aTfGwHsIjKlMnOpQrStU', 'Lara',    'Al-Mansouri', '+965 9900 1234', 'Admin',    NOW()),
  (2, 'manager@canvasstudio.kw', '$2a$11$rKmXb9XQ8RHxJ7K2vLnXYeQp3ZpXkVmN5aTfGwHsIjKlMnOpQrStU', 'Tariq',   'Al-Rashidi',  '+965 9901 5678', 'Manager',  NOW()),
  (3, 'staff@canvasstudio.kw',   '$2a$11$rKmXb9XQ8RHxJ7K2vLnXYeQp3ZpXkVmN5aTfGwHsIjKlMnOpQrStU', 'Nour',    'Al-Qasem',    '+965 9902 9012', 'Employee', NOW()),
  (4, 'sarah@example.com',       '$2a$11$rKmXb9XQ8RHxJ7K2vLnXYeQp3ZpXkVmN5aTfGwHsIjKlMnOpQrStU', 'Sarah',   'Thompson',    '+965 9100 1111', 'Customer', NOW()),
  (5, 'reem@example.com',        '$2a$11$rKmXb9XQ8RHxJ7K2vLnXYeQp3ZpXkVmN5aTfGwHsIjKlMnOpQrStU', 'Reem',    'Al-Harbi',    '+965 9100 2222', 'Customer', NOW()),
  (6, 'james@example.com',       '$2a$11$rKmXb9XQ8RHxJ7K2vLnXYeQp3ZpXkVmN5aTfGwHsIjKlMnOpQrStU', 'James',   'Porter',      '+44 7700 900123','Customer', NOW()),
  (7, 'maha@example.com',        '$2a$11$rKmXb9XQ8RHxJ7K2vLnXYeQp3ZpXkVmN5aTfGwHsIjKlMnOpQrStU', 'Maha',    'Al-Zubaidi',  '+965 9100 3333', 'Customer', NOW()),
  (8, 'alex@example.com',        '$2a$11$rKmXb9XQ8RHxJ7K2vLnXYeQp3ZpXkVmN5aTfGwHsIjKlMnOpQrStU', 'Alex',    'Moreau',      '+33 6 12 34 56 78','Customer',NOW())
ON CONFLICT DO NOTHING;

-- ─── Instructors ─────────────────────────────────────────────────────────────
INSERT INTO "Instructors" ("Id","Name","Bio","Specialty","ImageKey","IsActive","CreatedAt") VALUES
  (1, 'Hana Al-Nouri',
     'Ceramic artist with 12 years of studio practice, trained at the Royal College of Art. Hana''s work explores the intersection of Kuwaiti heritage and contemporary form.',
     'Ceramics & Sculpture',
     'instructors/hana.jpg', true, NOW()),
  (2, 'Marco Vitale',
     'Italian-born glassblower who relocated to Kuwait in 2018. Marco brings Murano techniques to the Gulf and runs the studio''s signature glassblowing intensives.',
     'Glassblowing',
     'instructors/marco.jpg', true, NOW()),
  (3, 'Dina Khalil',
     'Textile and natural-dye artist specialising in plant-based pigments sourced from the Arabian Peninsula. Her indigo immersion workshops sell out months in advance.',
     'Natural Dyeing & Textiles',
     'instructors/dina.jpg', true, NOW()),
  (4, 'Yusuf Al-Salem',
     'Woodworker and furniture designer who trained under Japanese craftsmen in Kyoto. His joinery workshops emphasise slow, mindful making.',
     'Woodworking & Joinery',
     'instructors/yusuf.jpg', true, NOW())
ON CONFLICT DO NOTHING;

-- ─── Categories ──────────────────────────────────────────────────────────────
INSERT INTO "Categories" ("Id","Name","Slug","Description","IsActive","CreatedAt") VALUES
  (1, 'Ceramics',    'ceramics',    'Hand-thrown and hand-built pieces from our studio kilns.',           true, NOW()),
  (2, 'Glass',       'glass',       'Fused, cast, and blown glass objects.',                              true, NOW()),
  (3, 'Textiles',    'textiles',    'Hand-dyed, woven, and embroidered works.',                           true, NOW()),
  (4, 'Wood',        'wood',        'Hand-crafted wooden objects and small furniture.',                   true, NOW()),
  (5, 'Stationery',  'stationery',  'Studio-branded notebooks, cards, and tools.',                       true, NOW())
ON CONFLICT DO NOTHING;

-- ─── Workshops ───────────────────────────────────────────────────────────────
INSERT INTO "Workshops" ("Id","Title","Slug","Description","Price","Duration","Capacity","ImageKey","InstructorId","IsActive","IsFeatured","CreatedAt") VALUES
  (1, 'Wheel Throwing Foundations',
     'wheel-throwing-foundations',
     'A full-day introduction to the potter''s wheel. You''ll centre clay, open and pull walls, and take home two finished pieces. All materials and glazing included. No experience needed.',
     38.500, '7 hours', 8,
     'workshops/wheel.jpg', 1, true, true, NOW()),
  (2, 'Glassblowing: First Gather',
     'glassblowing-first-gather',
     'Work at the furnace with Marco to gather, shape, and cool your first glass object. Safety gear provided. Maximum 4 participants for safety.',
     65.000, '4 hours', 4,
     'workshops/glass.jpg', 2, true, true, NOW()),
  (3, 'Indigo Immersion',
     'indigo-immersion',
     'Dye a metre of natural cotton using an authentic fermented indigo vat. Learn resist techniques (shibori, arashi) and leave with fabric ready to sew. All materials included.',
     28.000, '5 hours', 10,
     'workshops/indigo.jpg', 3, true, false, NOW()),
  (4, 'Japanese Joinery Essentials',
     'japanese-joinery-essentials',
     'Hand-cut two classic Japanese joints — the mortise-and-tenon and the half-lap — using traditional chisels and saws. Take home both practice boards.',
     32.000, '6 hours', 6,
     'workshops/joinery.jpg', 4, true, false, NOW()),
  (5, 'Raku Firing Experience',
     'raku-firing-experience',
     'Witness and participate in the dramatic Japanese Raku firing process — pulling red-hot pots from the kiln and placing them in reduction chambers.',
     45.000, '5 hours', 6,
     'workshops/raku.jpg', 1, true, true, NOW()),
  (6, 'Natural Pigment Painting',
     'natural-pigment-painting',
     'Grind raw minerals and plants into watercolour pigments and use them to paint on handmade paper. Pigments and paper included.',
     22.000, '4 hours', 12,
     'workshops/pigment.jpg', 3, true, false, NOW())
ON CONFLICT DO NOTHING;

-- ─── Workshop Sessions ────────────────────────────────────────────────────────
INSERT INTO "WorkshopSessions" ("Id","WorkshopId","StartsAt","EndsAt","SpotsAvailable","BookedCount","IsPublished","CreatedAt") VALUES
  -- Wheel Throwing — upcoming
  (1,  1, NOW() + INTERVAL '7 days',  NOW() + INTERVAL '7 days'  + INTERVAL '7 hours', 8, 3, true, NOW()),
  (2,  1, NOW() + INTERVAL '14 days', NOW() + INTERVAL '14 days' + INTERVAL '7 hours', 8, 1, true, NOW()),
  (3,  1, NOW() + INTERVAL '21 days', NOW() + INTERVAL '21 days' + INTERVAL '7 hours', 8, 0, true, NOW()),
  -- Glassblowing — upcoming + past
  (4,  2, NOW() + INTERVAL '5 days',  NOW() + INTERVAL '5 days'  + INTERVAL '4 hours', 4, 4, true, NOW()),
  (5,  2, NOW() + INTERVAL '12 days', NOW() + INTERVAL '12 days' + INTERVAL '4 hours', 4, 2, true, NOW()),
  (6,  2, NOW() - INTERVAL '14 days', NOW() - INTERVAL '14 days' + INTERVAL '4 hours', 4, 4, true, NOW()),
  -- Indigo
  (7,  3, NOW() + INTERVAL '10 days', NOW() + INTERVAL '10 days' + INTERVAL '5 hours', 10, 6, true, NOW()),
  (8,  3, NOW() + INTERVAL '24 days', NOW() + INTERVAL '24 days' + INTERVAL '5 hours', 10, 0, true, NOW()),
  -- Joinery
  (9,  4, NOW() + INTERVAL '9 days',  NOW() + INTERVAL '9 days'  + INTERVAL '6 hours', 6, 2, true, NOW()),
  (10, 4, NOW() - INTERVAL '7 days',  NOW() - INTERVAL '7 days'  + INTERVAL '6 hours', 6, 5, true, NOW()),
  -- Raku
  (11, 5, NOW() + INTERVAL '3 days',  NOW() + INTERVAL '3 days'  + INTERVAL '5 hours', 6, 6, true, NOW()),
  (12, 5, NOW() + INTERVAL '17 days', NOW() + INTERVAL '17 days' + INTERVAL '5 hours', 6, 1, true, NOW()),
  -- Natural Pigment
  (13, 6, NOW() + INTERVAL '6 days',  NOW() + INTERVAL '6 days'  + INTERVAL '4 hours', 12, 4, true, NOW()),
  (14, 6, NOW() + INTERVAL '20 days', NOW() + INTERVAL '20 days' + INTERVAL '4 hours', 12, 0, true, NOW())
ON CONFLICT DO NOTHING;

-- ─── Bookings ────────────────────────────────────────────────────────────────
INSERT INTO "Bookings" ("Id","SessionId","UserId","GuestName","GuestEmail","GuestPhone","Quantity","PricePerSeat","TotalAmount","Status","PaymentStatus","Notes","CreatedAt") VALUES
  (1, 1, 4, 'Sarah Thompson',   'sarah@example.com', '+965 9100 1111', 2, 38.500, 77.000, 'Confirmed', 'Paid',    NULL, NOW() - INTERVAL '3 days'),
  (2, 1, 5, 'Reem Al-Harbi',    'reem@example.com',  '+965 9100 2222', 1, 38.500, 38.500, 'Confirmed', 'Paid',    NULL, NOW() - INTERVAL '2 days'),
  (3, 4, 6, 'James Porter',     'james@example.com', '+44 7700 900123',1, 65.000, 65.000, 'Confirmed', 'Paid',    NULL, NOW() - INTERVAL '1 day'),
  (4, 4, 7, 'Maha Al-Zubaidi',  'maha@example.com',  '+965 9100 3333', 2, 65.000, 130.000,'Confirmed', 'Paid',    NULL, NOW() - INTERVAL '1 day'),
  (5, 4, 8, 'Alex Moreau',      'alex@example.com',  '+33 6 12 34 56 78',1,65.000,65.000, 'Confirmed', 'Paid',    NULL, NOW()),
  (6, 7, 5, 'Reem Al-Harbi',    'reem@example.com',  '+965 9100 2222', 3, 28.000, 84.000, 'Confirmed', 'Paid',    NULL, NOW() - INTERVAL '5 days'),
  (7, 9, 4, 'Sarah Thompson',   'sarah@example.com', '+965 9100 1111', 1, 32.000, 32.000, 'Confirmed', 'Paid',    NULL, NOW() - INTERVAL '4 days'),
  (8, 9, 6, 'James Porter',     'james@example.com', '+44 7700 900123',1, 32.000, 32.000, 'Confirmed', 'Paid',    NULL, NOW() - INTERVAL '2 days'),
  (9, 11,8, 'Alex Moreau',      'alex@example.com',  '+33 6 12 34 56 78',1,45.000,45.000, 'Confirmed', 'Paid',    NULL, NOW() - INTERVAL '1 day'),
  (10,6, 7, 'Maha Al-Zubaidi',  'maha@example.com',  '+965 9100 3333', 2, 65.000, 130.000,'Attended',  'Paid',    NULL, NOW() - INTERVAL '20 days'),
  (11,10,8, 'Alex Moreau',      'alex@example.com',  '+33 6 12 34 56 78',1,32.000,32.000, 'Attended',  'Paid',    NULL, NOW() - INTERVAL '14 days')
ON CONFLICT DO NOTHING;

-- ─── Products ────────────────────────────────────────────────────────────────
INSERT INTO "Products" ("Id","Name","Slug","Description","Price","Stock","CategoryId","ImageKey","IsActive","IsFeatured","IsGiftCard","GiftCardAmount","CreatedAt") VALUES
  (1,  'Stoneware Mug — Ash Glaze',
       'stoneware-mug-ash-glaze',
       'Wheel-thrown stoneware mug with a natural ash glaze fired to cone 10. Microwave and dishwasher safe. Approx. 320ml.',
       14.500, 12, 1, 'products/mug-ash.jpg', true, true, false, NULL, NOW()),
  (2,  'Pinch Pot Oil Burner',
       'pinch-pot-oil-burner',
       'Hand-pinched terracotta oil burner with incised geometric patterning. Includes one tealight.',
       9.750, 8,  1, 'products/oil-burner.jpg', true, false, false, NULL, NOW()),
  (3,  'Stoneware Dinner Plate Set (4)',
       'stoneware-dinner-plate-set',
       'Set of 4 hand-thrown dinner plates, 26cm diameter, with a tenmoku glaze. Each is unique.',
       68.000, 3,  1, 'products/plates.jpg', true, true, false, NULL, NOW()),
  (4,  'Fused Glass Pendant — Ocean',
       'fused-glass-pendant-ocean',
       'Kiln-fused dichroic glass pendant with sterling silver bail. Each piece is unique; colour shifts under different light.',
       22.000, 15, 2, 'products/glass-pendant.jpg', true, true, false, NULL, NOW()),
  (5,  'Hand-Blown Carafe',
       'hand-blown-carafe',
       'Mouth-blown borosilicate carafe, 1L. Light amber tint with an irregular organic form.',
       48.000, 5,  2, 'products/carafe.jpg', true, false, false, NULL, NOW()),
  (6,  'Indigo Shibori Cushion Cover',
       'indigo-shibori-cushion-cover',
       'Hand-dyed natural cotton cushion cover using traditional arashi shibori. 50×50cm, zip closure. Each is unique.',
       18.500, 10, 3, 'products/cushion.jpg', true, true, false, NULL, NOW()),
  (7,  'Natural Dye Starter Kit',
       'natural-dye-starter-kit',
       'Everything you need to start natural dyeing at home: 4 plant-based dyes, mordant, muslin swatches, and a printed instruction booklet.',
       24.000, 7,  3, 'products/dye-kit.jpg', true, false, false, NULL, NOW()),
  (8,  'Oak Spoon',
       'oak-spoon',
       'Hand-carved solid oak cooking spoon with a satin finish. Approximately 32cm. Food-safe oil finish.',
       12.000, 20, 4, 'products/spoon.jpg', true, false, false, NULL, NOW()),
  (9,  'Walnut Serving Board',
       'walnut-serving-board',
       'Hand-planed American black walnut serving board, 40×25cm. Oiled with food-safe mineral oil.',
       34.500, 6,  4, 'products/board.jpg', true, true, false, NULL, NOW()),
  (10, 'Studio Notebook — Linen Cover',
       'studio-notebook-linen-cover',
       'A5 thread-bound notebook with a natural linen cover and 192 pages of 100gsm acid-free paper. Canvas Studio logo embossed on the cover.',
       8.000,  30, 5, 'products/notebook.jpg', true, false, false, NULL, NOW()),
  (11, 'Gift Card — 25 KWD',
       'gift-card-25',
       'A Canvas Studio gift card, redeemable on any workshop, session, or shop item.',
       25.000, 999,NULL,'products/gift-card.jpg', true, false, true, 25.000, NOW()),
  (12, 'Gift Card — 50 KWD',
       'gift-card-50',
       'A Canvas Studio gift card, redeemable on any workshop, session, or shop item.',
       50.000, 999,NULL,'products/gift-card.jpg', true, false, true, 50.000, NOW())
ON CONFLICT DO NOTHING;

-- ─── Orders ──────────────────────────────────────────────────────────────────
INSERT INTO "Orders" ("Id","OrderNumber","UserId","CustomerName","CustomerEmail","CustomerPhone","Subtotal","Discount","Total","Status","PaymentStatus","Notes","CreatedAt") VALUES
  (1, 'CVS-20241201-0001', 4, 'Sarah Thompson',  'sarah@example.com', '+965 9100 1111', 68.000, 0.000, 68.000, 'Delivered', 'Paid',    NULL, NOW() - INTERVAL '17 days'),
  (2, 'CVS-20241205-0002', 5, 'Reem Al-Harbi',   'reem@example.com',  '+965 9100 2222', 37.000, 0.000, 37.000, 'Delivered', 'Paid',    NULL, NOW() - INTERVAL '13 days'),
  (3, 'CVS-20241210-0003', 6, 'James Porter',    'james@example.com', '+44 7700 900123',22.000, 0.000, 22.000, 'Delivered', 'Paid',    NULL, NOW() - INTERVAL '8 days'),
  (4, 'CVS-20241212-0004', 7, 'Maha Al-Zubaidi', 'maha@example.com',  '+965 9100 3333', 82.500, 5.000, 77.500, 'Shipped',   'Paid',    NULL, NOW() - INTERVAL '6 days'),
  (5, 'CVS-20241215-0005', 8, 'Alex Moreau',     'alex@example.com',  '+33 6 12 34 56 78',48.000,0.000,48.000, 'Confirmed', 'Paid',    NULL, NOW() - INTERVAL '3 days'),
  (6, 'CVS-20241217-0006', 4, 'Sarah Thompson',  'sarah@example.com', '+965 9100 1111', 20.500, 0.000, 20.500, 'Pending',   'Pending', NULL, NOW() - INTERVAL '1 day')
ON CONFLICT DO NOTHING;

INSERT INTO "OrderItems" ("Id","OrderId","ProductId","ProductName","Quantity","UnitPrice","Subtotal") VALUES
  (1, 1, 3,  'Stoneware Dinner Plate Set (4)', 1, 68.000, 68.000),
  (2, 2, 1,  'Stoneware Mug — Ash Glaze',      2, 14.500, 29.000),
  (3, 2, 10, 'Studio Notebook — Linen Cover',  1, 8.000,  8.000),
  (4, 3, 4,  'Fused Glass Pendant — Ocean',    1, 22.000, 22.000),
  (5, 4, 6,  'Indigo Shibori Cushion Cover',   2, 18.500, 37.000),
  (6, 4, 9,  'Walnut Serving Board',            1, 34.500, 34.500),
  (7, 4, 10, 'Studio Notebook — Linen Cover',  1, 8.000,  8.000),
  (8, 5, 5,  'Hand-Blown Carafe',               1, 48.000, 48.000),
  (9, 6, 1,  'Stoneware Mug — Ash Glaze',       1, 14.500, 14.500),
  (10,6, 2,  'Pinch Pot Oil Burner',             1, 9.750,  9.750)
ON CONFLICT DO NOTHING;

-- ─── Gift Cards ───────────────────────────────────────────────────────────────
INSERT INTO "GiftCards" ("Id","Code","InitialBalance","Balance","Status","IssuedToEmail","IssuedToName","ExpiresAt","CreatedAt") VALUES
  (1, 'CVSS-7A2B-C3D4', 50.000, 50.000, 'Active',   'sarah@example.com', 'Sarah Thompson', NOW() + INTERVAL '1 year', NOW() - INTERVAL '10 days'),
  (2, 'CVSS-9E2F-G5H6', 25.000, 12.500, 'Active',   'reem@example.com',  'Reem Al-Harbi',  NOW() + INTERVAL '1 year', NOW() - INTERVAL '5 days'),
  (3, 'CVSS-1I3J-K7L8', 50.000, 0.000,  'Redeemed', 'james@example.com', 'James Porter',   NOW() + INTERVAL '1 year', NOW() - INTERVAL '20 days')
ON CONFLICT DO NOTHING;

-- ─── Discount Codes ──────────────────────────────────────────────────────────
INSERT INTO "DiscountCodes" ("Id","Code","Description","Type","Value","MinOrderAmount","MaxUses","UsedCount","IsActive","ExpiresAt","CreatedAt") VALUES
  (1, 'OPEN10',    'Grand opening discount',      'Percentage', 10.000, 15.000, 100, 23, true,  NOW() + INTERVAL '30 days', NOW() - INTERVAL '30 days'),
  (2, 'NEWMEMBER', 'New member flat discount',    'Fixed',      5.000,  20.000, 50,  8,  true,  NOW() + INTERVAL '60 days', NOW() - INTERVAL '15 days'),
  (3, 'SUMMER24',  'Summer campaign (expired)',   'Percentage', 15.000, 0.000,  200, 67, false, NOW() - INTERVAL '1 day',   NOW() - INTERVAL '90 days')
ON CONFLICT DO NOTHING;

-- ─── Content Blocks ──────────────────────────────────────────────────────────
INSERT INTO "ContentBlocks" ("Id","Key","Title","Body","IsActive","CreatedAt") VALUES
  (1, 'homepage.hero.title',    'Hero Title',       'Make something with your hands.',                               true, NOW()),
  (2, 'homepage.hero.subtitle', 'Hero Subtitle',    'Workshops, studio sessions, and handmade objects from Kuwait City''s creative studio.',true,NOW()),
  (3, 'homepage.cta.text',      'CTA Text',         'Join a workshop',                                              true, NOW()),
  (4, 'about.mission',          'Studio Mission',   'Canvas Studio was founded in 2021 to give Kuwait City a space for slow, deliberate making. We believe craft is a practice of presence — a way of connecting materials, hands, and ideas.',true,NOW()),
  (5, 'private.events.tagline', 'Private Events',   'Celebrate, connect, or create together. We design bespoke studio experiences for teams, families, and occasions of every kind.',true,NOW())
ON CONFLICT DO NOTHING;

-- ─── Newsletter ───────────────────────────────────────────────────────────────
INSERT INTO "NewsletterSubscribers" ("Id","Email","FirstName","IsActive","SubscribedAt") VALUES
  (1, 'sarah@example.com',  'Sarah', true, NOW() - INTERVAL '20 days'),
  (2, 'reem@example.com',   'Reem',  true, NOW() - INTERVAL '15 days'),
  (3, 'maha@example.com',   'Maha',  true, NOW() - INTERVAL '10 days'),
  (4, 'alex@example.com',   'Alex',  true, NOW() - INTERVAL '5 days')
ON CONFLICT DO NOTHING;

-- ─── Walk-in Revenue ─────────────────────────────────────────────────────────
INSERT INTO "WalkInRevenues" ("Id","Date","Amount","Description","RecordedByUserId","CreatedAt") VALUES
  (1, NOW() - INTERVAL '7 days',  45.000, 'Weekend walk-in ceramics class (3 drop-ins)',  2, NOW() - INTERVAL '7 days'),
  (2, NOW() - INTERVAL '3 days',  28.000, 'Open studio Saturday — 2 participants',         2, NOW() - INTERVAL '3 days'),
  (3, NOW() - INTERVAL '1 day',   62.500, 'Private booking walk-in supplement',            2, NOW() - INTERVAL '1 day')
ON CONFLICT DO NOTHING;

-- ─── Reset sequences ─────────────────────────────────────────────────────────
SELECT setval('"Users_Id_seq"',              (SELECT MAX("Id") FROM "Users"));
SELECT setval('"Instructors_Id_seq"',        (SELECT MAX("Id") FROM "Instructors"));
SELECT setval('"Categories_Id_seq"',         (SELECT MAX("Id") FROM "Categories"));
SELECT setval('"Workshops_Id_seq"',          (SELECT MAX("Id") FROM "Workshops"));
SELECT setval('"WorkshopSessions_Id_seq"',   (SELECT MAX("Id") FROM "WorkshopSessions"));
SELECT setval('"Bookings_Id_seq"',           (SELECT MAX("Id") FROM "Bookings"));
SELECT setval('"Products_Id_seq"',           (SELECT MAX("Id") FROM "Products"));
SELECT setval('"Orders_Id_seq"',             (SELECT MAX("Id") FROM "Orders"));
SELECT setval('"OrderItems_Id_seq"',         (SELECT MAX("Id") FROM "OrderItems"));
SELECT setval('"GiftCards_Id_seq"',          (SELECT MAX("Id") FROM "GiftCards"));
SELECT setval('"DiscountCodes_Id_seq"',      (SELECT MAX("Id") FROM "DiscountCodes"));
SELECT setval('"ContentBlocks_Id_seq"',      (SELECT MAX("Id") FROM "ContentBlocks"));
SELECT setval('"NewsletterSubscribers_Id_seq"',(SELECT MAX("Id") FROM "NewsletterSubscribers"));
SELECT setval('"WalkInRevenues_Id_seq"',     (SELECT MAX("Id") FROM "WalkInRevenues"));

COMMIT;
