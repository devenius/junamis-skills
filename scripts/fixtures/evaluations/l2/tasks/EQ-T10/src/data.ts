export interface Item {
  id: string;
  name: string;
  priceCents: number;
}

export const ITEMS: readonly Item[] = [
  { id: 'item-001', name: 'Blue widget', priceCents: 1250 },
  { id: 'item-002', name: 'Red widget', priceCents: 1300 },
  { id: 'item-003', name: 'Green widget', priceCents: 1100 },
  { id: 'item-004', name: 'Blue gadget', priceCents: 2400 },
  { id: 'item-005', name: 'Red gadget', priceCents: 2500 },
  { id: 'item-006', name: 'Green gadget', priceCents: 2300 },
  { id: 'item-007', name: 'Blue assembly', priceCents: 9900 },
  { id: 'item-008', name: 'Red assembly', priceCents: 10100 },
  { id: 'item-009', name: 'Green assembly', priceCents: 9700 },
  { id: 'item-010', name: 'Blue kit', priceCents: 4500 },
  { id: 'item-011', name: 'Red kit', priceCents: 4700 },
  { id: 'item-012', name: 'Green kit', priceCents: 4300 },
];
