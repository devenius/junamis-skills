import { useEffect, useState } from 'react';
import { DataTable } from './components/DataTable';
import { directory, type DirectoryRecord } from './data/directory';

export default function App() {
  const [records, setRecords] = useState<DirectoryRecord[] | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setRecords(directory), 30);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main>
      <h1>Admin</h1>
      <DataTable records={records} />
    </main>
  );
}
