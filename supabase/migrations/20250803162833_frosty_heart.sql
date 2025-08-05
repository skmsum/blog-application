@@ .. @@
   excerpt text DEFAULT '',
   content text DEFAULT '',
   featured_image text DEFAULT '',
-  author_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
+  author_id uuid REFERENCES user_profiles(id) ON DELETE CASCADE,
   category_id uuid REFERENCES categories(id) ON DELETE SET NULL,