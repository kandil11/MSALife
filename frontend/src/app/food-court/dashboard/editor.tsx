import { button, card, subtle, input, Shop } from './api';
import type { Item } from '../data';
export type Editor =
  { kind: 'outlet'; row?: Shop } | { kind: 'item'; row?: Item };
export default function EditorForm({
  editor,
  busy,
  cancel,
  save,
}: {
  editor: Editor;
  busy: boolean;
  cancel: () => void;
  save: (body: Record<string, unknown>) => void;
}) {
  const outlet = editor.kind === 'outlet';
  const row = editor.row;
  const title = (row ? 'Edit ' : 'Add ') + (outlet ? 'outlet' : 'menu item');
  return (
    <form
      className={card}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const body: Record<string, unknown> = {};
        for (const [key, value] of data.entries()) {
          body[key] = ['priceEgp', 'prepMinutes'].includes(key)
            ? Number(value)
            : String(value).trim();
        }
        const toggle = outlet ? 'isOpen' : 'isAvailable';
        body[toggle] = data.has(toggle);
        if (!body.building) delete body.building;
        save(body);
      }}
    >
      <h2 className="text-2xl font-semibold">{title}</h2>
      <fieldset
        disabled={busy}
        className="grid sm:grid-cols-2 gap-4 text-sm font-medium"
      >
        <label>
          Name
          <input
            autoFocus
            required
            pattern=".*\S.*"
            maxLength={300}
            name="name"
            defaultValue={row?.name}
            className={input}
          />
        </label>
        {editor.kind === 'outlet' ? (
          <>
            <label>
              Cuisine
              <input
                required
                pattern=".*\S.*"
                maxLength={300}
                name="cuisineType"
                defaultValue={editor.row?.cuisineType}
                className={input}
              />
            </label>
            <label>
              Zone
              <input
                required
                pattern=".*\S.*"
                maxLength={300}
                name="zone"
                defaultValue={editor.row?.zone}
                className={input}
              />
            </label>
            <label>
              Building {editor.row?.building ? '' : '(optional)'}
              <input
                required={!!editor.row?.building}
                maxLength={100}
                name="building"
                defaultValue={editor.row?.building}
                className={input}
              />
            </label>
            <label>
              Opening hours
              <input
                required
                pattern=".*\S.*"
                maxLength={300}
                name="openHours"
                placeholder="Sun–Thu, 9 am – 4 pm"
                defaultValue={editor.row?.openHours}
                className={input}
              />
            </label>
            <label className="flex gap-2 items-center">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                name="isOpen"
                defaultChecked={editor.row?.isOpen ?? false}
              />
              Open for orders
            </label>
          </>
        ) : (
          <>
            <label>
              Category
              <input
                required
                pattern=".*\S.*"
                maxLength={300}
                name="category"
                defaultValue={editor.row?.category}
                className={input}
              />
            </label>
            <label>
              Price (EGP)
              <input
                required
                type="number"
                min="0"
                max="100000"
                step="0.01"
                name="priceEgp"
                defaultValue={editor.row?.priceEgp}
                className={input}
              />
            </label>
            <label>
              Prep time (minutes)
              <input
                required
                type="number"
                min="0"
                max="600"
                name="prepMinutes"
                defaultValue={editor.row?.prepMinutes}
                className={input}
              />
            </label>
            <label className="sm:col-span-2">
              Description
              <textarea
                required
                maxLength={300}
                className={input}
                name="description"
                defaultValue={editor.row?.description}
              />
            </label>
            <label className="flex gap-2 items-center">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                name="isAvailable"
                defaultChecked={editor.row?.isAvailable ?? true}
              />
              Available to order
            </label>
          </>
        )}
      </fieldset>
      <div className="flex gap-2">
        <button className={button} disabled={busy}>
          {busy ? 'Saving…' : 'Save ' + (outlet ? 'outlet' : 'item')}
        </button>
        <button
          type="button"
          className={subtle}
          onClick={cancel}
          disabled={busy}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
