  import { user } from "./auth-schema";
  export * from "./auth-schema";
  import { pgTable, serial, text, integer, timestamp, boolean, index, primaryKey, doublePrecision } from "drizzle-orm/pg-core";
  import { pgEnum } from 'drizzle-orm/pg-core';

  export const favouriteFoods = pgTable("favourite_foods", {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
  });

  export const facebookGroups = pgTable("facebook_groups", {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    url: text("url").notNull(),
  });

  export const houseFacebookPosts = pgTable(
    "house_facebook_posts",
    {
      houseId: integer("house_id")
        .notNull()
        .references(() => houses.id, { onDelete: "cascade" }),
      groupId: integer("group_id")
        .notNull()
        .references(() => facebookGroups.id, { onDelete: "cascade" }),
      lastPostedAt: timestamp("last_posted_at").notNull().defaultNow(),
    },
    (t) => [
      primaryKey({ columns: [t.houseId, t.groupId] }),
      index("house_facebook_posts_group_posted_idx").on(t.groupId, t.lastPostedAt),
    ],
  );

  export const showings = pgTable(
  "showings",
  {
    id: serial("id").primaryKey(),
    buyerId: integer("buyer_id")
      .notNull()
      .references(() => buyers.id, { onDelete: "cascade" }),
    houseId: integer("house_id")
      .notNull()
      .references(() => houses.id, { onDelete: "cascade" }),
    scheduledAt: timestamp("scheduled_at").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("showings_house_scheduled_idx").on(t.houseId, t.scheduledAt),
    index("showings_buyer_idx").on(t.buyerId),
  ],
);

export type Showing = typeof showings.$inferSelect;
export type NewShowing = typeof showings.$inferInsert;

export const buyerHouses = pgTable(
  "buyer_houses",
  {
    buyerId: integer("buyer_id")
      .notNull()
      .references(() => buyers.id, { onDelete: "cascade" }),
    houseId: integer("house_id")
      .notNull()
      .references(() => houses.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.buyerId, t.houseId] }),
    index("buyer_houses_house_idx").on(t.houseId), // for "which buyers want this house" lookups
  ],
);

  export const messages = pgTable("messages", {
    id: serial("id").primaryKey(),
    phoneNumberId: integer("phone_number_id")
      .notNull()
      .references(() => phoneNumbers.id, { onDelete: "cascade" }),
    direction: text("direction", { enum: ["in", "out"] }).notNull(),
    body: text("body").notNull(),
    waMessageId: text("wa_message_id").unique(), // Meta's id, used to dedupe retries
    createdAt: timestamp("created_at").notNull().defaultNow(),
    anonymousSummary: text("anonymous_summary"), // null until generated
  });

  export const phoneNumbers = pgTable("phone_numbers", {
    id: serial("id").primaryKey(),
    number: text("number").notNull().unique(),
    buyerId: integer("buyer_id")
      .unique() // one number per buyer; drop this later to allow several
      .references(() => buyers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  });

  export const buyers = pgTable("buyers", {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    comment: text('comment'),
  });

  export const houses = pgTable('houses', {
    id: serial('id').primaryKey(),
    address: text('address').notNull(),
    findersComment: text('finders_comment'),
    realtorsComment: text('realtors_comment'),
    contactDetails: text('contact_details').notNull(),
    price: integer('price'),
    commissionPercent: doublePrecision('commission_percent'), // nullable
    finderId: text('finder_id')
      .references(() => user.id, { onDelete: 'set null' }),
    description: text('description'),
    descriptionAdded: boolean('description_added').notNull().default(false),
    imagesAdded: boolean('images_added').notNull().default(false),
    sold: boolean('sold').notNull().default(false),
    postToFacebook: boolean('post_to_facebook').notNull().default(true),
    // What, why is the below one there for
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