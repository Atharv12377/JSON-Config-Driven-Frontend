import { Field, Rows } from './Inputs';

export function Layout({ editor }) {
  const { draft } = editor;
  const field = (label, path, help, settings) => <Field editor={editor} label={label} path={path} help={help} {...settings} />;
  return <section className="builder-card builder-form-grid">
    <h2>Labels and layout</h2>
    {field('Booking button', ['copy','cta'], 'Text on the button that saves the booking.')}
    {draft.vertical === 'class' && <>
      {field('Session label', ['copy','sessionLabel'], 'Heading above available class sessions.')}
      {field('Seats left label', ['copy','seatsLeftLabel'], 'Text after the remaining seat count.')}
    </>}
    {field('Flow order', ['layout','flow'], 'Comma-separated steps. Start from a sample to see the order.', { type: 'list' })}
    {field('Choice layout', ['layout','variant'], 'Cards appear in a wrapping list or an aligned grid.', { options: ['list','grid'] })}
    {draft.vertical === 'flight' && <Rows editor={editor} title="Question" path={['layout','form']}
      makeRow={(i) => ({ id: 'question-' + (i + 1), type: 'text', label: '', required: false })}>
      {(question, path) => <>
        {field('Label', [...path,'label'], 'The question shown to the customer.')}
        {field('Answer ID', [...path,'id'], 'Name used when saving the answer.')}
        <label className="admin-label">Input type<select value={question.type} onChange={(e) => {
          const { id, label, required, showWhen } = question;
          const type = e.target.value;
          editor.change(path, { id, label, required, showWhen, type, ...(['select','radio'].includes(type) ? { options: [] } : {}) });
        }}>{['text','select','radio','date','number'].map((type) => <option key={type}>{type}</option>)}</select>
        <small>Chooses the control customers use to answer.</small></label>
        {field('Required answer', [...path,'required'], 'Customers must answer this question when it appears.', { type: 'checkbox' })}
        {question.type === 'text' && <>
          {field('Placeholder', [...path,'placeholder'], 'Optional hint inside the text box.', { optional: true })}
          {field('Minimum length', [...path,'minLength'], 'Fewest characters allowed.', { type: 'number', min: 0 })}
          {field('Maximum length', [...path,'maxLength'], 'Most characters allowed.', { type: 'number', min: 0 })}
        </>}
        {question.type === 'number' && <>
          {field('Minimum', [...path,'min'], 'Smallest answer accepted.', { type: 'number' })}
          {field('Maximum', [...path,'max'], 'Largest answer accepted.', { type: 'number' })}
        </>}
        {question.type === 'date' && field('After date field', [...path,'afterField'], 'Optional earlier date ID that this date must follow.', { optional: true })}
        {['select','radio'].includes(question.type) && <Rows editor={editor} path={[...path,'options']} title="Option"
          makeRow={(i) => ({ id: 'option-' + (i + 1), name: '' })}>
          {(_, optionPath) => <>
            {field('Option ID', [...optionPath,'id'], 'The saved answer value.')}
            {field('Option label', [...optionPath,'name'], 'The choice shown to the customer.')}
          </>}
        </Rows>}
        <label className="admin-label">Conditional display
          <input type="checkbox" checked={Boolean(question.showWhen)} onChange={(e) => editor.change([...path,'showWhen'], e.target.checked ? { field: '', equals: '' } : undefined)} />
          <small>Show this question only when a previous answer matches.</small>
        </label>
        {question.showWhen && <>
          {field('Previous answer ID', [...path,'showWhen','field'], 'ID of an earlier question.')}
          <label className="admin-label">Match value
            <input defaultValue={JSON.stringify(question.showWhen.equals)} onBlur={(e) => {
              let value;
              try { value = JSON.parse(e.target.value); } catch { value = e.target.value; }
              editor.change([...path,'showWhen','equals'], value);
            }} />
            <small>Use a choice ID, number, or true/false. Quote text that looks like a number.</small>
          </label>
        </>}
      </>}
    </Rows>}
  </section>;
}
