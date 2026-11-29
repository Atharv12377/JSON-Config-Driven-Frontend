import Link from 'next/link';
import { FlowUpload } from '../../../../src/components/admin/FlowUpload';

export default function UploadPage() {
  return (
    <main className="admin-shell">
      <header className="admin-header"><Link href="/admin">Back to studio</Link></header>
      <section className="admin-hero"><h1>Upload a flow</h1></section>
      <FlowUpload />
    </main>
  );
}
