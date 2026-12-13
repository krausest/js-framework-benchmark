import { h, type reactive } from "hydro-js";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      [tag: string]: Record<string, unknown>;
    }
  }
}

export type RowData = { id: number; label: string };
type RowProps = {
  row: ReturnType<typeof reactive<RowData>>;
  id: number;
  label: ReturnType<typeof reactive<string>>;
  className: ReturnType<typeof reactive<string>>;
  select: () => void;
  remove: () => void;
};

export function Row({ row, id, label, className, select, remove }: RowProps) {
  return (
    <tr class={className} bind={row}>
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
