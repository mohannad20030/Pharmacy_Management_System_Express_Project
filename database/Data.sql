INSERT INTO categories (category_name) VALUES
('Analgesics'),
('Antibiotics'),
('Vitamins');

 INSERT INTO medicines (medicine_name, price, stock, expiry_date) VALUES
 ('Panadol',     3.50, 200, '2028-03-31'),
 ('Brufen',      5.00,   8, '2027-06-30'),
 ('Voltaren',    6.40,  35, '2027-09-30'),
 ('Augmentin',  14.75,  45, '2027-02-28'),
 ('Zithromax',  18.90,  12, '2027-08-31'),
 ('Amoxil',      7.40,  30, '2026-12-15'),
 ('Vitamin D3', 12.00, 100, '2028-06-30'),
 ('Redoxon',     7.90,  60, '2026-12-31'),
 ('Neurobion',   9.80,   5, '2027-10-31'),
 ('Claritine',   6.80,  80, '2028-02-29');

 INSERT INTO analgesics (medicine_id, category_id, is_nsaid) VALUES
 (1, 1, FALSE),
 (2, 1, TRUE),
 (3, 1, TRUE);

 INSERT INTO antibiotics (medicine_id, category_id, antibiotic_class) VALUES
 (4, 2, 'Penicillin'),
 (5, 2, 'Macrolide'),
 (6, 2, 'Penicillin');

 INSERT INTO vitamins (medicine_id, category_id, vitamin_type) VALUES
 (7, 3, 'Vitamin D'),
 (8, 3, 'Vitamin C'),
 (9, 3, 'Vitamin B');

 INSERT INTO suppliers (supplier_name, phone) VALUES
 ('Mercury Pharma', '+961 1 482 300'),
 ('Pharmaline',     '+961 1 512 900'),
 ('Benta Pharma',   '+961 4 922 110');

 INSERT INTO medicine_suppliers (medicine_id, supplier_id) VALUES
 (1, 1), 
 (1, 2),
 (2, 2),
 (3, 3),
 (4, 1),
 (4, 3),
 (5, 3),
 (6, 1),
 (7, 2),
 (7, 3),
 (8, 1),
 (9, 2),
 (10, 2);

 INSERT INTO customers (full_name, phone, email, city) VALUES
 ('Ahmad Hijazi',  '+961 70 112 233', 'ahmad@gmail.com',   'Haret Saida'),
 ('Layla Nasser',  '+961 71 334 455', 'layla@hotmail.com', 'Saida'),
 ('Omar Fakhoury', '+961 76 556 677', NULL,                'Abra'),
 ('Maya Khalil',   '+961 81 223 344', NULL,                'Saida'),
 ('Sara Ammar',    '+961 76 667 788', 'sara@yahoo.com',    'Saida'),
 ('Nour Haidar',   '+961 70 101 202', 'nour@gmail.com',    'Abra');

 INSERT INTO employees (full_name, role, salary) VALUES
 ('Mohannad Kaddoura', 'Manager',    1500.00),
 ('Rasha Itani',       'Pharmacist', 1200.00),
 ('Dana Bsat',         'Cashier',     650.00);

 INSERT INTO orders (customer_id, medicine_id, employee_id, quantity, order_date) VALUES
 (3,    3,  2, 1, '2026-11-02'),
 (3,    7,  2, 1, '2026-11-02'),
 (4,    9,  2, 2, '2026-11-05'),
 (2,    4,  2, 1, '2026-11-10'),
 (2,    1,  3, 1, '2026-11-10'),
 (NULL, 1,  3, 2, '2026-11-11'),
 (NULL, 10, 3, 1, '2026-11-11'),
 (1,    7,  3, 1, '2026-11-14'),
 (5,    10, 3, 2, '2026-11-21'),
 (1,    5,  2, 1, '2026-11-24'),
 (4,    8,  1, 1, '2026-11-26'),
 (4,    7,  1, 2, '2026-11-26');
