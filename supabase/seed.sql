-- Seed Data for QuietStudy Library

-- Insert 16 Desks across 2 zones
insert into public.seats (id, seat_number, zone, qr_token, status) values
('SEAT-01', 'Desk 01', 'Silent Zone (Floor 1)', 'qr_desk_01_token_77a1', 'vacant'),
('SEAT-02', 'Desk 02', 'Silent Zone (Floor 1)', 'qr_desk_02_token_88b2', 'vacant'),
('SEAT-03', 'Desk 03', 'Silent Zone (Floor 1)', 'qr_desk_03_token_99c3', 'vacant'),
('SEAT-04', 'Desk 04', 'Silent Zone (Floor 1)', 'qr_desk_04_token_11d4', 'vacant'),
('SEAT-05', 'Desk 05', 'Silent Zone (Floor 1)', 'qr_desk_05_token_22e5', 'vacant'),
('SEAT-06', 'Desk 06', 'Silent Zone (Floor 1)', 'qr_desk_06_token_33f6', 'vacant'),
('SEAT-07', 'Desk 07', 'Silent Zone (Floor 1)', 'qr_desk_07_token_44g7', 'vacant'),
('SEAT-08', 'Desk 08', 'Silent Zone (Floor 1)', 'qr_desk_08_token_55h8', 'vacant'),
('SEAT-09', 'Desk 09', 'Discussion / Laptop Zone (Floor 2)', 'qr_desk_09_token_66i9', 'vacant'),
('SEAT-10', 'Desk 10', 'Discussion / Laptop Zone (Floor 2)', 'qr_desk_10_token_77j0', 'vacant'),
('SEAT-11', 'Desk 11', 'Discussion / Laptop Zone (Floor 2)', 'qr_desk_11_token_88k1', 'vacant'),
('SEAT-12', 'Desk 12', 'Discussion / Laptop Zone (Floor 2)', 'qr_desk_12_token_99l2', 'vacant'),
('SEAT-13', 'Desk 13', 'Discussion / Laptop Zone (Floor 2)', 'qr_desk_13_token_00m3', 'vacant'),
('SEAT-14', 'Desk 14', 'Discussion / Laptop Zone (Floor 2)', 'qr_desk_14_token_11n4', 'vacant'),
('SEAT-15', 'Desk 15', 'Discussion / Laptop Zone (Floor 2)', 'qr_desk_15_token_22o5', 'vacant'),
('SEAT-16', 'Desk 16', 'Discussion / Laptop Zone (Floor 2)', 'qr_desk_16_token_33p6', 'maintenance')
on conflict (id) do nothing;
