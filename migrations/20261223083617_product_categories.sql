-- product categories
--
-- Groups products so the shop is easier to browse on a phone. The allowed slugs
-- match CATEGORIES in lib/categories.ts. Existing products are assigned by slug;
-- anything not listed stays in 'bouquets'.

alter table public.products
  add column category text not null default 'bouquets'
  constraint products_category_check
  check (category in ('bouquets', 'valentines', 'seasonal', 'arrangements', 'condolences', 'add-ons'));

create index products_category_order_idx on public.products (category, display_order) where active;

update public.products set category = 'valentines' where slug in (
  'valentine-s-day-special', 'valentine-s-day-special-1', 'valentine-s-day-special-3',
  'valentine-s-day-special-4', 'valentine-s-day-special-6', 'will-you-be-my-valentines');

update public.products set category = 'seasonal' where slug in (
  'romantic-red', 'mini-cinnamon-tree', 'pink-halo', 'cheery-cherry', 'bright-sunshine-wreath',
  'mini-shiny-tree', 'christmas-tree', 'christmas-wreath');

update public.products set category = 'arrangements' where slug in (
  'bloombox', 'elise-pink', 'red-pink-in-a-basket', 'reddish-pink');

update public.products set category = 'condolences' where slug in (
  'condolences', 'condolences-1', 'a-wish-for-you', 'the-great-path', 'sweet-journey',
  'flying-wishes', 'my-wish-for-you');

update public.products set category = 'add-ons' where slug in (
  'shopping-bag', 'souvenir-bag', 'double-handle-bag', 'japanese-bag', 'beads-woven-bag-small',
  'beads-woven-bag-medium', 'beads-woven-bag-large', 'single-stalks-of-carnation');
