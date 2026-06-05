export const ORDER_STATUSES = [
  'Новый',
  'Принят',
  'В чистке',
  'Контроль качества',
  'Готов',
  'Выдан',
  'Отменён'
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type Order = {
  id: string;
  createdAt: string;
  clientName: string;
  phone: string;
  item: string;
  service: string;
  price: string;
  paid: string;
  dueDate: string;
  status: OrderStatus | string;
  comment: string;
};

export type OrderInput = Omit<Order, 'id' | 'createdAt' | 'status'> & {
  status?: OrderStatus | string;
};
