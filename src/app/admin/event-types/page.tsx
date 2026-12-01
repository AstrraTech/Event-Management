import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { deleteEventTypeAction, saveEventTypeAction } from '@/app/admin/actions';
import { ConfirmButton, EntityForm } from '@/components/admin/AdminForms';

export const metadata = { title: 'Event types' };

export default async function EventTypesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [events, cats] = await Promise.all([
    db.eventType.findMany({ orderBy: { sortOrder: 'asc' }, include: { categories: true, _count: { select: { listings: true } } } }),
    db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
  ]);
  const fields = (e?: (typeof events)[number]) => [
    { name: 'name', label: 'Name', value: e?.name, required: true }, { name: 'slug', label: 'Slug', value: e?.slug }, { name: 'icon', label: 'Icon', type: 'icon' as const, value: e?.icon },
    { name: 'description', label: 'Description', value: e?.description }, { name: 'sortOrder', label: 'Order', type: 'number' as const, value: e?.sortOrder ?? events.length }, { name: 'isActive', label: 'Active', type: 'checkbox' as const, value: e?.isActive ?? true },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Event types & checklists</h1>
      <p className="text-sm text-ink-soft">The ticked categories become the “Plan your function” checklist for each event. “Pre-ticked” items are marked as usually needed.</p>
      {sp.saved && <p role="status" className="rounded-xl bg-peacock-50 p-3 text-sm font-medium text-peacock-700">Done.</p>}
      <section className="card p-5"><h2 className="mb-3 font-sans text-base font-bold">Add event type</h2><EntityForm action={saveEventTypeAction} fields={fields()} submit="Add event type" /></section>
      <ul className="space-y-3">
        {events.map((e) => {
          const map = new Map(e.categories.map((c) => [c.categoryId, c]));
          return (
            <li key={e.id} className="card p-4">
              <details><summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-semibold"><span>{e.name} {!e.isActive && <span className="chip ml-1">inactive</span>}</span><span className="text-sm font-normal text-ink-mute">{e.categories.length} checklist items · {e._count.listings} listings</span></summary>
                <div className="mt-4 space-y-4 border-t border-line pt-4">
                  <EntityForm action={saveEventTypeAction} id={e.id} fields={fields(e)} submit="Save event type & checklist" extra={
                    <fieldset><legend className="label">Checklist categories</legend>
                      <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">{cats.map((c) => (
                        <li key={c.id} className="flex items-center justify-between gap-2 rounded-lg bg-paper px-3 py-2 text-sm">
                          <label className="flex items-center gap-2"><input type="checkbox" name="categoryIds" value={c.id} defaultChecked={map.has(c.id)} className="h-4 w-4 accent-peacock-600" /> {c.name}</label>
                          <label className="flex items-center gap-1 text-xs text-ink-mute"><input type="checkbox" name="essentialIds" value={c.id} defaultChecked={map.get(c.id)?.essential ?? false} className="h-3.5 w-3.5 accent-peacock-600" /> pre-ticked</label>
                        </li>
                      ))}</ul></fieldset>} />
                  <form action={deleteEventTypeAction}><input type="hidden" name="id" value={e.id} /><ConfirmButton message={`Delete "${e.name}"?`}>Delete event type</ConfirmButton></form>
                </div></details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
