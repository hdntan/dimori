-- Seed: Admin account
-- Username: admin
-- Password: admin123

DO $$
DECLARE
    admin_id UUID;
    workspace_id UUID;
BEGIN
    -- Check if admin already exists
    SELECT id INTO admin_id FROM users WHERE username = 'admin';

    IF admin_id IS NOT NULL THEN
        RAISE NOTICE 'Admin account already exists (id: %)', admin_id;
        RETURN;
    END IF;

    -- Create admin user
    INSERT INTO users (username, password_hash, display_name, is_active)
    VALUES (
        'admin',
        '$2b$12$n435CdTGoMjfj5bp9rdD0ufqBxhFZBQAZb49Lz0A/0ISJFGFD01M.',
        'Admin',
        true
    )
    RETURNING id INTO admin_id;

    -- Create default workspace
    INSERT INTO workspaces (owner_id, name)
    VALUES (admin_id::TEXT, 'Admin Workspace')
    RETURNING id INTO workspace_id;

    -- Add admin as workspace owner
    INSERT INTO workspace_members (workspace_id, user_id, role)
    VALUES (workspace_id, admin_id::TEXT, 'OWNER');

    RAISE NOTICE 'Admin account created (id: %)', admin_id;
END $$;
