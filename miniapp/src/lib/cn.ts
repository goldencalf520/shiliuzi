type V = string | false | null | undefined | 0;
export const cn = (...v: V[]) => v.filter(Boolean).join(" ");
