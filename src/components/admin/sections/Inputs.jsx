import { useId } from 'react';

export function Field({ label, help, path, editor, type = 'text', options, optional, disabled, min, max }) {
  const id = useId();
  const { draft, change, errors } = editor;
  const value = path.reduce((data, key) => data?.[key], draft);
  const error = errors[path.join('.')];
  const described = id + '-help' + (error ? ' ' + id + '-error' : '');
  const props = { id, disabled, 'aria-describedby': described, 'aria-invalid': Boolean(error) };
  return <div className="admin-label">
    <label htmlFor={id}>{label}</label>
    {options ? <select {...props} value={value ?? ''} onChange={(e) => change(path, e.target.value || undefined)}>
      <option value="">{optional ? 'Not set' : 'Choose an option'}</option>
      {options.map((option) => {
        const [key, display] = typeof option === 'string' ? [option, option] : option;
        return <option key={key} value={key}>{display}</option>;
      })}
    </select> : type === 'checkbox' ? <input {...props} type="checkbox" checked={Boolean(value)} onChange={(e) => change(path, e.target.checked)} />
      : <input {...props} type={type === 'list' ? 'text' : type} min={min} max={max} step={type === 'number' ? 'any' : undefined}
        value={type === 'list' ? (value ?? []).join(',') : value ?? ''}
        onChange={(e) => {
          const raw = e.target.value;
          if (type === 'list') change(path, raw.split(','));
          else if (type === 'number') change(path, raw === '' ? undefined : Number(raw));
          else change(path, optional && raw === '' ? undefined : raw);
        }} />}
    <small id={id + '-help'}>{help}</small>
    {error && <span id={id + '-error'} className="field-error">{error}</span>}
  </div>;
}

export function Rows({ title, path, editor, makeRow, children }) {
  const list = path.reduce((data, key) => data?.[key], editor.draft) ?? [];
  return <div className="builder-form-grid">
    <h3>{title}</h3>
    {list.map((entry, index) => <fieldset className="admin-config-row" key={index}>
      <legend>{title} {index + 1}</legend>
      {children(entry, [...path, index], index)}
      <button type="button" className="admin-danger-link" onClick={() => editor.change(path, list.filter((_, position) => position !== index))}>Remove</button>
    </fieldset>)}
    <button type="button" className="admin-outline-button" onClick={() => editor.change(path, [...list, makeRow(list.length)])}>Add {title.toLowerCase()}</button>
    {editor.errors[path.join('.')] && <p className="field-error">{editor.errors[path.join('.')]}</p>}
  </div>;
}
