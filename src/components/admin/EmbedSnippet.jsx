export function EmbedSnippet({ id }) {
  const snippet = `<script src="${window.location.origin}/widget.js" data-flow="${id}"></script>`;
  return <label className="admin-label">Embed snippet<textarea rows={3} readOnly value={snippet} /></label>;
}
