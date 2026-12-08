const TYPE_LABELS = {
  initial_grant: 'Starter Grant',
  earned: 'Earned',
  spent: 'Spent',
  cancellation_fee: 'Cancel Fee',
  cancellation_refund: 'Cancel Comp',
  no_show_compensation: 'No-Show Comp',
  no_show_penalty: 'No-Show Penalty',
  dispute_adjustment: 'Dispute Adj.',
};

export default function CreditLedgerTable({ entries }) {
  if (!entries.length) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        No credit transactions recorded yet.
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="ledger-table-caption"
      className="table-wrapper"
    >
      <table className="ledger-table">
        <caption id="ledger-table-caption" className="sr-only">
          Transparent Credit Ledger History
        </caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Type</th>
            <th scope="col">Description</th>
            <th scope="col">Counterparty</th>
            <th scope="col" className="text-right">
              Credits
            </th>
            <th scope="col" className="text-right">
              Balance After
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const isPositive = entry.amount >= 0;
            return (
              <tr key={entry._id}>
                <th scope="row" className="whitespace-nowrap">
                  {new Date(entry.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </th>
                <td data-label="Type">
                  <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {TYPE_LABELS[entry.type] || entry.type}
                  </span>
                </td>
                <td data-label="Description" className="text-slate-700">
                  {entry.description}
                </td>
                <td data-label="Counterparty" className="text-slate-600">
                  {entry.counterpartyName}
                </td>
                <td
                  data-label="Credits"
                  className={`text-right font-semibold tabular-nums ${
                    isPositive ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {isPositive ? `+${entry.amount.toFixed(2)}` : entry.amount.toFixed(2)}
                </td>
                <td
                  data-label="Balance After"
                  className="text-right font-medium text-slate-900 tabular-nums"
                >
                  {entry.balanceAfter.toFixed(2)} cr
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
