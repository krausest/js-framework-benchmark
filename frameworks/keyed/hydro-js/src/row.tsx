import { h } from "hydro-js";
import type { RecordFields } from "hydro-js/compiled";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      [tag: string]: Record<string, unknown>;
    }
  }
}

export type RowData = { id: number; label: string };

export function Row(field: RecordFields<RowData>, id: number, select: () => void, remove: () => void) {
  const label = field("label");
  return (
    <tr>
      <td class="col-md-1">{id}</td>
      <td class="col-md-4">
        <a onclick={select}>{label}</a>
      </td>
      <td class="col-md-1">
        <a onclick={remove}>
          <span class="glyphicon glyphicon-remove" aria-hidden="true"></span>
        </a>
      </td>
      <td class="col-md-6"></td>
    </tr>
  );
}
