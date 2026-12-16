import { user } from "./auth-schema";
export * from "./auth-schema";
import { pgTable, serial, text, integer, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { pgEnum } from 'drizzle-orm/pg-core';

export const favouriteFoods = pgTable("favourite_foods", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
});

export const buyers = pgTable("buyers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
});

export const houses = pgTable('houses', {
  id: serial('id').primaryKey(),
  address: text('address').notNull(),

  findersComment: text('finders_comment'),
  realtorsComment: text('realtors_comment'),
  contactDetails: text('contact_details').notNull(),
  
  finderId: text('finder_id')
    .references(() => user.id, { onDelete: 'set null' }),

  description: text('description'),
  descriptionAdded: boolean('description_added').notNull().default(false),
  imagesAdded: boolean('images_added').notNull().default(false),

  ownerContactedAt: timestamp('owner_contacted_at'),
});
export type House = typeof houses.$inferSelect;
export type NewHouse = typeof houses.$inferInsert;

export const imageStatus = pgEnum("image_status", ["pending", "ready"]);

export const houseImages = pgTable(
  "house_images",
  {
    id: serial("id").primaryKey(),
    houseId: integer("house_id")
      .notNull()
      .references(() => houses.id, { onDelete: "cascade" }),
    key: text("key").notNull().unique(), // the bucket key
    status: imageStatus("status").notNull().default("pending"),
    position: integer("position").notNull().default(0), // display order
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("house_images_house_position_idx").on(t.houseId, t.position)],
);