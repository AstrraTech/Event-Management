import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { deleteCategoryAction, saveCategoryAction } from '@/app/admin/actions';
import { ConfirmButton, EntityForm } from '@/components/admin/AdminForms';
import { first } from '@/lib/utils';

export const metadata = { title: 'Categories' };

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const cats = await db.category.findMany({ orderBy: { sortOrder: 'asc' }, include: { _count: { select: { listings: true } } } });
  const fields = (c?: (typeof cats)[number]) => [
    { name: 'name', label: 'Name', value: c?.name, required: true }, { name: 'slug', label: 'Slug', value: c?.slug, hint: 'Auto from name if empty' },
    { name: 'icon', label: 'Icon', type: 'icon' as const, value: c?.icon }, { name: 'description', label: 'Description', value: c?.description },
    { name: 'sortOrder', label: 'Order', type: 'number' as const, value: c?.sortOrder ?? cats.length }, { name: 'isActive', label: 'Active', type: 'checkbox' as const, value: c?.isActive ?? true },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Categories</h1>
      {sp.saved && <p role="status" className="rounded-xl bg-peacock-50 p-3 text-sm font-medium text-peacock-700">Done.</p>}
      {sp.error && <p role="alert" className="rounded-xl bg-bloom-50 p-3 text-sm font-medium text-bloom-600">{first(sp.error)}</p>}
      <section className="card p-5"><h2 className="mb-3 font-sans text-base font-bold">Add category</h2><EntityForm action={saveCategoryAction} fields={fields()} submit="Add category" /></section>
      <ul className="space-y-3">
        {cats.map((c) => (
          <li key={c.id} className="card p-4">
            <details><summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-semibold"><span>{c.name} {c.isVenue && <span className="chip ml-1">venue category</span>} {!c.isActive && <span className="chip ml-1">inactive</span>}</span><span className="text-sm font-normal text-ink-mute">{c._count.listings} listings</span></summary>
              <div className="mt-4 space-y-3 border-t border-line pt-4"><EntityForm action={saveCategoryAction} id={c.id} fields={fields(c)} />
                {!c.isVenue && <form action={deleteCategoryAction}><input type="hidden" name="id" value={c.id} /><ConfirmButton message={`Delete "${c.name}"?`}>Delete category</ConfirmButton></form>}</div></details>
          </li>
        ))}
      </ul>
    </div>
  );
}
