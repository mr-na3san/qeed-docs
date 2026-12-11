'use strict';
// Filtering, sorting and counting over stored values, in SQLite.
const Qeed = require('@na3san/qeed');

const db = new Qeed(':memory:', { sweeperInterval: 0 });

const products = [
  { sku: 'kb-1', name: 'Keyboard', price: 80, stock: 12, category: 'input' },
  { sku: 'kb-2', name: 'Keyboard Pro', price: 140, stock: 0, category: 'input' },
  { sku: 'ms-1', name: 'Mouse', price: 40, stock: 30, category: 'input' },
  { sku: 'mn-1', name: 'Monitor', price: 320, stock: 4, category: 'display' },
  { sku: 'mn-2', name: 'Monitor 4K', price: 640, stock: 2, category: 'display' }
];
for (const product of products) db.set(`product:${product.sku}`, product);

console.log('in stock, cheapest first:', db.query().where('stock', 'gt', 0).sort('price').pluck('key').get());
console.log('keyboards:', db.query().where('name', 'like', 'Keyboard%').pluck('name').get());
console.log('displays count:', db.query().where('category', 'display').count());
console.log('anything out of stock:', db.query().where('stock', 0).exists());
console.log('first display by price:', JSON.stringify(db.query().where('category', 'display').sort('price').first()));
console.log('prefix scan:', db.query().prefix('product:mn').count());
console.log('page 2 of 2:', db.query().sort('price', 'desc').limit(2).offset(2).pluck('name').get());

const adults = db.query().where('price', 'gte', 100).orWhere('stock', 'gt', 20);
console.log('gte 100 OR stock > 20:', adults.pluck('name').get());

const withSql = db.query().where('price', 'between', [40, 100]).limit(5);
console.log('compiled SQL:', withSql.toSQL().sql);
console.log('bound parameters:', JSON.stringify(withSql.toSQL().params.slice(2)));

db.close();
