'use strict';

const Qeed = require('@na3san/qeed');

const phone = new Qeed(':memory:');
const laptop = new Qeed(':memory:');
const onPhone = phone.crdt({ replicaId: 'phone' });
const onLaptop = laptop.crdt({ replicaId: 'laptop' });

const phoneDoc = onPhone.doc('note');
const laptopDoc = onLaptop.doc('note');
const show = (value) => JSON.stringify(value);

phoneDoc.set('title', 'Groceries');
phoneDoc.add('tags', 'home');
phoneDoc.insert('items', 0, 'milk');
laptopDoc.set('owner', 'ada');
laptopDoc.add('tags', 'errand');
laptopDoc.insert('items', 0, 'bread');

console.log('phone before sync:', show(phoneDoc.value()));
console.log('laptop before sync:', show(laptopDoc.value()));

const result = onPhone.sync(onLaptop);
console.log('sync:', show(result));
console.log('phone after sync:', show(phoneDoc.value()));
console.log('laptop after sync:', show(laptopDoc.value()));
console.log('the two agree:', show(phoneDoc.value()) === show(laptopDoc.value()));

phoneDoc.set('title', 'Groceries and bread');
laptopDoc.set('title', 'Weekend list');
onPhone.sync(onLaptop);
const winner = phoneDoc.get('title');
const bothAgree = show(winner) === show(laptopDoc.get('title'));
const oneOfTheTwo = winner === 'Groceries and bread' || winner === 'Weekend list';
console.log('both replicas agree on the winner:', bothAgree);
console.log('the winner is one of the two writes:', oneOfTheTwo);

phoneDoc.remove('tags', 'home');
onPhone.sync(onLaptop);
laptopDoc.add('tags', 'home');
onPhone.sync(onLaptop);
console.log('tags after a concurrent re-add:', show(phoneDoc.value().tags.sort()));

const fresh = new Qeed(':memory:');
const replica = fresh.crdt({ replicaId: 'fresh' });
const applied = replica.applyOps(onPhone.exportOps().reverse());
console.log('operations replayed backwards:', show(applied));
const rebuilt = show(replica.doc('note').value());
console.log('rebuilt state matches:', rebuilt === show(phoneDoc.value()));

phone.close();
laptop.close();
fresh.close();
