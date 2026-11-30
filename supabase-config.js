-- Run once in Supabase: SQL Editor
alter table products add column if not exists image_paths text[] default '{}';

-- Copy existing single photos into the new column
update products
set image_paths = array[image_path]
where image_path is not null
  and (image_paths is null or cardinality(image_paths) = 0);
