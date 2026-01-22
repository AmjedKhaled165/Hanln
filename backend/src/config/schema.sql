-- Hala (حالا) Database Schema
-- PostgreSQL

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE user_role AS ENUM ('owner', 'supervisor', 'courier');
CREATE TYPE order_status AS ENUM ('pending', 'assigned', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled');

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    uuid UUID DEFAULT uuid_generate_v4() UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name_ar VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    role user_role NOT NULL,
    supervisor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT true,
    is_available BOOLEAN DEFAULT true,  -- For couriers: availability status
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_supervisor ON users(supervisor_id);
CREATE INDEX idx_users_username ON users(username);

-- Orders table
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(20) UNIQUE NOT NULL,
    
    -- Customer information
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    delivery_address TEXT NOT NULL,
    delivery_lat DECIMAL(10, 8),
    delivery_lng DECIMAL(11, 8),
    
    -- Pricing
    delivery_fee DECIMAL(10, 2) NOT NULL DEFAULT 0,
    subtotal DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) DEFAULT 0,
    
    -- Status & workflow
    status order_status DEFAULT 'pending',
    notes TEXT,
    
    -- Relationships
    supervisor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    courier_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    
    -- Invoice & tracking
    invoice_url VARCHAR(255),
    tracking_token VARCHAR(100) UNIQUE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    assigned_at TIMESTAMP WITH TIME ZONE,
    picked_up_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for orders
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_supervisor ON orders(supervisor_id);
CREATE INDEX idx_orders_courier ON orders(courier_id);
CREATE INDEX idx_orders_tracking_token ON orders(tracking_token);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_order_number ON orders(order_number);

-- Order items table
CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    name_ar VARCHAR(200) NOT NULL,
    quantity INTEGER DEFAULT 1,
    unit_price DECIMAL(10, 2) DEFAULT 0,
    total_price DECIMAL(10, 2) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Courier locations for real-time tracking
CREATE TABLE courier_locations (
    id SERIAL PRIMARY KEY,
    courier_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    accuracy DECIMAL(6, 2),
    speed DECIMAL(6, 2),
    heading DECIMAL(5, 2),
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_courier_locations_courier ON courier_locations(courier_id);
CREATE INDEX idx_courier_locations_order ON courier_locations(order_id);
CREATE INDEX idx_courier_locations_recorded ON courier_locations(recorded_at);

-- Order history/audit log
CREATE TABLE order_history (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL,
    old_status order_status,
    new_status order_status,
    changed_by INTEGER REFERENCES users(id),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_order_history_order ON order_history(order_id);

-- Function to auto-update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to tables
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert default owner account (password: admin123)
-- Hash generated with bcrypt rounds=10
INSERT INTO users (username, password_hash, name_ar, phone, role)
VALUES (
    'admin',
    '$2a$10$rOlO6dqZ5.kM5FqO3XlwUO9Y3j4M5FqO3XlwUO9Y3j4M5FqO3Xlw.', -- Will be replaced with actual hash
    'مدير النظام',
    '+201000000000',
    'owner'
);

-- Sample supervisor (password: super123)
INSERT INTO users (username, password_hash, name_ar, phone, role)
VALUES (
    'supervisor1',
    '$2a$10$rOlO6dqZ5.kM5FqO3XlwUO9Y3j4M5FqO3XlwUO9Y3j4M5FqO3Xlw.',
    'مشرف أول',
    '+201111111111',
    'supervisor'
);

-- Sample courier (password: courier123)
INSERT INTO users (username, password_hash, name_ar, phone, role, supervisor_id)
VALUES (
    'courier1',
    '$2a$10$rOlO6dqZ5.kM5FqO3XlwUO9Y3j4M5FqO3XlwUO9Y3j4M5FqO3Xlw.',
    'سائق توصيل',
    '+201222222222',
    'courier',
    2
);
