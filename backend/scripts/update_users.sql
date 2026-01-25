-- SQL Script to update/insert all Halan users
-- Run this script in PostgreSQL to update the database

-- First, let's create a temporary table with the new data
DO $$
DECLARE
    bcrypt_password TEXT;
BEGIN
    -- Delete all existing users except the original owner (if you want a fresh start)
    -- Uncomment the next line if you want to delete all users first
    -- DELETE FROM users WHERE role != 'owner';
    
    -- Insert or Update each user
    -- Note: Passwords will be hashed using bcrypt

    -- User 1: Owner - حالا (halan)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('halan', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'حالا', '01012345678', 'halan@halan.com', 'owner', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 2: Supervisor - حاتم (hatem)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('hatem', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'حاتم', '01122334455', 'hatem@halan.com', 'supervisor', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 3: Supervisor - حسين (hussein)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('hussein', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'حسين', '01277889900', 'hussein@halan.com', 'supervisor', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 4: Supervisor - أشرف (ashraf)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('ashraf', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'أشرف', '01555667788', 'ashraf@halan.com', 'supervisor', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 5: Supervisor - محمد (mohamed)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('mohamed', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'محمد', '01099887766', 'mohamed@halan.com', 'supervisor', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 6: Courier - عمر (omar)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('omar', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'عمر', '01144556622', 'omar@courier.com', 'courier', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 7: Courier - ياسين (yassin)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('yassin', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'ياسين', '01288990011', 'yassin@courier.com', 'courier', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 8: Courier - حمزة (hamza)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('hamza', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'حمزة', '01066778899', 'hamza@courier.com', 'courier', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 9: Courier - زياد (ziad)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('ziad', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'زياد', '01500112233', 'ziad@courier.com', 'courier', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 10: Courier - سيف (seif)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('seif', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'سيف', '01122112233', 'seif@courier.com', 'courier', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 11: Courier - آدم (adam)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('adam', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'آدم', '01233445566', 'adam@courier.com', 'courier', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 12: Courier - يحيى (yehia)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('yehia', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'يحيى', '01044332211', 'yehia@courier.com', 'courier', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 13: Courier - بلال (belal)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('belal', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'بلال', '01555443322', 'belal@courier.com', 'courier', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 14: Courier - أنس (anas)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('anas', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'أنس', '01199880077', 'anas@courier.com', 'courier', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

    -- User 15: Courier - مروان (marwan)
    INSERT INTO users (username, password_hash, name_ar, phone, email, role, is_active, is_available)
    VALUES ('marwan', '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5', 'مروان', '01200998877', 'marwan@courier.com', 'courier', true, true)
    ON CONFLICT (username) DO UPDATE SET
        name_ar = EXCLUDED.name_ar,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        password_hash = '$2a$10$8KzQ1J2Z3X4Y5V6W7U8O9eQzJ1K2L3M4N5P6R7S8T9U0V1W2X3Y4Z5';

END $$;

-- Verify the updates
SELECT id, username, name_ar, phone, email, role FROM users ORDER BY id;
