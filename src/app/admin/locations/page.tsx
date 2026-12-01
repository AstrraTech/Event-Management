import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { deleteLocationAction, saveAreaAction, saveCityAction } from '@/app/admin/actions';
import { ConfirmButton, EntityForm } from '@/components/admin/AdminForms';
import { first } from '@/lib/utils';

export const metadata = { title: 'Locations' };

export default async function LocationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const cities = await db.city.findMany({ orderBy: [{ isActive: 'desc' }, { sortOrder: 'asc' }], include: { areas: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { _count: { select: { listings: true } } } }, _count: { select: { listings: true } } } });
  const cityFields = (c?: (typeof cities)[number]) => [
    { name: 'name', label: 'City', value: c?.name, required: true }, { name: 'slug', label: 'Slug', value: c?.slug }, { name: 'state', label: 'State', value: c?.state ?? 'Maharashtra', required: true },
    { name: 'sortOrder', label: 'Order', type: 'number' as const, value: c?.sortOrder ?? cities.length }, { name: 'isActive', label: 'Live (selectable on site)', type: 'checkbox' as const, value: c?.isActive ?? false },
  ];
  const areaFields = (cityId: string, a?: (typeof cities)[number]['areas'][number]) => [
    { name: 'cityId', label: 'City', select: true, value: cityId, options: cities.map((c) => [c.id, c.name] as [string, string]) },
    { name: 'name', label: 'Area', value: a?.name, required: true }, { name: 'pincode', label: 'Pincode', value: a?.pincode }, { name: 'sortOrder', label: 'Order', type: 'number' as const, value: a?.sortOrder ?? 0 }, { name: 'isActive', label: 'Active', type: 'checkbox' as const, value: a?.isActive ?? true },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Cities & areas</h1>
      <p className="text-sm text-ink-soft">Only cities marked <strong>Live</strong> are selectable on the public site; others appear as “coming soon”.</p>
      {sp.saved && <p role="status" className="rounded-xl bg-peacock-50 p-3 text-sm font-medium text-peacock-700">Done.</p>}
      {sp.error && <p role="alert" className="rounded-xl bg-bloom-50 p-3 text-sm font-medium text-bloom-600">{first(sp.error)}</p>}
      <section className="card p-5"><h2 className="mb-3 font-sans text-base font-bold">Add city</h2><EntityForm action={saveCityAction} fields={cityFields()} submit="Add city" /></section>
      {cities.map((c) => (
        <section key={c.id} className="card p-5">
          <details open={c.isActive}>
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2"><h2 className="font-display text-2xl">{c.name} <span className="chip ml-2 align-middle">{c.isActive ? 'Live' : 'Coming soon'}</span></h2><span className="text-sm text-ink-mute">{c.areas.length} areas · {c._count.listings} listings</span></summary>
            <div className="mt-4 space-y-5 border-t border-line pt-4">
              <EntityForm action={saveCityAction} id={c.id} fields={cityFields(c)} />
              <form action={deleteLocationAction}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="type" value="city" /><ConfirmButton message={`Delete ${c.name} and all its areas?`}>Delete city</ConfirmButton></form>
              <div><h3 className="mb-2 font-sans text-sm font-bold">Add area to {c.name}</h3><EntityForm action={saveAreaAction} fields={areaFields(c.id)} submit="Add area" /></div>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {c.areas.map((a) => (
                  <li key={a.id} className="rounded-xl border border-line p-3"><details><summary className="cursor-pointer text-sm font-semibold">{a.name} {!a.isActive && <span className="chip ml-1">off</span>} <span className="font-normal text-ink-mute">({a._count.listings})</span></summary>
                    <div className="mt-3 space-y-2"><EntityForm action={saveAreaAction} id={a.id} fields={areaFields(c.id, a)} /><form action={deleteLocationAction}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="type" value="area" /><ConfirmButton message={`Delete ${a.name}?`}>Delete</ConfirmButton></form></div></details></li>
                ))}
              </ul>
            </div>
          </details>
        </section>
      ))}
    </div>
  );
}
