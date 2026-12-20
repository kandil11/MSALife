'use client';
import { useState } from 'react';
import { Item, Line } from './data';
export default function Add({
  item,
  outletName,
}: {
  item: Item;
  outletName: string;
}) {
  const [label, set] = useState('Add to bag');
  function add() {
    let bag: Line[] = JSON.parse(localStorage.getItem('food-bag') || '[]');
    if (bag.length && bag[0].outletId !== item.outletId) {
      if (!confirm('Start a new bag and remove items from the other outlet?'))
        return;
      bag = [];
    }
    let line = bag.find((x) => x._id === item._id);
    if (line) {
      if (line.quantity >= 20) return set('Limit reached');
      line.quantity++;
    } else bag.push({ ...item, outletName, quantity: 1 });
    localStorage.setItem('food-bag', JSON.stringify(bag));
    set('Added · ' + (line?.quantity || 1));
  }
  return (
    <button
      onClick={add}
      className="bg-secondary rounded-xl text-white dark:text-slate-950 px-4 py-2 text-sm font-medium"
    >
      {label}
    </button>
  );
}
