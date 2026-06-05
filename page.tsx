export const dynamic = 'force-dynamic';

import OrderApp from '@/components/OrderApp';
import { requireAuth } from '@/lib/auth';
import { listOrders } from '@/lib/sheets';

export default async function HomePage() {
  requireAuth();
  const orders = await listOrders();

  return (
    <main className="container">
      <header className="header">
        <div>
          <div className="logo">CleanCRM</div>
          <div className="subtitle">Учёт заказов химчистки на Vercel + Google Sheets</div>
        </div>
        <a className="button secondary" href="/logout">Выйти</a>
      </header>
      <OrderApp initialOrders={orders} />
    </main>
  );
}
