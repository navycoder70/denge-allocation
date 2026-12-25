import {sqliteTable, integer, text, real} from 'drizzle-orm/sqlite-core';
export const traces=sqliteTable('traces',{id:integer('id').primaryKey({autoIncrement:true}),at:integer('at').notNull(),model:text('model').notNull(),duration:real('duration').notNull(),units:integer('units').notNull(),gap:integer('gap').notNull()});
