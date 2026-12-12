import type { ClashMatrix as Matrix } from "../../content";

/** Clash matrix as a live heat-map table (F-12). Real HTML, so it's readable and selectable. */
function ClashMatrix({ matrix }: { matrix: Matrix }) {
  const max = Math.max(1, ...matrix.counts.flat());
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] border-collapse text-sm">
        <caption className="label mb-3 text-left text-steel">Clashes by discipline pair</caption>
        <thead>
          <tr>
            <th scope="col" className="p-2" />
            {matrix.disciplines.map((d) => (
              <th key={d} scope="col" className="label p-2 text-left text-[0.6875rem] text-steel">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.disciplines.map((row, r) => (
            <tr key={row}>
              <th scope="row" className="label p-2 text-left text-[0.6875rem] text-steel">
                {row}
              </th>
              {matrix.counts[r].map((n, c) => {
                const u = n / max;
                return (
                  <td
                    key={c}
                    className="border border-gridline p-2 text-right font-mono tabular-nums"
                    style={{ background: c < r ? "transparent" : `rgb(239 68 68 / ${0.08 + u * 0.6})` }}
                  >
                    {c < r ? "" : n}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ClashMatrix;
