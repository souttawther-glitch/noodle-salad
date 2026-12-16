ALTER TABLE "addons" ADD COLUMN "shop_id" integer;
--> statement-breakpoint
UPDATE "addons" AS a
SET "shop_id" = m."shop_id"
FROM "menu_items" AS m
WHERE m."id" = a."menu_item_id";
--> statement-breakpoint
ALTER TABLE "addons" ALTER COLUMN "shop_id" SET NOT NULL;
--> statement-breakpoint
CREATE TABLE "menu_item_addons" (
	"menu_item_id" integer NOT NULL,
	"addon_id" integer NOT NULL
);
--> statement-breakpoint
INSERT INTO "menu_item_addons" ("menu_item_id", "addon_id")
SELECT "menu_item_id", "id" FROM "addons";
--> statement-breakpoint
UPDATE "menu_item_addons" AS j
SET "addon_id" = keeper."keep_id"
FROM (
	SELECT "id", MIN("id") OVER (PARTITION BY "shop_id", lower("name"), "price") AS "keep_id"
	FROM "addons"
) AS keeper
WHERE j."addon_id" = keeper."id" AND keeper."id" <> keeper."keep_id";
--> statement-breakpoint
DELETE FROM "menu_item_addons" AS a
USING "menu_item_addons" AS b
WHERE a.ctid > b.ctid
	AND a."menu_item_id" = b."menu_item_id"
	AND a."addon_id" = b."addon_id";
--> statement-breakpoint
DELETE FROM "addons" AS a
USING (
	SELECT "id", MIN("id") OVER (PARTITION BY "shop_id", lower("name"), "price") AS "keep_id"
	FROM "addons"
) AS keeper
WHERE a."id" = keeper."id" AND keeper."id" <> keeper."keep_id";
--> statement-breakpoint
ALTER TABLE "menu_item_addons" ADD CONSTRAINT "menu_item_addons_pkey" PRIMARY KEY("menu_item_id","addon_id");
--> statement-breakpoint
ALTER TABLE "addons" DROP CONSTRAINT "addons_menu_item_id_menu_items_id_fkey";
--> statement-breakpoint
ALTER TABLE "addons" DROP COLUMN "menu_item_id";
--> statement-breakpoint
ALTER TABLE "addons" ADD CONSTRAINT "addons_shop_id_shops_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "menu_item_addons" ADD CONSTRAINT "menu_item_addons_menu_item_id_menu_items_id_fkey" FOREIGN KEY ("menu_item_id") REFERENCES "menu_items"("id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "menu_item_addons" ADD CONSTRAINT "menu_item_addons_addon_id_addons_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "addons"("id") ON DELETE CASCADE;
