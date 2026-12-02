// cols: [[título, chave | função(linha)]]
export default function Table({ cols, rows, empty = 'Sem registros no período.' }) {
  if (!rows?.length) return <p className="muted">{empty}</p>;
  return (
    <div className="scroll">
      <table>
        <thead><tr>{cols.map(([t]) => <th key={t}>{t}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{cols.map(([t, k]) => <td key={t}>{(typeof k === 'function' ? k(r) : r[k]) ?? ''}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
